'use strict';

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const assert = require('assert/strict');
const { spawnSync } = require('child_process');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const BacktestRecorder = require(path.join(root, 'core/BacktestRecorder.js'));
const stage = process.argv[2];
assert.ok(['baseline', 'candidate'].includes(stage), 'Explicit fixture stage required');
const directory = '/tmp/phase10-native-outcomes';
fs.mkdirSync(directory);
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const cli = path.join(root, 'ogz-meta/pipeline-phase10-statemachine.js');
const defaultFile = path.join(root, 'backtest-trades.csv');
assert.equal(fs.existsSync(defaultFile), false, 'Real/default CSV must not enter isolation');

function trade(overrides = {}) {
  const value = {
    tradeId: 'synthetic-long-1',
    symbol: 'SYNTH-A', brokerId: 'synthetic', accountId: 'fixture-account',
    accountIdSource: 'fixture', assetClass: 'equity', executionMode: 'backtest', timeframe: '1m',
    entryTime: '2026-01-05T14:30:00.000Z', exitTime: '2026-01-05T14:35:00.000Z',
    direction: 'long', entryPrice: 100, exitPrice: 110,
    entryOrderQuantity: 10, entryOrderQuantityUnit: 'shares',
    remainingOrderQuantityBeforeExit: 10, remainingOrderQuantityUnit: 'shares',
    exitOrderQuantity: 10, exitOrderQuantityUnit: 'shares', closedOrderQuantity: 10,
    quantityUnit: 'shares', entryFeeQuantity: 10, exitFeeQuantity: 10,
    entryOrderFeeDollars: 1, exitFeeDollars: 1, isPartialClose: false, partialFraction: null,
    strategyName: 'synthetic-fixture', confidence: 0.7, exitReason: 'take_profit', holdTimeMinutes: 5,
    ...overrides,
  };
  value.scopeKey = `${value.executionMode}:${value.brokerId}:${value.accountId}:${value.assetClass}:${value.symbol}:${value.timeframe}`;
  return value;
}

function generate(name, trades) {
  const recorder = new BacktestRecorder({ startingBalance: 10000 });
  for (const value of trades) recorder.recordTrade(value);
  const file = path.join(directory, name + '.csv');
  recorder.exportCSV(file);
  return fs.readFileSync(file, 'utf8');
}

const long = generate('recorder-long', [trade()]);
const twoLongs = generate('recorder-two-longs', [trade(), trade({ tradeId: 'synthetic-long-2', symbol: 'SYNTH-B' })]);
const short = generate('recorder-short', [trade({ tradeId: 'synthetic-short-1', direction: 'short', exitPrice: 90 })]);
const mixed = generate('recorder-mixed', [trade(), trade({ tradeId: 'synthetic-short-1', symbol: 'SYNTH-B', direction: 'short', exitPrice: 90 })]);
const partial = trade({ exitOrderQuantity: 4, closedOrderQuantity: 4, entryFeeQuantity: 4, exitFeeQuantity: 4, isPartialClose: true, partialFraction: 0.4, exitReason: 'profit_tier_1' });
const final = trade({ remainingOrderQuantityBeforeExit: 6, exitOrderQuantity: 6, closedOrderQuantity: 6, entryFeeQuantity: 6, exitFeeQuantity: 6, exitTime: '2026-01-05T14:36:00.000Z' });
const partialFinal = generate('recorder-partial-final', [partial, final]);
const partialOnly = generate('recorder-partial-only', [partial]);
const tierFull = generate('recorder-tier-full', [trade({ exitReason: 'profit_tier_2' })]);
const zero = generate('recorder-zero', [trade({ exitPrice: 100, entryOrderFeeDollars: 0, exitFeeDollars: 0, exitTime: '2026-01-05T14:30:00.000Z' })]);
const loss = generate('recorder-loss', [trade({ exitPrice: 90 })]);
const headerOnly = generate('recorder-header-only', []);

function changed(csv, changes) {
  const [header, row] = csv.split('\n');
  const headers = header.split(',');
  const values = row.split(',');
  for (const [field, value] of Object.entries(changes)) {
    const index = headers.indexOf(field);
    assert.notEqual(index, -1, field);
    values[index] = value;
  }
  return [header, values.join(',')].join('\n');
}

const cases = [];
function csvCase(name, content, expected, form = 'equals') {
  const file = path.join(directory, name + '.csv');
  fs.writeFileSync(file, content);
  cases.push({ name, file, content, expected, args: form === 'space' ? ['--file', file] : [`--file=${file}`] });
}

