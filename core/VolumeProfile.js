/**
 * VolumeProfile.js — Fabio Valentino / Auction Market Theory
 * ===========================================================
 * SOURCE: Chart Fanatics — Fabio Valentino (Robbins World Cup Top 3, 500%+ return)
 *
 * CORE CONCEPT:
 *   Market is an auction. Price moves from balance → imbalance → new balance.
 *   Volume Profile shows WHERE the market accepted price (balance)
 *   and where it moved through quickly (imbalance / low volume nodes).
 *
 * WHAT THIS MODULE PRODUCES:
 *   - POC (Point of Control): Price level with most volume = "fair price"
 *   - VAH (Value Area High): Upper bound where 70% of volume transacted
 *   - VAL (Value Area Low): Lower bound where 70% of volume transacted
 *   - Low Volume Nodes: Gaps in profile where price moves FAST
 *   - High Volume Nodes: Clusters where price consolidates
 *   - Market State: BALANCED (inside VA) vs IMBALANCED (outside VA)
 *
 * FABIO'S RULES:
 *   - Only trend follow when OUT OF BALANCE (price outside value area)
 *   - Mean revert when price goes to discount/premium and returns to POC
 *   - Low Volume Nodes = entry zones (price moves through fast, tight stops)
 *   - POC = target for mean reversion (70% probability of reaching it)
 *   - Previous day's POC/VAH/VAL = key levels for next session
 *
 * INTEGRATION:
 *   const vp = new VolumeProfile(() => ConfigLoader.get('strategies.VolumeProfile'));
 *   vp.update(candle, priceHistory);
 *   const profile = vp.getProfile();
 *   // profile = { poc, vah, val, lvns[], hvns[], marketState, ... }
 *
 * @module core/VolumeProfile
 */

'use strict';

const ConfigLoader = require('../foundation/ConfigLoader');

const { c, o, h, l, v } = require('./CandleHelper');

class VolumeProfile {
  constructor(configProvider) {
    this.configProvider = configProvider;

    // ─── INTERNAL STATE ───
    this.profile = null;          // Current computed profile
    this.unavailableReason = 'insufficient_history';
    this.previousProfile = null;  // Previous session profile (for targets)
    this.barCount = 0;
    this.lastProfileBar = -999;
    this.lastCandleTime = null;
  }

  // ═══════════════════════════════════════════════════════════════
  //  CORE API
  // ═══════════════════════════════════════════════════════════════

  /**
   * Update with new candle data
   * @param {Object} candle       — current candle
   * @param {Array}  priceHistory  — candles array, newest LAST
   */
  update(candle, priceHistory) {
    const config = this.configProvider();
    const candles = Array.isArray(priceHistory) ? priceHistory.slice(-config.sessionLookback) : [];
    let unavailableReason = candles.length < ConfigLoader.getInternalsFileValue('volumeProfile.minimumCandles')
      ? 'insufficient_history' : null;
    let minPrice = Infinity;
    let maxPrice = -Infinity;
    let measuredVolume = 0;
    if (!unavailableReason) {
      for (const cd of candles) {
        const volume = v(cd);
        if (!Number.isFinite(volume) || volume < 0) {
          unavailableReason = 'volume_unavailable';
          break;
        }
        const cdHigh = h(cd);
        const cdLow = l(cd);
        if (![o(cd), cdHigh, cdLow, c(cd)].every(Number.isFinite)
            || cdHigh < cdLow) {
          unavailableReason = 'price_range_unavailable';
          break;
        }
        measuredVolume += volume;
        minPrice = Math.min(minPrice, cdLow);
        maxPrice = Math.max(maxPrice, cdHigh);
      }
      if (!unavailableReason && measuredVolume === 0) unavailableReason = 'zero_volume';
      if (!unavailableReason && maxPrice <= minPrice) unavailableReason = 'zero_price_range';
    }
    // Invalidation is immediate, even between scheduled rebuilds. A historical
    // profile must not remain authoritative for an unavailable current window.
    if (unavailableReason) {
      if (this.profile) this.previousProfile = { ...this.profile };
      this.profile = null;
      this.unavailableReason = unavailableReason;
      return;
    }

    const latestTime = priceHistory.at(-1).t;
    const isNewBar = this.lastCandleTime === null || latestTime > this.lastCandleTime;
    if (isNewBar) {
      this.barCount++;
      this.lastCandleTime = latestTime;
    }

    // Recalculate profile periodically
    if (!this.profile || this.barCount - this.lastProfileBar >= config.recalcInterval) {
      // Save current as previous before rebuilding
      if (this.profile) {
        this.previousProfile = { ...this.profile };
      }
      this._buildProfile(candles, config, minPrice, maxPrice);
      this.lastProfileBar = this.barCount;
    } else if (!isNewBar && this.lastProfileBar === this.barCount) {
      // Replace the forming bar's profile with its updated OHLCV without
      // advancing the configured bar cadence or its previous-profile anchor.
      this._buildProfile(candles, config, minPrice, maxPrice);
    }
  }

