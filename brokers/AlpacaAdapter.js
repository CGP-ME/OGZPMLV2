/**
 * ============================================================================
 * AlpacaAdapter - Universal Broker Adapter for Alpaca Markets
 * ============================================================================
 *
 * Implements IBrokerAdapter for Alpaca's REST + WebSocket APIs
 * Supports: US equities via paper or live trading
 * Primary target for Apex evaluation extraction
 *
 * Template: CoinbaseAdapter.js (cleanest spot-market REST + WS pattern)
 *
 * @author OGZPrime Team
 * @version 1.0.0
 * ============================================================================
 */

const IBrokerAdapter = require('../foundation/IBrokerAdapter');
const axios = require('axios');
const ConfigLoader = require('../foundation/ConfigLoader');
const WebSocket = require('ws');
const ResilientWebSocket = require('../foundation/ResilientWebSocket');
const authFailureGuard = require('../core/AuthFailureGuard');
const { createTraceId, emitTrace } = require('../core/TraceSpine');
const { normalizeVolume } = require('../foundation/ohlc-normalize');

const ALPACA_WS_AUTH_ERROR_CODES = new Set([401, 402, 403, 404, 406, 409]);
const ALPACA_AUTH_MESSAGE_RE = /(invalid api( |-)?key|unauthorized|authentication failed|api key not authorized|forbidden|invalid credentials|not authorized)/i;
const ALPACA_WS_TRANSPORT_AUTH_RE = /(^|\D)(401|403)($|\D)|unauthorized|authentication failed|invalid api key|not authorized/i;
const STREAM_BAR_TIMEFRAME = '1m';
const ALPACA_BROKER_TRUTH_UNAVAILABLE = 'alpaca_broker_truth_unavailable';
const ALPACA_BALANCE_TRUTH_UNAVAILABLE = 'broker_balance_truth_unavailable';
const ALPACA_POSITION_TRUTH_UNAVAILABLE = 'broker_position_truth_unavailable';
const ALPACA_OPEN_ORDERS_TRUTH_UNAVAILABLE = 'broker_open_orders_truth_unavailable';
const ALPACA_CANCEL_TRUTH_UNKNOWN = 'broker_cancel_truth_unknown';

class AlpacaAdapter extends IBrokerAdapter {
    constructor(config = {}) {
        super();
        this.config = config;
        this.executionEvidenceVersion = 1;
        this.apiKey = config.apiKey;
        this.apiSecret = config.apiSecret;
        if (!this.apiKey) {
            throw new Error('[Alpaca] apiKey is required');
        }
        if (!this.apiSecret) {
            throw new Error('[Alpaca] apiSecret is required');
        }

        const mode = String(config.mode).toLowerCase();
        if (mode !== 'paper' && mode !== 'live') {
            throw new Error(`[Alpaca] mode must be explicitly set to paper or live, got ${mode || '(missing)'}`);
        }
        if (mode === 'live') {
            this.baseUrl = ConfigLoader.getInternalsFileValue('broker.alpacaEndpoints.live.tradingUrl');
            this.dataUrl = ConfigLoader.getInternalsFileValue('broker.alpacaEndpoints.live.dataUrl');
            this.wsUrl = ConfigLoader.getInternalsFileValue('broker.alpacaEndpoints.live.dataWsUrl');
            this.accountStreamUrl = ConfigLoader.getInternalsFileValue('broker.alpacaEndpoints.live.accountWsUrl');
            console.log('[Alpaca] LIVE MODE - real money at risk');
        } else {
            this.baseUrl = ConfigLoader.getInternalsFileValue('broker.alpacaEndpoints.paper.tradingUrl');
            this.dataUrl = ConfigLoader.getInternalsFileValue('broker.alpacaEndpoints.paper.dataUrl'); // Data API is same for paper
            this.wsUrl = ConfigLoader.getInternalsFileValue('broker.alpacaEndpoints.paper.dataWsUrl');
            this.accountStreamUrl = ConfigLoader.getInternalsFileValue('broker.alpacaEndpoints.paper.accountWsUrl');
            console.log('[Alpaca] Paper trading mode');
        }

        this.connected = false;
        this.rws = null;
        this.accountWs = null;
        this.subscriptions = new Map();
        this.barSubscriptions = new Map();
        this.intentionalDisconnect = false;
        this._pendingSubscribeCallbacks = [];
        this.webSocketConfig = config.webSocket;
        this.accountId = this._cleanAccountId(config.accountId);
        this.accountIdSource = this.accountId ? 'config' : null;
    }

    get ws() {
        return this.rws ? this.rws.ws : null;
    }

    // =========================================================================
    // AUTHENTICATION — Alpaca uses simple header-based auth, no HMAC
    // =========================================================================

    _authHeaders() {
        return {
            'APCA-API-KEY-ID': this.apiKey,
            'APCA-API-SECRET-KEY': this.apiSecret,
            'Content-Type': 'application/json'
        };
    }

    _cleanAccountId(value) {
        if (value === null || value === undefined) return null;
        const cleaned = String(value).trim();
        return cleaned && cleaned !== 'default' ? cleaned : null;
    }

    _captureAccountIdentity(accountPayload = {}) {
        const id = this._cleanAccountId(accountPayload.id);
        const accountNumber = this._cleanAccountId(accountPayload.account_number || accountPayload.accountNumber);
        const accountId = id || accountNumber;
        if (!accountId) {
            return null;
        }

        this.accountId = accountId;
        this.accountIdSource = id ? 'broker:id' : 'broker:account_number';
        return this.getAccountIdentity();
    }

    // Centralized auth-failure detection. Records into the shared
    // AuthFailureGuard when the axios error indicates an Alpaca auth failure
    // so repeated dead-credential calls escalate the KillSwitch instead of
    // being logged-and-retried forever. Non-auth errors are ignored so
    // caller-side error handling stays unchanged.
    //
    // Detection scope:
    //   - HTTP 401 (Unauthorized) and 403 (Forbidden): canonical auth status.
    //   - HTTP 400 with a body message matching the Alpaca-specific
    //     auth-error vocabulary (e.g. "Invalid API key", "credential").
    //     Alpaca returns 400 for malformed-credential cases that other
    //     brokers would have returned 401 for; the body string distinguishes
    //     auth-related 400 from generic validation 400.
    //
    // Out of scope:
    //   - Network-level errors (ECONNRESET, ETIMEDOUT, TLS): not auth signals.
    //   - 422/423: not auth signals on Alpaca.
    _authFailureText(error) {
        const data = error && error.response && error.response.data;
        const parts = [];
        if (typeof data?.message === 'string') parts.push(data.message);
        if (typeof data?.error === 'string') parts.push(data.error);
        if (Array.isArray(data?.error)) parts.push(...data.error.filter((item) => typeof item === 'string'));
        if (Array.isArray(data?.errors)) parts.push(...data.errors.filter((item) => typeof item === 'string'));
        if (typeof data?.code === 'string') parts.push(data.code);
        return parts.join(' | ');
    }

