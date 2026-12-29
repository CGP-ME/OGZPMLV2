const ConfigLoader = require('../foundation/ConfigLoader');
/**
 * ============================================================================
 * KrakenIBrokerAdapter - Kraken IBroker Implementation
 * ============================================================================
 *
 * Wraps the existing kraken_adapter_simple to conform to IBrokerAdapter interface
 * This allows Kraken to be used via the broker abstraction layer
 *
 * EMPIRE V2 IMPLEMENTATION
 *
 * @author OGZPrime Team
 * @version 1.0.0
 * ============================================================================
 */

const IBrokerAdapter = require('./IBrokerAdapter');
const KrakenAdapterSimple = require('../kraken_adapter_simple');
const WebSocket = require('ws');
const { ASSET_REGISTRY, normalizeAssetSymbol } = require('../core/AssetRegistry');
const { normalizeVolume } = require('../foundation/ohlc-normalize');

class KrakenIBrokerAdapter extends IBrokerAdapter {
  constructor(options = {}) {
    super();
    this.executionEvidenceVersion = 1;
    this.kraken = new KrakenAdapterSimple(options);
    this.connected = false;
    this.subscriptions = new Map();
    this.accountId = null;
    this.accountIdSource = null;
  }

  // =========================================================================
  // CONNECTION MANAGEMENT
  // =========================================================================

  async connect() {
    try {
      await this.kraken.connect();
      this.connected = true;
      console.log('[KrakenIBroker] Connected to Kraken');

      // V2 ARCHITECTURE: Emit ready event for subscribers
      this.emit('connected', { broker: 'kraken', ready: true });

      return true;
    } catch (error) {
      console.error('[KrakenIBroker] Connection failed:', error.message);
      this.connected = false;
      return false;
    }
  }

  async disconnect() {
    // V2 ARCHITECTURE: Single WebSocket managed by kraken_adapter_simple
    const result = await this.kraken.disconnect();
    this.connected = false;
    console.log('[KrakenIBroker] Disconnected from Kraken');
    return result;
  }

  isConnected() {
    return this.connected;
  }

  /**
   * Phase 8 health protocol — supervisor-compatible shape.
   *   { status, timestamp, details, lastSuccessAt, failureReason }
   *
   * Delegates to underlying kraken_adapter_simple state. The simple adapter
   * already tracks ws.readyState, reconnectAttempts, and the heartbeat /
   * data watchdog (since 2026-01-21). Health here is a derivation of those
   * known fields into the standardized supervisor protocol.
   *
   * Spec: ogz-meta/specs/resilience-and-supervision.md (Layer 1.5)
   */
  getHealth() {
    const now = Date.now();
    const inner = this.kraken;
    const wsOpen = inner && inner.ws && inner.ws.readyState === 1; /* WebSocket.OPEN */
    const reconnectAttempts = (inner && inner.reconnectAttempts) || 0;
    const lastDataAt = (inner && inner.lastDataAt) || 0;
    const dataTimeout = (inner && inner.dataTimeout) || 60000;

    let status;
    let failureReason = null;
    if (!this.connected) {
      status = 'UNHEALTHY';
      failureReason = 'connect() not yet succeeded';
    } else if (!wsOpen) {
      status = 'UNHEALTHY';
      failureReason = `WS not OPEN (reconnectAttempts=${reconnectAttempts})`;
    } else if (lastDataAt > 0 && (now - lastDataAt) > dataTimeout) {
      status = 'DEGRADED';
      failureReason = `no data for ${now - lastDataAt}ms (timeout ${dataTimeout}ms)`;
    } else if (reconnectAttempts > 0) {
      status = 'DEGRADED';
      failureReason = `recent reconnect (attempts=${reconnectAttempts})`;
    } else {
      status = 'HEALTHY';
    }

    return {
      status,
      timestamp: now,
      details: {
        broker: 'kraken',
        wsReadyState: (inner && inner.ws) ? inner.ws.readyState : -1,
        connected: this.connected,
        reconnectAttempts,
        lastDataAt,
        msSinceData: lastDataAt ? (now - lastDataAt) : null,
        subscriptionCount: this.subscriptions.size,
      },
      lastSuccessAt: lastDataAt || (this.connected ? now : 0),
      failureReason,
    };
  }

  // =========================================================================
  // BROKER IDENTIFICATION
  // =========================================================================

  getAssetType() {
    return 'crypto';
  }