  /**
   * Get the current volume profile data
   * @returns {Object} profile data for use by strategies
   */
  getProfile() {
    if (!this.profile) {
      return {
        available: false,
        reason: this.unavailableReason,
        poc: null,
        vah: null,
        val: null,
        lvns: [],
        hvns: [],
        marketState: 'unknown',
        bins: [],
        totalVolume: this.unavailableReason === 'zero_volume' ? 0 : null,
        previousPoc: this.previousProfile?.poc ?? null,
        previousVah: this.previousProfile?.vah ?? null,
        previousVal: this.previousProfile?.val ?? null,
      };
    }
    return this.profile;
  }

  /**
   * Check if current price is in balanced or imbalanced state
   * @param {number} price — current price
   * @returns {Object} { state: 'balanced'|'imbalanced_high'|'imbalanced_low', nearestLvn, nearestHvn }
   */
  getMarketState(price) {
    if (!this.profile) return { state: 'unknown', reason: this.unavailableReason };

    const { vah, val, poc, lvns, hvns } = this.profile;
    const { outOfBalancePct } = this.configProvider();

    let state = 'balanced';
    if (price > vah * (1 + outOfBalancePct / 100)) {
      state = 'imbalanced_high';  // Above value area = expensive, trend up
    } else if (price < val * (1 - outOfBalancePct / 100)) {
      state = 'imbalanced_low';   // Below value area = cheap, trend down
    }

    // Find nearest LVN and HVN
    let nearestLvn = null;
    let nearestLvnDist = Infinity;
    for (const lvn of lvns) {
      const dist = Math.abs(price - lvn.price);
      if (dist < nearestLvnDist) {
        nearestLvnDist = dist;
        nearestLvn = lvn;
      }
    }

    let nearestHvn = null;
    let nearestHvnDist = Infinity;
    for (const hvn of hvns) {
      const dist = Math.abs(price - hvn.price);
      if (dist < nearestHvnDist) {
        nearestHvnDist = dist;
        nearestHvn = hvn;
      }
    }

    return {
      state,
      priceRelativeToPoc: poc ? ((price - poc) / poc * 100).toFixed(2) : null,
      priceRelativeToVah: vah ? ((price - vah) / vah * 100).toFixed(2) : null,
      priceRelativeToVal: val ? ((price - val) / val * 100).toFixed(2) : null,
      nearestLvn: nearestLvn ? {
        price: nearestLvn.price,
        distance: nearestLvnDist,
        distancePct: poc ? (nearestLvnDist / poc * 100).toFixed(3) : null,
      } : null,
      nearestHvn: nearestHvn ? {
        price: nearestHvn.price,
        distance: nearestHvnDist,
      } : null,
    };
  }

  /**
   * Get target for mean reversion (POC) or trend continuation
   * @param {string} direction — 'buy' or 'sell'
   * @param {number} price — current price
   * @returns {Object} { meanReversionTarget, trendTarget, stopLevel }
   */
  getTargets(direction, price) {
    if (!this.profile) return null;

    const { poc, vah, val, lvns } = this.profile;
    const prevPoc = this.previousProfile?.poc;

    if (direction === 'buy') {
      return {
        // Mean reversion: price is below POC, target = POC (Fabio's 70% probability)
        meanReversionTarget: poc,
        // Trend: price is above VAH, target = previous POC or next HVN
        trendTarget: prevPoc && prevPoc > price ? prevPoc : vah * 1.01,
        // Stop below VAL or nearest LVN below
        stopLevel: val,
        // Entry zones: LVNs below current price (price moves fast through these)
        entryZones: lvns
          .filter(n => n.price < price)
          .sort((a, b) => b.price - a.price)
          .slice(0, 3),
      };
    } else {
      return {
        meanReversionTarget: poc,
        trendTarget: prevPoc && prevPoc < price ? prevPoc : val * 0.99,
        stopLevel: vah,
        entryZones: lvns
          .filter(n => n.price > price)
          .sort((a, b) => a.price - b.price)
          .slice(0, 3),
      };
    }
  }

