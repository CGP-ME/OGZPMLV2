const ConfigLoader = require('./foundation/ConfigLoader');
/**
 * @fileoverview KrakenAdapterSimple - Direct Kraken Exchange Integration
 *
 * Provides direct API integration with Kraken for order execution and
 * real-time market data via WebSocket.
 *
 * @description
 * ARCHITECTURE ROLE:
 * This is the lowest-level component - it talks directly to Kraken's API.
 * All trading commands flow through here for actual exchange execution.
 *
 * DATA FLOW:
 * ```
 * Kraken WebSocket → onMessage() → emit('ohlc') → run-empire-v2.js
 * TradingBrain.openPosition() → executeOrder() → Kraken REST API
 * ```
 *
 * KEY FEATURES:
 * - WebSocket subscription for real-time OHLC (1m, 5m, 15m, 30m, 1h, 4h, 1d)
 * - Public OHLC pacing separate from private request queue/backoff
 * - Automatic reconnection with heartbeat monitoring
 * - Data-level watchdog: forces reconnect if no data for 60s
 *
 * CRITICAL NOTES:
 * - Requires KRAKEN_API_KEY and KRAKEN_API_SECRET in .env
 * - Paper mode: Orders are logged but not sent to exchange
 * - Live mode: Real orders - use with extreme caution!
 *
 * @module kraken_adapter_simple
 * @requires axios
 * @requires ws
 * @requires crypto
 */

const crypto = require('crypto');
const axios = require('axios');
const querystring = require('querystring');
const WebSocket = require('ws');
const KrakenDepth = require('./server/kraken-depth-adapter');
const { ASSET_REGISTRY, normalizeAssetSymbol } = require('./core/AssetRegistry');
const authFailureGuard = require('./core/AuthFailureGuard');
const { normalizeVolume } = require('./foundation/ohlc-normalize');

// Public OHLC limits belong to the IP/pair, across frames and adapter instances.
const ohlcNextRequestAt = new Map();

function krakenAuthFailureText(error) {
  const responseErrors = error?.response?.data?.error;
  const parts = [];
  if (Array.isArray(responseErrors)) parts.push(...responseErrors);
  if (typeof responseErrors === 'string') parts.push(responseErrors);
  if (error?.message) parts.push(error.message);
  return parts.join(' | ');
}

function isKrakenAuthFailure(error) {
  const status = error?.response?.status;
  if (status === 401 || status === 403) return true;

  const text = krakenAuthFailureText(error);
  return /\bEAPI:(Invalid key|Invalid signature|Invalid nonce)\b|\bEGeneral:Permission denied\b|\bEOrder:Permission denied\b|\b(Unauthorized|Authentication failed|Invalid token|Token expired)\b/i.test(text);
}

function recordKrakenAuthFailureIfRelevant(error, kind) {
  if (!isKrakenAuthFailure(error)) return false;
  authFailureGuard.recordFailure('kraken', kind, {
    message: krakenAuthFailureText(error) || error?.message,
    authFailure: true,
    evidence: 'kraken-auth-classifier',
  });
  return true;
}

class KrakenAdapterSimple {
  constructor(config = {}) {
    this.config = config;
    this.apiKey = config.apiKey;
    this.apiSecret = config.apiSecret;
    this.baseUrl = ConfigLoader.getInternalsFileValue('broker.krakenTransport.baseUrl');
    this.wsUrl = 'wss://ws-auth.kraken.com/v2';
    this.connected = false;
    this.assetPairs = new Map();
    this.ws = null;
    this.authToken = null;

    // Latest price storage for fallback access
    this.currentPrices = new Map(); // Store latest price per asset
    this.lastBookSnapshots = new Map();
    this.wsPairs = this.resolveWebSocketPairs(config);
    this.bookSubscriptions = new Set();
    this.depthLiveSymbolTimestamps = new Map();

    // WebSocket reconnect management
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.reconnectTimeout = null;
    this.subscriptionImmediate = null;

    // CHANGE 2026-01-21: Heartbeat to keep connection alive
    this.pingInterval = null;
    this.lastPong = Date.now();

    // CHANGE 2026-01-23: Data-level watchdog - force reconnect if no data even if socket "open"
    this.lastDataReceived = Date.now();
    this.dataWatchdogInterval = null;
    this.dataTimeout = ConfigLoader.getInternalsFileValue('broker.krakenTransport.dataTimeoutMs'); // 60 seconds without data = force reconnect

    // Private request queue accounting; public OHLC pacing is separate.
    this.requestWindow = ConfigLoader.getInternalsFileValue('broker.krakenTransport.requestWindowMs'); // 1 second window
    this.maxRequestsPerWindow = ConfigLoader.getInternalsFileValue('broker.krakenTransport.maxRequestsPerWindow');
    this.requestTimestamps = [];
    this.rateLimitBackoff = ConfigLoader.getInternalsFileValue('broker.krakenTransport.initialRateLimitBackoffMs'); // Start at 1s for 429 errors

    // CHANGE 2025-12-13: Step 4 - Simple queue to prevent recursion
    this.requestQueue = [];
    this.queueProcessing = false;
    this.processQueueInterval = null;
    this.queueBackoffTimeout = null;
    this.pendingPrivateRequests = new Set();

    // Capabilities
    this.capabilities = {
      markets: ['crypto'],
      orderTypes: ['market', 'limit', 'stop-loss', 'take-profit'],
      timeInForce: ['GTC', 'GTD', 'IOC'],
      crypto: true
    };
  }

  async connect() {
    try {
      // Test API credentials first. testCredentials owns auth-failure
      // classification so direct calls and connect() share one guard path.
      await this.testCredentials();

      // Load asset pairs
      await this.loadAssetPairs();

      // Get WebSocket auth token
      await this.getAuthToken();

      this.connected = true;
      console.log('[Kraken] adapter connected successfully');
      return true;
    } catch (error) {
      console.error('[Kraken] connection failed:', error.message);
      return false;
    }
  }

  async testCredentials() {
    try {
      const response = await this.makePrivateRequest('/0/private/Balance');
      if (response.error && response.error.length > 0) {
        throw new Error(`API Error: ${response.error.join(', ')}`);
      }
      return response.result;
    } catch (error) {
      recordKrakenAuthFailureIfRelevant(error, 'rest-credentials');
      throw error;
    }
  }

  async loadAssetPairs() {
    try {
      const response = await axios.get(`${this.baseUrl}/0/public/AssetPairs`);
      if (response.data.error && response.data.error.length > 0) {
        throw new Error(`Asset pairs error: ${response.data.error.join(', ')}`);
      }

      const pairs = response.data.result;
      Object.entries(pairs).forEach(([key, value]) => {
        this.assetPairs.set(key, value);
      });

      console.log(`[Kraken] Loaded ${this.assetPairs.size} asset pairs`);
    } catch (error) {
      throw new Error(`Failed to load asset pairs: ${error.message}`);
    }
  }

  async getAuthToken() {
    try {
      const response = await this.makePrivateRequest('/0/private/GetWebSocketsToken');
      if (response.error && response.error.length > 0) {
        throw new Error(`Token error: ${response.error.join(', ')}`);
      }

      this.authToken = response.result.token;
      console.log('[Kraken] WebSocket auth token obtained');
    } catch (error) {
      recordKrakenAuthFailureIfRelevant(error, 'rest-token');
      throw new Error(`Failed to get auth token: ${error.message}`);
    }
  }