    _recordAuthFailureIfRelevant(error, kind) {
        const status = error && error.response && error.response.status;
        if (!status) return;
        const message = this._authFailureText(error);
        const isAuthStatus = status === 401 || status === 403;
        const isAuthBody400 = status === 400
            && typeof message === 'string'
            && ALPACA_AUTH_MESSAGE_RE.test(message);
        if (isAuthStatus || isAuthBody400) {
            authFailureGuard.recordFailure('alpaca', kind, {
                status,
                message,
                authFailure: true,
                evidence: isAuthStatus ? 'alpaca-http-auth-status' : 'alpaca-auth-body',
            });
        }
    }

    _recordDataStreamAuthErrorIfRelevant(msg) {
        if (!msg || msg.T !== 'error') return false;
        const numericCode = Number(msg.code);
        const code = Number.isFinite(numericCode) ? numericCode : msg.code;
        const message = typeof msg.msg === 'string' ? msg.msg : '';
        const isAuthCode = Number.isFinite(numericCode) && ALPACA_WS_AUTH_ERROR_CODES.has(numericCode);
        const isAuthMessage = ALPACA_AUTH_MESSAGE_RE.test(message);
        if (!isAuthCode && !isAuthMessage) return false;
        authFailureGuard.recordFailure('alpaca', 'ws-data-stream-auth', {
            code,
            message,
            authFailure: true,
            evidence: isAuthCode ? 'alpaca-ws-data-error-code' : 'alpaca-ws-data-auth-body',
        });
        this._emitBrokerTruthUnavailable('ALPACA_DATA_STREAM_AUTH_UNAVAILABLE', {
            code: ALPACA_BROKER_TRUTH_UNAVAILABLE,
            reason: 'alpaca_data_stream_auth_unavailable',
            operation: 'dataStreamAuth',
            authCode: code,
            error: message || 'Alpaca data stream authentication failed',
        });
        return true;
    }

    _recordWsTransportAuthFailureIfRelevant(error, kind, evidence) {
        const message = error && typeof error.message === 'string' ? error.message : '';
        if (!ALPACA_WS_TRANSPORT_AUTH_RE.test(message)) return;
        authFailureGuard.recordFailure('alpaca', kind, {
            message,
            authFailure: true,
            evidence,
        });
        this._emitBrokerTruthUnavailable('ALPACA_WS_TRANSPORT_AUTH_UNAVAILABLE', {
            code: ALPACA_BROKER_TRUTH_UNAVAILABLE,
            reason: 'alpaca_ws_transport_auth_unavailable',
            operation: kind,
            evidence,
            error: message || 'Alpaca WebSocket transport authentication failed',
        });
    }

    _recordStreamTruthUnavailable(event, reason, fields = {}) {
        return this._emitBrokerTruthUnavailable(event, {
            code: ALPACA_BROKER_TRUTH_UNAVAILABLE,
            reason,
            ...fields,
        });
    }

    _recordWsTransportFailure(error, kind, evidence) {
        const message = error && typeof error.message === 'string' ? error.message : this._errorMessage(error);
        const authFailure = ALPACA_WS_TRANSPORT_AUTH_RE.test(message || '');
        if (authFailure) {
            this._recordWsTransportAuthFailureIfRelevant(error, kind, evidence);
            return;
        }
        this._recordStreamTruthUnavailable('ALPACA_WS_TRANSPORT_UNAVAILABLE', 'alpaca_ws_transport_unavailable', {
            operation: kind,
            evidence,
            error: message || 'Alpaca WebSocket transport unavailable',
        });
    }

    _errorMessage(error) {
        if (!error) return null;
        return error.response?.data?.message || error.message || String(error);
    }

    _emitBrokerTruthUnavailable(event, fields = {}) {
        const payload = {
            traceId: createTraceId('alpaca_broker_truth'),
            broker: 'alpaca',
            mode: this.config?.mode || null,
            baseUrl: this.baseUrl,
            ...fields,
        };
        console.error(
            `[Alpaca] ${event}: reason=${payload.reason || '(missing)'}${payload.error ? ` error=${payload.error}` : ''}`
        );
        emitTrace({}, event, payload);
        this.emit('broker_truth_unavailable', payload);
        return payload;
    }

    _typedBrokerTruthError(reason, error, fields = {}) {
        const message = this._errorMessage(error) || reason;
        this._emitBrokerTruthUnavailable(fields.event || 'ALPACA_BROKER_TRUTH_UNAVAILABLE', {
            code: fields.code || ALPACA_BROKER_TRUTH_UNAVAILABLE,
            reason,
            operation: fields.operation || null,
            error: message,
            ...fields,
            event: undefined,
        });
        const typedError = new Error(`[Alpaca] ${reason}: ${message}`);
        typedError.code = fields.code || ALPACA_BROKER_TRUTH_UNAVAILABLE;
        typedError.reason = reason;
        typedError.broker = 'alpaca';
        typedError.operation = fields.operation || null;
        typedError.cause = error;
        return typedError;
    }

    // =========================================================================
    // CONNECTION MANAGEMENT
    // =========================================================================

    async connect() {
        try {
            const account = await this.getBalance();
            if (account) {
                this.connected = true;
                console.log('[Alpaca] Connected - account verified');
                this.emit('connected', { broker: 'alpaca', ready: true });
                return true;
            }
            this.connected = false;
            throw this._typedBrokerTruthError('alpaca_connect_account_unverified', null, {
                code: ALPACA_BROKER_TRUTH_UNAVAILABLE,
                operation: 'connect',
                event: 'ALPACA_CONNECT_TRUTH_UNAVAILABLE',
            });
        } catch (error) {
            this.connected = false;
            if (error?.code === ALPACA_BROKER_TRUTH_UNAVAILABLE) throw error;
            throw this._typedBrokerTruthError('alpaca_connect_failed', error, {
                code: ALPACA_BROKER_TRUTH_UNAVAILABLE,
                operation: 'connect',
                event: 'ALPACA_CONNECT_TRUTH_UNAVAILABLE',
            });
        }
    }

    async disconnect() {
        this.intentionalDisconnect = true;
        const failures = [];
        if (this.rws) {
            const rwsResult = await this.rws.stop();
            if (rwsResult?.success === false) failures.push(rwsResult);
            this.rws = null;
        }
        if (this.accountWs) {
            const accountSocket = this.accountWs;
            const accountResult = accountSocket.readyState === WebSocket.CLOSED
              ? { success: true }
              : await new Promise((resolve) => {
                let settled = false;
                const finish = (result) => {
                    if (settled) return;
                    settled = true;
                    if (this.accountWs === accountSocket) this.accountWs = null;
                    resolve(result);
                };
                accountSocket.once('close', () => finish({ success: true }));
                try {
                    accountSocket.close();
                } catch (error) {
                    finish({ success: false, code: 'ALPACA_ACCOUNT_WS_CLOSE_FAILED', reason: error.message });
                }
              });
            if (this.accountWs === accountSocket) this.accountWs = null;
            if (accountResult?.success === false) failures.push(accountResult);
        }
        this.connected = false;
        console.log('[Alpaca] Disconnected');
        if (failures.length > 0) {
            return {
                success: false,
                code: 'ALPACA_DISCONNECT_INCOMPLETE',
                reason: failures.map((failure) => failure.reason || failure.code).join('; '),
                failures,
            };
        }
        return { success: true };
    }

    isConnected() {
        return this.connected;
    }