  // ═══════════════════════════════════════════════════════════════
  //  PROFILE BUILDER
  // ═══════════════════════════════════════════════════════════════

  _buildProfile(candles, config, minPrice, maxPrice) {
    const range = maxPrice - minPrice;
    const binSize = range / config.numBins;

    // Build volume histogram
    // Each candle distributes its volume across the bins it touches
    const bins = new Array(config.numBins).fill(0);
    const binPrices = new Array(config.numBins);

    for (let i = 0; i < config.numBins; i++) {
      binPrices[i] = minPrice + (i + 0.5) * binSize; // Midpoint of bin
    }

    for (const cd of candles) {
      const cdHigh = h(cd);
      const cdLow = l(cd);
      const cdVol = v(cd);
      const cdClose = c(cd);
      const cdOpen = o(cd);

      // The window maximum belongs to the final bin, whose upper edge is
      // inclusive. Use those actual bins for both allocation and its divisor.
      const lowBin = Math.min(config.numBins - 1, Math.floor((cdLow - minPrice) / binSize));
      const highBin = Math.min(config.numBins - 1, Math.floor((cdHigh - minPrice) / binSize));

      const touchedBins = Math.max(1, highBin - lowBin + 1);
      const volPerBin = cdVol / touchedBins;

      // Distribute volume with emphasis on close (more volume where candle closed)
      for (let b = lowBin; b <= highBin; b++) {
        // Weight: more volume near the close price
        const overlapLow = Math.max(cdLow, minPrice + b * binSize);
        const overlapHigh = Math.min(cdHigh, minPrice + (b + 1) * binSize);
        const overlapMid = overlapLow + (overlapHigh - overlapLow) / 2;
        const distToClose = Math.abs(overlapMid - cdClose);
        const distToOpen = Math.abs(overlapMid - cdOpen);
        const minDist = Math.min(distToClose, distToOpen);
        const maxDist = cdHigh - cdLow || 1;
        const weight = 1 + (1 - minDist / maxDist); // 1-2x weight, higher near close/open

        bins[b] += volPerBin * weight;
      }
    }

    // ─── Find POC (bin with max volume) ───
    let maxVol = 0;
    let pocBin = 0;
    for (let i = 0; i < bins.length; i++) {
      if (bins[i] > maxVol) {
        maxVol = bins[i];
        pocBin = i;
      }
    }
    const poc = binPrices[pocBin];

    // ─── Calculate Value Area (70% of total volume) ───
    const totalVolume = bins.reduce((sum, b) => sum + b, 0);
    const targetVolume = totalVolume * config.valueAreaPct;

    // Start from POC, expand up and down until 70% captured
    let vaVolume = bins[pocBin];
    let vaLowBin = pocBin;
    let vaHighBin = pocBin;

    while (vaVolume < targetVolume && (vaLowBin > 0 || vaHighBin < bins.length - 1)) {
      const expandUp = vaHighBin < bins.length - 1 ? bins[vaHighBin + 1] : 0;
      const expandDown = vaLowBin > 0 ? bins[vaLowBin - 1] : 0;

      if (expandUp >= expandDown) {
        vaHighBin++;
        vaVolume += bins[vaHighBin];
      } else {
        vaLowBin--;
        vaVolume += bins[vaLowBin];
      }
    }

    const vah = binPrices[vaHighBin] + binSize / 2; // Top of upper bin
    const val = binPrices[vaLowBin] - binSize / 2;  // Bottom of lower bin

    // ─── Find Low Volume Nodes ───
    const lvnThreshold = maxVol * config.lvnThresholdPct;
    const lvns = [];
    for (let i = 1; i < bins.length - 1; i++) {
      // LVN = bin significantly lower than neighbors
      if (bins[i] < lvnThreshold && bins[i] < bins[i - 1] * ConfigLoader.getInternalsFileValue('volumeProfile.lvnNeighborVolumeRatio') && bins[i] < bins[i + 1] * ConfigLoader.getInternalsFileValue('volumeProfile.lvnNeighborVolumeRatio')) {
        lvns.push({
          price: binPrices[i],
          volume: bins[i],
          volumePct: (bins[i] / maxVol * 100).toFixed(1),
          binIndex: i,
        });
      }
    }

    // ─── Find High Volume Nodes ───
    const hvnThreshold = maxVol * config.hvnThresholdPct;
    const hvns = [];
    for (let i = 0; i < bins.length; i++) {
      if (bins[i] >= hvnThreshold && i !== pocBin) {
        hvns.push({
          price: binPrices[i],
          volume: bins[i],
          volumePct: (bins[i] / maxVol * 100).toFixed(1),
          binIndex: i,
        });
      }
    }

    // ─── Determine current market state ───
    const currentPrice = c(candles[candles.length - 1]);
    let marketState = 'balanced';
    if (currentPrice > vah) {
      marketState = 'imbalanced_high';
    } else if (currentPrice < val) {
      marketState = 'imbalanced_low';
    }

    // ─── Store profile ───
    this.unavailableReason = null;
    this.profile = {
      available: true,
      reason: null,
      poc,
      vah,
      val,
      lvns,
      hvns,
      marketState,
      currentPrice,
      rangeHigh: maxPrice,
      rangeLow: minPrice,
      binSize,
      totalVolume,
      valueAreaVolumePct: ((vaVolume / totalVolume) * 100).toFixed(1),
      bins: bins.map((vol, i) => ({
        price: binPrices[i],
        volume: vol,
        isVA: i >= vaLowBin && i <= vaHighBin,
        isPoc: i === pocBin,
      })),
      // Previous session data for targets
      previousPoc: this.previousProfile?.poc || null,
      previousVah: this.previousProfile?.vah || null,
      previousVal: this.previousProfile?.val || null,
      // Timestamp
      calculatedAt: this.barCount,
      candlesUsed: candles.length,
    };
  }

