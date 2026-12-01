#!/usr/bin/env node
/**
 * OGZPrime Phase 10: native close-outcome CSV validation.
 *
 * BacktestRecorder rows describe full or partial closes. They do not supply
 * entry/fill events, a complete position history, or final position state.
 * The legacy static guard scan is reported separately and remains heuristic.
 *
 * Usage:
 *   node ogz-meta/pipeline-phase10-statemachine.js
 *   node ogz-meta/pipeline-phase10-statemachine.js --file path/to/trades.csv
 *   node ogz-meta/pipeline-phase10-statemachine.js --file=path/to/trades.csv --json
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const JSON_OUT = args.includes('--json');
const REQUIRED_COLUMNS = [
  'trade_number', 'entry_time', 'exit_time', 'direction', 'position_effect',
  'entry_price', 'exit_price', 'net_pnl_dollars', 'is_partial_close',
];
const OPTIONAL_CONTEXT_COLUMNS = [
  'trade_id', 'symbol', 'scope_key', 'entry_order_quantity', 'entry_order_quantity_unit',
  'remaining_order_quantity_before_exit', 'remaining_order_quantity_unit',
  'exit_order_quantity', 'exit_order_quantity_unit', 'closed_order_quantity',
  'quantity_unit', 'partial_fraction',
];

function fileInput() {
  let file = path.join(ROOT, 'backtest-trades.csv');
  let explicit = false;
  const findings = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] !== '--file' && !args[i].startsWith('--file=')) continue;
    const duplicate = explicit;
    explicit = true;
    const value = args[i] === '--file'
      ? (args[i + 1] !== undefined && !args[i + 1].startsWith('--') ? args[++i] : '')
      : args[i].slice('--file='.length);
    if (duplicate || !value.trim()) {
      findings.push({ code: 'INVALID_FILE_ARGUMENT', detail: 'Supply one nonempty --file path or --file=path.' });
    } else {
      file = path.resolve(value);
    }
  }
  return { file: findings.length ? null : file, explicit, findings };
}

function validateClosedOutcomeRows(input) {
  const result = {
    file: input.file,
    explicitFile: input.explicit,
    format: null,
    inputStatus: 'invalid',
    status: 'invalid_input',
    rowsExamined: 0,
    validRows: 0,
    invalidRows: 0,
    partialRows: 0,
    fullRows: 0,
    findings: [...input.findings],
    unavailableFields: [],
    notVerified: [
      'entry_fill_exit_history', 'final_position_state', 'one_position_per_ticker',
      'recorder_completeness', 'subsequent_state_mutation', 'quantity_reconciliation',
      'fee_and_pnl_correctness',
    ],
  };
  if (result.findings.length) return result;

  let content;
  try {
    content = fs.readFileSync(input.file, 'utf8');
  } catch (error) {
    result.inputStatus = error.code === 'ENOENT' ? 'missing' : 'unreadable';
    if (error.code === 'ENOENT' && !input.explicit) {
      result.status = 'not_performed';
    } else {
      result.findings.push({
        code: error.code === 'ENOENT' ? 'INPUT_NOT_FOUND' : 'INPUT_READ_ERROR',
        detail: error.message,
      });
    }
    return result;
  }

  if (!content.trim()) {
    result.findings.push({ code: 'EMPTY_INPUT', line: 1, detail: 'No native CSV header is present.' });
    return result;
  }
  const lines = content.split(/\r?\n/);
  if (lines[lines.length - 1] === '') lines.pop();
  const headers = lines[0].split(',').map(value => value.trim());
  if (headers.some(value => !value) || new Set(headers).size !== headers.length) {
    result.findings.push({ code: 'INVALID_HEADER', line: 1, detail: 'CSV header names must be nonempty and unique.' });
    return result;
  }
  const missingColumns = REQUIRED_COLUMNS.filter(name => !headers.includes(name));
  if (missingColumns.length) {
    result.findings.push({
      code: 'UNSUPPORTED_SCHEMA', line: 1, missingColumns,
      detail: 'Required native close-outcome columns are absent; event logs are not supported.',
    });
    return result;
  }
  result.format = 'native_closed_outcomes';
  result.inputStatus = 'available';

  for (let index = 1; index < lines.length; index++) {
    result.rowsExamined++;
    const context = { line: index + 1, row: index };
    const values = lines[index].split(',').map(value => value.trim());
    // The native writer uses plain comma joins. Do not guess which field an
    // extra delimiter belonged to or omit a malformed outcome from the count.
    if (values.length !== headers.length) {
      result.invalidRows++;
      result.findings.push({
        ...context, code: 'ROW_WIDTH_MISMATCH',
        detail: `Expected ${headers.length} fields; received ${values.length}.`,
      });
      continue;
    }
    const row = Object.fromEntries(headers.map((header, column) => [header, values[column]]));
    context.identifiers = {
      tradeNumber: row.trade_number,
      tradeId: row.trade_id || null,
      symbol: row.symbol || null,
      scopeKey: row.scope_key || null,
    };
    const before = result.findings.length;
    const finding = (field, code, detail) => result.findings.push({ ...context, field, code, detail });
    const numeric = value => value !== ''
      && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value)
      && Number.isFinite(Number(value));
    for (const field of ['entry_price', 'exit_price', 'net_pnl_dollars']) {
      if (!numeric(row[field])) {
        finding(field, 'INVALID_NUMBER', 'Expected a nonblank finite numeric value.');
      } else if (field !== 'net_pnl_dollars' && Number(row[field]) <= 0) {
        finding(field, 'INVALID_PRICE', 'A priced close requires a positive price.');
      }
    }
    if (!numeric(row.trade_number) || !Number.isInteger(Number(row.trade_number)) || Number(row.trade_number) <= 0) {
      finding('trade_number', 'INVALID_ROW_NUMBER', 'Expected a positive integer row number.');
    }
    if (row.direction !== 'long' && row.direction !== 'short') {
      finding('direction', 'INVALID_DIRECTION', 'Expected the closed-position direction long or short.');
    } else if (row.position_effect !== `close_${row.direction}`) {
      finding('position_effect', 'DIRECTION_EFFECT_MISMATCH', 'Position effect must match the explicit closed-position direction.');
    }
    const times = {};
    for (const field of ['entry_time', 'exit_time']) {
      const timestamp = Date.parse(row[field]);
      // Native close producers use toISOString(). The round trip also rejects
      // calendar normalization and avoids guessing epoch units or time zones.
      if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== row[field]) {
        finding(field, 'INVALID_TIMESTAMP', 'Expected a valid native ISO timestamp.');
      } else {
        times[field] = timestamp;
      }
    }
    if (times.exit_time < times.entry_time) {
      finding('exit_time', 'EXIT_BEFORE_ENTRY', 'The reported exit precedes the reported entry.');
    }
    if (row.is_partial_close !== 'true' && row.is_partial_close !== 'false') {
      finding('is_partial_close', 'INVALID_PARTIAL_FLAG', 'Expected the native literal true or false.');
    }
    const unavailable = OPTIONAL_CONTEXT_COLUMNS.filter(field => !row[field]);
    if (unavailable.length) result.unavailableFields.push({ ...context, fields: unavailable });
    if (result.findings.length === before) {
      result.validRows++;
      if (row.is_partial_close === 'true') result.partialRows++;
      else result.fullRows++;
    } else {
      result.invalidRows++;
    }
  }
  result.status = result.invalidRows ? 'invalid_rows' : result.rowsExamined ? 'valid_rows' : 'no_outcomes';
  return result;
}

// ─── STATIC CODE ANALYSIS ────────────────────────────────────
// Check that the code enforces state machine rules
function analyzeCodeStateGuards() {
  const issues = [];

  try {
    const mainBot = fs.readFileSync(path.join(ROOT, 'run-empire-v2.js'), 'utf8');

    // Check: Is there a position check before BUY?
    // Look for pattern: action === 'BUY' and nearby position/activeTrades check
    const buyBlocks = mainBot.match(/action\s*===?\s*['"]BUY['"][\s\S]{0,500}/g) || [];
    let hasBuyGuard = false;
    for (const block of buyBlocks) {
      if (/position|activeTrades|inPosition|hasPosition/.test(block)) {
        hasBuyGuard = true;
        break;
      }
    }
    if (!hasBuyGuard) {
      issues.push({
        type: 'MISSING_GUARD',
        severity: 'CRITICAL',
        detail: 'BUY action has no position check — could double-enter',
        fix: 'Add: if (stateManager.get("position") > 0) return; before BUY execution',
      });
    }

    // Check: Is there a position check before SELL?
    const sellBlocks = mainBot.match(/action\s*===?\s*['"]SELL['"][\s\S]{0,500}/g) || [];
    let hasSellGuard = false;
    for (const block of sellBlocks) {
      if (/position|activeTrades|inPosition|hasPosition/.test(block)) {
        hasSellGuard = true;
        break;
      }
    }
    if (!hasSellGuard) {
      issues.push({
        type: 'MISSING_GUARD',
        severity: 'CRITICAL',
        detail: 'SELL action has no position check — could sell nothing',
        fix: 'Add: if (stateManager.get("position") === 0) return; before SELL execution',
      });
    }

    // Check: Is there a cooldown mechanism?
    const hasCooldown = /cooldown|COOLDOWN|lastExitTime|minTimeBetweenTrades/.test(mainBot);
    if (!hasCooldown) {
      issues.push({
        type: 'MISSING_STATE',
        severity: 'HIGH',
        detail: 'No cooldown mechanism found — could rapid-fire trades after exit',
        fix: 'Add cooldown timer: no new entry for N candles after exit',
      });
    }

    // Check: Does closePosition verify position exists?
    const closeBlocks = mainBot.match(/closePosition[\s\S]{0,300}/g) || [];
    let closeChecksPosition = false;
    for (const block of closeBlocks) {
      if (/position.*>.*0|position.*===.*0|activeTrades/.test(block)) {
        closeChecksPosition = true;
        break;
      }
    }
    if (!closeChecksPosition) {
      issues.push({
        type: 'MISSING_GUARD',
        severity: 'HIGH',
        detail: 'closePosition() may not verify position exists before closing',
        fix: 'Add position existence check at top of closePosition()',
      });
    }

  } catch (e) {
    issues.push({ type: 'SCAN_ERROR', severity: 'LOW', detail: e.message });
  }

  return issues;
}

// Report row facts separately from the unchanged legacy static heuristic.
function printResults(closedOutcomeValidation) {
  const codeIssues = analyzeCodeStateGuards();
  const report = {
    timestamp: new Date().toISOString(),
    closedOutcomeValidation,
    // Retained keys are explicitly unevaluated, never counts of outcome rows.
    totalEvents: null,
    validTransitions: null,
    invalidTransitions: null,
    violations: null,
    codeIssues,
    codeAnalysis: {
      kind: 'legacy_static_heuristic',
      limitation: 'Regex proximity findings do not prove reachable execution behavior or authorize the suggested policy changes.',
    },
    summary: {
      passRate: null,
      outcomeStatus: closedOutcomeValidation.status,
      codeIssueCount: codeIssues.length,
    },
  };

  if (JSON_OUT) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    const rows = closedOutcomeValidation;
    console.log('\nOGZPrime Phase 10: NATIVE CLOSE-OUTCOME VALIDATION');
    console.log(`Input: ${rows.file || '(invalid file argument)'} (${rows.inputStatus})`);
    console.log(`Outcome validation: ${rows.status}`);
    console.log(`Rows examined: ${rows.rowsExamined}; valid: ${rows.validRows}; invalid: ${rows.invalidRows}`);
    console.log(`Valid close rows: ${rows.partialRows} partial; ${rows.fullRows} full`);
    for (const item of rows.findings) {
      console.log(`  ${item.code}${item.line ? ` at CSV line ${item.line}` : ''}${item.field ? ` (${item.field})` : ''}: ${item.detail}`);
    }
    for (const item of rows.unavailableFields) {
      console.log(`  Unavailable at CSV line ${item.line}: ${item.fields.join(', ')}`);
    }
    console.log(`History and execution properties not verified: ${rows.notVerified.join(', ')}`);
    console.log(`\nLegacy static heuristic: ${codeIssues.length} finding(s)`);
    console.log(report.codeAnalysis.limitation);
    for (const issue of codeIssues) {
      console.log(`  ${issue.severity} ${issue.type}: ${issue.detail}`);
      if (issue.fix) console.log(`  Unverified legacy suggestion: ${issue.fix}`);
    }
    const reportDir = path.join(ROOT, 'logs');
    if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true });
    const reportPath = path.join(reportDir, `phase10-statemachine-${new Date().toISOString().split('T')[0]}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`Report saved: ${reportPath}\n`);
  }

  process.exitCode = ['invalid_input', 'invalid_rows'].includes(closedOutcomeValidation.status) || codeIssues.length ? 1 : 0;
}

printResults(validateClosedOutcomeRows(fileInput()));