  getBrokerName() {
    return 'kraken';
  }

  // =========================================================================
  // ACCOUNT INFO
  // =========================================================================

  async getBalance(options = {}) {
    this.accountId = null;
    this.accountIdSource = null;
    const accountInfo = await this.kraken.makePrivateRequest('/0/private/GetApiKeyInfo', {}, options);
    const iban = accountInfo && accountInfo.result ? accountInfo.result.iban : null;
    if (typeof iban === 'string' && iban.trim()) {
      this.accountId = iban;
      this.accountIdSource = 'broker:iban';
    }
    return await this.kraken.getBalance(options);
  }

  getAccountIdentity() {
    if (!this.accountId) {
      return null;
    }
    return {
      brokerId: 'kraken',
      accountId: this.accountId,
      accountIdSource: this.accountIdSource
    };
  }

  async getPositions(options = {}) {
    if (typeof this.kraken.getPositions === 'function') {
      return await this.kraken.getPositions(options);
    }
    if (typeof this.kraken.getOpenPositions === 'function') {
      return await this.kraken.getOpenPositions(options);
    }
    throw new Error('[KrakenIBroker] Underlying adapter does not expose spot positions');
  }

  async getOpenPositions(options = {}) {
    return await this.getPositions(options);
  }

  async getOpenOrders(_symbol = null, options = {}) {
    return await this.kraken.getOpenOrders(options);
  }

  // =========================================================================
  // ORDER MANAGEMENT
  // =========================================================================

  async placeBuyOrder(symbol, amount, price = null, options = {}) {
    const order = {
      symbol: symbol,
      side: 'buy',
      type: price ? 'limit' : 'market',
      quantity: amount,
      price: price,
      ...options
    };

    const result = await this.kraken.placeOrder(order);
    return {
      orderId: result.orderId || result.txid?.[0],
      status: result.status || 'pending',
      ...result
    };
  }

  async placeSellOrder(symbol, amount, price = null, options = {}) {
    const order = {
      symbol: symbol,
      side: 'sell',
      type: price ? 'limit' : 'market',
      quantity: amount,
      price: price,
      ...options
    };

    const result = await this.kraken.placeOrder(order);
    return {
      orderId: result.orderId || result.txid?.[0],
      status: result.status || 'pending',
      ...result
    };
  }

  // =========================================================================
  // EMPIRE V2 EXECUTION CONTRACT (CRITICAL FOR TRAI/RECONCILER)
  // =========================================================================

  async executeTrade(params) {
    const {
      direction,
      positionSize,
      confidence,
      marketData,
      decisionId,
      meta = {}
    } = params;

    const rawSymbol = marketData?.symbol;
    if (!rawSymbol) {
      throw new Error('[KrakenIBroker] executeTrade requires marketData.symbol; refusing to default execution symbol');
    }

    const symbol = this.kraken.normalizeKrakenWsPair(rawSymbol);
    if (!symbol || !this.kraken.isCanonicalDashboardSymbol(symbol)) {
      throw new Error(`[KrakenIBroker] executeTrade received invalid marketData.symbol: ${rawSymbol}`);
    }

    const side = String(direction || '').toLowerCase();
    if (!['buy', 'sell'].includes(side)) {
      throw new Error(`[KrakenIBroker] executeTrade invalid direction: ${direction}`);
    }

    const result = await this.kraken.executeTrade({
      direction: side,
      positionSize,
      confidence,
      marketData: {
        ...marketData,
        symbol
      }
    });

    // Return V2-compatible execution result with full metadata
    return {
      orderId: result.orderId || result.txid?.[0],
      status: 'submitted',
      decisionId: decisionId,      // CRITICAL: For TRAI attribution
      broker: 'kraken',
      symbol,
      side,
      requestedQty: result.quantity ?? null,
      requestedSizeUsd: positionSize,
      confidence: confidence,
      timestamp: Date.now(),
      meta,
      raw: result
    };
  }

  // Expose underlying adapter methods for compatibility
  async placeOrder(order) {
    return await this.kraken.placeOrder(order);
  }

  async connectWebSocketStream(callback) {
    return await this.kraken.connectWebSocketStream(callback);
  }

  async cancelOrder(orderId, options = {}) {
    return await this.kraken.cancelOrder(orderId, options);
  }

  async modifyOrder(orderId, modifications) {
    // kraken_adapter_simple doesn't have modifyOrder, would need to add
    throw new Error('[KrakenIBroker] modifyOrder not implemented in kraken_adapter_simple');
  }