    /**
     * Phase 8 health protocol — supervisor-compatible shape.
     *   { status, timestamp, details, lastSuccessAt, failureReason }
     *
     * Status reflects BOTH the REST account-API connection (this.connected,
     * set by connect()) and the ResilientWebSocket-owned data stream health.
     * DEGRADED if REST is OK but the data stream has not started or is in a
     * controlled teardown; UNHEALTHY if REST is not verified or RWS says the
     * active stream is unhealthy.
     *
     * Spec: ogz-meta/specs/resilience-and-supervision.md (Layer 1.5)
     */
    getHealth() {
        const now = Date.now();
        const wsHealth = this.rws ? this.rws.getHealth() : null;

        let status;
        let failureReason = null;
        if (this.intentionalDisconnect) {
            if (wsHealth && wsHealth.status === 'HEALTHY') {
                status = 'DEGRADED';
                failureReason = 'disconnect in progress (WS not yet torn down)';
            } else {
                status = 'DEAD';
                failureReason = 'intentional disconnect';
            }
        } else if (!this.connected) {
            status = 'UNHEALTHY';
            failureReason = 'REST account-API not verified (connect() not yet succeeded)';
        } else if (!wsHealth) {
            status = 'DEGRADED';
            failureReason = 'WS not yet started (subscribe a symbol to bring it up)';
        } else if (wsHealth.status === 'HEALTHY') {
            status = 'HEALTHY';
        } else {
            status = wsHealth.status;
            failureReason = wsHealth.failureReason;
        }

        const wsDetails = wsHealth ? wsHealth.details : {
            url: this.wsUrl,
            readyState: -1,
            isAuthenticated: false,
            reconnectAttempts: 0,
            msSinceMessage: null,
            msSincePong: null,
        };

        return {
            status,
            timestamp: now,
            details: {
                broker: 'alpaca',
                restConnected: this.connected,
                ws: wsDetails,
                subscriptionCount: this.subscriptions.size,
            },
            lastSuccessAt: wsHealth ? wsHealth.lastSuccessAt : (this.connected ? now : 0),
            failureReason,
        };
    }

    // =========================================================================
    // ACCOUNT INFO
    // =========================================================================

    async getBalance({ signal } = {}) {
        this.accountId = null;
        this.accountIdSource = null;
        try {
            const response = await axios.get(`${this.baseUrl}/v2/account`, {
                headers: this._authHeaders(), signal
            });
            const acct = response.data;
            const identity = this._captureAccountIdentity(acct);
            return {
                USD: parseFloat(acct.cash),
                equity: parseFloat(acct.equity),
                buyingPower: parseFloat(acct.buying_power),
                portfolioValue: parseFloat(acct.portfolio_value),
                status: acct.status,
                accountId: identity?.accountId || null,
                accountIdSource: identity?.accountIdSource || null,
            };
        } catch (error) {
            this._recordAuthFailureIfRelevant(error, 'rest-balance');
            throw this._typedBrokerTruthError('alpaca_balance_unavailable', error, {
                code: ALPACA_BALANCE_TRUTH_UNAVAILABLE,
                operation: 'getBalance',
                event: 'ALPACA_BALANCE_TRUTH_UNAVAILABLE',
            });
        }
    }

    async getPositions({ signal } = {}) {
        try {
            const response = await axios.get(`${this.baseUrl}/v2/positions`, {
                headers: this._authHeaders(), signal
            });
            return response.data.map(pos => ({
                symbol: pos.symbol,
                size: parseFloat(pos.qty),
                side: pos.side === 'long' ? 'long' : 'short',
                entryPrice: parseFloat(pos.avg_entry_price),
                currentPrice: parseFloat(pos.current_price),
                pnl: parseFloat(pos.unrealized_pl),
                pnlPercent: parseFloat(pos.unrealized_plpc) * 100
            }));
        } catch (error) {
            this._recordAuthFailureIfRelevant(error, 'rest-positions');
            throw this._typedBrokerTruthError('alpaca_positions_unavailable', error, {
                code: ALPACA_POSITION_TRUTH_UNAVAILABLE,
                operation: 'getPositions',
                event: 'ALPACA_POSITION_TRUTH_UNAVAILABLE',
            });
        }
    }

    async getOpenOrders(_symbol = null, { signal } = {}) {
        try {
            const response = await axios.get(`${this.baseUrl}/v2/orders?status=open`, {
                headers: this._authHeaders(), signal
            });
            return response.data.map(order => ({
                orderId: order.id,
                symbol: order.symbol,
                type: order.type,
                side: order.side,
                price: parseFloat(order.limit_price || order.filled_avg_price || 0),
                amount: parseFloat(order.qty),
                filledAmount: parseFloat(order.filled_qty || 0),
                status: order.status
            }));
        } catch (error) {
            this._recordAuthFailureIfRelevant(error, 'rest-open-orders');
            throw this._typedBrokerTruthError('alpaca_open_orders_unavailable', error, {
                code: ALPACA_OPEN_ORDERS_TRUTH_UNAVAILABLE,
                operation: 'getOpenOrders',
                event: 'ALPACA_OPEN_ORDERS_TRUTH_UNAVAILABLE',
            });
        }
    }

    // =========================================================================
    // ORDER MANAGEMENT
    // =========================================================================

    async placeBuyOrder(symbol, amount, price = null, options = {}) {
        return this._placeOrder(symbol, amount, 'buy', price, options);
    }

    async placeSellOrder(symbol, amount, price = null, options = {}) {
        return this._placeOrder(symbol, amount, 'sell', price, options);
    }

    async _placeOrder(symbol, qty, side, price = null, options = {}) {
        let brokerRequestAttempted = false;
        try {
            const orderData = {
                symbol: this.toBrokerSymbol(symbol),
                qty: qty.toString(),
                side: side,
                type: price ? 'limit' : 'market',
                time_in_force: options.timeInForce || ConfigLoader.getInternalsFileValue('broker.alpacaOrder.timeInForce')
            };
            if (options.clientOrderId) orderData.client_order_id = options.clientOrderId;

            if (price) {
                orderData.limit_price = price.toString();
            }

            // Bracket order support (SL + TP)
            if (options.stopLoss && options.takeProfit) {
                orderData.order_class = 'bracket';
                orderData.stop_loss = { stop_price: options.stopLoss.toString() };
                orderData.take_profit = { limit_price: options.takeProfit.toString() };
            } else if (options.stopLoss) {
                orderData.order_class = 'oto';
                orderData.stop_loss = { stop_price: options.stopLoss.toString() };
            }

            const requestUrl = `${this.baseUrl}/v2/orders`;
            const requestConfig = { headers: this._authHeaders(), ...(options.signal ? { signal: options.signal } : {}) };
            brokerRequestAttempted = true;
            const response = await axios.post(requestUrl, orderData, requestConfig);

            return this._orderEvidence(response.data, 'alpaca:POST /v2/orders');
        } catch (error) {
            this._recordAuthFailureIfRelevant(error, 'rest-place-order');
            if (error.response?.status === 422) {
                return { success: false, reason: error.response.data?.message || 'alpaca_order_rejected',
                    brokerRequestAttempted: true, unknownBrokerReceipt: false,
                    clientOrderId: options.clientOrderId || null, brokerHttpStatus: 422 };
            }
            const orderError = new Error(`[Alpaca] Failed to place ${side} order: ${error.response?.data?.message || error.message}`);
            orderError.code = error.code;
            orderError.brokerHttpStatus = error.response?.status;
            orderError.brokerRequestAttempted = brokerRequestAttempted;
            orderError.unknownBrokerReceipt = brokerRequestAttempted;
            throw orderError;
        }
    }

