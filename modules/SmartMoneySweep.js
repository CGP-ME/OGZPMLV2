/**
 * SmartMoneySweep.js — OGZPrime Strategy Module
 * ==============================================================
 * Port of SmartMoneySweep v4 PineScript to Node.js.
 * PineScript answer key: TSLA 15m, 207 trades, PF 1.555.
 *
 * ARCHITECTURE:
 *   Self-contained module. Computes its own Volume Profile (VAH/VAL/POC/LVN),
 *   IVB range, candle classification (absorption/initiative/CVD/exhaustion),
 *   sweep detection, and confidence scoring — all from raw candle history.
 *   No external indicator dependencies except ATR for TP calculation.
 *
 * INTEGRATION:
 *   const sms = new SmartMoneySweep(() => config);
 *   const signal = sms.update(candle, priceHistory);
 *   // signal = { direction, confidence, reason, conditionsMet, overrideLevels, ... } or null
 *
 * @module modules/SmartMoneySweep
 */

'use strict';

const ConfigLoader = require('../foundation/ConfigLoader');
const { getNYTimeParts } = require('../foundation/MarketCalendar');

const { c, o, h, l, v, t } = require('../core/CandleHelper');

function isFinitePositivePrice(value) {
  return Number.isFinite(value) && value > 0;
}

function hasValidExitGeometry(direction, entry, levels) {
  if (!levels || !isFinitePositivePrice(entry)) return false;
  const { stopLoss, takeProfit } = levels;
  if (![stopLoss, takeProfit].every(isFinitePositivePrice)) return false;
  if (direction === 'buy') return stopLoss < entry && takeProfit > entry;
  if (direction === 'sell') return stopLoss > entry && takeProfit < entry;
  return false;
}

function requireFiniteConfig(config, key) {
  const value = config[key];
  if (!Number.isFinite(value)) {
    throw new Error(`[SmartMoneySweep] config.${key} must be a finite number`);
  }
  return value;
}

class SmartMoneySweep {
  constructor(configProvider) {
    this.configProvider = configProvider;
    this._applyConfig(this.configProvider());

    // ─── Internal State ───
    this.ivbHigh = null;
    this.ivbLow = null;
    this.ivbLocked = false;
    this.ivbBarCount = 0;
    this.ivbDirection = 0;  // 0=none, 1=long, -1=short
    this.ivbCoverage = null;
    this.sessionDay = '';

    this.cvd = 0;

    this.consumedLongSweeps = new Set();
    this.consumedShortSweeps = new Set();
    this.candleTimes = new WeakMap();
    this.lastObservedCandleTime = null;
    this.observationDay = '';
    this.sessionCandles = new Map();
    this.sessionCvdAtStart = 0;

  }