  /**
   * Get a human-readable summary for logging
   */
  getSummary() {
    if (!this.profile) return `Volume profile unavailable: ${this.unavailableReason}`;

    const p = this.profile;
    return `VP: POC=${p.poc?.toFixed(0)} | VAH=${p.vah?.toFixed(0)} | VAL=${p.val?.toFixed(0)} | ` +
      `State=${p.marketState} | LVNs=${p.lvns.length} | HVNs=${p.hvns.length} | ` +
      `Price=${p.currentPrice?.toFixed(0)} | VA=${p.valueAreaVolumePct}%`;
  }

  /**
   * Check if a strategy should be allowed based on market state
   * Fabio's rule: trend follow ONLY when out of balance
   * @param {string} strategyType — 'trend' or 'reversion'
   * @param {number} price
   * @returns {Object} { allowed, reason }
   */
  filterStrategy(strategyType, price) {
    if (!this.profile) return { allowed: true, reason: `Volume profile unavailable: ${this.unavailableReason}` };

    const state = this.getMarketState(price);

    if (strategyType === 'trend') {
      // Trend following only allowed when OUT of balance
      if (state.state === 'balanced') {
        return {
          allowed: false,
          reason: `Trend blocked: Price inside value area (${state.priceRelativeToPoc}% from POC)`,
        };
      }
      return {
        allowed: true,
        reason: `Trend allowed: ${state.state} (${state.priceRelativeToPoc}% from POC)`,
      };
    }

    if (strategyType === 'reversion') {
      // Mean reversion only allowed when IN balance or returning to balance
      if (state.state !== 'balanced') {
        // Allow if price is heading back toward POC
        return {
          allowed: true,
          reason: `Reversion allowed: Price ${state.state}, target POC at ${this.profile.poc?.toFixed(0)}`,
        };
      }
      return {
        allowed: true,
        reason: `Reversion allowed: Balanced market`,
      };
    }

    return { allowed: true, reason: 'Unknown strategy type' };
  }
}

module.exports = VolumeProfile;