    async cancelOrder(orderId, options = {}) {
        try {
            await axios.delete(`${this.baseUrl}/v2/orders/${orderId}`, {
                headers: this._authHeaders(), ...(options.signal ? { signal: options.signal } : {})
            });
            return {
                cancelled: true,
                status: 'cancelled',
                orderId,
                broker: 'alpaca',
            };
        } catch (error) {
            this._recordAuthFailureIfRelevant(error, 'rest-cancel-order');
            const message = this._errorMessage(error) || 'cancel order failed';
            this._emitBrokerTruthUnavailable('ALPACA_CANCEL_TRUTH_UNKNOWN', {
                code: ALPACA_CANCEL_TRUTH_UNKNOWN,
                reason: 'alpaca_cancel_order_unknown',
                operation: 'cancelOrder',
                orderId,
                error: message,
            });
            return {
                cancelled: false,
                status: 'unknown',
                code: ALPACA_CANCEL_TRUTH_UNKNOWN,
                reason: 'alpaca_cancel_order_unknown',
                orderId,
                broker: 'alpaca',
                error: message,
            };
        }
    }

    async modifyOrder(orderId, modifications) {
        try {
            const patchData = {};
            if (modifications.amount) patchData.qty = modifications.amount.toString();
            if (modifications.price) patchData.limit_price = modifications.price.toString();
            if (modifications.stopLoss) patchData.stop_price = modifications.stopLoss.toString();

            const response = await axios.patch(
                `${this.baseUrl}/v2/orders/${orderId}`,
                patchData,
                { headers: this._authHeaders() }
            );

            return {
                orderId: response.data.id,
                status: response.data.status
            };
        } catch (error) {
            this._recordAuthFailureIfRelevant(error, 'rest-modify-order');
            throw new Error(`[Alpaca] Failed to modify order: ${error.message}`);
        }
    }

    _orderEvidence(data, source) {
        const numeric = value => !['number', 'string'].includes(typeof value) || String(value).trim() === ''
            ? null : (Number.isFinite(Number(value)) ? Number(value) : null);
        const orderQuantity = numeric(data?.qty);
        const filledAmount = numeric(data?.filled_qty);
        const fillPrice = numeric(data?.filled_avg_price);
        const status = typeof data?.status === 'string' ? data.status : null;
        const updatedAt = data?.filled_at || data?.updated_at;
        const updatedAtMs = updatedAt ? Date.parse(updatedAt) : NaN;
        return {
            available: Boolean(data && typeof data.id === 'string' && data.id.trim()),
            orderId: typeof data?.id === 'string' ? data.id : null,
            clientOrderId: typeof data?.client_order_id === 'string' ? data.client_order_id : null,
            symbol: typeof data?.symbol === 'string' ? data.symbol : null,
            side: typeof data?.side === 'string' ? data.side : null,
            status,
            terminal: ['filled', 'canceled', 'expired', 'rejected'].includes(status),
            orderQuantity,
            amount: orderQuantity,
            filledAmount,
            remainingAmount: orderQuantity !== null && filledAmount !== null
                ? orderQuantity - filledAmount : null,
            fillPrice,
            price: fillPrice,
            filledNotional: filledAmount === 0 ? 0
                : (filledAmount !== null && fillPrice !== null ? filledAmount * fillPrice : null),
            brokerFee: null,
            feeSource: 'not_supplied_by_order_endpoint',
            eventTimeMs: Number.isFinite(updatedAtMs) ? updatedAtMs : null,
            observedAtMs: Date.now(),
            evidenceSource: source,
            replacedBy: typeof data?.replaced_by === 'string' ? data.replaced_by : null,
        };
    }

    async getOrderStatus(orderId, options = {}) {
        try {
            const requestPath = orderId
                ? `/v2/orders/${encodeURIComponent(orderId)}`
                : '/v2/orders:by_client_order_id';
            const response = await axios.get(`${this.baseUrl}${requestPath}`, {
                headers: this._authHeaders(),
                ...(orderId ? {} : { params: { client_order_id: options.clientOrderId } }),
                ...(options.signal ? { signal: options.signal } : {}),
            });
            return this._orderEvidence(response.data, `alpaca:GET ${requestPath}`);
        } catch (error) {
            this._recordAuthFailureIfRelevant(error, 'rest-order-status');
            const reason = `[Alpaca] Order evidence unavailable: ${error.message}`;
            console.error(reason);
            return { available: false, error: reason, orderId,
                clientOrderId: options.clientOrderId || null,
                httpStatus: error.response?.status || null,
                evidenceSource: 'alpaca:GET order', observedAtMs: Date.now() };
        }
    }

    // =========================================================================
    // DUAL-MODE CRITICAL: Liquidate all positions before broker swap
    // =========================================================================

    async liquidateAllPositions() {
        try {
            // Alpaca has a DELETE /v2/positions endpoint that closes everything
            const response = await axios.delete(`${this.baseUrl}/v2/positions`, {
                headers: this._authHeaders()
            });
            console.log('[Alpaca] All positions liquidated');
            return response.data || [];
        } catch (error) {
            // 404 means no positions to close — that's success
            if (error.response?.status === 404) {
                console.log('[Alpaca] No positions to liquidate - already flat');
                return [];
            }
            this._recordAuthFailureIfRelevant(error, 'rest-liquidate');
            throw new Error(`[Alpaca] Failed to liquidate positions: ${error.message}`);
        }
    }

    // =========================================================================
    // MARKET DATA
    // =========================================================================

    async getTicker(symbol) {
        try {
            const sym = this.toBrokerSymbol(symbol);
            const response = await axios.get(
                `${this.dataUrl}/v2/stocks/${sym}/snapshot`,
                { headers: this._authHeaders() }
            );
            const snap = response.data;
            return {
                bid: parseFloat(snap.latestQuote?.bp || 0),
                ask: parseFloat(snap.latestQuote?.ap || 0),
                last: parseFloat(snap.latestTrade?.p || 0),
                volume: parseFloat(snap.dailyBar?.v || snap.minuteBar?.v || 0)
            };
        } catch (error) {
            this._recordAuthFailureIfRelevant(error, 'rest-ticker');
            throw new Error(`[Alpaca] Failed to get ticker for ${symbol}: ${error.message}`);
        }
    }

