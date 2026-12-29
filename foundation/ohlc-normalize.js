/**
 * foundation/ohlc-normalize.js
 *
 * Single-choke-point OHLC shape translator. Every broker adapter emits
 * 'ohlc' events in whatever shape its upstream API delivers; this
 * normalizer converts ANY recognized shape into the canonical
 * Kraken-style array the downstream CandleProcessor / indicator
 * engine expects:
 *
 *   [time, etime, open, high, low, close, vwap, volume, count]
 *
 * The alternative (convert inside each adapter) means every new broker
 * re-implements the same field-name + type translation boilerplate.
 * Centralizing here means new adapters stay dumb: they emit their
 * native shape, the listener normalizes once, downstream never sees
 * broker-specific quirks.
 *
 * Supported input shapes:
 *   - Already-canonical array (volume normalized without mutating the input)
 *   - Alpaca-style short-name object: { o, h, l, c, v, t, symbol }
 *   - Long-name object: { open, high, low, close, volume, time }
 *   - Mixed timestamp formats: ISO string, numeric string, ms number, seconds number
 *
 * Returns null if the input can't be normalized (missing time or OHLC
 * fields). Callers should check the return value and skip/log on null
 * rather than feeding garbage to indicators.
 *
 * @module foundation/ohlc-normalize
 */
'use strict';

const NUMERIC_EPOCH_STRING_RE = /^(?:\d{10}(?:\.\d+)?|\d{13,}(?:\.\d+)?)$/;
const NUMERIC_LIKE_STRING_RE = /^[+-]?(?:\d+|\d*\.\d+)(?:e[+-]?\d+)?$/i;

/**
 * Coerce a timestamp field to integer milliseconds since epoch.
 * Accepts ISO-8601 strings, second-precision numbers (< 1e12 means
 * seconds, so multiply by 1000), or millisecond numbers. Returns null
 * on unparseable input. Sub-millisecond exchange precision is truncated
 * at the ingestion boundary because downstream candle/ledger contracts
 * use Date-compatible millisecond timestamps.
 */
function toTimestampMs(raw) {
    if (raw == null) return null;
    if (typeof raw === 'number') {
        if (!isFinite(raw) || raw <= 0) return null;
        // Heuristic: timestamps before 1e12 are seconds-precision
        // (Sep 2001 threshold is fine for any realistic bar data)
        return Math.trunc(raw < 1e12 ? raw * 1000 : raw);
    }
    if (typeof raw === 'string') {
        const trimmed = raw.trim();
        const numeric = Number(trimmed);
        if (NUMERIC_EPOCH_STRING_RE.test(trimmed) && isFinite(numeric) && numeric > 0) {
            return Math.trunc(numeric < 1e12 ? numeric * 1000 : numeric);
        }
        if (NUMERIC_LIKE_STRING_RE.test(trimmed)) return null;
        const n = Date.parse(trimmed);
        return isFinite(n) ? Math.trunc(n) : null;
    }
    return null;
}

function _num(v) {
    if (v == null) return null;
    const n = Number(v);
    return isFinite(n) ? n : null;
}

// Zero is a measurement. Missing, malformed and negative volume are unavailable,
// never a substitute zero. All live and REST candle producers share this rule.
function normalizeVolume(raw) {
    if (typeof raw !== 'number' && (typeof raw !== 'string' || !raw.trim())) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : null;
}

/**
 * Normalize any recognized broker OHLC emit into the canonical
 * Kraken-style array. Returns null if unnormalizable.
 *
 * @param {Array|Object} input - Raw OHLC payload from a broker adapter
 * @returns {Array|null} 9-element array [t, et, o, h, l, c, vwap, v, count]
 *                        or null on malformed input
 */
function normalizeOhlc(input) {
    if (Array.isArray(input)) {
        const normalized = [...input];
        normalized[7] = normalizeVolume(input[7]);
        return normalized;
    }

    if (!input || typeof input !== 'object') return null;

    // Time — accept t (Alpaca short), time (long-name), or timestamp
    const tMs = toTimestampMs(input.t ?? input.time ?? input.timestamp);
    if (tMs == null) return null;

    // OHLC — accept short or long field names
    const o = _num(input.o ?? input.open);
    const h = _num(input.h ?? input.high);
    const l = _num(input.l ?? input.low);
    const c = _num(input.c ?? input.close);
    if (o == null || h == null || l == null || c == null) return null;

    const v = normalizeVolume(input.v ?? input.volume);

    // etime: bar-close timestamp. If not supplied, reuse bar-open;
    // downstream code using etime to detect bar-close may need the
    // adapter to pass it explicitly, but most indicator math only
    // reads the bar-open time field.
    const etime = input.etime != null ? toTimestampMs(input.etime) : tMs;

    // vwap / count — Alpaca IEX doesn't supply these; Kraken does.
    // null preserves the "not available" semantic rather than faking 0
    // (which would bias anything averaging these values).
    const vwap = input.vwap != null ? _num(input.vwap) : null;
    const count = input.count != null ? _num(input.count) : null;

    return [tMs, etime, o, h, l, c, vwap, v, count];
}

module.exports = { normalizeOhlc, normalizeVolume, toTimestampMs };