  async getOrderStatus(orderId, options = {}) {
    return this.kraken.getOrderStatus(orderId, options);
  }

  // =========================================================================
  // MARKET DATA
  // =========================================================================

  async getTicker(symbol) {
    const canonicalSymbol = normalizeAssetSymbol(symbol);
    const cfg = canonicalSymbol ? ASSET_REGISTRY[canonicalSymbol] : null;
    if (!cfg || cfg.broker !== 'kraken') {
      throw new Error(`[KrakenIBroker] getTicker received invalid Kraken symbol: ${symbol}`);
    }

    const marketData = await this.kraken.getMarketData(canonicalSymbol);
    return {
      symbol: canonicalSymbol,
      bid: marketData.bid,
      ask: marketData.ask,
      last: marketData.last || marketData.price,
      volume: marketData.volume,
      timestamp: Date.now()
    };
  }

  async getCandles(symbol, timeframe = ConfigLoader.getInternalsFileValue('broker.krakenWrapperHistorical.timeframeDefault'), limit = ConfigLoader.getInternalsFileValue('broker.krakenWrapperHistorical.limitDefault'), range = null, options = {}) {
    // CHANGE 2026-01-30: Implement proper historical candle fetching via REST API
    const krakenPair = this.toKrakenRestPair(symbol);

    // Convert timeframe to Kraken interval (minutes)
    const timeframeToInterval = {
      '1m': 1, '5m': 5, '15m': 15, '30m': 30,
      '1h': 60, '4h': 240, '1d': 1440
    };
    const interval = timeframeToInterval[timeframe] || ConfigLoader.getInternalsFileValue('broker.krakenWrapperHistorical.intervalFallback');

    console.log(`[KrakenIBroker] Fetching ${limit} historical candles for ${symbol} @ ${timeframe}`);
    return await this.kraken.getHistoricalOHLC(krakenPair, interval, limit, range, options);
  }

  async getOrderBook(symbol, depth = 20) {
    // kraken_adapter_simple doesn't have getOrderBook
    throw new Error('[KrakenIBroker] getOrderBook not implemented in kraken_adapter_simple');
  }

  // =========================================================================
  // REAL-TIME SUBSCRIPTIONS
  // =========================================================================

  subscribeToTicker(symbol, callback) {
    const canonicalSymbol = normalizeAssetSymbol(symbol);
    if (!canonicalSymbol || !ASSET_REGISTRY[canonicalSymbol] || ASSET_REGISTRY[canonicalSymbol].broker !== 'kraken') {
      throw new Error(`[KrakenIBroker] subscribeToTicker received invalid Kraken symbol: ${symbol}`);
    }

    // Use the existing connectWebSocketStream for price updates
    this.kraken.connectWebSocketStream((data) => {
      const dataSymbol = normalizeAssetSymbol(data?.symbol || data?.asset);
      if (dataSymbol === canonicalSymbol) {
        callback({
          symbol: canonicalSymbol,
          bid: data.bid,
          ask: data.ask,
          last: data.price,
          volume: data.volume,
          timestamp: data.timestamp || Date.now()
        });
      }
    });
  }