    async getCandles(symbol, timeframe = ConfigLoader.getInternalsFileValue('broker.alpacaHistorical.timeframeDefault'), limit = ConfigLoader.getInternalsFileValue('broker.alpacaHistorical.limitDefault'), range = null, options = {}) {
        try {
            const sym = this.toBrokerSymbol(symbol);
            const tf = this._mapTimeframe(timeframe);
            const intervalMs = this._timeframeIntervalMs(timeframe);
            const end = new Date();
            const requestedLimit = Math.min(limit, ConfigLoader.getInternalsFileValue('broker.alpacaHistorical.maxLimit'));
            const params = {
                // Market closures do not bound the number of native bars.
                start: range ? new Date(range.start).toISOString() : ConfigLoader.getInternalsFileValue('broker.alpacaHistorical.historyStart'),
                end: range ? new Date(range.end - 1).toISOString() : end.toISOString(),
                timeframe: tf,
                limit: requestedLimit,
                adjustment: ConfigLoader.getInternalsFileValue('broker.alpacaHistorical.adjustment'),
                feed: ConfigLoader.getInternalsFileValue('broker.alpacaHistorical.feed'),
                sort: ConfigLoader.getInternalsFileValue('broker.alpacaHistorical.sort')
            };
            const bars = [];
            let pageToken;
            const seenPages = new Set();
            do {
                if (pageToken) {
                    params.page_token = pageToken;
                    params.limit = range ? requestedLimit : requestedLimit - bars.length;
                }
                const response = await axios.get(
                    `${this.dataUrl}/v2/stocks/${sym}/bars`,
                    {
                        headers: this._authHeaders(),
                        signal: options.signal,
                        params
                    }
                );
                if (range && ((!Array.isArray(response.data.bars) && response.data.bars !== null)
                    || response.data.symbol !== sym || !Object.hasOwn(response.data, 'next_page_token'))) {
                    return { candles: [], coverage: { ...range, complete: false, reason: 'provider_bars_unavailable' } };
                }
                bars.push(...(response.data.bars || []));
                pageToken = response.data.next_page_token;
                if (range && pageToken != null && (typeof pageToken !== 'string' || !pageToken || seenPages.has(pageToken))) {
                    return { candles: [], coverage: { ...range, complete: false, reason: 'provider_page_token_invalid' } };
                }
                if (pageToken) seenPages.add(pageToken);
            } while (pageToken && (range || bars.length < requestedLimit));

            const candles = bars.map(bar => ({
                t: new Date(bar.t).getTime(),
                etime: new Date(bar.t).getTime() + intervalMs,
                o: parseFloat(bar.o),
                h: parseFloat(bar.h),
                l: parseFloat(bar.l),
                c: parseFloat(bar.c),
                v: normalizeVolume(bar.v)
            })).sort((a, b) => a.t - b.t);
            if (!range) return candles;

            if (candles.some(c => c.v === null)) {
                return { candles: [], coverage: { ...range, complete: false, reason: 'provider_volume_unavailable' } };
            }
            if (candles.some(c => !Number.isSafeInteger(c.t) || !Number.isSafeInteger(c.etime)
                || ![c.o, c.h, c.l, c.c, c.v].every(Number.isFinite))) {
                return { candles: [], coverage: { ...range, complete: false, reason: 'provider_candle_invalid' } };
            }

            // Missing clock slots can be valid: Alpaca emits no bar without
            // qualifying trades. Exhaust every page and require the known
            // left anchor instead of inventing an expected number of bars.
            const hasAnchor = candles.some(c => c.t === range.start);
            return {
                candles: candles.filter(c => c.t >= range.start && c.t < range.end),
                coverage: { ...range, complete: hasAnchor, reason: hasAnchor ? null : 'range_start_unavailable', source: 'alpaca_bars_range', pagesExhausted: true },
            };
        } catch (error) {
            this._recordAuthFailureIfRelevant(error, 'rest-candles');
            if (range) return { candles: [], coverage: { ...range, complete: false, reason: 'provider_request_failed', error: error.message } };
            throw new Error(`[Alpaca] Failed to get candles for ${symbol}: ${error.message}`);
        }
    }

    async getOrderBook(symbol, depth = 20) {
        try {
            // Alpaca IEX feed provides L1 quotes (best bid/ask), not full L2
            const ticker = await this.getTicker(symbol);
            return {
                bids: [[ticker.bid, 0]], // L1 only — size not available from snapshot
                asks: [[ticker.ask, 0]]
            };
        } catch (error) {
            this._recordAuthFailureIfRelevant(error, 'rest-orderbook');
            throw new Error(`[Alpaca] Failed to get order book for ${symbol}: ${error.message}`);
        }
    }

    // =========================================================================
    // REAL-TIME SUBSCRIPTIONS via Alpaca Data Stream
    // =========================================================================

    subscribeToTicker(symbol, callback) {
        const sym = this.toBrokerSymbol(symbol);
        const key = `trades-${sym}`;
        this._ensureDataStream(() => {
            this.rws.send({ action: 'subscribe', trades: [sym] });
            this.subscriptions.set(key, callback);
        }, key);
    }

    subscribeToCandles(symbol, timeframe, callback) {
        const sym = this.toBrokerSymbol(symbol);
        const key = `bars-${sym}`;
        const intervalMs = this._timeframeIntervalMs(STREAM_BAR_TIMEFRAME);
        let barSubscription = this.barSubscriptions.get(sym);
        if (!barSubscription) {
            barSubscription = {
                streamTimeframe: STREAM_BAR_TIMEFRAME,
                intervalMs,
                requestedFrames: new Map(),
                nativeCallbacks: new Map(),
                streamSubscribed: false,
            };
            this.barSubscriptions.set(sym, barSubscription);
        }
        if (!barSubscription.requestedFrames.has(timeframe)) {
            barSubscription.requestedFrames.set(timeframe, {
                timeframe,
                lastCloseEventStartMs: null,
                emittedBars: new Map(),
                requestedBarFetch: null,
                pendingRefresh: null,
            });
        }
        if (typeof callback === 'function') barSubscription.nativeCallbacks.set(timeframe, callback);
        this._ensureDataStream(() => {
            if (this.barSubscriptions.get(sym) !== barSubscription || barSubscription.streamSubscribed) return;
            const payload = { action: 'subscribe', bars: [sym], updatedBars: [sym] };
            console.log('[Alpaca] TX subscribe(bars):', JSON.stringify(payload), '| url:', this.wsUrl);
            this.rws.send(payload);
            barSubscription.streamSubscribed = true;
            this.subscriptions.set(key, (bar) => {
                const active = this.barSubscriptions.get(sym);
                if (!active) return;
                for (const nativeCallback of active.nativeCallbacks.values()) nativeCallback(bar);
            });
        }, key);
    }

    subscribeToOrderBook(symbol, callback) {
        const sym = this.toBrokerSymbol(symbol);
        const key = `quotes-${sym}`;
        this._ensureDataStream(() => {
            this.rws.send({ action: 'subscribe', quotes: [sym] });
            this.subscriptions.set(key, callback);
        }, key);
    }