cases.push({ name: 'default-absent', args: [], expected: { status: 'not_performed', rows: 0, inputStatus: 'missing' } });
csvCase('long', long, { status: 'valid_rows', rows: 1, valid: 1, partial: 0, full: 1 });
csvCase('two-longs', twoLongs, { status: 'valid_rows', rows: 2, valid: 2, full: 2 });
csvCase('short', short, { status: 'valid_rows', rows: 1, valid: 1 });
csvCase('mixed-directions', mixed, { status: 'valid_rows', rows: 2, valid: 2 });
csvCase('partial-final-same-id', partialFinal, { status: 'valid_rows', rows: 2, valid: 2, partial: 1, full: 1 });
csvCase('partial-only', partialOnly, { status: 'valid_rows', rows: 1, valid: 1, partial: 1, full: 0 });
csvCase('tier-reason-full-close', tierFull, { status: 'valid_rows', rows: 1, valid: 1, partial: 0, full: 1 });
csvCase('zero-pnl-equal-times', zero, { status: 'valid_rows', rows: 1, valid: 1 });
csvCase('negative-pnl', loss, { status: 'valid_rows', rows: 1, valid: 1 });
csvCase('header-only', headerOnly, { status: 'no_outcomes', rows: 0 });
csvCase('optional-fields-unavailable', changed(long, { trade_id: '', closed_order_quantity: '', quantity_unit: '', partial_fraction: '' }), { status: 'valid_rows', rows: 1, valid: 1, unavailable: ['trade_id', 'closed_order_quantity', 'quantity_unit', 'partial_fraction'] });

for (const [name, changes, field] of [
  ['blank-price', { entry_price: '' }, 'entry_price'],
  ['suffix-price', { exit_price: '110junk' }, 'exit_price'],
  ['zero-price', { exit_price: '0' }, 'exit_price'],
  ['infinite-pnl', { net_pnl_dollars: 'Infinity' }, 'net_pnl_dollars'],
  ['blank-pnl', { net_pnl_dollars: '' }, 'net_pnl_dollars'],
  ['backward-time', { exit_time: '2026-01-05T14:29:00.000Z' }, 'exit_time'],
  ['invalid-calendar-time', { entry_time: '2026-02-30T14:30:00.000Z' }, 'entry_time'],
  ['epoch-time', { entry_time: '1767623400000' }, 'entry_time'],
  ['direction-effect-mismatch', { position_effect: 'close_short' }, 'position_effect'],
  ['unknown-direction', { direction: 'unknown' }, 'direction'],
  ['invalid-partial', { is_partial_close: 'FALSE' }, 'is_partial_close'],
  ['invalid-row-number', { trade_number: '0' }, 'trade_number'],
]) csvCase(name, changed(long, changes), { status: 'invalid_rows', rows: 1, invalid: 1, field, errorLine: 2 });

csvCase('empty', '', { status: 'invalid_input', rows: 0, code: 'EMPTY_INPUT' });
csvCase('event-log-unsupported', 'action,price,size\nBUY,100,10', { status: 'invalid_input', rows: 0, code: 'UNSUPPORTED_SCHEMA' });
csvCase('missing-native-column', long.replace('entry_time,', 'unsupported_time,'), { status: 'invalid_input', rows: 0, code: 'UNSUPPORTED_SCHEMA' });
csvCase('duplicate-header', long.replace('trade_id,', 'trade_number,'), { status: 'invalid_input', rows: 0, code: 'INVALID_HEADER' });
csvCase('empty-header', long.replace('trade_id,', ','), { status: 'invalid_input', rows: 0, code: 'INVALID_HEADER' });
csvCase('row-width-mismatch', long + ',unescaped-comma', { status: 'invalid_rows', rows: 1, invalid: 1, code: 'ROW_WIDTH_MISMATCH', errorLine: 2 });
csvCase('valid-after-malformed-row', long + ',extra\n' + long.split('\n')[1], { status: 'invalid_rows', rows: 2, valid: 1, invalid: 1, code: 'ROW_WIDTH_MISMATCH', errorLine: 2 });
csvCase('space-form=name', long, { status: 'valid_rows', rows: 1, valid: 1 }, 'space');
csvCase('equals-form=name', long, { status: 'valid_rows', rows: 1, valid: 1 });
csvCase('crlf-terminal-newline', long.replaceAll('\n', '\r\n') + '\r\n', { status: 'valid_rows', rows: 1, valid: 1 });
cases.push({ name: 'explicit-missing', args: ['--file', path.join(directory, 'absent.csv')], expected: { status: 'invalid_input', rows: 0, code: 'INPUT_NOT_FOUND' } });
cases.push({ name: 'input-directory', args: [`--file=${directory}`], expected: { status: 'invalid_input', rows: 0, code: 'INPUT_READ_ERROR' } });
cases.push({ name: 'empty-file-value-with-default', args: ['--file='], installDefault: true, expected: { status: 'invalid_input', rows: 0, code: 'INVALID_FILE_ARGUMENT' } });
cases.push({ name: 'missing-file-value-with-default', args: ['--file'], expected: { status: 'invalid_input', rows: 0, code: 'INVALID_FILE_ARGUMENT' } });
cases.push({ name: 'duplicate-file-argument', args: [`--file=${path.join(directory, 'long.csv')}`, `--file=${path.join(directory, 'short.csv')}`], expected: { status: 'invalid_input', rows: 0, code: 'INVALID_FILE_ARGUMENT' } });