  // CHANGE 2025-12-13: Step 4 - Queue-based request handling (no recursion)
  async makePrivateRequest(endpoint, data = {}, { signal } = {}) {
    let cancelQueuedRequest;
    const pendingRequest = new Promise((resolve, reject) => {
      const request = {
        endpoint,
        data,
        signal,
        resolve,
        reject,
        retries: 0,
        brokerRequestAttempted: false
      };
      cancelQueuedRequest = () => {
        const index = this.requestQueue.indexOf(request);
        // In-flight requests settle through Axios cancellation, after HTTP stops.
        if (index === -1) return;
        this.requestQueue.splice(index, 1);
        const error = new axios.CanceledError('Kraken private request cancelled');
        error.brokerRequestAttempted = request.brokerRequestAttempted === true;
        error.unknownBrokerReceipt = error.brokerRequestAttempted;
        reject(error);
      };
      this.requestQueue.push(request);
      signal?.addEventListener('abort', cancelQueuedRequest, { once: true });

      if (signal?.aborted) cancelQueuedRequest();
      else this.startQueueProcessor();
    });
    this.pendingPrivateRequests.add(pendingRequest);
    const settled = () => {
      signal?.removeEventListener('abort', cancelQueuedRequest);
      this.pendingPrivateRequests.delete(pendingRequest);
    };
    pendingRequest.then(settled, settled);
    return pendingRequest;
  }

  // Process queued requests without recursion
  startQueueProcessor() {
    if (this.queueProcessing) return;

    this.queueProcessing = true;
    this.processQueueInterval = setInterval(() => this.processQueue(), ConfigLoader.getInternalsFileValue('broker.krakenTransport.queuePollMs'));
  }