  _applyConfig(config) {
    // ─── Volume Profile Config ───
    this.minimumHistoryBars = requireFiniteConfig(config, 'minimumHistoryBars');
    this.vpDays = requireFiniteConfig(config, 'vpDays');
    this.vpBins = requireFiniteConfig(config, 'vpBins');
    this.valueAreaPct = requireFiniteConfig(config, 'valueAreaPct');
    this.bodyWeightPct = requireFiniteConfig(config, 'bodyWeightPct');
    this.lvnPctile = requireFiniteConfig(config, 'lvnPctile');

    // ─── IVB Config ───
    const ivbWindowChanged = this.ivbMinutes !== undefined && (
      this.ivbMinutes !== config.ivbMinutes
      || this.cashSessionStart !== config.cashSessionStartHour
      || this.cashSessionStartMin !== config.cashSessionStartMinute
    );
    this.ivbMinutes = requireFiniteConfig(config, 'ivbMinutes');
    this.cashSessionStart = requireFiniteConfig(config, 'cashSessionStartHour');
    this.cashSessionStartMin = requireFiniteConfig(config, 'cashSessionStartMinute');
    this.cashSessionEndHour = requireFiniteConfig(config, 'cashSessionEndHour');
    this.cashSessionEndMin = requireFiniteConfig(config, 'cashSessionEndMinute');
    // The retained range and first breakout belong to this configured interval.
    // Rebuild only IVB state from the next native snapshot when its bounds change.
    if (ivbWindowChanged) this.resetDaily();

    // ─── Candle Classification Config ───
    this.volAvgLen = requireFiniteConfig(config, 'volAvgLen');
    this.absorbBodyPct = requireFiniteConfig(config, 'absorbBodyPct');
    this.absorbWickPct = requireFiniteConfig(config, 'absorbWickPct');
    this.absorbVolMult = requireFiniteConfig(config, 'absorbVolMult');
    this.initBodyPct = requireFiniteConfig(config, 'initBodyPct');
    // Progress thresholds (relaxed versions)
    this.absorbBodyProgPct = requireFiniteConfig(config, 'absorbBodyProgPct');
    this.absorbWickProgPct = requireFiniteConfig(config, 'absorbWickProgPct');
    this.absorbVolProgMult = requireFiniteConfig(config, 'absorbVolProgMult');
    this.initBodyProgPct = requireFiniteConfig(config, 'initBodyProgPct');

    // ─── CVD Config ───
    this.cvdDivLen = requireFiniteConfig(config, 'cvdDivLen');

    // ─── Exit Config ───
    this.atrLen = requireFiniteConfig(config, 'atrLen');
    this.lowConvATRMult = requireFiniteConfig(config, 'lowConvATRMult');
    this.midConvATRMult = requireFiniteConfig(config, 'midConvATRMult');
    this.highConvATRMult = requireFiniteConfig(config, 'highConvATRMult');
    this.slBufferPct = requireFiniteConfig(config, 'slBufferPct');
    this.maxLossPct = requireFiniteConfig(config, 'maxLossPct');
    this.maxHoldBars = requireFiniteConfig(config, 'maxHoldBars');

    // ─── Session Filter ───
    this.useSessionFilter = config.useSessionFilter;
    this.validSessionStartHour = requireFiniteConfig(config, 'validSessionStartHour');
    this.validSessionStartMin = requireFiniteConfig(config, 'validSessionStartMinute');
    this.validSessionEndHour = requireFiniteConfig(config, 'validSessionEndHour');
    this.validSessionEndMin = requireFiniteConfig(config, 'validSessionEndMinute');

    // ─── Debug Mode ───
    this.DEBUG = config.debug === true;

    // ─── VP slice config ───
    this.sweepMaxOffset = requireFiniteConfig(config, 'sweepMaxOffset');
    this.vpRthOnly = config.vpRthOnly;
    this.vpLookbackBars = requireFiniteConfig(config, 'vpLookbackBars');

    // Conviction ladder is config-owned so tournament arms can sweep the SMS gate
    // and confidence shape without changing strategy code.
    this.minConditionsGate = requireFiniteConfig(config, 'minConditionsGate');
    this.tierHigh = requireFiniteConfig(config, 'tierHigh');
    this.tierMid = requireFiniteConfig(config, 'tierMid');
    this.tierFloor = requireFiniteConfig(config, 'tierFloor');
    this.breakHigh = requireFiniteConfig(config, 'breakHigh');
    this.breakMid = requireFiniteConfig(config, 'breakMid');
    this.confidenceMode = config.confidenceMode;
    if (!['tiered', 'continuous'].includes(this.confidenceMode)) {
      throw new Error('[SmartMoneySweep] config.confidenceMode must be tiered or continuous');
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // CORE API — Called by StrategyOrchestrator
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Feed a new candle + full price history. Returns signal or null.
   * @param {Object} candle - Latest candle { c/close, o/open, h/high, l/low, v/volume, t/timestamp }
   * @param {Array} priceHistory - Full candle array, newest LAST
   * @returns {Object|null} { direction, confidence, reason, conditionsMet, overrideLevels } or null
   */
  getHistoryRequirement(timeframe) {
    this._applyConfig(this.configProvider());
    const minutes = this._timeframeMinutes(timeframe);
    const requiredBars = this.vpLookbackBars > 0 ? this.vpLookbackBars
      : minutes > 0 ? this.vpDays * Math.round(390 / minutes) : 0;
    const cashMinutes = (this.cashSessionEndHour - this.cashSessionStart) * 60
      + this.cashSessionEndMin - this.cashSessionStartMin;
    return {
      strategyName: 'SmartMoneySweep', requiredBars,
      // This is a request size, not a claim that the provider can supply it.
      fetchBars: this.vpRthOnly && requiredBars > 0 && cashMinutes > 0
        ? Math.ceil(requiredBars * 1440 / cashMinutes) + Math.ceil(1440 / minutes)
        : requiredBars,
      accepts: candle => !this.vpRthOnly || this._inCashSession(this._getCandleTime(candle)),
    };
  }

  describeHistory(candle, history) {
    const request = this.getHistoryRequirement(candle.timeframe);
    const rows = history?.candles || [];
    const qualified = rows.filter(request.accepts);
    const reason = !history ? 'native_history_unavailable'
      : request.requiredBars <= 0 ? 'profile_count_unavailable'
      : qualified.length < request.requiredBars ? 'profile_history_incomplete' : null;
    return {
      strategyName: 'SmartMoneySweep', source: history?.source ?? null,
      symbol: candle.symbol, timeframe: candle.timeframe, brokerId: candle.brokerId,
      cutoff: history?.cutoff ?? null, status: reason ? 'unavailable' : 'ready', reason,
      required: request.requiredBars, available: rows.length, qualified: qualified.length,
      selected: reason ? 0 : request.requiredBars,
    };
  }

  update(candle, priceHistory, history, nativeSnapshot, minimumHistory = 1) { return this._update(candle, priceHistory, true, history, nativeSnapshot, minimumHistory); }

  observe(candle, priceHistory, history, nativeSnapshot, minimumHistory = 1) { return this._update(candle, priceHistory, false, history, nativeSnapshot, minimumHistory); }

  _noEntry(reason, emitEntries) {
    return emitEntries ? { evaluation: { status: 'no_signal', reason } } : null;
  }

  _update(candle, priceHistory, emitEntries, history, nativeSnapshot, minimumHistory = 1, observeHistory = true) {
    this._applyConfig(this.configProvider());
    const currentDay = this._getCandleTime(candle)?.date.toISOString().slice(0, 10);
    let observationHistory = priceHistory;
    const restoredSessionBar = observeHistory && currentDay === this.observationDay
      && priceHistory?.slice(minimumHistory - 1).some(prior => t(prior) < t(candle)
        && t(prior) <= this.lastObservedCandleTime
        && this._getCandleTime(prior)?.date.toISOString().slice(0, 10) === currentDay
        && !this.sessionCandles.has(t(prior)));
    if (restoredSessionBar) {
      const available = new Map(this.sessionCandles);
      for (const prior of priceHistory) available.set(t(prior), prior);
      observationHistory = [...available.values()].sort((left, right) => t(left) - t(right));
      const firstSessionIndex = observationHistory.findIndex((prior, index) => index >= minimumHistory - 1
        && this._getCandleTime(prior)?.date.toISOString().slice(0, 10) === currentDay);
      this.lastObservedCandleTime = firstSessionIndex > 0 ? t(observationHistory[firstSessionIndex - 1]) : null;
      this.sessionCandles.clear();
      this.cvd = this.sessionCvdAtStart;
      // Rebuild observation state only. Actual consumed sweep identities stay
      // authoritative while historical observe calls cannot consume entries.
      this.resetDaily();
    }
    // Reconstruct eligible earlier observations, including the first IVB break,
    // using only native evidence available by each historical candle's end.
    for (let index = minimumHistory - 1; observeHistory && observationHistory && index < observationHistory.length - 1; index++) {
      const prior = observationHistory[index];
      const priorTime = t(prior);
      if (priorTime >= t(candle) || (this.lastObservedCandleTime != null && priorTime <= this.lastObservedCandleTime)) continue;
      const priorHistory = history?.candles ? {
        ...history, cutoff: prior.etime, candles: history.candles.filter(row => row.etime <= prior.etime),
      } : history;
      const priorSnapshot = nativeSnapshot ? { ...nativeSnapshot, candleEndTime: prior.etime } : nativeSnapshot;
      this._update(prior, observationHistory.slice(0, index + 1), false, priorHistory, priorSnapshot, minimumHistory, false);
    }
    if (this.observationDay !== currentDay) {
      this.observationDay = currentDay;
      this.sessionCandles.clear();
      this.sessionCvdAtStart = this.cvd;
    }
    this.sessionCandles.set(t(candle), candle);
    this.historyStatus = this.describeHistory(candle, history);
    if (this.historyStatus.status !== 'ready') return this._noEntry(this.historyStatus.reason, emitEntries);
    if (!priceHistory || priceHistory.length < this.minimumHistoryBars) return this._noEntry(`Sweep history requires ${this.minimumHistoryBars} candles; received ${priceHistory?.length || 0}`, emitEntries);

    const tfMinutes = this._timeframeMinutes(candle.timeframe);
    if (tfMinutes == null || tfMinutes <= 0) return this._noEntry(`Sweep timeframe ${candle.timeframe} has no valid duration`, emitEntries);

    // ─── Step 1: Volume Profile ───
    const vpSlice = this._buildVpSlice(history.candles, this.historyStatus.required);
    const vp = this._computeVolumeProfile(vpSlice);
    if (!vp) return this._noEntry('Native history did not produce a usable volume profile', emitEntries);
    // Unavailable history has not been observed by the strategy. Let restored
    // native history supply those observations before the next current decision.
    this.lastObservedCandleTime = t(candle);

    // ─── Step 2: IVB ───
    this._updateIVB(candle, nativeSnapshot);

    // ─── Helpers ───
    const volAvg = this._smaVolume(priceHistory, this.volAvgLen);
    const atrVal = this._computeATR(priceHistory, this.atrLen);

    // ─── Session filter ───
    const candleTime = this._getCandleTime(candle);
    const inCash = this._inCashSession(candleTime);
    const inValid = this.useSessionFilter ? this._inValidSession(candleTime) : true;

    // ─── Step 3: Classify the current candle and configured sweep history ───
    if (priceHistory.length < 5) return this._noEntry('Sweep candle classification requires five candles', emitEntries);
    const cc = []; // index 0 = current; other indices are prior-candle offsets
    for (let i = 0; i <= this.sweepMaxOffset && i < priceHistory.length; i++) {
      const idx = priceHistory.length - 1 - i;
      cc.push(this._classifyCandle(priceHistory[idx], volAvg));
    }

    // ─── CVD ───
    this._updateCVD(candle);
    const cvdResult = this._computeCVDDivergence(priceHistory);

    // ─── Exhaustion ───
    const exh = this._detectExhaustion(priceHistory);

    // ─── Step 4: Sweep Detection ───
    // Check configured prior bars for a wick beyond a level and a close back
    const sweeps = this._detectSweeps(priceHistory, vp);

    let sweepBarIdxL = -1;
    let sweepBarIdxS = -1;
    let rawL = 0;
    let rawS = 0;
    for (const [offset, sweep] of Object.entries(sweeps)) {
      if (sweep.long) {
        rawL++;
        if (sweepBarIdxL === -1) sweepBarIdxL = Number(offset);
      }
      if (sweep.short) {
        rawS++;
        if (sweepBarIdxS === -1) sweepBarIdxS = Number(offset);
      }
    }

    // ─── DEBUG: Sweep Detection Stats ───
    if (this.DEBUG && (rawL > 0 || rawS > 0)) {
      console.log(`[SMS-SWEEP] candle=${t(candle)} | ${rawL}L/${rawS}S raw | inCash=${inCash} inValid=${inValid} | VAL=${vp.val.toFixed(2)} VAH=${vp.vah.toFixed(2)}`);
    }

    // ─── Step 5: Confidence Scoring ───
    const sweepLongAny = sweepBarIdxL !== -1 && inCash && inValid;
    const sweepShortAny = sweepBarIdxS !== -1 && inCash && inValid;

    let longResult = null;
    let shortResult = null;

    if (sweepLongAny) {
      longResult = this._scoreLong(cc, sweepBarIdxL, vp, cvdResult, exh, priceHistory);
    }
    if (sweepShortAny) {
      shortResult = this._scoreShort(cc, sweepBarIdxS, vp, cvdResult, exh, priceHistory);
    }

    // ─── Step 6: Entry Validation ───
    // Native candle identity survives a rolling working window. Keep consumed
    // identities only while those candles remain eligible sweep offsets.
    const earliestSweepTime = t(priceHistory[Math.max(0, priceHistory.length - 1 - this.sweepMaxOffset)]);
    for (const consumed of [this.consumedLongSweeps, this.consumedShortSweeps]) {
      for (const time of consumed) if (time < earliestSweepTime) consumed.delete(time);
    }
    const currentLongSweepTime = sweepBarIdxL === -1 ? null : t(priceHistory[priceHistory.length - 1 - sweepBarIdxL]);
    const currentShortSweepTime = sweepBarIdxS === -1 ? null : t(priceHistory[priceHistory.length - 1 - sweepBarIdxS]);

    const longFresh = sweepLongAny && !this.consumedLongSweeps.has(currentLongSweepTime);
    const shortFresh = sweepShortAny && !this.consumedShortSweeps.has(currentShortSweepTime);

    // NO BINARY GATES: sweep detected + fresh = signal flows through
    // Confidence score reflects progress toward conditions, position sizer handles allocation
    const longValid = longFresh && longResult !== null;
    const shortValid = shortFresh && shortResult !== null;

    // Pick the stronger signal if both fire
    let winner = null;
    if (longValid && shortValid) {
      // Total score = conditionsMet * 100 + confidence
      const longScore = longResult.conditionsMet * 100 + longResult.rawConfidence;
      const shortScore = shortResult.conditionsMet * 100 + shortResult.rawConfidence;
      winner = longScore >= shortScore ? 'long' : 'short';
    } else if (longValid) {
      winner = 'long';
    } else if (shortValid) {
      winner = 'short';
    }

    if (!winner) return this._noEntry(!inCash
      ? 'Current candle is outside the configured cash session'
      : !inValid ? 'Current candle is outside the configured entry session'
      : !sweepLongAny && !sweepShortAny ? 'No qualifying sweep of a profile or session level'
      : !longFresh && !shortFresh ? 'Qualifying sweeps have already been consumed'
      : 'Fresh sweep has no qualifying directional score', emitEntries);

    const result = winner === 'long' ? longResult : shortResult;
    const direction = winner === 'long' ? 'buy' : 'sell';
    if (result.conditionsMet < this.minConditionsGate) return this._noEntry(`Sweep meets ${result.conditionsMet} conditions; configured minimum is ${this.minConditionsGate}`, emitEntries);

    // ─── Step 7: Compute SL/TP BEFORE consuming sweep ───
    // _computeExitLevels returns null when ATR is unusable (warmup or bad data).
    // Order matters: must validate levels BEFORE marking sweep consumed, otherwise
    // we burn the sweep without emitting a signal and lose it on the next candle.
    const price = c(candle);
    const levels = this._computeExitLevels(direction, price, priceHistory, atrVal, vp, result.conditionsMet);
    if (!levels) return this._noEntry(`Sweep ${direction} entry has no valid ATR/profile exit geometry`, emitEntries);

    if (!emitEntries) return null;

    // Mark sweep as consumed (only after exit levels validated)
    if (winner === 'long') this.consumedLongSweeps.add(currentLongSweepTime);
    if (winner === 'short') this.consumedShortSweeps.add(currentShortSweepTime);

    // DEBUG: Log computed exit levels
    console.log(`[SMS-LEVELS] price=$${price?.toFixed(2)} SL=$${levels?.stopLoss?.toFixed(2)} TP=$${levels?.takeProfit?.toFixed(2)}`);

    const normalizedConf = this._normalizeConfidence(result);

    return {
      direction,
      confidence: normalizedConf,
      reason: `SMS ${direction.toUpperCase()}: ${result.conditionsMet}/7 conditions, ` +
              `${result.rawConfidence.toFixed(0)}% progress | ${result.details.join(', ')}`,
      conditionsMet: result.conditionsMet,
      rawConfidence: result.rawConfidence,
      overrideLevels: levels,
      signalData: {
        vah: vp.vah,
        val: vp.val,
        poc: vp.poc,
        ivbHigh: this.ivbHigh,
        ivbLow: this.ivbLow,
        ivbDirection: this.ivbDirection,
        ivbCoverage: this.ivbCoverage,
        profileBias: vp.profileBias,
        conditionsMet: result.conditionsMet,
        rawConfidence: result.rawConfidence,
      }
    };
  }

  _normalizeConfidence(result) {
    if (this.confidenceMode === 'continuous') {
      const conditionProgress = Math.max(0, Math.min(result.conditionsMet / 7, 1));
      const rawProgress = Math.max(0, Math.min(result.rawConfidence / 100, 1));
      const blended = Math.max(conditionProgress, rawProgress);
      return this.tierFloor + (this.tierHigh - this.tierFloor) * blended;
    }
    if (result.conditionsMet >= this.breakHigh) return this.tierHigh;
    if (result.conditionsMet >= this.breakMid) return this.tierMid;
    return this.tierFloor;
  }

  /**
   * Reset daily state. Call at session open detection.
   */
  resetDaily() {
    this.ivbHigh = null;
    this.ivbLow = null;
    this.ivbLocked = false;
    this.ivbBarCount = 0;
    this.ivbDirection = 0;
    this.ivbCoverage = null;
    this.sessionDay = '';
  }

  // ═══════════════════════════════════════════════════════════════════
  // VP SLICE BUILDER — RTH filter for cleaner volume profile
  // ═══════════════════════════════════════════════════════════════════

  _buildVpSlice(priceHistory, lookbackBars) {
    if (!this.vpRthOnly) return priceHistory.slice(-lookbackBars);
    const rthCandles = [];
    for (let i = priceHistory.length - 1; i >= 0 && rthCandles.length < lookbackBars; i--) {
      if (this._inCashSession(this._getCandleTime(priceHistory[i]))) {
        rthCandles.push(priceHistory[i]);
      }
    }
    rthCandles.reverse();
    return rthCandles;
  }

  // ═══════════════════════════════════════════════════════════════════
  // VOLUME PROFILE — Body-weighted distribution (Fabio method)
  // ═══════════════════════════════════════════════════════════════════

  _computeVolumeProfile(candles) {
    if (!candles || candles.length === 0) return null;

    let vpHigh = -Infinity;
    let vpLow = Infinity;
    for (const candle of candles) {
      const hi = h(candle);
      const lo = l(candle);
      if (!isFinitePositivePrice(hi) || !isFinitePositivePrice(lo)) continue;
      if (hi > vpHigh) vpHigh = hi;
      if (lo < vpLow) vpLow = lo;
    }

    const vpRange = vpHigh - vpLow;
    if (!Number.isFinite(vpRange) || vpRange <= 0) return null;
    const binSize = vpRange / this.vpBins;

    // Build volume array with body-weighted distribution
    const vpVolume = new Float64Array(this.vpBins);
    const bW = this.bodyWeightPct / 100;

    for (const candle of candles) {
      const cH = h(candle);
      const cL = l(candle);
      const cO = o(candle);
      const cC = c(candle);
      const cV = v(candle);
      if (![cH, cL, cO, cC, cV].every(Number.isFinite)) continue;
      const bTop = Math.max(cO, cC);
      const bBot = Math.min(cO, cC);
      const cRng = cH - cL;
      if (cRng <= 0) continue;

      const sBin = Math.max(0, Math.min(Math.floor((cL - vpLow) / binSize), this.vpBins - 1));
      const eBin = Math.max(0, Math.min(Math.floor((cH - vpLow) / binSize), this.vpBins - 1));
      const bsBin = Math.max(0, Math.min(Math.floor((bBot - vpLow) / binSize), this.vpBins - 1));
      const beBin = Math.max(0, Math.min(Math.floor((bTop - vpLow) / binSize), this.vpBins - 1));
      const tBins = eBin - sBin + 1;
      const bBins = beBin - bsBin + 1;
      const wBins = tBins - bBins;
      if (tBins <= 0) continue;

      let vpbb, vpwb;
      if (wBins <= 0) {
        vpbb = cV / tBins;
        vpwb = 0;
      } else {
        vpbb = bBins > 0 ? (cV * bW) / bBins : 0;
        vpwb = (cV * (1 - bW)) / wBins;
      }

      for (let k = sBin; k <= eBin; k++) {
        const isBB = k >= bsBin && k <= beBin;
        vpVolume[k] += isBB ? vpbb : vpwb;
      }
    }

    // POC — bin with max volume
    let pocBin = 0;
    let pocVol = 0;
    for (let i = 0; i < this.vpBins; i++) {
      if (vpVolume[i] > pocVol) {
        pocVol = vpVolume[i];
        pocBin = i;
      }
    }
    const pocPrice = vpLow + (pocBin + 0.5) * binSize;

    // Total volume
    let totalVol = 0;
    for (let i = 0; i < this.vpBins; i++) totalVol += vpVolume[i];
    if (totalVol <= 0) return null;

    // Value Area — expand from POC until target% of volume captured
    const vaTargetVol = totalVol * (this.valueAreaPct / 100);
    let vahBin = pocBin;
    let valBin = pocBin;
    let vaVol = pocVol;

    while (vaVol < vaTargetVol) {
      const eUp = vahBin < this.vpBins - 1;
      const eDn = valBin > 0;
      if (!eUp && !eDn) break;
      const uV = eUp ? vpVolume[vahBin + 1] : 0;
      const dV = eDn ? vpVolume[valBin - 1] : 0;
      if (eUp && (uV >= dV || !eDn)) {
        vahBin++;
        vaVol += uV;
      } else if (eDn) {
        valBin--;
        vaVol += dV;
      } else {
        break;
      }
    }

    const vahPrice = vpLow + (vahBin + 1) * binSize;
    const valPrice = vpLow + valBin * binSize;

    // Profile shape bias
    const vpMid = (vpHigh + vpLow) / 2;
    const profileBias = pocPrice > vpMid ? 1 : pocPrice < vpMid ? -1 : 0;

    // LVN detection — bins with volume below lvnPctile threshold
    const sortedVols = Array.from(vpVolume).sort((a, b) => a - b);
    const pIdx = Math.max(0, Math.min(Math.floor(this.vpBins * (this.lvnPctile / 100)), this.vpBins - 1));
    const lvnThreshold = sortedVols[pIdx];

    const lvnLevels = [];
    for (let i = 0; i < this.vpBins; i++) {
      if (vpVolume[i] <= lvnThreshold && vpVolume[i] > 0) {
        const lp = vpLow + (i + 0.5) * binSize;
        // Only LVNs outside the value area
        if ((lp < valPrice || lp > vahPrice) && lvnLevels.length < 10) {
          lvnLevels.push(lp);
        }
      }
    }

    if (![vahPrice, valPrice, pocPrice, vpHigh, vpLow].every(isFinitePositivePrice)) return null;
    return { vah: vahPrice, val: valPrice, poc: pocPrice, profileBias, lvnLevels, vpHigh, vpLow };
  }

  // ═══════════════════════════════════════════════════════════════════
  // IVB — Initial Volume Breakout (First 30 Min Range)
  // ═══════════════════════════════════════════════════════════════════

  _updateIVB(candle, nativeSnapshot) {
    const candleTime = this._getCandleTime(candle);
    if (!candleTime) return;

    const inCash = this._inCashSession(candleTime);
    // FIX 2026-03-29: Use actual date string, not day-of-week (getUTCDay returns 0-6)
    // This ensures daily reset happens per calendar day, not per weekday
    const currentDay = candleTime.date.toISOString().slice(0, 10);


    // Keep this strategy instance's session and first-breakout state local.
    const newSession = currentDay !== this.sessionDay && inCash;
    if (newSession) {
      this.resetDaily();
      this.sessionDay = currentDay;
    }

    // Measure the configured cash-open interval from one completed native frame.
    // Calls, late first observations and entry-frame OHLC do not define its bounds.
    if (inCash && !this.ivbLocked) {
      const minuteStart = candleTime.timestamp - candleTime.date.getUTCSeconds() * 1000
        - candleTime.date.getUTCMilliseconds();
      const windowStart = minuteStart - (candleTime.minuteOfDay
        - (this.cashSessionStart * 60 + this.cashSessionStartMin)) * 60000;
      const windowEnd = windowStart + this.ivbMinutes * 60000;
      const cutoff = nativeSnapshot?.candleEndTime;
      const coverage = {
        status: 'unavailable', source: 'MultiTimeframeAdapter.captureDecisionSnapshot',
        cutoff: Number.isFinite(cutoff) ? cutoff : null,
        windowStart, windowEnd, timeframe: null, coveredMilliseconds: 0, frames: [],
      };
      this.ivbCoverage = coverage;
      let selected = null;
      if (!Number.isFinite(cutoff) || !nativeSnapshot?.candles) {
        coverage.reason = 'native_capture_unavailable';
      } else {
        // Capture order is configured native frame order; never combine frames.
        for (const [timeframe, history] of Object.entries(nativeSnapshot.candles)) {
          const rows = history.filter(row => row.historyComplete === true
            && t(row) >= windowStart && row.etime <= windowEnd && row.etime <= cutoff);
          const intervals = rows.map(row => ({ start: t(row), end: row.etime }));
          const gaps = [];
          let cursor = windowStart;
          let coveredMilliseconds = 0;
          let overlaps = false;
          for (const interval of intervals) {
            if (interval.start > cursor) gaps.push({ start: cursor, end: interval.start });
            if (interval.start < cursor) overlaps = true;
            coveredMilliseconds += Math.max(0, interval.end - Math.max(cursor, interval.start));
            cursor = Math.max(cursor, interval.end);
          }
          if (cursor < windowEnd) gaps.push({ start: cursor, end: windowEnd });
          const complete = intervals.length > 0 && gaps.length === 0 && !overlaps;
          coverage.frames.push({ timeframe, candleCount: rows.length, intervals, gaps, overlaps, coveredMilliseconds });
          if (!selected && complete) selected = { timeframe, rows, coveredMilliseconds };
        }
        coverage.reason = cutoff < windowEnd ? 'window_not_closed'
          : !selected ? 'native_window_incomplete' : null;
      }
      if (!coverage.reason) {
        this.ivbHigh = Math.max(...selected.rows.map(row => h(row)));
        this.ivbLow = Math.min(...selected.rows.map(row => l(row)));
        this.ivbBarCount = selected.rows.length;
        this.ivbLocked = true;
        coverage.status = 'ready';
        coverage.timeframe = selected.timeframe;
        coverage.coveredMilliseconds = selected.coveredMilliseconds;
      }
    }

    // IVB breakout direction (first breakout of the day)
    if (this.ivbLocked && this.ivbDirection === 0) {
      const close = c(candle);
      if (close > this.ivbHigh) this.ivbDirection = 1;
      else if (close < this.ivbLow) this.ivbDirection = -1;
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // CANDLE CLASSIFICATION
  // ═══════════════════════════════════════════════════════════════════

  _classifyCandle(candle, volAvg) {
    const cH = h(candle);
    const cL = l(candle);
    const cO = o(candle);
    const cC = c(candle);
    const cV = v(candle);
    const cRange = cH - cL;
    const cBody = Math.abs(cC - cO);
    const uWick = cH - Math.max(cO, cC);
    const lWick = Math.min(cO, cC) - cL;

    const bodyPct = cRange > 0 ? (cBody / cRange) * 100 : 0;
    const lWickPct = cRange > 0 ? (lWick / cRange) * 100 : 0;
    const uWickPct = cRange > 0 ? (uWick / cRange) * 100 : 0;
    const isBullish = cC > cO;
    const isBearish = cC < cO;

    // Absorption MET — high volume, small body or big wick = rejection
    const absorbMet = cV > volAvg * this.absorbVolMult && (
      bodyPct < this.absorbBodyPct || lWickPct > this.absorbWickPct || uWickPct > this.absorbWickPct
    );

    // Absorption IN PROGRESS — relaxed thresholds
    const absorbProg = !absorbMet && cV > volAvg * this.absorbVolProgMult && (
      bodyPct < this.absorbBodyProgPct || lWickPct > this.absorbWickProgPct || uWickPct > this.absorbWickProgPct
    );

    // Initiative BULL MET — strong body bullish candle with volume
    const initBullMet = cV > volAvg && bodyPct > this.initBodyPct && isBullish;
    const initBearMet = cV > volAvg && bodyPct > this.initBodyPct && isBearish;

    // Initiative IN PROGRESS
    const initBullProg = !initBullMet && cV > volAvg * ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.initiativeProgressVolumeRatio') && bodyPct > this.initBodyProgPct && isBullish;
    const initBearProg = !initBearMet && cV > volAvg * ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.initiativeProgressVolumeRatio') && bodyPct > this.initBodyProgPct && isBearish;

    return {
      close: cC, open: cO, high: cH, low: cL, volume: cV,
      bodyPct, lWickPct, uWickPct, isBullish, isBearish,
      absorbMet, absorbProg, initBullMet, initBearMet, initBullProg, initBearProg
    };
  }

  // ═══════════════════════════════════════════════════════════════════
  // CVD — Cumulative Volume Delta + Divergence
  // ═══════════════════════════════════════════════════════════════════

  _updateCVD(candle) {
    const cC = c(candle);
    const cO = o(candle);
    const cV = v(candle);
    const delta = cC > cO ? cV : cC < cO ? -cV : 0;
    this.cvd += delta;
  }

  _computeCVDDivergence(priceHistory) {
    const len = Math.min(this.cvdDivLen, priceHistory.length);
    if (len < 3) return { bullMet: false, bearMet: false, bullProg: false, bearProg: false };

    // Rebuild CVD series for lookback
    const cvdSeries = [];
    let runCvd = 0;
    // We need to compute from enough candles back
    const startIdx = Math.max(0, priceHistory.length - len);
    for (let i = startIdx; i < priceHistory.length; i++) {
      const candle = priceHistory[i];
      const cC = c(candle);
      const cO = o(candle);
      const cV = v(candle);
      runCvd += cC > cO ? cV : cC < cO ? -cV : 0;
      cvdSeries.push({ cvd: runCvd, high: h(candle), low: l(candle), close: cC });
    }

    const cvdHi = Math.max(...cvdSeries.map(d => d.cvd));
    const cvdLo = Math.min(...cvdSeries.map(d => d.cvd));
    const prHi = Math.max(...cvdSeries.map(d => d.high));
    const prLo = Math.min(...cvdSeries.map(d => d.low));
    const latest = cvdSeries[cvdSeries.length - 1];

    // Bullish divergence: price makes new low but CVD doesn't
    const cvdBullMet = latest.low <= prLo && latest.cvd > cvdLo;
    const cvdBearMet = latest.high >= prHi && latest.cvd < cvdHi;

    // Progress version: 3-bar slope check
    let cvdBullProg = false;
    let cvdBearProg = false;
    if (cvdSeries.length >= 4) {
      const cur = cvdSeries[cvdSeries.length - 1];
      const prev3 = cvdSeries[cvdSeries.length - 4];
      const cvdSlope3 = cur.cvd - prev3.cvd;
      const priceSlope3 = cur.close - prev3.close;
      cvdBullProg = !cvdBullMet && priceSlope3 < 0 && cvdSlope3 > -Math.abs(priceSlope3) * ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.cvdProgressSlopeRatio');
      cvdBearProg = !cvdBearMet && priceSlope3 > 0 && cvdSlope3 < Math.abs(priceSlope3) * ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.cvdProgressSlopeRatio');
    }

    return { bullMet: cvdBullMet, bearMet: cvdBearMet, bullProg: cvdBullProg, bearProg: cvdBearProg };
  }

  // ═══════════════════════════════════════════════════════════════════
  // EXHAUSTION DETECTION
  // ═══════════════════════════════════════════════════════════════════

  _detectExhaustion(priceHistory) {
    if (priceHistory.length < 4) return { bullMet: false, bearMet: false, bullProg: false, bearProg: false };

    const len = priceHistory.length;
    const c1 = priceHistory[len - 2]; // [1]
    const c2 = priceHistory[len - 3]; // [2]
    const c3 = priceHistory[len - 4]; // [3]

    const bear1 = c(c1) < o(c1);
    const bear2 = c(c2) < o(c2);
    const bear3 = c(c3) < o(c3);
    const bull1 = c(c1) > o(c1);
    const bull2 = c(c2) > o(c2);
    const bull3 = c(c3) > o(c3);

    const v1 = v(c1);
    const v2 = v(c2);
    const v3 = v(c3);

    // Exhaustion bull: 3 bearish candles with declining volume = sellers exhausted
    const exhBullMet = bear1 && bear2 && bear3 && v1 < v2 && v2 < v3;
    const exhBullProg = !exhBullMet && bear1 && bear2 && v1 < v2;

    // Exhaustion bear: 3 bullish candles with declining volume = buyers exhausted
    const exhBearMet = bull1 && bull2 && bull3 && v1 < v2 && v2 < v3;
    const exhBearProg = !exhBearMet && bull1 && bull2 && v1 < v2;

    return { bullMet: exhBullMet, bearMet: exhBearMet, bullProg: exhBullProg, bearProg: exhBearProg };
  }

  // ═══════════════════════════════════════════════════════════════════
  // SWEEP DETECTION — Price wicks beyond level and closes back
  // ═══════════════════════════════════════════════════════════════════

  _detectSweeps(priceHistory, vp) {
    const sweeps = {};
    // Inspect available prior candles within the configured lookback.
    for (let offset = 1; offset <= this.sweepMaxOffset && offset < priceHistory.length; offset++) {
      const idx = priceHistory.length - 1 - offset;
      const candle = priceHistory[idx];
      const cC = c(candle);
      const cL = l(candle);
      const cH = h(candle);

      let sweepLong = false;
      let sweepShort = false;

      // LONG sweep: wick below VAL and close above
      if (cC > vp.val && cL < vp.val) sweepLong = true;
      // LONG sweep: wick below IVB low and close above
      if (this.ivbLocked && this.ivbLow !== null && cC > this.ivbLow && cL < this.ivbLow) sweepLong = true;
      // LONG sweep: wick below LVN (below POC) and close above
      for (const lvn of vp.lvnLevels) {
        if (lvn < vp.poc && cL < lvn && cC > lvn) { sweepLong = true; break; }
      }

      // SHORT sweep: wick above VAH and close below
      if (cC < vp.vah && cH > vp.vah) sweepShort = true;
      // SHORT sweep: wick above IVB high and close below
      if (this.ivbLocked && this.ivbHigh !== null && cC < this.ivbHigh && cH > this.ivbHigh) sweepShort = true;
      // SHORT sweep: wick above LVN (above POC) and close below
      for (const lvn of vp.lvnLevels) {
        if (lvn > vp.poc && cH > lvn && cC < lvn) { sweepShort = true; break; }
      }

      sweeps[offset] = { long: sweepLong, short: sweepShort };
    }
    return sweeps;
  }

  // ═══════════════════════════════════════════════════════════════════
  // CONFIDENCE SCORING — Matches PineScript exactly
  // ═══════════════════════════════════════════════════════════════════

  _scoreLong(cc, sweepBarIdx, vp, cvdResult, exh, priceHistory) {
    let conditionsMet = 0;
    let confidence = 0;
    const details = [];

    // 1. IVB direction alignment
    if (this.ivbDirection === 1) {
      conditionsMet++;
      details.push('IVB↑');
    } else if (this.ivbDirection === 0 && this.ivbLocked) {
      confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialIvbScore');
      details.push('IVB~');
    }

    // 2. Profile bias alignment (P-shape = long bias)
    if (vp.profileBias === 1) {
      conditionsMet++;
      details.push('P-shape');
    } else if (vp.profileBias === 0) {
      confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialProfileScore');
      details.push('D-shape');
    }

    // 3. Absorption on the sweep candle
    if (sweepBarIdx >= 0 && sweepBarIdx < cc.length) {
      const sweepCandle = cc[sweepBarIdx];
      if (sweepCandle.absorbMet) {
        conditionsMet++;
        details.push('Absorb✓');
      } else if (sweepCandle.absorbProg) {
        confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialAbsorptionScore');
        details.push('Absorb~');
      }
    }

    // 4. Initiative (current candle = cc[0])
    if (cc[0].initBullMet) {
      conditionsMet++;
      details.push('Init✓');
    } else if (cc[0].initBullProg) {
      confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialInitiativeScore');
      details.push('Init~');
    }

    // 5. Prior close inside VA (check cc[1])
    if (cc.length > 1) {
      const priorClose = cc[1].close;
      const insideVA = priorClose >= vp.val && priorClose <= vp.vah;
      if (insideVA) {
        conditionsMet++;
        details.push('PriorVA✓');
      } else {
        // Near VA boundary check (within 0.5%)
        const nearVAH = Math.abs(priorClose - vp.vah) / vp.vah * 100 < ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.nearVaPercent');
        const nearVAL = Math.abs(priorClose - vp.val) / vp.val * 100 < ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.nearVaPercent');
        if (nearVAH || nearVAL) {
          confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialVaScore');
          details.push('PriorVA~');
        }
      }
    }

    // 6. CVD divergence
    if (cvdResult.bullMet) {
      conditionsMet++;
      details.push('CVD✓');
    } else if (cvdResult.bullProg) {
      confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialCvdScore');
      details.push('CVD~');
    }

    // 7. Exhaustion
    if (exh.bullMet) {
      conditionsMet++;
      details.push('Exh✓');
    } else if (exh.bullProg) {
      confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialExhaustionScore');
      details.push('Exh~');
    }

    return { conditionsMet, rawConfidence: confidence, details };
  }

  _scoreShort(cc, sweepBarIdx, vp, cvdResult, exh, priceHistory) {
    let conditionsMet = 0;
    let confidence = 0;
    const details = [];

    // 1. IVB direction alignment
    if (this.ivbDirection === -1) {
      conditionsMet++;
      details.push('IVB↓');
    } else if (this.ivbDirection === 0 && this.ivbLocked) {
      confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialIvbScore');
      details.push('IVB~');
    }

    // 2. Profile bias (b-shape = short bias)
    if (vp.profileBias === -1) {
      conditionsMet++;
      details.push('b-shape');
    } else if (vp.profileBias === 0) {
      confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialProfileScore');
      details.push('D-shape');
    }

    // 3. Absorption on sweep candle
    if (sweepBarIdx >= 0 && sweepBarIdx < cc.length) {
      const sweepCandle = cc[sweepBarIdx];
      if (sweepCandle.absorbMet) {
        conditionsMet++;
        details.push('Absorb✓');
      } else if (sweepCandle.absorbProg) {
        confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialAbsorptionScore');
        details.push('Absorb~');
      }
    }

    // 4. Initiative bear
    if (cc[0].initBearMet) {
      conditionsMet++;
      details.push('Init✓');
    } else if (cc[0].initBearProg) {
      confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialInitiativeScore');
      details.push('Init~');
    }

    // 5. Prior close inside VA
    if (cc.length > 1) {
      const priorClose = cc[1].close;
      const insideVA = priorClose >= vp.val && priorClose <= vp.vah;
      if (insideVA) {
        conditionsMet++;
        details.push('PriorVA✓');
      } else {
        const nearVAH = Math.abs(priorClose - vp.vah) / vp.vah * 100 < ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.nearVaPercent');
        const nearVAL = Math.abs(priorClose - vp.val) / vp.val * 100 < ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.nearVaPercent');
        if (nearVAH || nearVAL) {
          confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialVaScore');
          details.push('PriorVA~');
        }
      }
    }

    // 6. CVD divergence
    if (cvdResult.bearMet) {
      conditionsMet++;
      details.push('CVD✓');
    } else if (cvdResult.bearProg) {
      confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialCvdScore');
      details.push('CVD~');
    }

    // 7. Exhaustion
    if (exh.bearMet) {
      conditionsMet++;
      details.push('Exh✓');
    } else if (exh.bearProg) {
      confidence += ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.partialExhaustionScore');
      details.push('Exh~');
    }

    return { conditionsMet, rawConfidence: confidence, details };
  }

  // ═══════════════════════════════════════════════════════════════════
  // EXIT LEVELS — SL/TP from PineScript logic
  // ═══════════════════════════════════════════════════════════════════

  _computeExitLevels(direction, price, priceHistory, atrVal, vp, conditionsMet) {
    // ATR is required for TP calculation. Warmup (priceHistory < period+1) returns 0,
    // which would make TP = entry price and exit on first profit tick. Skip the signal entirely.
    if (!Number.isFinite(atrVal) || atrVal <= 0) return null;
    if (!isFinitePositivePrice(price)) return null;
    if (!vp || ![vp.poc, vp.vah, vp.val].every(isFinitePositivePrice)) return null;
    const sweepBars = priceHistory.slice(Math.max(0, priceHistory.length - this.sweepMaxOffset - 1), -1);
    if (direction === 'buy') {
      // SL = lowest low of sweep bars minus buffer, capped by maxLossPct
      const sweepLows = sweepBars.map(candle => l(candle));
      if (!sweepLows.every(isFinitePositivePrice)) return null;
      const sweepLow = sweepLows.reduce((lowest, low) => Math.min(lowest, low), sweepLows[0]);

      console.log(`[SL-CALC] LONG price=$${price?.toFixed(2)} | sweep bars=${sweepBars.length} sweepLow=$${sweepLow?.toFixed(2)}`);

      const slBuffer = price * (this.slBufferPct / 100);
      const wickSL = sweepLow - slBuffer;
      const maxLossSL = price - (price * this.maxLossPct / 100);
      let stopLoss = Math.max(wickSL, maxLossSL);

      // FIX 2026-03-29: Safety check - long SL must be BELOW entry
      // If wick-based SL is above entry (prior candles higher than current), force to maxLossSL
      if (stopLoss > price) {
        console.log(`[SL-CALC] SAFETY: Long SL $${stopLoss.toFixed(2)} was ABOVE entry $${price.toFixed(2)} → forcing to maxLossSL $${maxLossSL.toFixed(2)}`);
        stopLoss = maxLossSL;
      }

      console.log(`[SL-CALC] wickSL=$${wickSL?.toFixed(2)} maxLossSL=$${maxLossSL?.toFixed(2)} → final SL=$${stopLoss?.toFixed(2)} (${stopLoss > price ? 'ABOVE' : 'BELOW'} entry)`);

      // TP: ATR-based scaled by conviction + VP/VWAP structural targets
      const atrTPLow = price + atrVal * this.lowConvATRMult;
      const atrTPMid = price + atrVal * this.midConvATRMult;
      const atrTPHigh = price + atrVal * this.highConvATRMult;

      // VP targets
      const vpTP = vp.poc > price ? vp.poc : vp.vah > price ? vp.vah : atrTPMid;
      const midTarget = Math.min(vpTP, atrTPMid);
      const highTarget = vp.vah > price ? Math.min(vp.vah, atrTPHigh) : atrTPHigh;

      const takeProfit = conditionsMet >= ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.tpHighConditions') ? highTarget : conditionsMet >= ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.tpMidConditions') ? midTarget : atrTPLow;

      const levels = { stopLoss, takeProfit };
      return hasValidExitGeometry(direction, price, levels) ? levels : null;
    } else {
      // Short
      const sweepHighs = sweepBars.map(candle => h(candle));
      if (!sweepHighs.every(isFinitePositivePrice)) return null;
      const sweepHigh = sweepHighs.reduce((highest, high) => Math.max(highest, high), sweepHighs[0]);
      const slBuffer = price * (this.slBufferPct / 100);
      const wickSL = sweepHigh + slBuffer;
      const maxLossSL = price + (price * this.maxLossPct / 100);
      let stopLoss = Math.min(wickSL, maxLossSL);

      // FIX 2026-03-29: Safety check - short SL must be ABOVE entry
      // If wick-based SL is below entry (prior candles lower than current), force to maxLossSL
      if (stopLoss < price) {
        console.log(`[SL-CALC] SAFETY: Short SL $${stopLoss.toFixed(2)} was BELOW entry $${price.toFixed(2)} → forcing to maxLossSL $${maxLossSL.toFixed(2)}`);
        stopLoss = maxLossSL;
      }

      const atrTPLow = price - atrVal * this.lowConvATRMult;
      const atrTPMid = price - atrVal * this.midConvATRMult;
      const atrTPHigh = price - atrVal * this.highConvATRMult;

      const vpTP = vp.poc < price ? vp.poc : vp.val < price ? vp.val : atrTPMid;
      const midTarget = Math.max(vpTP, atrTPMid);
      const highTarget = vp.val < price ? Math.max(vp.val, atrTPHigh) : atrTPHigh;

      const takeProfit = conditionsMet >= ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.tpHighConditions') ? highTarget : conditionsMet >= ConfigLoader.getInternalsFileValue('strategies.SmartMoneySweep.tpMidConditions') ? midTarget : atrTPLow;

      const levels = { stopLoss, takeProfit };
      return hasValidExitGeometry(direction, price, levels) ? levels : null;
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // UTILITY FUNCTIONS
  // ═══════════════════════════════════════════════════════════════════

  _timeframeMinutes(timeframe) {
    // Interval identity comes from native ingress. Missing bars and closed
    // market sessions change spacing, never the timeframe of a candle.
    const match = typeof timeframe === 'string' && /^(\d+)(m|h|d)$/.exec(timeframe);
    if (!match || Number(match[1]) <= 0) return null;
    return Number(match[1]) * ({ m: 1, h: 60, d: 1440 })[match[2]];
  }

  _smaVolume(priceHistory, period) {
    const len = Math.min(period, priceHistory.length);
    if (len === 0) return 0;
    let sum = 0;
    for (let i = priceHistory.length - len; i < priceHistory.length; i++) {
      sum += v(priceHistory[i]);
    }
    return sum / len;
  }

  _computeATR(priceHistory, period) {
    if (priceHistory.length < period + 1) return 0;
    let atr = 0;
    for (let i = priceHistory.length - period; i < priceHistory.length; i++) {
      const candle = priceHistory[i];
      const prev = priceHistory[i - 1];
      if (!prev) continue;
      const tr = Math.max(
        h(candle) - l(candle),
        Math.abs(h(candle) - c(prev)),
        Math.abs(l(candle) - c(prev))
      );
      atr += tr;
    }
    return atr / period;
  }

  _getCandleTime(candle) {
    const ts = t(candle);
    if (!ts) return null;
    // Timestamps could be seconds or milliseconds
    const ms = ts > 1e12 ? ts : ts * 1000;
    // Retention revisits the same candle many times. Convert its timestamp
    // once; membership still uses the current configured window on every read.
    // Weak keys release this derived value when the candle leaves its owner.
    let time = this.candleTimes.get(candle);
    if (!time || time.timestamp !== ms) {
      const date = new Date(ms);
      time = { timestamp: ms, date, minuteOfDay: getNYTimeParts(date).minuteOfDay };
      this.candleTimes.set(candle, time);
    }
    return time;
  }

  _inCashSession(time) {
    if (!time) return false;
    const etTime = time.minuteOfDay;
    const sessionStartTime = this.cashSessionStart * 60 + this.cashSessionStartMin; // 9:30 = 570
    const sessionEndTime = this.cashSessionEndHour * 60 + this.cashSessionEndMin;   // 16:00 = 960
    return etTime >= sessionStartTime && etTime < sessionEndTime;
  }

  _inValidSession(time) {
    if (!time) return false;
    const etTime = time.minuteOfDay;
    const validStart = this.validSessionStartHour * 60 + this.validSessionStartMin; // 9:45 = 585
    const validEnd = this.validSessionEndHour * 60 + this.validSessionEndMin;       // 15:45 = 945
    return etTime >= validStart && etTime < validEnd;
  }
}

module.exports = SmartMoneySweep;