  subscribeToCandles(symbol, timeframe, callback) {
    // V2 ARCHITECTURE: Use single WebSocket from kraken_adapter_simple
    console.log('[KrakenIBroker] V2 SINGLE SOURCE: Subscribing via kraken_adapter_simple');

    // Connect to kraken_adapter_simple WebSocket if not connected
    if (!this.kraken.ws || this.kraken.ws.readyState !== WebSocket.OPEN) {
      this.kraken.connectWebSocketStream((data) => {
        if (data.type === 'price') {
          this.emit('ticker', data);
          return;
        }

        if (data.type === 'depth_update') {
          this.emit('depth_update', data);
          return;
        }

        // Handle both price and OHLC data from the single source
        if (data.type === 'ohlc') {
          // ohlcData format: [time, etime, open, high, low, close, vwap, volume, count]
          const ohlcData = data.data;
          const pair = data.pair;
          // CHANGE 2026-01-29: Extract timeframe from multi-timeframe subscription
          const timeframe = data.timeframe || '1m';
          const canonicalSymbol = this.fromBrokerSymbol(pair);
          this._visOhlcEmitSeen ??= new Set();
          const visKey = `${canonicalSymbol}:${timeframe}`;
          if (!this._visOhlcEmitSeen.has(visKey)) {
            this._visOhlcEmitSeen.add(visKey);
            console.log(`[VIS][OHLC][KrakenIBroker] pair=${pair} symbol=${canonicalSymbol} timeframe=${timeframe} close=${ohlcData && ohlcData[5]}`);
          }

          // V2 ARCHITECTURE: Emit raw event for subscribers (like run-empire-v2).
          // Keep the canonical symbol attached; run-empire-v2/CandleProcessor
          // need it to avoid routing Kraken candles into a stale stock context.
          this.emit('ohlc', {
            candleClosed: false,
            data: ohlcData,
            priceTimestamp: data.priceTimestamp,
            sourceEventTime: data.priceTimestamp,
            sourceEventKind: 'kraken_candle_update',
            timeframe: timeframe,
            symbol: canonicalSymbol,
            pair,
          });

          // Also process for callback if provided
          if (callback && ohlcData) {
            const [time, etime, open, high, low, close, vwap, volume, count] = ohlcData;

            const ohlcPacket = {
              symbol: canonicalSymbol,
              o: parseFloat(open),
              h: parseFloat(high),
              l: parseFloat(low),
              c: parseFloat(close),
              v: normalizeVolume(volume),
              t: parseInt(time) * 1000, // Convert to milliseconds
              etime: parseInt(etime) * 1000,
              count: parseInt(count)
            };

            callback(ohlcPacket);
          }
        }
      });
    }

    // Store subscription for later cleanup
    const key = `${symbol}-${timeframe}`;
    this.subscriptions.set(key, callback);

    console.log(`[KrakenIBroker] Subscribed to ${symbol} ${timeframe} via single source`);
  }

  subscribeToOrderBook(symbol, callback) {
    const canonicalSymbol = this.kraken.normalizeKrakenWsPair(symbol);
    if (!canonicalSymbol) {
      throw new Error('[KrakenIBroker] subscribeToOrderBook requires a symbol');
    }

    const handler = (data) => {
      const dataSymbol = this.kraken.normalizeKrakenWsPair(data?.symbol || data?.asset || data?.pair);
      if (dataSymbol !== canonicalSymbol) return;
      if (typeof callback === 'function') callback({ ...data, symbol: dataSymbol });
    };

    this.on('depth_update', handler);
    this.subscriptions.set(`orderbook-${canonicalSymbol}`, {
      event: 'depth_update',
      handler
    });

    if (!this.kraken.ws || this.kraken.ws.readyState !== WebSocket.OPEN) {
      this.kraken.connectWebSocketStream(canonicalSymbol, (data) => {
        if (data.type === 'price') {
          this.emit('ticker', data);
        } else if (data.type === 'depth_update') {
          this.emit('depth_update', data);
        } else if (data.type === 'ohlc') {
          this.emit('ohlc', {
            candleClosed: false,
            data: data.data,
            priceTimestamp: data.priceTimestamp,
            sourceEventTime: data.priceTimestamp,
            sourceEventKind: 'kraken_candle_update',
            timeframe: data.timeframe || '1m',
            symbol: data.symbol,
            pair: data.pair
          });
        }
      });
    } else {
      this.kraken.subscribeOrderBookPair(canonicalSymbol);
    }

    console.log(`[KrakenIBroker] Subscribed to ${canonicalSymbol} order book via single source`);
  }

  subscribeToAccount(callback) {
    throw new Error('[KrakenIBroker] subscribeToAccount not implemented yet');
  }

  unsubscribeAll() {
    for (const subscription of this.subscriptions.values()) {
      if (subscription && subscription.event && subscription.handler) {
        this.removeListener(subscription.event, subscription.handler);
      }
    }
    this.subscriptions.clear();
    // V2 ARCHITECTURE: WebSocket managed by kraken_adapter_simple
    console.log('[KrakenIBroker] Cleared all subscriptions');
  }

  // =========================================================================
  // ASSET INFORMATION
  // =========================================================================

  async getSupportedSymbols() {
    // Return common Kraken pairs
    return [
      'BTC/USD', 'ETH/USD', 'SOL/USD', 'XRP/USD', 'ADA/USD',
      'DOT/USD', 'AVAX/USD', 'LINK/USD', 'ATOM/USD', 'UNI/USD'
    ];
  }

