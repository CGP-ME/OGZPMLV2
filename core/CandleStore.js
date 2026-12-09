/**
 * CandleStore - Phase 1 of Modular Architecture Refactor
 *
 * PURPOSE: Stores candles by symbol and timeframe. That's it.
 * Pure data structure, no external deps.
 *
 * Self-contained: Yes - pure data structure, no external deps.
 * Hot-swap: Yes - can swap storage backend (memory, redis, sqlite).
 *
 * @see ogz-meta/REFACTOR-PLAN-2026-02-27.md
 */

const { ContractValidator } = require('./ContractValidator');
const { c: _c, t: _t } = require('./CandleHelper');

class CandleStore {
  constructor(config) {
    this.config = {
      maxCandles: config.maxCandles,
      validator: config.validator ?? null
    };
    this.historyRequirements = config.historyRequirements || (() => []);

    // Primary storage: Map<symbol, Map<timeframe, candle[]>>
    this.store = new Map();

    // Contract validation (monitor mode - log but don't throw)
    this.validator = this.config.validator || ContractValidator.createMonitor();
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // STORE OPERATIONS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Add a single candle to the store
   * @param {string} symbol - Trading pair (e.g., 'BTC-USD')
   * @param {string} timeframe - Candle timeframe (e.g., '1m', '5m', '15m')
   * @param {Object} candle - OHLCV candle object
   */
  addCandle(symbol, timeframe, candle) {
    // Validate candle contract
    this.validator.validateCandle(candle);

    // Ensure symbol exists in store
    if (!this.store.has(symbol)) {
      this.store.set(symbol, new Map());
    }

    const symbolStore = this.store.get(symbol);

    // Ensure timeframe exists for symbol
    if (!symbolStore.has(timeframe)) {
      symbolStore.set(timeframe, []);
    }

    const candles = symbolStore.get(timeframe);

    const candleTime = _t(candle);
    let index = candles.length;
    while (index > 0 && _t(candles[index - 1]) > candleTime) {
      index -= 1;
    }
    if (index > 0 && _t(candles[index - 1]) === candleTime) {
      candles[index - 1] = candle;
    } else {
      candles.splice(index, 0, candle);
    }
    this._retainRequestedHistory(symbol, timeframe);
  }

  _retainRequestedHistory(symbol, timeframe) {
    const candles = this._getCandles(symbol, timeframe);
    this.store.get(symbol)?.set(timeframe, this._selectRetained(candles, timeframe));
  }

  _selectRetained(candles, timeframe) {
    const keep = new Set();
    let working = this.config.maxCandles;
    for (let i = candles.length - 1; i >= 0 && working > 0; i--) {
      if (candles[i].historyOnly === true) continue;
      keep.add(i);
      working--;
    }
    for (const request of this.historyRequirements(timeframe)) {
      // Keep one in-flight interval beside the requested completed history.
      let remaining = request.requiredBars > 0 ? request.requiredBars + 1 : 0;
      for (let i = candles.length - 1; i >= 0 && remaining > 0; i--) {
        if (!request.accepts(candles[i])) continue;
        keep.add(i);
        remaining--;
      }
    }
    return candles.filter((_, i) => keep.has(i));
  }

  getHydrationLimit(timeframe) {
    return Math.max(this.config.maxCandles,
      ...this.historyRequirements(timeframe).map(request => request.fetchBars));
  }

  getRetainedCandles(symbol, timeframe) {
    this._retainRequestedHistory(symbol, timeframe);
    return [...this._getCandles(symbol, timeframe)];
  }

  /**
   * Add multiple candles at once (for batch loading)
   * @param {string} symbol - Trading pair
   * @param {string} timeframe - Candle timeframe
   * @param {Array} candles - Array of OHLCV candles
   */
  addCandles(symbol, timeframe, candles) {
    const merged = new Map(this._getCandles(symbol, timeframe).map(candle => [_t(candle), candle]));
    for (const candle of candles) {
      this.validator.validateCandle(candle);
      merged.set(_t(candle), candle);
    }
    if (!this.store.has(symbol)) this.store.set(symbol, new Map());
    this.store.get(symbol).set(timeframe, this._selectRetained(
      [...merged.values()].sort((left, right) => _t(left) - _t(right)), timeframe
    ));
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // RETRIEVE OPERATIONS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Get candles for a symbol/timeframe
   * @param {string} symbol - Trading pair
   * @param {string} timeframe - Candle timeframe
   * @param {number} limit - Optional limit on number of candles (most recent)
   * @returns {Array} Array of OHLCV candles
   */
  getCandles(symbol, timeframe, limit = this.config.maxCandles) {
    const candles = this._getCandles(symbol, timeframe).filter(candle => candle.historyOnly !== true);
    if (limit && limit > 0) {
      return candles.slice(-limit);
    }
    return candles.slice(-this.config.maxCandles);
  }

  /**
   * Get the most recent candle
   * @param {string} symbol - Trading pair
   * @param {string} timeframe - Candle timeframe
   * @returns {Object|null} Latest candle or null
   */
  getLatestCandle(symbol, timeframe) {
    const candles = this._getCandles(symbol, timeframe);
    return candles.length > 0 ? candles[candles.length - 1] : null;
  }

  /**
   * Get candle at specific timestamp
   * @param {string} symbol - Trading pair
   * @param {string} timeframe - Candle timeframe
   * @param {number} timestamp - Unix timestamp
   * @returns {Object|null} Candle at timestamp or null
   */
  getCandleAt(symbol, timeframe, timestamp) {
    const candles = this._getCandles(symbol, timeframe);
    return candles.find(c => _t(c) === timestamp) || null;
  }

  /**
   * Get latest close price
   * @param {string} symbol - Trading pair
   * @param {string} timeframe - Candle timeframe
   * @returns {number|null} Latest close price or null
   */
  getLatestPrice(symbol, timeframe) {
    const candle = this.getLatestCandle(symbol, timeframe);
    return candle ? _c(candle) : null;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // METADATA
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Get all symbols in the store
   * @returns {Array} Array of symbol strings
   */
  getSymbols() {
    return Array.from(this.store.keys());
  }

  /**
   * Get all timeframes for a symbol
   * @param {string} symbol - Trading pair
   * @returns {Array} Array of timeframe strings
   */
  getTimeframes(symbol) {
    const symbolStore = this.store.get(symbol);
    return symbolStore ? Array.from(symbolStore.keys()) : [];
  }

  /**
   * Get candle count for a symbol/timeframe
   * @param {string} symbol - Trading pair
   * @param {string} timeframe - Candle timeframe
   * @returns {number} Number of candles stored
   */
  getCandleCount(symbol, timeframe) {
    return this._getCandles(symbol, timeframe).length;
  }

  /**
   * Check if we have minimum candles for analysis
   * @param {string} symbol - Trading pair
   * @param {string} timeframe - Candle timeframe
   * @param {number} minRequired - Minimum candles required
   * @returns {boolean}
   */
  hasMinimumCandles(symbol, timeframe, minRequired) {
    return this.getCandleCount(symbol, timeframe) >= minRequired;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MAINTENANCE
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Clear all candles for a symbol/timeframe
   */
  clear(symbol = null, timeframe = null) {
    if (!symbol) {
      this.store.clear();
    } else if (!timeframe) {
      this.store.delete(symbol);
    } else {
      const symbolStore = this.store.get(symbol);
      if (symbolStore) {
        symbolStore.delete(timeframe);
      }
    }
  }

  /**
   * Filter out stale candles (older than threshold)
   * @param {string} symbol - Trading pair
   * @param {string} timeframe - Candle timeframe
   * @param {number} maxAgeMs - Maximum age in milliseconds
   * @returns {number} Number of candles removed
   */
  filterStale(symbol, timeframe, maxAgeMs) {
    const candles = this._getCandles(symbol, timeframe);
    const cutoff = Date.now() - maxAgeMs;
    const originalLength = candles.length;

    const filtered = candles.filter(c => _t(c) > cutoff);

    if (filtered.length !== originalLength) {
      this.store.get(symbol).set(timeframe, filtered);
    }

    return originalLength - filtered.length;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // INTERNAL
  // ═══════════════════════════════════════════════════════════════════════════

  _getCandles(symbol, timeframe) {
    const symbolStore = this.store.get(symbol);
    if (!symbolStore) return [];
    return symbolStore.get(timeframe) || [];
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // FACTORY METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Create a CandleStore with custom max candles
   */
  static create(maxCandles) {
    return new CandleStore({ maxCandles });
  }

  /**
   * Create a CandleStore from existing price history array
   * (For migration from run-empire-v2.js priceHistory)
   */
  static fromArray(symbol, timeframe, candles, config) {
    const store = new CandleStore(config);
    store.addCandles(symbol, timeframe, candles);
    return store;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PERSISTENCE (load/save to disk)
  // ═══════════════════════════════════════════════════════════════════════════

  // Cache only completed native observations with a known acquisition path.
  // Market history is keyed by venue, symbol and frame, independently of account.
  _isCompletedNative(candle, brokerId, symbol, timeframe) {
    const match = /^(\d+)(m|h|d)$/.exec(timeframe);
    const interval = match ? Number(match[1]) * { m: 60000, h: 3600000, d: 86400000 }[match[2]] : 0;
    return interval > 0 && candle?.brokerId === brokerId && candle.symbol === symbol
      && candle.timeframe === timeframe && candle.historyComplete === true
      && ['broker_native', 'broker_rest'].includes(candle.historyOrigin)
      && Number.isInteger(candle.t) && candle.t > 1000000000000
      && Number.isInteger(candle.etime) && candle.etime === candle.t + interval
      && Number.isInteger(candle.historyObservedAt) && candle.historyObservedAt >= candle.etime
      && [candle.o, candle.h, candle.l, candle.c].every(value => Number.isFinite(value) && value > 0)
      && Number.isFinite(candle.v) && candle.v >= 0
      && candle.h >= Math.max(candle.o, candle.l, candle.c)
      && candle.l <= Math.min(candle.o, candle.h, candle.c);
  }

  loadFromDisk(filePath, brokerId, symbol, timeframe) {
    const fs = require('fs');
    const receipt = { brokerId, symbol, timeframe, source: 'native_history_cache', candles: [] };
    try {
      if (!fs.existsSync(filePath)) return { ...receipt, status: 'absent' };
      const saved = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (saved?.schemaVersion !== 3 || saved.unit !== 'ms' || !saved.histories
          || typeof saved.histories !== 'object' || Array.isArray(saved.histories)) {
        return { ...receipt, status: 'unverified_legacy_cache' };
      }
      const slot = saved.histories[JSON.stringify([brokerId, symbol, timeframe])];
      if (!slot) return { ...receipt, status: 'absent' };
      if (!Array.isArray(slot) || slot.some(c => !this._isCompletedNative(c, brokerId, symbol, timeframe))) {
        return { ...receipt, status: 'invalid_native_history' };
      }
      return { ...receipt, status: 'loaded', candles: slot };
    } catch (error) {
      return { ...receipt, status: 'read_failed', error: error.message };
    }
  }

  saveToDisk(filePath) {
    const fs = require('fs');
    try {
      let container = { schemaVersion: 3, savedAt: 0, unit: 'ms', histories: {} };
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (parsed?.schemaVersion === 3 && parsed.unit === 'ms'
            && parsed.histories && typeof parsed.histories === 'object' && !Array.isArray(parsed.histories)) {
          container = parsed;
        } else {
          // Preserve old evidence without assigning native provenance to it.
          container.legacy = parsed;
        }
      }
      const slots = [];
      for (const [symbol, byFrame] of this.store) {
        for (const timeframe of byFrame.keys()) {
          const retained = this.getRetainedCandles(symbol, timeframe);
          for (const brokerId of new Set(retained.map(c => c.brokerId))) {
            const candles = retained.filter(c => this._isCompletedNative(c, brokerId, symbol, timeframe));
            if (!candles.length) continue;
            const key = JSON.stringify([brokerId, symbol, timeframe]);
            const prior = container.histories[key];
            if (prior && (!Array.isArray(prior) || prior.some(c => !this._isCompletedNative(c, brokerId, symbol, timeframe)))) {
              return { success: false, source: 'native_history_cache', error: 'invalid_existing_slot', brokerId, symbol, timeframe };
            }
            const merged = new Map((prior || []).map(c => [c.t, c]));
            for (const candle of candles) {
              if (!merged.has(candle.t) || merged.get(candle.t).historyObservedAt <= candle.historyObservedAt) merged.set(candle.t, candle);
            }
            container.histories[key] = this._selectRetained([...merged.values()].sort((a, b) => a.t - b.t), timeframe);
            slots.push({ brokerId, symbol, timeframe, candles: container.histories[key].length });
          }
        }
      }
      container.savedAt = Date.now();
      const { writeJsonCompactAtomic } = require('./AtomicWrite');
      writeJsonCompactAtomic(filePath, container);
      return { success: true, source: 'native_history_cache', slots, legacyPreserved: 'legacy' in container };
    } catch (error) {
      // A failed read/write leaves the published cache intact; caller records it.
      return { success: false, source: 'native_history_cache', error: error.message };
    }
  }

}

module.exports = { CandleStore };