    subscribeToAccount(callback) {
        // ALPACA-HIGH-01: wire account-stream WebSocket. Alpaca trading-stream
        // connection is separate from the data-stream (data WS is at line 542).
        // Authenticates with same key/secret, then `listen` for trade_updates +
        // account_updates. Callback fires on every account-update message with
        // the new equity/buying-power/cash so StateManager.balance reconciles
        // from broker truth instead of staying at the locally-cached value.
        this.subscriptions.set('account', callback);

        if (this.accountWs && this.accountWs.readyState === WebSocket.OPEN) {
            return;
        }

        this.accountWs = new WebSocket(this.accountStreamUrl);

        this.accountWs.on('open', () => {
            console.log('[Alpaca] Account stream connected:', this.accountStreamUrl);
            this.accountWs.send(JSON.stringify({
                action: 'authenticate',
                data: { key_id: this.apiKey, secret_key: this.apiSecret }
            }));
        });

        this.accountWs.on('message', (data) => {
            try {
                const msg = JSON.parse(data.toString());
                if (msg.stream === 'authorization' && msg.data?.status === 'authorized') {
                    console.log('[Alpaca] Account stream authenticated — subscribing to account_updates + trade_updates');
                    this.accountWs.send(JSON.stringify({
                        action: 'listen',
                        data: { streams: ['account_updates', 'trade_updates'] }
                    }));
                    return;
                }
                if (msg.stream === 'authorization' && msg.data?.status !== 'authorized') {
                    console.error('[Alpaca] Account stream auth failed:', msg.data);
                    authFailureGuard.recordFailure('alpaca', 'ws-auth', {
                        authFailure: true,
                        evidence: 'alpaca-ws-authorization-status',
                        payload: msg.data,
                    });
                    this._recordStreamTruthUnavailable('ALPACA_ACCOUNT_STREAM_AUTH_UNAVAILABLE', 'alpaca_account_stream_auth_unavailable', {
                        operation: 'accountStreamAuth',
                        error: JSON.stringify(msg.data || {}),
                    });
                    return;
                }
                if (msg.stream === 'account_updates' && msg.data) {
                    const cb = this.subscriptions.get('account');
                    if (cb) cb({
                        equity: parseFloat(msg.data.equity),
                        buyingPower: parseFloat(msg.data.buying_power),
                        cash: parseFloat(msg.data.cash),
                        rawEvent: msg.data
                    });
                }
                if (msg.stream === 'trade_updates' && msg.data) {
                    const cb = this.subscriptions.get('account');
                    if (cb) cb({ tradeUpdate: msg.data, event: msg.data.event });
                }
            } catch (err) {
                console.error('[Alpaca] Account stream parse error:', err.message);
                this._recordStreamTruthUnavailable('ALPACA_ACCOUNT_STREAM_PARSE_UNAVAILABLE', 'alpaca_account_stream_parse_unavailable', {
                    operation: 'accountStreamParse',
                    error: this._errorMessage(err) || 'account stream parse failed',
                });
            }
        });

        this.accountWs.on('error', (err) => {
            console.error('[Alpaca] Account stream error:', err.message);
            this._recordWsTransportFailure(err, 'ws-account-upgrade-auth', 'alpaca-ws-upgrade-error');
        });

        this.accountWs.on('close', () => {
            if (this.intentionalDisconnect) {
                console.log('[Alpaca] Account stream stopped intentionally');
                this.accountWs = null;
                return;
            }
            console.error('[Alpaca] Account stream disconnected');
            this._recordStreamTruthUnavailable('ALPACA_ACCOUNT_STREAM_UNAVAILABLE', 'alpaca_account_stream_disconnected', {
                operation: 'accountStreamClose',
                error: 'account stream disconnected',
            });
            this.accountWs = null;
        });
    }

    async unsubscribeAll() {
        const trades = [], quotes = [], bars = [];
        for (const [key] of this.subscriptions) {
            const [type, sym] = key.split('-');
            if (type === 'trades' && sym) trades.push(sym);
            if (type === 'quotes' && sym) quotes.push(sym);
            if (type === 'bars' && sym) bars.push(sym);
        }
        this._pendingSubscribeCallbacks = [];
        if (this.rws && this.rws.isReady() && (trades.length || quotes.length || bars.length)) {
            this.rws.send({ action: 'unsubscribe', trades, quotes, bars, updatedBars: bars });
        }
        this.subscriptions.clear();
        this.barSubscriptions.clear();
        // The session has no market-data consumers. Retire its reconnect and
        // watchdog ownership; the next subscription creates a fresh stream.
        if (this.rws) {
            const stream = this.rws;
            this.rws = null;
            const result = await stream.stop();
            if (result?.success === false) {
                this._recordStreamTruthUnavailable('ALPACA_DATA_STREAM_STOP_FAILED', 'alpaca_data_stream_stop_failed', {
                    operation: 'unsubscribeAll',
                    error: result.reason,
                });
            }
            return result;
        }
        return { success: true };
    }

    // =========================================================================
    // ASSET INFORMATION
    // =========================================================================

    getAssetType() {
        return 'stocks';
    }

    getBrokerName() {
        return 'alpaca';
    }

    getAccountIdentity() {
        if (!this.accountId) {
            return null;
        }
        return {
            brokerId: 'alpaca',
            accountId: this.accountId,
            accountIdSource: this.accountIdSource || 'broker',
        };
    }

    async getSupportedSymbols() {
        try {
            const response = await axios.get(`${this.baseUrl}/v2/assets?status=active&asset_class=us_equity`, {
                headers: this._authHeaders()
            });
            return response.data
                .filter(a => a.tradable)
                .map(a => a.symbol);
        } catch (error) {
            this._recordAuthFailureIfRelevant(error, 'rest-supported-symbols');
            console.error('[Alpaca] Failed to get supported symbols:', error.message);
            return [];
        }
    }

    getMinOrderSize(symbol) {
        // Alpaca supports fractional shares — minimum is 1 share or $1
        return 1;
    }

    getLimitPriceRules(symbol, requestedPrice) {
        // This adapter routes US equities. Alpaca's documented equity limit
        // increments differ above/below $1; crypto rules are not interchangeable.
        // https://docs.alpaca.markets/us/docs/orders-at-alpaca#sub-penny-increments-for-limit-orders
        return {
            available: true,
            priceIncrement: requestedPrice >= 1 ? '0.01' : '0.0001',
            priceDecimals: requestedPrice >= 1 ? 2 : 4,
            metadataSource: 'alpaca:us_equity_limit_price_rule',
            metadataSymbol: this.toBrokerSymbol(symbol),
            orderLifetime: {
                timeInForce: ConfigLoader.getInternalsFileValue('broker.alpacaOrder.timeInForce'),
                sessionPolicy: 'regular',
                extendedHours: false,
                source: 'config/internals.json:broker.alpacaOrder.timeInForce',
                wireBehavior: 'explicit_time_in_force;extended_hours_omitted',
            },
        };
    }

    getFees() {
        // Alpaca is commission-free for US equities
        return { maker: 0, taker: 0 };
    }

    supportsFractionalShares() {
        return true;
    }

    isTradeableNow(symbol) {
        // US market hours: 9:30 AM - 4:00 PM ET, Mon-Fri
        const now = new Date();
        const et = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' }));
        const day = et.getDay();
        const hours = et.getHours();
        const minutes = et.getMinutes();
        const decimalTime = hours + minutes / 60;

        // Weekend check
        if (day === 0 || day === 6) return false;
        // Market hours: 9:30 - 16:00 ET
        return decimalTime >= 9.5 && decimalTime < 16;
    }

    // =========================================================================
    // SYMBOL NORMALIZATION
    // =========================================================================

    toBrokerSymbol(symbol) {
        // Stocks are just ticker symbols — strip any slash format
        // "AAPL" → "AAPL", "AAPL/USD" → "AAPL"
        return symbol.split('/')[0].toUpperCase();
    }