  getMinOrderSize(symbol) {
    // Kraken minimums (simplified)
    const minimums = {
      'BTC/USD': 0.0001,
      'ETH/USD': 0.001,
      'SOL/USD': 0.01,
      'XRP/USD': 1,
      'ADA/USD': 1,
      'default': 0.01
    };
    return minimums[symbol] || minimums.default;
  }

  getLimitPriceRules(symbol) {
    const canonical = normalizeAssetSymbol(symbol);
    const config = canonical ? ASSET_REGISTRY[canonical] : null;
    const metadataSymbol = config?.broker === 'kraken' ? config.krakenRest : null;
    // connect() already loads the venue's AssetPairs response in this transport.
    // Registry display decimals are not an execution-precision fallback.
    const pair = metadataSymbol ? this.kraken.assetPairs.get(metadataSymbol) : null;
    const metadata = { metadataSource: 'kraken:GET /0/public/AssetPairs', metadataSymbol };
    if (!pair) return { available: false, reason: 'kraken_pair_metadata_unavailable', ...metadata };
    if (typeof pair.tick_size !== 'string' || !Number.isFinite(Number(pair.tick_size))
        || Number(pair.tick_size) <= 0 || !Number.isSafeInteger(pair.pair_decimals)
        || pair.pair_decimals < 0) {
      return { available: false, reason: 'kraken_pair_price_rules_invalid', ...metadata };
    }
    return { available: true, priceIncrement: pair.tick_size,
      priceDecimals: pair.pair_decimals, ...metadata,
      // The existing AddOrder transport omits timeinforce. Kraken documents GTC
      // as that wire contract's default; it has no equity-session expiry.
      orderLifetime: { timeInForce: 'GTC', sessionPolicy: 'continuous',
        source: 'kraken:POST /0/private/AddOrder timeinforce default',
        wireBehavior: 'timeinforce_omitted_default_GTC' },
    };
  }

  getFees() {
    return {
      maker: 0.0016,
      taker: 0.0026
    };
  }

  isTradeableNow(symbol) {
    // Crypto trades 24/7
    return true;
  }

  // =========================================================================
  // SYMBOL NORMALIZATION
  // =========================================================================

  toBrokerSymbol(symbol) {
    const canonical = normalizeAssetSymbol(symbol);
    const cfg = canonical ? ASSET_REGISTRY[canonical] : null;
    if (!cfg || cfg.broker !== 'kraken' || !cfg.krakenWs) {
      throw new Error(`[KrakenIBroker] no Kraken WebSocket mapping for ${symbol}`);
    }
    return cfg.krakenWs;
  }

  toKrakenRestPair(symbol) {
    if (typeof symbol !== 'string' || !symbol.trim()) {
      throw new Error('[KrakenIBroker] getCandles requires symbol for Kraken REST pair resolution');
    }

    const raw = symbol.trim().toUpperCase();
    const directRestMatch = Object.values(ASSET_REGISTRY).find(cfg => cfg.krakenRest === raw);
    if (directRestMatch) return raw;

    const wsMatch = Object.values(ASSET_REGISTRY).find(cfg => {
      const ws = cfg.krakenWs ? cfg.krakenWs.toUpperCase() : null;
      return ws && (ws === raw || ws.replace('/', '') === raw);
    });
    if (wsMatch?.krakenRest) return wsMatch.krakenRest;

    const canonical = normalizeAssetSymbol(raw);

    const cfg = ASSET_REGISTRY[canonical];
    if (!cfg) {
      throw new Error(`[KrakenIBroker] no asset registry entry for ${symbol}; refusing Kraken REST OHLC request`);
    }
    if (cfg.broker !== 'kraken' || !cfg.krakenRest) {
      throw new Error(`[KrakenIBroker] ${canonical} has no Kraken REST OHLC pair; broker=${cfg.broker || 'missing'}`);
    }
    return cfg.krakenRest;
  }

  fromBrokerSymbol(brokerSymbol) {
    if (typeof brokerSymbol !== 'string' || !brokerSymbol.trim()) return null;
    const raw = brokerSymbol.trim().toUpperCase();
    const match = Object.entries(ASSET_REGISTRY).find(([, cfg]) => {
      const ws = cfg.krakenWs ? cfg.krakenWs.toUpperCase() : null;
      const rest = cfg.krakenRest ? cfg.krakenRest.toUpperCase() : null;
      return ws === raw || rest === raw;
    });
    return match ? match[0] : null;
  }
}

module.exports = KrakenIBrokerAdapter;