const loaded = new Set([...Object.keys(require.cache), cli, path.join(root, 'run-empire-v2.js'), path.join(root, 'scripts/test-isolated.py')]);
console.log('SNAPSHOT ' + JSON.stringify({ stage, node: process.version, dependencies: [...loaded].sort().map(file => ({ path: path.relative(root, file), sha256: digest(fs.readFileSync(file)) })) }));
const failures = [];
let firstCodeIssues;
for (const item of cases) {
  if (item.installDefault) fs.writeFileSync(defaultFile, long);
  console.log('INPUT ' + JSON.stringify({ name: item.name, path: item.file || null, sha256: item.content === undefined ? null : digest(item.content), content: item.content ?? null, expected: item.expected, installedDefaultSha256: item.installDefault ? digest(long) : null }));
  const argv = [cli, '--json', ...item.args];
  const child = spawnSync(process.execPath, argv, { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  console.log('PROCESS_RESULT ' + JSON.stringify({ name: item.name, executable: process.execPath, argv, stdout: child.stdout, stderr: child.stderr, status: child.status, signal: child.signal, error: child.error ? String(child.error) : null }));
  try {
    assert.equal(child.error, undefined);
    assert.equal(child.signal, null);
    if (stage === 'candidate') {
      assert.equal(child.stderr, '');
      const report = JSON.parse(child.stdout);
      const result = report.closedOutcomeValidation;
      assert.ok(result, 'Dedicated close-outcome result required');
      assert.equal(result.status, item.expected.status);
      assert.equal(result.rowsExamined, item.expected.rows);
      for (const [expectation, field] of [['valid', 'validRows'], ['invalid', 'invalidRows'], ['partial', 'partialRows'], ['full', 'fullRows'], ['inputStatus', 'inputStatus']]) {
        if (item.expected[expectation] !== undefined) assert.equal(result[field], item.expected[expectation], field);
      }
      if (item.expected.field) assert.ok(result.findings.some(f => f.field === item.expected.field && f.line === item.expected.errorLine));
      if (item.expected.code) assert.ok(result.findings.some(f => f.code === item.expected.code && (item.expected.errorLine === undefined || f.line === item.expected.errorLine)));
      if (item.expected.unavailable) {
        for (const field of item.expected.unavailable) assert.ok(result.unavailableFields.some(row => row.fields.includes(field)), field);
      }
      assert.ok(result.notVerified.includes('entry_fill_exit_history'));
      assert.ok(result.notVerified.includes('final_position_state'));
      assert.equal(report.totalEvents, null);
      assert.equal(report.validTransitions, null);
      assert.equal(report.invalidTransitions, null);
      assert.equal(report.summary.passRate, null);
      assert.ok(!/DANGLING_POSITION|DOUBLE_ENTRY|SELL_NOTHING|STATE MACHINE CLEAN/.test(JSON.stringify(result)));
      const invalidCsv = ['invalid_input', 'invalid_rows'].includes(result.status);
      assert.equal(child.status, invalidCsv || report.codeIssues.length ? 1 : 0);
      if (firstCodeIssues === undefined) firstCodeIssues = report.codeIssues;
      assert.deepEqual(report.codeIssues, firstCodeIssues, 'Static findings must remain independent of CSV case');
      if (item.file) assert.equal(result.file, item.file);
    } else if (['long', 'two-longs', 'short', 'mixed-directions'].includes(item.name)) {
      const report = JSON.parse(child.stdout);
      if (item.name === 'long') assert.ok(report.violations.some(v => v.bugType === 'DANGLING_POSITION'));
      if (item.name === 'two-longs') assert.ok(report.violations.some(v => v.bugType === 'DOUBLE_ENTRY'));
      if (item.name === 'short') assert.ok(report.violations.some(v => v.bugType === 'SELL_NOTHING'));
      if (item.name === 'mixed-directions') {
        assert.equal(report.totalEvents, 5);
        assert.equal(report.invalidTransitions, 0);
      }
    }
  } catch (error) {
    failures.push({ name: item.name, message: error.message, stack: error.stack });
  }
}

const textChild = spawnSync(process.execPath, [cli, '--file', path.join(directory, 'long.csv')], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
console.log('PROCESS_RESULT ' + JSON.stringify({ name: 'text-long', executable: process.execPath, argv: [cli, '--file', path.join(directory, 'long.csv')], stdout: textChild.stdout, stderr: textChild.stderr, status: textChild.status, signal: textChild.signal, error: textChild.error ? String(textChild.error) : null }));
if (stage === 'candidate' && (/STATE MACHINE CLEAN|All state transitions are valid|All state guards present/.test(textChild.stdout) || !textChild.stdout.includes('not verified'))) failures.push({ name: 'text-long', message: 'Text must name the evidence limit and avoid lifecycle/guard-proof claims' });
console.log('FIXTURE_RESULT ' + JSON.stringify({ stage, jsonCases: cases.length, textCases: 1, failures, staticCodeIssues: firstCodeIssues ?? null }));
process.exitCode = failures.length ? 1 : 0;