    fromBrokerSymbol(brokerSymbol) {
        return brokerSymbol;
    }

    // =========================================================================
    // PRIVATE HELPERS
    // =========================================================================

    _mapTimeframe(tf) {
        const map = {
            '1m': '1Min', '5m': '5Min', '15m': '15Min',
            '30m': '30Min', '1h': '1Hour', '4h': '4Hour', '1d': '1Day'
        };
        return map[tf] || ConfigLoader.getInternalsFileValue('broker.alpacaHistorical.mappedTimeframeFallback');
    }

    _timeframeIntervalMs(timeframe) {
        const map = {
            '1m': 60 * 1000,
            '5m': 5 * 60 * 1000,
            '15m': 15 * 60 * 1000,
            '30m': 30 * 60 * 1000,
            '1h': 60 * 60 * 1000,
            '4h': 4 * 60 * 60 * 1000,
            '1d': 24 * 60 * 60 * 1000,
        };
        const intervalMs = map[timeframe];
        if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
            throw new Error(`[Alpaca] unsupported candle timeframe ${timeframe}`);
        }
        return intervalMs;
    }

    _ensureDataStream(callback, subscriptionKey = null) {
        if (typeof callback !== 'function') {
            throw new Error('[Alpaca] _ensureDataStream requires a subscribe callback');
        }
        if (!subscriptionKey) {
            throw new Error('[Alpaca] _ensureDataStream requires a stable subscription key');
        }
        if (this.rws && this.rws.isReady()) {
            callback();
            return;
        }

        this._pendingSubscribeCallbacks = this._pendingSubscribeCallbacks
            .filter((pending) => pending.key !== subscriptionKey);
        this._pendingSubscribeCallbacks.push({ key: subscriptionKey, callback });
        if (!this.rws) {
            this._buildResilientWS();
            this.rws.start();
        }
    }

    _buildResilientWS() {
        this._firstBarLogged = this._firstBarLogged || new Set();
        this.intentionalDisconnect = false;

        this.rws = new ResilientWebSocket({
            url: this.wsUrl,
            authMessage: {
                action: 'auth',
                key: this.apiKey,
                secret: this.apiSecret,
            },
            authSuccessPredicate: (msg) => {
                const isAuth = (m) => m && m.T === 'success' && m.msg === 'authenticated';
                return Array.isArray(msg) ? msg.some(isAuth) : isAuth(msg);
            },
            onMessage: (msg) => this._handleStreamMessage(msg),
            onAuthenticated: ({ isReconnect }) => {
                console.log(`[Alpaca] Data stream authenticated (isReconnect=${isReconnect})`);
                const pending = this._pendingSubscribeCallbacks.splice(0);
                const pendingKeys = new Set(pending.map((item) => item.key).filter(Boolean));
                const replayKeys = isReconnect
                    ? new Set([...this.subscriptions.keys()].filter((key) => !pendingKeys.has(key)))
                    : null;
                if (pending.length) {
                    console.log(`[Alpaca] Draining ${pending.length} pending subscribe callback(s)`);
                    for (const { key, callback: cb } of pending) {
                        try {
                            cb();
                        } catch (err) {
                            this._emitBrokerTruthUnavailable('ALPACA_INITIAL_SUBSCRIBE_FAILED', {
                                code: ALPACA_BROKER_TRUTH_UNAVAILABLE,
                                reason: 'alpaca_initial_subscribe_failed',
                                operation: 'initialSubscribe',
                                subscriptionKey: key || null,
                                isReconnect,
                                error: this._errorMessage(err) || 'initial subscribe callback failed',
                            });
                        }
                    }
                }
                if (isReconnect && replayKeys.size > 0) {
                    if (this._firstBarLogged) this._firstBarLogged.clear();
                    console.log(`[Alpaca] Replaying ${replayKeys.size} pre-existing subscription(s)`);
                    this._replaySubscriptions(replayKeys);
                }
            },
            options: {
                initialReconnectDelayMs: this.webSocketConfig.initialReconnectDelayMs,
                maxBackoffMs: this.webSocketConfig.maxReconnectDelayMs,
                heartbeatPingMs: this.webSocketConfig.heartbeatPingMs,
                pongTimeoutMs: this.webSocketConfig.pongTimeoutMs,
                dataWatchdogMs: this.webSocketConfig.dataWatchdogMs,
                maxPayload: this.webSocketConfig.maxPayloadBytes,
                maxBytesPerSecond: this.webSocketConfig.maxBytesPerSecond,
            },
            label: '[Alpaca]',
        });

        this.rws.on('error', (err) => {
            console.error('[Alpaca] WS error:', err.message);
            this._recordWsTransportFailure(err, 'ws-data-upgrade-auth', 'alpaca-ws-upgrade-error');
        });
        this.rws.on('reconnecting', ({ attempt, delayMs }) => {
            console.log(`[Alpaca] Reconnecting in ${delayMs}ms (attempt #${attempt}, infinite, capped 30s)`);
        });
        this.rws.on('data-stale', ({ silentForMs }) => {
            console.warn(`[Alpaca] Data stream went silent for ${silentForMs}ms - forcing reconnect`);
            this._recordStreamTruthUnavailable('ALPACA_DATA_STREAM_STALE', 'alpaca_data_stream_stale', {
                operation: 'dataStreamWatchdog',
                silentForMs,
                error: `data stream silent for ${silentForMs}ms`,
            });
        });
    }

    _handleStreamMessage(msg) {
        if (Array.isArray(msg)) {
            for (const item of msg) this._handleOneStreamMessage(item);
            return;
        }
        this._handleOneStreamMessage(msg);
    }

    _handleOneStreamMessage(msg) {
        if (!msg || !msg.T) {
            this._recordStreamTruthUnavailable('ALPACA_DATA_STREAM_MESSAGE_UNAVAILABLE', 'alpaca_data_stream_message_unavailable', {
                operation: 'dataStreamMessage',
                error: 'data stream message missing type',
            });
            return;
        }
        if (msg.T !== 't' && msg.T !== 'q' && msg.T !== 'b' && msg.T !== 'u') {
            console.log('[Alpaca] RX ctrl:', msg.T, JSON.stringify(msg).slice(0, ConfigLoader.getInternalsFileValue('broker.alpacaDiagnostics.controlMessageMaxChars')));
        }
        if (msg.T === 'success' && msg.msg === 'authenticated') return;
        if (msg.T === 'error') {
            console.error('[Alpaca] Stream error:', msg.msg, '| code:', msg.code);
            const authError = this._recordDataStreamAuthErrorIfRelevant(msg);
            if (!authError) {
                this._recordStreamTruthUnavailable('ALPACA_DATA_STREAM_ERROR', 'alpaca_data_stream_error', {
                    operation: 'dataStreamError',
                    streamCode: msg.code ?? null,
                    error: msg.msg || 'Alpaca data stream error',
                });
            }
            if (authError && this.rws && this.rws.ws && typeof this.rws.ws.close === 'function') {
                try { this.rws.ws.close(); }
                catch (err) { console.error('[Alpaca] Failed to close auth-failed data stream:', err.message); }
            }
            return;
        }
        if (msg.T === 't') {
            const cb = this.subscriptions.get(`trades-${msg.S}`);
            if (cb) cb({ price: msg.p, size: msg.s, timestamp: msg.t, symbol: msg.S });
            return;
        }
        if (msg.T === 'q') {
            const cb = this.subscriptions.get(`quotes-${msg.S}`);
            if (cb) cb({ bid: msg.bp, ask: msg.ap, bidSize: msg.bs, askSize: msg.as, symbol: msg.S });
            return;
        }
        if (msg.T === 'b' || msg.T === 'u') {
            const barSubscription = this.barSubscriptions.get(msg.S);
            if (!barSubscription?.streamSubscribed) {
                console.error(`[Alpaca] Received bar for unsubscribed symbol ${msg.S || '(missing)'}`);
                return;
            }
            const barStartMs = Date.parse(msg.t);
            if (!Number.isFinite(barStartMs)) {
                console.error(`[Alpaca] Received bar with invalid timestamp for ${msg.S}: ${msg.t}`);
                return;
            }
            if (barStartMs % barSubscription.intervalMs !== 0) {
                console.error(`[Alpaca] Received unaligned ${barSubscription.streamTimeframe} bar timestamp for ${msg.S}: ${msg.t}`);
                return;
            }
            const bar = {
                o: msg.o,
                h: msg.h,
                l: msg.l,
                c: msg.c,
                v: msg.v,
                t: msg.t,
                etime: barStartMs + barSubscription.intervalMs,
                symbol: msg.S
            };
            if (!this._firstBarLogged.has(msg.S)) {
                this._firstBarLogged.add(msg.S);
                console.log('[Alpaca] First bar RX for', msg.S, '@', msg.t, 'OHLCV:', msg.o, msg.h, msg.l, msg.c, msg.v);
            }
            const candleRevision = msg.T === 'u';
            this.emit('ohlc', {
                candleClosed: true, candleRevision, timeframe: barSubscription.streamTimeframe,
                data: bar, priceTimestamp: bar.etime, symbol: bar.symbol,
                sourceEventTime: bar.etime, sourceEventKind: 'alpaca_minute_bar',
            });
            for (const frameState of barSubscription.requestedFrames.values()) {
                this._emitRequestedClosedBar(msg.S, {
                    closedThroughMs: bar.etime,
                    newCloseThroughMs: candleRevision ? null : bar.etime,
                }, barSubscription, frameState);
            }
            const cb = this.subscriptions.get(`bars-${msg.S}`);
            if (cb) cb(bar);
        }
    }

    _emitRequestedClosedBar(symbol, refresh, barSubscription, frameState) {
        if (frameState.timeframe === barSubscription.streamTimeframe) return;
        // A message arriving during REST must cause a fetch started after it.
        // Keep the new-close boundary separate from the revision's data window.
        frameState.pendingRefresh = frameState.pendingRefresh === null ? refresh : {
            closedThroughMs: Math.max(frameState.pendingRefresh.closedThroughMs, refresh.closedThroughMs),
            newCloseThroughMs: frameState.pendingRefresh.newCloseThroughMs === null ? refresh.newCloseThroughMs
                : refresh.newCloseThroughMs === null ? frameState.pendingRefresh.newCloseThroughMs
                    : Math.max(frameState.pendingRefresh.newCloseThroughMs, refresh.newCloseThroughMs),
        };
        if (frameState.requestedBarFetch) return;
        const requestedRefresh = frameState.pendingRefresh;
        frameState.pendingRefresh = null;

        const requestedIntervalMs = this._timeframeIntervalMs(frameState.timeframe);
        const fetchCount = ConfigLoader.getInternalsFileValue('broker.alpacaHistorical.requestedBarFetchCount');
        frameState.requestedBarFetch = this.getCandles(symbol, frameState.timeframe, fetchCount)
            .then((candles) => {
                if (this.barSubscriptions.get(symbol) !== barSubscription || barSubscription.requestedFrames.get(frameState.timeframe) !== frameState) return;
                for (const candle of candles) {
                    const startMs = Number(candle.t);
                    if (startMs + requestedIntervalMs > requestedRefresh.closedThroughMs) continue;
                    const newClose = requestedRefresh.newCloseThroughMs !== null
                        && startMs + requestedIntervalMs <= requestedRefresh.newCloseThroughMs
                        && (frameState.lastCloseEventStartMs === null || startMs > frameState.lastCloseEventStartMs);
                    const previous = frameState.emittedBars.get(startMs);
                    if (!newClose && previous && ['o', 'h', 'l', 'c', 'v'].every(field => previous[field] === candle[field])) continue;
                    const requestedBar = {
                        ...candle,
                        symbol,
                    };
                    this.emit('ohlc', {
                        candleClosed: true,
                        candleRevision: !newClose,
                        timeframe: frameState.timeframe,
                        data: requestedBar,
                        priceTimestamp: requestedBar.etime,
                        // This REST window may contain older completed bars or
                        // corrections. Its refresh was triggered by this minute bar.
                        sourceEventTime: requestedRefresh.closedThroughMs,
                        sourceEventKind: 'alpaca_rest_refresh_trigger',
                        symbol,
                    });
                    frameState.emittedBars.set(startMs, { ...candle });
                    // Recording a revision must not consume a future close event.
                    if (newClose) frameState.lastCloseEventStartMs = startMs;
                    // Retain only the broker REST window, not an unbounded history.
                    while (frameState.emittedBars.size > fetchCount) {
                        frameState.emittedBars.delete(Math.min(...frameState.emittedBars.keys()));
                    }
                }
            })
            .catch((error) => {
                if (this.barSubscriptions.get(symbol) !== barSubscription || barSubscription.requestedFrames.get(frameState.timeframe) !== frameState) return;
                this._recordStreamTruthUnavailable('ALPACA_REQUESTED_BAR_UNAVAILABLE', 'alpaca_requested_bar_unavailable', {
                    operation: 'requestedBarRefresh',
                    symbol,
                    timeframe: frameState.timeframe,
                    error: this._errorMessage(error),
                });
            })
            .finally(() => {
                if (this.barSubscriptions.get(symbol) === barSubscription && barSubscription.requestedFrames.get(frameState.timeframe) === frameState) {
                    frameState.requestedBarFetch = null;
                    if (frameState.pendingRefresh !== null) {
                        this._emitRequestedClosedBar(symbol, frameState.pendingRefresh, barSubscription, frameState);
                    }
                }
            });
    }

    _replaySubscriptions(subscriptionKeys = null) {
        if (!this.rws || !this.rws.isReady()) return;
        const trades = [], quotes = [], bars = [];
        const keys = subscriptionKeys || this.subscriptions.keys();
        for (const key of keys) {
            const [type, sym] = key.split('-');
            if (!sym) continue;
            if (type === 'trades') trades.push(sym);
            if (type === 'quotes') quotes.push(sym);
            if (type === 'bars') bars.push(sym);
        }
        if (!trades.length && !quotes.length && !bars.length) {
            console.log('[Alpaca] _replaySubscriptions: nothing to replay');
            return;
        }
        const payload = { action: 'subscribe', trades, quotes, bars, updatedBars: bars };
        console.log('[Alpaca] TX replay-subscribe:', JSON.stringify(payload));
        this.rws.send(payload);
    }
}

module.exports = AlpacaAdapter;