  async processQueue() {
    if (this.requestQueue.length === 0) {
      // Stop processor when queue is empty
      clearInterval(this.processQueueInterval);
      this.queueProcessing = false;
      return;
    }

    // Check rate limit
    const now = Date.now();
    this.requestTimestamps = this.requestTimestamps.filter(ts => now - ts < this.requestWindow);

    if (this.requestTimestamps.length >= this.maxRequestsPerWindow) {
      // Still rate limited, wait for next interval
      return;
    }

    // Process next request
    const request = this.requestQueue.shift();
    if (!request) return;

    try {
      // Rate limit enforcement
      this.requestTimestamps.push(now);

      const nonce = Date.now() * 1000;
      const postData = querystring.stringify({ nonce, ...request.data });

      // Create signature
      const secret = Buffer.from(this.apiSecret, 'base64');
      const hash = crypto.createHash('sha256').update(nonce + postData).digest();
      const hmac = crypto.createHmac('sha512', secret);
      hmac.update(request.endpoint, 'utf8');
      hmac.update(hash);
      const signature = hmac.digest('base64');

      const requestUrl = `${this.baseUrl}${request.endpoint}`;
      const requestOptions = {
        signal: request.signal,
        headers: {
          'API-Key': this.apiKey,
          'API-Sign': signature,
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      };
      // Retain this fact across retries: later local failure cannot unsend an
      // earlier attempt of the same queued request.
      request.brokerRequestAttempted = true;
      const response = await axios.post(requestUrl, postData, requestOptions);
      // Success - reset backoff
      this.rateLimitBackoff = ConfigLoader.getInternalsFileValue('broker.krakenTransport.initialRateLimitBackoffMs');
      request.resolve(response.data);

    } catch (error) {
      error.brokerRequestAttempted = request.brokerRequestAttempted === true;
      error.unknownBrokerReceipt = error.brokerRequestAttempted;
      // Handle 429 rate limit errors
      if (error.response?.status === 429 && !request.signal?.aborted) {
        console.log(`[Kraken] RATE_LIMIT_429: Re-queuing request after ${this.rateLimitBackoff}ms`);

        // Put request back at front of queue
        this.requestQueue.unshift(request);

        // Pause queue processing
        clearInterval(this.processQueueInterval);
        this.queueProcessing = false;

        // Resume after backoff
        this.queueBackoffTimeout = setTimeout(() => {
          this.queueBackoffTimeout = null;
          this.rateLimitBackoff = Math.min(this.rateLimitBackoff * ConfigLoader.getInternalsFileValue('broker.krakenTransport.rateLimitBackoffMultiplier'), ConfigLoader.getInternalsFileValue('broker.krakenTransport.maxRateLimitBackoffMs'));
          this.startQueueProcessor();
        }, this.rateLimitBackoff);
      } else {
        // Other errors - reject promise
        request.reject(error);
      }
    }
  }

  /**
   * CHANGE 2026-01-30: Fetch historical OHLC candles from Kraken REST API
   * This provides actual historical data, not just real-time WebSocket updates
   * @param {string} pair - Trading pair (e.g., 'XBTUSD', 'ETHUSD')
   * @param {number} interval - Candle interval in minutes (1, 5, 15, 30, 60, 240, 1440)
   * @param {number} count - Number of candles to fetch (max ~720)
   * @param {Object|null} range - Optional fixed start-inclusive/end-exclusive ms range.
   *   Its start is an already-observed candle, used to establish retained coverage.
   * @returns {Array|Object} Candles, or { candles, coverage } for a range request
   */
  async getHistoricalOHLC(pair, interval = ConfigLoader.getInternalsFileValue('broker.krakenHistorical.intervalDefault'), count = ConfigLoader.getInternalsFileValue('broker.krakenHistorical.countDefault'), range = null, options = {}) {
    try {
      // One public request per configured one-second window for this pair.
      // Recheck after each wait: concurrent callers must not wake into a burst.
      while (ohlcNextRequestAt.has(pair) && !options.signal?.aborted) {
        const waitMs = ohlcNextRequestAt.get(pair) - Date.now();
        if (waitMs <= 0) break;
        await new Promise(resolve => setTimeout(resolve, waitMs));
      }

      // A recovery range stays fixed even while pacing or retrying this request.
      // Include its known left anchor despite the API's since cursor boundary.
      const intervalMs = interval * 60 * 1000;
      const since = range
        ? Math.floor(range.start / 1000) - 1
        : Math.floor((Date.now() - (count * intervalMs)) / 1000);

      const url = `${this.baseUrl}/0/public/OHLC?pair=${pair}&interval=${interval}&since=${since}`;
      console.log(`[Kraken REST] Fetching ${count} historical ${interval}m candles for ${pair}`);

      if (!options.signal?.aborted) ohlcNextRequestAt.set(pair, Date.now() + this.requestWindow);
      const response = await axios.get(url, { signal: options.signal });

      if (response.data.error && response.data.error.length > 0) {
        if (range) return { candles: [], coverage: { ...range, complete: false, reason: 'provider_error', error: response.data.error.join(', ') } };
        throw new Error(`OHLC error: ${response.data.error.join(', ')}`);
      }

      // Kraken returns { result: { XXBTZUSD: [[time, open, high, low, close, vwap, volume, count], ...], last: ... } }
      const result = response.data.result;
      const pairKey = Object.keys(result).find(k => k !== 'last');

      if (!pairKey || !Array.isArray(result[pairKey])) {
        console.warn(`[Kraken REST] No OHLC data for ${pair}`);
        if (range) return { candles: [], coverage: { ...range, complete: false, reason: 'provider_bars_unavailable' } };
        return [];
      }

      const candles = result[pairKey];
      console.log(`[Kraken REST] Received ${candles.length} historical candles for ${pair} @ ${interval}m`);

      // Convert to our standard format: { t, etime, o, h, l, c, v }
      // Kraken format: [time, open, high, low, close, vwap, volume, count]
      const mapped = candles.map(c => ({
        t: parseFloat(c[0]) * 1000,       // Start time in ms
        etime: (parseFloat(c[0]) + interval * 60) * 1000, // End time in ms
        o: parseFloat(c[1]),
        h: parseFloat(c[2]),
        l: parseFloat(c[3]),
        c: parseFloat(c[4]),
        v: normalizeVolume(c[6])
      }));
      if (!range) return mapped;

      if (mapped.some(c => c.v === null)) {
        return { candles: [], coverage: { ...range, complete: false, reason: 'provider_volume_unavailable' } };
      }
      if (mapped.some(c => !Number.isSafeInteger(c.t) || !Number.isSafeInteger(c.etime)
        || ![c.o, c.h, c.l, c.c, c.v].every(Number.isFinite))) {
        return { candles: [], coverage: { ...range, complete: false, reason: 'provider_candle_invalid' } };
      }

      // Kraken always includes a forming bar and retains only recent history.
      // A nonempty reply alone proves neither that the left edge is retained
      // nor that the requested closed interval is committed at the provider.
      const cursor = Number(result.last) * 1000;
      const hasAnchor = mapped.some(c => c.t === range.start);
      const reason = !hasAnchor ? 'range_start_unavailable'
        : !Number.isSafeInteger(cursor) || cursor < range.end - intervalMs ? 'provider_cursor_before_range_end'
        : null;
      return {
        candles: mapped.filter(c => c.t >= range.start && c.t < range.end),
        coverage: { ...range, complete: reason === null, reason, source: 'kraken_ohlc_since', cursor },
      };

    } catch (error) {
      console.error(`[Kraken REST] Failed to fetch OHLC: ${error.message}`);
      if (range) return { candles: [], coverage: { ...range, complete: false, reason: 'provider_request_failed', error: error.message } };
      return [];
    }
  }

  async getAccountBalance(options = {}) {
    try {
      const response = await this.makePrivateRequest('/0/private/Balance', {}, options);
      if (response.error && response.error.length > 0) {
        throw new Error(`Balance error: ${response.error.join(', ')}`);
      }
      return response.result;
    } catch (error) {
      recordKrakenAuthFailureIfRelevant(error, 'rest-balance');
      throw error;
    }
  }

  async getPositions(options = {}) {
    // Kraken doesn't have a direct positions endpoint for spot trading
    // Use balance to determine holdings
    const balance = await this.getAccountBalance(options);
    const positions = [];
    const fiatAssets = new Set(['ZUSD', 'USD', 'ZEUR', 'EUR', 'ZGBP', 'GBP', 'ZCAD', 'CAD', 'ZAUD', 'AUD', 'ZJPY', 'JPY', 'ZCHF', 'CHF']);

    Object.entries(balance).forEach(([asset, amount]) => {
      if (!fiatAssets.has(String(asset).toUpperCase()) && parseFloat(amount) > 0) {
        positions.push({
          symbol: asset,
          quantity: parseFloat(amount),
          side: 'long'
        });
      }
    });

    return positions;
  }

  // Balance shape used by broker reconciliation callers.
  async getBalance(options = {}) {
    const balances = await this.getAccountBalance(options);
    let totalUSD = 0;

    // Calculate total balance in USD
    Object.entries(balances).forEach(([asset, amount]) => {
      if (asset === 'ZUSD' || asset === 'USD') {
        totalUSD += parseFloat(amount);
      }
      // Add conversion for other assets if needed
    });

    return {
      total: totalUSD,
      available: totalUSD,
      currencies: balances
    };
  }

  // Alias for compatibility - KrakenAdapterSimple uses getPositions
  async getOpenPositions(options = {}) {
    return await this.getPositions(options);
  }

  // Get open orders through Kraken private REST. SessionRouter reconciliation
  // treats this as broker truth before switching sessions.
  async getOpenOrders(options = {}) {
    try {
      const response = await this.makePrivateRequest('/0/private/OpenOrders', {}, options);
      if (response.error && response.error.length > 0) {
        throw new Error(`OpenOrders error: ${response.error.join(', ')}`);
      }

      const open = response.result && response.result.open ? response.result.open : {};
      return Object.entries(open).map(([orderId, order]) => {
        const descr = order.descr || {};
        const pair = descr.pair || order.pair || '';
        return {
          orderId,
          symbol: this.normalizeKrakenWsPair(pair) || pair || '(missing)',
          type: descr.ordertype || order.ordertype || '(missing)',
          side: descr.type || order.type || '(missing)',
          price: parseFloat(descr.price || order.price || 0),
          amount: parseFloat(order.vol || order.volume || 0),
          filledAmount: parseFloat(order.vol_exec || 0),
          status: order.status || 'open'
        };
      });
    } catch (error) {
      recordKrakenAuthFailureIfRelevant(error, 'rest-open-orders');
      throw error;
    }
  }

  _orderEvidence(orderId, order, source) {
    const numeric = value => !['number', 'string'].includes(typeof value) || String(value).trim() === ''
      ? null : (Number.isFinite(Number(value)) ? Number(value) : null);
    const orderQuantity = numeric(order?.vol);
    const filledAmount = numeric(order?.vol_exec);
    const filledNotional = numeric(order?.cost);
    const fillPrice = numeric(order?.price);
    const status = typeof order?.status === 'string' ? order.status : null;
    const closeTime = numeric(order?.closetm);
    return {
      available: Boolean(order && typeof orderId === 'string'),
      orderId,
      clientOrderId: typeof order?.cl_ord_id === 'string' ? order.cl_ord_id : null,
      symbol: this.normalizeKrakenWsPair(order?.descr?.pair) || null,
      side: typeof order?.descr?.type === 'string' ? order.descr.type : null,
      status,
      terminal: ['closed', 'canceled', 'expired'].includes(status),
      orderQuantity,
      amount: orderQuantity,
      filledAmount,
      remainingAmount: orderQuantity !== null && filledAmount !== null
        ? orderQuantity - filledAmount : null,
      fillPrice,
      price: fillPrice,
      filledNotional,
      brokerFee: numeric(order?.fee),
      feeSource: 'kraken:order_fee',
      eventTimeMs: closeTime !== null && closeTime > 0 ? closeTime * 1000 : null,
      observedAtMs: Date.now(),
      evidenceSource: source,
    };
  }

  async getOrderStatus(orderId, options = {}) {
    const unavailable = error => {
      console.error(`[Kraken] Order evidence unavailable: ${error}`);
      return { available: false, error, orderId: orderId || null,
        clientOrderId: options.clientOrderId || null, observedAtMs: Date.now() };
    };
    try {
      if (orderId) {
        const response = await this.makePrivateRequest('/0/private/QueryOrders', { txid: orderId }, options);
        if (response?.error?.length) return unavailable(response.error.join(', '));
        const order = response?.result?.[orderId];
        if (!order || typeof order !== 'object') return unavailable('specific_order_not_returned');
        return this._orderEvidence(orderId, order, 'kraken:QueryOrders');
      }
      if (!options.clientOrderId) return unavailable('order_identity_unavailable');
      // The locally generated reference is saved before AddOrder. Search both
      // live and closed orders so a lost HTTP reply cannot become a new order.
      const request = { cl_ord_id: options.clientOrderId };
      const openResponse = await this.makePrivateRequest('/0/private/OpenOrders', request, options);
      if (openResponse?.error?.length) return unavailable(openResponse.error.join(', '));
      if (!openResponse?.result?.open || typeof openResponse.result.open !== 'object') {
        return unavailable('open_order_response_incomplete');
      }
      const matches = new Map(Object.entries(openResponse.result.open));
      let offset = 0;
      let count;
      do {
        const closedResponse = await this.makePrivateRequest('/0/private/ClosedOrders', { ...request, ofs: offset }, options);
        if (closedResponse?.error?.length) return unavailable(closedResponse.error.join(', '));
        const closed = closedResponse?.result?.closed;
        count = closedResponse?.result?.count;
        if (!closed || typeof closed !== 'object' || !Number.isSafeInteger(count) || count < 0) {
          return unavailable('closed_order_response_incomplete');
        }
        const page = Object.entries(closed);
        if (page.length === 0 && offset < count) return unavailable('closed_order_page_missing');
        for (const [id, order] of page) matches.set(id, order);
        offset += page.length;
      } while (offset < count);
      const exact = [...matches].filter(([, order]) => order?.cl_ord_id === options.clientOrderId);
      if (exact.length !== 1) return unavailable(exact.length ? 'client_order_identity_ambiguous' : 'client_order_not_returned');
      return this._orderEvidence(exact[0][0], exact[0][1], 'kraken:client_reference_open_and_closed_orders');
    } catch (error) {
      recordKrakenAuthFailureIfRelevant(error, 'rest-order-status');
      return unavailable(error.message);
    }
  }

  async cancelOrder(orderId, options = {}) {
    const txid = String(orderId || '').trim();
    if (!txid) {
      throw new Error('Kraken cancelOrder requires a non-empty orderId');
    }

    try {
      const response = await this.makePrivateRequest('/0/private/CancelOrder', { txid }, options);
      if (!response || typeof response !== 'object' || Array.isArray(response)) {
        throw new Error(`CancelOrder malformed response: ${JSON.stringify(response)}`);
      }

      const errors = Array.isArray(response.error)
        ? response.error
        : (response.error ? [String(response.error)] : []);
      if (errors.length > 0) {
        throw new Error(`CancelOrder error: ${errors.join(', ')}`);
      }

      const result = response.result && typeof response.result === 'object' ? response.result : {};
      const count = Number(result.count ?? response.count);
      const pending = result.pending === true || response.pending === true;
      if (Number.isFinite(count) && count > 0) {
        return true;
      }

      console.error(`[Kraken] CancelOrder did not cancel order ${txid}: count=${Number.isFinite(count) ? count : 'missing'}, pending=${pending}`);
      return false;
    } catch (error) {
      recordKrakenAuthFailureIfRelevant(error, 'rest-cancel-order');
      console.error(`[Kraken] Failed to cancel order ${txid}: ${error.message}`);
      return false;
    }
  }

  convertToKrakenSymbol(symbol) {
    const canonical = normalizeAssetSymbol(symbol);
    const metadata = canonical ? ASSET_REGISTRY[canonical] : null;
    if (!metadata || metadata.broker !== 'kraken' || !metadata.krakenRest) {
      throw new Error(`[Kraken] Invalid Kraken REST symbol: ${symbol}`);
    }
    return metadata.krakenRest;
  }

  normalizeKrakenWsPair(pair) {
    const raw = String(pair || '').trim().toUpperCase();
    if (!raw) return null;
    return normalizeAssetSymbol(raw);
  }

  extractKrakenBookPair(msg) {
    if (!this.isKrakenBookMessage(msg)) return null;
    for (let i = msg.length - 1; i >= 0; i--) {
      const part = msg[i];
      const pair = typeof part === 'string'
        ? part
        : (part && typeof part === 'object' && typeof part.pair === 'string' ? part.pair : null);
      if (pair && this.normalizeKrakenWsPair(pair)) return pair;
    }
    return null;
  }

  isKrakenBookMessage(msg) {
    if (!Array.isArray(msg) || msg.length < 4) return false;
    const channelName = msg[msg.length - 2];
    return typeof channelName === 'string' && /^book-\d+$/.test(channelName);
  }

  extractKrakenBookLevels(msg) {
    const result = {
      bids: [],
      asks: [],
      hasBookPayload: false
    };

    if (!this.isKrakenBookMessage(msg)) return result;

    for (let i = 1; i < msg.length - 2; i++) {
      const part = msg[i];
      if (!part || typeof part !== 'object' || Array.isArray(part)) continue;

      const bidLevels = [];
      const askLevels = [];
      if (Array.isArray(part.bs)) bidLevels.push(...part.bs);
      if (Array.isArray(part.b)) bidLevels.push(...part.b);
      if (Array.isArray(part.as)) askLevels.push(...part.as);
      if (Array.isArray(part.a)) askLevels.push(...part.a);

      if (bidLevels.length > 0 || askLevels.length > 0) {
        result.hasBookPayload = true;
      }
      result.bids.push(...bidLevels);
      result.asks.push(...askLevels);
    }

    return result;
  }

  toKrakenWsPair(symbol) {
    const normalized = this.normalizeKrakenWsPair(symbol);
    if (!normalized || !this.isCanonicalDashboardSymbol(normalized)) return null;

    return ASSET_REGISTRY[normalized]?.krakenWs || null;
  }

  _collectConfiguredSymbols(value, out) {
    if (Array.isArray(value)) {
      for (const item of value) this._collectConfiguredSymbols(item, out);
      return;
    }
    if (typeof value !== 'string') return;
    for (const token of value.split(',')) {
      const trimmed = token.trim();
      if (trimmed) out.push(trimmed);
    }
  }

  resolveWebSocketPairs(config = {}) {
    const symbols = [];
    this._collectConfiguredSymbols(config.wsPairs, symbols);
    this._collectConfiguredSymbols(config.tradingPairs, symbols);
    this._collectConfiguredSymbols(config.symbols, symbols);
    this._collectConfiguredSymbols(config.tradingPair, symbols);

    const pairs = [];
    const seen = new Set();
    for (const symbol of symbols) {
      const pair = this.toKrakenWsPair(symbol);
      if (!pair) {
        throw new Error(`[Kraken] Invalid configured websocket symbol: ${symbol}`);
      }
      if (seen.has(pair)) continue;
      seen.add(pair);
      pairs.push(pair);
    }
    return pairs;
  }

  getWebSocketPairs(overrideSymbols = null) {
    const pairs = overrideSymbols
      ? this.resolveWebSocketPairs({ symbols: overrideSymbols })
      : this.wsPairs;

    if (!Array.isArray(pairs) || pairs.length === 0) {
      throw new Error('[Kraken] WebSocket stream requires config.tradingPair, config.symbols, config.tradingPairs, or explicit subscribe symbol');
    }
    return pairs;
  }

  resolveKrakenDashboardSymbol(symbol) {
    const canonical = normalizeAssetSymbol(symbol);
    const metadata = canonical ? ASSET_REGISTRY[canonical] : null;
    return metadata?.broker === 'kraken' ? canonical : null;
  }

  isCanonicalDashboardSymbol(symbol) {
    const raw = String(symbol || '').trim().toUpperCase();
    return this.resolveKrakenDashboardSymbol(raw) === raw;
  }

  buildPriceCallbackFrame(symbol, price, volume, timestamp) {
    const canonicalSymbol = this.resolveKrakenDashboardSymbol(symbol);
    if (!canonicalSymbol) {
      console.error(`[Kraken] BUILD_PRICE_INVALID_SYMBOL: ${symbol || 'missing'}`);
      return null;
    }

    return {
      type: 'price',
      symbol: canonicalSymbol,
      asset: canonicalSymbol,
      price,
      close: price,
      volume,
      timestamp,
      source: 'kraken',
      data: {
        symbol: canonicalSymbol,
        asset: canonicalSymbol,
        price,
        close: price,
        volume,
        timestamp,
        source: 'kraken'
      }
    };
  }

  buildDepthCallbackFrame(symbol, bids, asks, timestamp = Date.now()) {
    const canonicalSymbol = this.resolveKrakenDashboardSymbol(symbol);
    if (!canonicalSymbol) {
      console.error(`[Kraken] BUILD_DEPTH_INVALID_SYMBOL: ${String(symbol)}`);
      return null;
    }

    const hasDepthSnapshot = (Array.isArray(bids) && bids.length > ConfigLoader.getInternalsFileValue('broker.krakenBook.liveDepthThreshold'))
      || (Array.isArray(asks) && asks.length > ConfigLoader.getInternalsFileValue('broker.krakenBook.liveDepthThreshold'));
    const depthTimestamp = Number(timestamp);
    const now = Number.isFinite(depthTimestamp) ? depthTimestamp : Date.now();
    const previousLiveAt = this.depthLiveSymbolTimestamps.get(canonicalSymbol);
    const stillFresh = Number.isFinite(previousLiveAt) && (now - previousLiveAt) <= this.dataTimeout;
    const isLive = hasDepthSnapshot || stillFresh;
    if (isLive) {
      this.depthLiveSymbolTimestamps.set(canonicalSymbol, now);
    } else {
      this.depthLiveSymbolTimestamps.delete(canonicalSymbol);
    }

    const frame = KrakenDepth.process({
      bids,
      asks,
      timestamp,
      source: 'kraken',
      isLive
    }, {
      symbol: canonicalSymbol,
      timestamp,
      source: 'kraken',
      isLive
    });
    if (!frame) {
      console.warn(`[Kraken] WS_BOOK_INVALID_LEVELS: no usable bid/ask levels for ${canonicalSymbol}`);
    }
    return frame;
  }

  subscribeOrderBookPair(symbol) {
    const pair = this.toKrakenWsPair(symbol);
    if (!pair) {
      throw new Error(`[Kraken] subscribeOrderBookPair requires valid symbol: ${String(symbol)}`);
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    if (this.bookSubscriptions.has(pair)) return true;

    this.ws.send(JSON.stringify({
      event: 'subscribe',
      pair: [pair],
      subscription: { name: 'book', depth: ConfigLoader.getInternalsFileValue('broker.krakenBook.subscriptionDepth') }
    }));
    this.bookSubscriptions.add(pair);
    return true;
  }

  validateOrder(order) {
    const errors = [];
    let symbol = null;
    let quantity = null;

    if (!order.symbol) {
      errors.push('Symbol is required');
    } else {
      symbol = this.normalizeKrakenWsPair(order.symbol);
      if (!symbol || !this.isCanonicalDashboardSymbol(symbol)) {
        errors.push(`Invalid order symbol: ${order.symbol}`);
      }
    }
    if (!order.side || !['buy', 'sell'].includes(order.side)) {
      errors.push('Side must be "buy" or "sell"');
    }
    if (!order.type || !this.capabilities.orderTypes.includes(order.type)) {
      errors.push(`Order type must be one of: ${this.capabilities.orderTypes.join(', ')}`);
    }
    const rawQuantity = Number(order.quantity);
    if (!Number.isFinite(rawQuantity) || rawQuantity <= 0) {
      errors.push('Quantity must be greater than 0');
    }

    if (symbol) {
      // Check if symbol exists
      const krakenSymbol = this.convertToKrakenSymbol(symbol);
      const pair = this.assetPairs.get(krakenSymbol);
      if (!pair) {
        errors.push(`Symbol ${symbol} not found in Kraken asset pairs`);
      } else {
        const lotDecimals = Number(pair.lot_decimals);
        if (!Number.isInteger(lotDecimals) || lotDecimals < 0) {
          errors.push(`Kraken lot_decimals missing for ${symbol}`);
        } else if (Number.isFinite(rawQuantity) && rawQuantity > 0) {
          const precisionFactor = 10 ** lotDecimals;
          quantity = Math.floor(rawQuantity * precisionFactor) / precisionFactor;
          if (!Number.isFinite(quantity) || quantity <= 0) {
            errors.push(`Order quantity ${rawQuantity} rounds below precision for ${symbol}`);
          }
        }

        // Check minimum order size
        const minOrder = parseFloat(pair.ordermin || 0);
        if (quantity !== null && quantity < minOrder) {
          errors.push(`Order quantity ${quantity} below minimum ${minOrder}`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      symbol,
      quantity
    };
  }

  async placeOrder(order) {
    let submittedToQueue = false;
    try {
      // Validate and construct the request before handing it to the queue.
      const validation = this.validateOrder(order);
      if (!validation.valid) {
        throw new Error(`Order validation failed: ${validation.errors.join(', ')}`);
      }

      const symbol = validation.symbol;
      const quantity = validation.quantity;
      const krakenSymbol = this.convertToKrakenSymbol(symbol);

      const orderData = {
        pair: krakenSymbol,
        type: order.side,
        ordertype: order.type,
        volume: quantity.toString()
      };
      if (order.clientOrderId) orderData.cl_ord_id = order.clientOrderId;

      if (order.type === 'limit' && order.price) {
        orderData.price = order.price.toString();
      }

      submittedToQueue = true;
      const response = await this.makePrivateRequest('/0/private/AddOrder', orderData, { signal: order.signal });

      if (response.error && response.error.length > 0) {
        return { success: false, reason: response.error.join(', '), clientOrderId: order.clientOrderId || null,
          brokerRequestAttempted: true, unknownBrokerReceipt: false };
      }

      return {
        orderId: response.result.txid[0],
        clientOrderId: order.clientOrderId || null,
        status: 'pending',
        symbol,
        side: order.side,
        type: order.type,
        quantity,
        price: order.price
      };
    } catch (error) {
      if (submittedToQueue) recordKrakenAuthFailureIfRelevant(error, 'rest-place-order');
      const failure = new Error(submittedToQueue ? `Failed to place order: ${error.message}` : error.message);
      failure.brokerRequestAttempted = submittedToQueue && error.brokerRequestAttempted !== false;
      failure.unknownBrokerReceipt = failure.brokerRequestAttempted;
      if (error.code !== undefined) failure.code = error.code;
      const httpStatus = error.response?.status;
      if (httpStatus !== undefined) failure.brokerHttpStatus = httpStatus;
      throw failure;
    }
  }

  // Execute trade method called by bot - translates bot format to Kraken format
  async executeTrade(params) {
    const { direction, positionSize, confidence, marketData } = params;

    const rawSymbol = marketData?.symbol;
    if (!rawSymbol) {
      throw new Error('Kraken executeTrade requires marketData.symbol; refusing to default execution symbol');
    }

    const symbol = this.normalizeKrakenWsPair(rawSymbol);
    if (!symbol || !this.isCanonicalDashboardSymbol(symbol)) {
      throw new Error(`Kraken executeTrade received invalid marketData.symbol: ${rawSymbol}`);
    }

    // Convert direction to Kraken side (buy/sell)
    const side = String(direction || '').toLowerCase();
    if (!['buy', 'sell'].includes(side)) {
      throw new Error(`Kraken executeTrade invalid direction: ${direction}`);
    }

    // Use market orders for live trading
    const orderType = 'market';

    // Calculate quantity from the explicit decision price. Do not size a live
    // order from cached adapter state; stale cache can mis-size execution.
    const marketPrice = Number(marketData?.price?.price ?? marketData?.price);
    if (!Number.isFinite(marketPrice) || marketPrice <= 0) {
      throw new Error(`Kraken executeTrade requires positive marketData.price for ${symbol}`);
    }

    const numericPositionSize = Number(positionSize);
    if (!Number.isFinite(numericPositionSize) || numericPositionSize <= 0) {
      throw new Error(`Invalid position size for ${symbol}: ${positionSize}`);
    }

    const quantity = numericPositionSize / marketPrice; // Convert position size to coin quantity

    // Validate quantity
    if (isNaN(quantity) || quantity <= 0) {
      throw new Error(`Invalid quantity calculated: ${quantity} for position size ${numericPositionSize} at price ${marketPrice}`);
    }

    console.log(`[Kraken] EXECUTING LIVE ${side.toUpperCase()} ORDER: ${quantity.toFixed(8)} ${symbol.split('-')[0]} at market price`);

    // Place the order
    const order = {
      symbol,
      side,
      type: orderType,
      quantity
    };

    const result = await this.placeOrder(order);

    console.log(`[Kraken] LIVE ORDER PLACED: ${result.orderId} - ${side} ${quantity.toFixed(8)} ${symbol.split('-')[0]}`);

    return result;
  }

  async getMarketData(symbol) {
    const krakenSymbol = this.convertToKrakenSymbol(symbol);

    try {
      const response = await axios.get(`${this.baseUrl}/0/public/Ticker?pair=${krakenSymbol}`);

      if (response.data.error && response.data.error.length > 0) {
        throw new Error(`Market data error: ${response.data.error.join(', ')}`);
      }

      const ticker = response.data.result[krakenSymbol];
      if (!ticker) {
        throw new Error(`No market data found for ${symbol}`);
      }

      // FIX: Validate Kraken message data before returning
      const price = parseFloat(ticker.c[0]);
      const bid = parseFloat(ticker.b[0]);
      const ask = parseFloat(ticker.a[0]);
      const volume = parseFloat(ticker.v[1]);

      if (isNaN(price) || price <= 0 ||
          isNaN(bid) || bid <= 0 ||
          isNaN(ask) || ask <= 0 ||
          isNaN(volume) || volume < 0) {
        throw new Error(`Invalid market data received from Kraken: price=${price}, bid=${bid}, ask=${ask}, volume=${volume}`);
      }

      // FIX: Extract 24h high/low/open for accurate market context
      const high24h = parseFloat(ticker.h?.[1] || ticker.h?.[0] || 0);
      const low24h = parseFloat(ticker.l?.[1] || ticker.l?.[0] || 0);
      const open24h = parseFloat(ticker.o || 0);

      return {
        symbol,
        price, // Last trade price
        bid,   // Bid price
        ask,   // Ask price
        volume, // 24h volume
        high24h,  // 24h high
        low24h,   // 24h low
        open24h,  // 24h open (today's open)
        timestamp: Date.now()
      };
    } catch (error) {
      throw new Error(`Failed to get market data: ${error.message}`);
    }
  }

  supportsSymbol(symbol) {
    try {
      const krakenSymbol = this.convertToKrakenSymbol(symbol);
      return this.assetPairs.has(krakenSymbol);
    } catch {
      return false;
    }
  }

  isCryptoSymbol(symbol) {
    return this.capabilities.crypto; // All Kraken symbols are crypto
  }

  // Add WebSocket streaming for real-time price data
  async connectWebSocketStream(symbolOrCallback, maybeCallback) {
    const explicitSymbols = typeof symbolOrCallback === 'string'
      ? [symbolOrCallback]
      : Array.isArray(symbolOrCallback)
        ? symbolOrCallback
        : null;
    const onPriceUpdate = typeof symbolOrCallback === 'function'
      ? symbolOrCallback
      : typeof maybeCallback === 'function'
        ? maybeCallback
        : null;

    try {
      // Public WebSocket for market data (no auth needed for public feeds)
      this.ws = new WebSocket(ConfigLoader.getInternalsFileValue('broker.krakenTransport.publicWsUrl'));

      this.ws.on('open', () => {
        console.log('[Kraken] WebSocket connected');
        let wsPairs;
        try {
          wsPairs = this.getWebSocketPairs(explicitSymbols);
        } catch (error) {
          console.error(`[Kraken] WebSocket subscription refused: ${error.message}`);
          this.connected = false;
          try {
            this.ws.close();
          } catch (closeError) {
            console.error(`[Kraken] WebSocket close after subscription refusal failed: ${closeError.message}`);
          }
          return;
        }

        // FIX 2026-02-04: Set connected flag so onclose handler will auto-reconnect
        // THIS WAS THE BUG: connectWebSocketStream() never set this.connected = true
        // So when WebSocket closed, reconnect logic was skipped (if this.connected check failed)
        this.connected = true;

        // CHANGE 2026-01-16: Reset reconnect counter on successful connection
        // Without this, counter accumulates across disconnects and eventually hits max
        if (this.reconnectAttempts > 0) {
          console.log(`[Kraken] Reconnect successful after ${this.reconnectAttempts} attempts - resetting counter`);
          this.reconnectAttempts = 0;
        }

        // V2 ARCHITECTURE FIX: Single source subscribes to ALL data types
        // Subscribe to both ticker AND OHLC data
        const tickerSub = {
          event: 'subscribe',
          pair: wsPairs,
          subscription: {
            name: 'ticker'
          }
        };

        // CHANGE 2026-01-29: Subscribe to multiple OHLC timeframes for dashboard
        // Kraken intervals: 1=1m, 5=5m, 15=15m, 30=30m, 60=1h, 240=4h, 1440=1d
        const ohlcIntervals = structuredClone(ConfigLoader.getInternalsFileValue('broker.krakenBook.ohlcIntervals'));

        const bookSub = {
          event: 'subscribe',
          pair: wsPairs,
          subscription: { name: 'book', depth: ConfigLoader.getInternalsFileValue('broker.krakenBook.subscriptionDepth') }
        };

        const subscriptionWs = this.ws;
        this.subscriptionImmediate = setImmediate(() => {
          this.subscriptionImmediate = null;
          if (this.ws !== subscriptionWs) {
            console.error('[Kraken] WS open handler skipped stale subscription socket');
            return;
          }
          if (!subscriptionWs || subscriptionWs.readyState !== WebSocket.OPEN) {
            console.error(`[Kraken] WS open handler deferred subscriptions because readyState=${subscriptionWs?.readyState}`);
            return;
          }

          try {
            subscriptionWs.send(JSON.stringify(tickerSub));
            for (const interval of ohlcIntervals) {
              const ohlcSub = {
                event: 'subscribe',
                pair: wsPairs,
                subscription: {
                  name: 'ohlc',
                  interval: interval
                }
              };
              subscriptionWs.send(JSON.stringify(ohlcSub));
            }
            // Subscribe to order book for depth/whale wall detection
            subscriptionWs.send(JSON.stringify(bookSub));
            this.bookSubscriptions.clear();
            this.depthLiveSymbolTimestamps.clear();
            for (const pair of wsPairs) this.bookSubscriptions.add(pair);
            console.log(`[Kraken] Multi-timeframe subscribed to ticker + OHLC (1m, 5m, 15m, 30m, 1h, 4h, 1d) + book (depth 25) for ${wsPairs.join(',')}`);
          } catch (sendError) {
            console.error(`[Kraken] WebSocket subscription send failed: ${sendError.message}`);
          }
        });

        // CHANGE 2026-01-21: Start heartbeat ping interval to keep connection alive
        // Kraken closes idle connections - this prevents that
        if (this.pingInterval) clearInterval(this.pingInterval);
        this.pingInterval = setInterval(() => {
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.ping();
          }
        }, ConfigLoader.getInternalsFileValue('broker.krakenTransport.heartbeatPingMs')); // Ping every 30 seconds
        console.log('[Kraken] Heartbeat started (30s ping interval)');

        // CHANGE 2026-01-23: Data watchdog - force reconnect if no data even if socket "open"
        // This catches silent failures where TCP stays alive but Kraken stops sending
        if (this.dataWatchdogInterval) clearInterval(this.dataWatchdogInterval);
        this.lastDataReceived = Date.now(); // Reset on fresh connection
        this.dataWatchdogInterval = setInterval(() => {
          const timeSinceData = Date.now() - this.lastDataReceived;
          if (timeSinceData > this.dataTimeout) {
            console.error(`[Kraken] DATA WATCHDOG: No data for ${Math.round(timeSinceData/1000)}s - forcing reconnect`);
            // Force close to trigger reconnect logic
            if (this.ws) {
              this.ws.terminate(); // Hard close, don't wait for graceful
            }
          }
        }, ConfigLoader.getInternalsFileValue('broker.krakenTransport.dataWatchdogPollMs')); // Check every 30 seconds
        console.log('[Kraken] Data watchdog started (60s timeout)');
      });

      // CHANGE 2026-01-21: Respond to server pings to prevent timeout
      this.ws.on('ping', () => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.ws.pong();
        }
      });

      // CHANGE 2026-01-21: Track pong responses for connection health
      this.ws.on('pong', () => {
        this.lastPong = Date.now();
      });

      this.ws.on('message', (data) => {
        try {
          const msg = JSON.parse(data);

          // Kraken sends various message types, filter for ticker updates
          if (Array.isArray(msg) && msg[2] === 'ticker') {
            const tickerData = msg[1];

            // CHANGE 2026-01-23: Update data watchdog timestamp
            this.lastDataReceived = Date.now();

            // FIX #2: Validate price message shape and value
            const price = parseFloat(tickerData?.c?.[0]);
            if (isNaN(price) || price <= 0) {
              console.log('[Kraken] WS_PRICE_INVALID: Ignoring malformed Kraken message');
              return;
            }

            const symbol = this.normalizeKrakenWsPair(msg[3]);
            if (!symbol) {
              console.error(`[Kraken] WS_PRICE_UNATTRIBUTED: missing/unmapped ticker pair (${msg[3] || 'missing'})`);
              return;
            }
            if (!this.isCanonicalDashboardSymbol(symbol)) {
              console.error(`[Kraken] WS_PRICE_INVALID_SYMBOL: ${symbol}`);
              return;
            }

            const timestamp = Date.now();
            const volume = parseFloat(tickerData?.v?.[1]) || 0;

            // Store latest price for fallback access
            this.currentPrices.set(symbol, {
              price: price,
              timestamp,
              volume, // 24h volume
              source: 'kraken'
            });

            // Call the callback with price update
            if (onPriceUpdate) {
              const frame = this.buildPriceCallbackFrame(symbol, price, volume, timestamp);
              if (!frame) return;
              onPriceUpdate(frame);
            }
          }

          // V2 ARCHITECTURE: Handle OHLC data for ALL timeframes
          // CHANGE 2026-01-29: Support multi-timeframe (ohlc-1, ohlc-5, ohlc-15, ohlc-30, ohlc-60, ohlc-1440)
          if (Array.isArray(msg) && typeof msg[2] === 'string' && msg[2].startsWith('ohlc-')) {
            // CHANGE 2026-01-23: Update data watchdog timestamp
            this.lastDataReceived = Date.now();

            // OHLC data format: [channelID, ohlcArray, channelName, pair]
            const ohlcData = [...msg[1]];
            const channelName = msg[2];  // e.g., 'ohlc-1', 'ohlc-5', 'ohlc-15'
            const pair = msg[3];
            const symbol = this.normalizeKrakenWsPair(pair);
            if (!symbol) {
              console.error(`[Kraken] WS_OHLC_UNATTRIBUTED: missing/unmapped OHLC pair (${pair || 'missing'})`);
              return;
            }
            if (!this.isCanonicalDashboardSymbol(symbol)) {
              console.error(`[Kraken] WS_OHLC_INVALID_SYMBOL: ${symbol}`);
              return;
            }

            // Extract interval from channel name (ohlc-1 → 1, ohlc-60 → 60)
            const interval = parseInt(channelName.split('-')[1], 10);
            // Kraken v1 field 0 is last-update time; canonical candles use interval start.
            // Derive it here so stream consumers share the REST/Alpaca start-time contract.
            ohlcData[0] = String(Number(ohlcData[1]) - interval * 60);

            // Map Kraken intervals to readable timeframes
            const intervalToTimeframe = {
              1: '1m', 5: '5m', 15: '15m', 30: '30m',
              60: '1h', 240: '4h', 1440: '1d'
            };
            const timeframe = intervalToTimeframe[interval] || `${interval}m`;

            // Emit canonical OHLC for KrakenIBrokerAdapter with timeframe info
            if (onPriceUpdate) {
              onPriceUpdate({
                type: 'ohlc',
                data: ohlcData,
                priceTimestamp: msg[1][0],
                pair: pair,
                symbol,
                timeframe: timeframe,
                interval: interval,
                timestamp: Date.now()
              });
            }
          }

          // Handle order book data for depth/whale wall detection
          if (this.isKrakenBookMessage(msg)) {
            const bookLevels = this.extractKrakenBookLevels(msg);
            if (!bookLevels.hasBookPayload) return;
            const bids = bookLevels.bids;
            const asks = bookLevels.asks;
            const pair = this.extractKrakenBookPair(msg);
            const symbol = this.normalizeKrakenWsPair(pair);
            if (!symbol) {
              console.error(`[Kraken] WS_BOOK_UNATTRIBUTED: missing/unmapped book pair (${String(pair)})`);
              return;
            }
            if (!this.isCanonicalDashboardSymbol(symbol)) {
              console.error(`[Kraken] WS_BOOK_INVALID_SYMBOL: ${symbol}`);
              return;
            }
            if (bids.length > 0 || asks.length > 0) {
              const timestamp = Date.now();
              const depthFrame = this.buildDepthCallbackFrame(symbol, bids, asks, timestamp);
              if (!depthFrame) return;

              // Store latest book frame per symbol for direct inspection.
              this.lastBookSnapshots.set(symbol, depthFrame);
              this.lastBookSnapshot = depthFrame;

              if (onPriceUpdate) {
                onPriceUpdate(depthFrame);
              }
              if (this.onBookUpdate) {
                this.onBookUpdate(depthFrame);
              }
            }
          }
        } catch (err) {
          console.warn(`[Kraken] WS_MESSAGE_PARSE_FAILED: ${err.message}`);
        }
      });

      this.ws.on('error', (error) => {
        console.error('[Kraken] WebSocket error:', error.message);
      });

      this.ws.on('close', () => {
        console.log('[Kraken] WebSocket disconnected');
        this.depthLiveSymbolTimestamps.clear();
        this.bookSubscriptions.clear();

        // CHANGE 2026-01-21: Clear heartbeat interval on disconnect
        if (this.pingInterval) {
          clearInterval(this.pingInterval);
          this.pingInterval = null;
        }

        // CHANGE 2026-01-23: Clear data watchdog on disconnect
        if (this.dataWatchdogInterval) {
          clearInterval(this.dataWatchdogInterval);
          this.dataWatchdogInterval = null;
        }

        // CHANGE 2026-01-21: Never give up on reconnects - keep trying forever
        // This is critical for stability - a trading bot must stay connected
        if (this.reconnectTimeout) {
          clearTimeout(this.reconnectTimeout);
        }

        // Only reconnect if we were intentionally connected (not manually disconnected)
        if (this.connected) {
          this.reconnectAttempts++;

          // Exponential backoff: 5s, 10s, 20s, 40s... capped at 5 minutes
          const baseDelay = ConfigLoader.getInternalsFileValue('broker.krakenTransport.reconnectBaseDelayMs');
          const maxDelay = ConfigLoader.getInternalsFileValue('broker.krakenTransport.reconnectMaxDelayMs'); // 5 minutes max
          const delay = Math.min(baseDelay * Math.pow(ConfigLoader.getInternalsFileValue('broker.krakenTransport.reconnectMultiplier'), this.reconnectAttempts - 1), maxDelay);

          // Log warning at certain thresholds but NEVER stop trying
          if (this.reconnectAttempts === ConfigLoader.getInternalsFileValue('broker.krakenTransport.reconnectWarningAttempt')) {
            console.warn('[Kraken] WS_RECONNECT: 10 attempts failed - will keep trying (check network?)');
          } else if (this.reconnectAttempts === ConfigLoader.getInternalsFileValue('broker.krakenTransport.reconnectErrorAttempt')) {
            console.error('[Kraken] WS_RECONNECT: 50 attempts failed - serious connectivity issue');
          }

          console.log(`[Kraken] WS_RECONNECT delay=${Math.round(delay/1000)}s attempt=${this.reconnectAttempts}`);

          this.reconnectTimeout = setTimeout(() => {
            // Cleanup old websocket
            if (this.ws) {
              this.ws.removeAllListeners();
              try { this.ws.close(); } catch(e) {}
              try { this.ws.terminate(); } catch(e) {}
              this.ws = null;
            }
            this.reconnectTimeout = null;
            this.connectWebSocketStream(onPriceUpdate);
          }, delay);
        }
      });

      return true;
    } catch (error) {
      recordKrakenAuthFailureIfRelevant(error, 'ws-auth-connect');
      console.error('[Kraken] Failed to connect Kraken WebSocket:', error.message);
      return false;
    }
  }

  /**
   * Get current price for an asset (used for fallback when WebSocket unavailable)
   */
  getCurrentPrice(asset = 'BTC-USD') {
    const priceData = this.currentPrices.get(asset);
    if (!priceData) {
      return null;
    }

    // Check if price is fresh (within last 60 seconds)
    const age = Date.now() - priceData.timestamp;
    if (age > 60000) {
      return null;
    }

    return priceData;
  }

  async disconnect() {
    this.connected = false;
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    if (this.subscriptionImmediate) {
      clearImmediate(this.subscriptionImmediate);
      this.subscriptionImmediate = null;
    }
    // CHANGE 2026-01-21: Clear heartbeat interval on disconnect
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    // CHANGE 2026-01-23: Clear data watchdog on disconnect
    if (this.dataWatchdogInterval) {
      clearInterval(this.dataWatchdogInterval);
      this.dataWatchdogInterval = null;
    }
    while (this.pendingPrivateRequests.size > 0) {
      await Promise.allSettled(Array.from(this.pendingPrivateRequests));
    }
    if (this.processQueueInterval) {
      clearInterval(this.processQueueInterval);
      this.processQueueInterval = null;
    }
    if (this.queueBackoffTimeout) {
      clearTimeout(this.queueBackoffTimeout);
      this.queueBackoffTimeout = null;
    }
    this.queueProcessing = false;
    this.depthLiveSymbolTimestamps.clear();
    this.bookSubscriptions.clear();
    const socket = this.ws;
    if (socket) {
      if (socket.readyState === WebSocket.CLOSED) {
        if (this.ws === socket) this.ws = null;
      } else {
        const closeResult = await new Promise((resolve) => {
          let settled = false;
          const finish = (result) => {
            if (settled) return;
            settled = true;
            if (this.ws === socket) this.ws = null;
            resolve(result);
          };
          socket.once('close', () => finish({ success: true }));
          try {
            socket.close();
          } catch (error) {
            finish({ success: false, code: 'KRAKEN_WS_CLOSE_FAILED', reason: error.message });
          }
        });
        if (closeResult.success === false) return closeResult;
      }
    }
    console.log('[Kraken] adapter disconnected');
    return { success: true };
  }
}

module.exports = KrakenAdapterSimple;
module.exports.isKrakenAuthFailure = isKrakenAuthFailure;
module.exports.krakenAuthFailureText = krakenAuthFailureText;
