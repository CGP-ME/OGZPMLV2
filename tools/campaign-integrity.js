'use strict';

const { collectPositionResults } = require('../public/js/position-results');

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const DECISION_LEDGER_SCHEMA_PATH = path.join(PROJECT_ROOT, 'ogz-meta', 'specs', 'decision-ledger-schema.json');
const REQUIRED_TRADE_FIELDS = Object.freeze([
  'tradeId',
  'entryPrice',
  'exitPrice',
  'closedOrderQuantity',
  'feesDollars',
  'netPnlDollars',
  'rawPnlDollars',
  'strategyName',
  'direction',
  'entryTime',
  'exitTime',
  'mfePercent',
  'maePercent',
]);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, payload) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(payload, null, 2)}\n`);
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function validateDatasetReceipt(dataset) {
  const errors = [];
  const receipt = dataset?.receipt;
  if (!receipt || dataset.serialization !== 'JSON.stringify(receipt)'
      || dataset.sha256 !== crypto.createHash('sha256').update(JSON.stringify(receipt)).digest('hex')) {
    return { ok: false, errors: ['dataset receipt/hash missing or mismatched'], files: [] };
  }
  if (receipt.schemaVersion !== 1 || !receipt.identity || !Array.isArray(receipt.identity.symbols)
      || !receipt.identity.symbols.length || ['broker', 'assetClass', 'tradingPair', 'candleTimeframe'].some(key => typeof receipt.identity[key] !== 'string' || !receipt.identity[key].trim())
      || !receipt.data || Object.keys(receipt.data).length !== 1) errors.push('dataset identity/data schema incomplete');
  const declarations = Array.isArray(receipt.data?.streams) ? receipt.data.streams
    : receipt.data?.candleFile ? [{ candleFile: receipt.data.candleFile, symbol: receipt.identity?.tradingPair,
      timeframe: receipt.identity?.candleTimeframe, broker: receipt.identity?.broker }] : [];
  const files = Array.isArray(receipt.files) ? receipt.files : [];
  const keys = new Set();
  if (!declarations.length || declarations.length !== files.length) errors.push('dataset declarations/file receipts do not match');
  for (const declared of declarations) {
    if (!declared || typeof declared !== 'object') { errors.push('dataset stream declaration must be an object'); continue; }
    const key = `${declared.symbol}:${declared.timeframe}`;
    if (keys.has(key)) errors.push(`duplicate dataset stream ${key}`);
    keys.add(key);
    const matches = files.filter(file => file && file.symbol === declared.symbol && file.timeframe === declared.timeframe);
    if (matches.length !== 1) { errors.push(`dataset file receipt missing/duplicated for ${key}`); continue; }
    const file = matches[0];
    for (const field of ['candleFile', 'symbol', 'timeframe', 'broker', 'provider', 'feed', 'adjustment', 'sessionProfile']) {
      if (file[field] !== declared[field]) errors.push(`dataset ${key} ${field} differs from declaration`);
    }
    if (typeof file.candleFile !== 'string' || !path.isAbsolute(file.candleFile)
        || !/^[a-f0-9]{64}$/.test(file.sha256 || '')) errors.push(`dataset ${key} requires absolute path and byte hash`);
  }
  return { ok: errors.length === 0, errors, files };
}

// Report admission only: native execution and candle admission remain their owners.
function validateNativeDatasetReport(report, expected) {
  const checked = validateDatasetReceipt(expected?.dataset);
  const errors = [...checked.errors];
  const coverage = report?.dataCoverage;
  const bundle = Array.isArray(expected?.dataset?.receipt?.data?.streams);
  const streams = Array.isArray(coverage?.streams) ? coverage.streams : [];
  for (const field of ['broker', 'assetClass', 'tradingPair', 'symbols', 'candleTimeframe']) {
    if (JSON.stringify(expected?.workerEnv?.identity?.[field]) !== JSON.stringify(expected?.dataset?.receipt?.identity?.[field])) errors.push(`worker identity ${field} differs from dataset`);
  }
  if (report?.summary?.executionComplete !== true || coverage?.complete !== true
      || report?.inputAdmission?.status !== 'accepted') errors.push('native execution/admission/coverage incomplete');
  if (coverage?.coverageMode !== (bundle ? 'configured_native_streams' : 'single_stream')
      || coverage?.coverageBasis !== 'provided_rows') errors.push('native coverage mode/basis differs from dataset');
  const runtimeConfiguration = expected?.workerEnv?.runtimeConfiguration;
  if (!runtimeConfiguration?.fingerprint || report?.configuration?.fingerprint !== runtimeConfiguration.fingerprint
      || runtimeConfiguration.descriptorHash !== expected.workerEnv.descriptorHash) {
    errors.push('native configuration fingerprint does not match worker receipt');
  }
  if (runtimeConfiguration?.role !== report?.configuration?.role
      || !Array.isArray(runtimeConfiguration?.validation?.errors) || runtimeConfiguration.validation.errors.length) errors.push('runtime configuration receipt missing or invalid');
  for (const field of ['settings', 'internals', 'settingsHash', 'internalsHash']) {
    if (runtimeConfiguration?.revisions?.[field] === undefined
        || report?.configuration?.[field] !== runtimeConfiguration.revisions[field]) errors.push(`native configuration ${field} differs from worker receipt`);
  }
  if (streams.length !== checked.files.length) errors.push('native coverage stream count differs from dataset');
  for (const file of checked.files) {
    if (!file || typeof file !== 'object') { errors.push('dataset file receipt must be an object'); continue; }
    const key = `${file.symbol}:${file.timeframe}`;
    const matches = streams.filter(stream => stream && stream.declaredSymbol === file.symbol && stream.timeframe === file.timeframe);
    if (matches.length !== 1) { errors.push(`native stream missing/duplicated for ${key}`); continue; }
    const stream = matches[0];
    if (stream.dataFile !== file.candleFile || stream.sha256 !== file.sha256) errors.push(`native bytes/path differ for ${key}`);
    if (bundle) {
      for (const field of ['provider', 'feed', 'adjustment', 'sessionProfile']) {
        if (stream.declaredProvenance?.[field] !== file[field]) errors.push(`native ${key} ${field} differs from declaration`);
      }
    }
    if (stream.inputAdmission?.status !== 'accepted' || !Number.isInteger(stream.expectedCandles)
        || stream.expectedCandles <= 0 || stream.acceptedCandles !== stream.expectedCandles
        || stream.validatedCandles !== stream.expectedCandles || stream.attemptedCandles !== stream.expectedCandles
        || stream.rejectedCandles !== 0 || stream.candlesProcessed !== stream.expectedCandles) errors.push(`native supplied-row coverage incomplete for ${key}`);
  }
  for (const field of ['expectedCandles', 'validatedCandles', 'attemptedCandles', 'acceptedCandles', 'rejectedCandles', 'candlesProcessed']) {
    if (streams.some(stream => !Number.isInteger(stream?.[field]) || stream[field] < 0)
        || coverage?.[field] !== streams.reduce((sum, stream) => sum + (stream?.[field] ?? NaN), 0)) {
      errors.push(`native aggregate ${field} does not reconcile with streams`);
    }
  }
  return { ok: errors.length === 0, errors, coverage, dataset: expected?.dataset };
}

function validateNativeStreamParity(supplied, dataset) {
  const checked = validateDatasetReceipt(dataset);
  const errors = [...checked.errors];
  const entries = Array.isArray(supplied?.streams) ? supplied.streams : [];
  if (supplied?.kind !== 'native_streams' || entries.length !== checked.files.length) errors.push('per-stream parity evidence missing or wrong count');
  const streams = checked.files.map(file => {
    const failures = [];
    if (!file || typeof file !== 'object') return { ok: false, errors: ['dataset file receipt must be an object'] };
    const matches = entries.filter(entry => entry && entry.symbol === file.symbol && entry.timeframe === file.timeframe && entry.provider === file.provider);
    let stamp = null;
    let stampPath = null;
    let stampSha256 = null;
    if (matches.length !== 1) failures.push('parity reference missing/duplicated');
    else {
      const entry = matches[0];
      try {
        if (typeof entry.stampPath === 'string' && entry.stampPath.trim()) {
          stampPath = path.resolve(PROJECT_ROOT, entry.stampPath);
          const bytes = fs.readFileSync(stampPath);
          stampSha256 = crypto.createHash('sha256').update(bytes).digest('hex');
          stamp = JSON.parse(bytes);
          if (entry.stampSha256 && entry.stampSha256 !== stampSha256) failures.push('parity artifact hash changed');
        } else failures.push('parity artifact path missing');
        if (sha256File(file.candleFile) !== file.sha256) failures.push('dataset bytes changed since receipt');
      } catch (error) { failures.push(`parity/input evidence unreadable: ${error.message}`); }
      if (stamp?.status !== 'PASS') failures.push('supplied parity status is not PASS');
      for (const key of ['provenance', 'sameWindow', 'groundTruth']) {
        if (stamp?.checks?.[key] !== true) failures.push(`supplied parity ${key} is not green`);
      }
      if (stamp?.symbol !== file.symbol || stamp?.timeframe !== file.timeframe
          || stamp?.dataFile !== file.candleFile || stamp?.dataFileSha256 !== file.sha256
          || stamp?.campaignProvenance?.provider !== file.provider) failures.push('parity stream identity/bytes mismatch');
      for (const [declared, recorded] of [['feed', 'feed'], ['sessionProfile', 'session']]) {
        if (file[declared] !== undefined && stamp?.campaignProvenance?.[recorded] !== file[declared]) failures.push(`parity ${declared} mismatch`);
      }
      if (!stamp?.stampedAt || Number.isNaN(Date.parse(stamp.stampedAt))) failures.push('parity timestamp missing/invalid');
    }
    return { symbol: file.symbol, timeframe: file.timeframe, provider: file.provider, candleFile: file.candleFile,
      dataFileSha256: file.sha256, stampPath, stampSha256, stamp, ok: failures.length === 0, errors: failures };
  });
  for (const stream of streams) errors.push(...stream.errors.map(error => `${stream.symbol}:${stream.timeframe}: ${error}`));
  const checks = Object.fromEntries(['provenance', 'sameWindow', 'groundTruth'].map(key => [key,
    streams.length > 0 && streams.every(stream => stream.ok && stream.stamp?.checks?.[key] === true)]));
  const ok = errors.length === 0 && streams.length > 0 && Object.values(checks).every(Boolean);
  return { kind: 'native_streams', ok, status: ok ? 'PASS' : 'FAILED-DATA-PARITY', checks, streams, errors };
}

function listFilesRecursive(root, predicate, results = []) {
  if (!fs.existsSync(root)) return results;
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) {
      listFilesRecursive(full, predicate, results);
    } else if (predicate(full)) {
      results.push(full);
    }
  }
  return results;
}

function newestFile(files) {
  if (!files.length) return null;
  return files
    .map(file => ({ file, mtimeMs: fs.statSync(file).mtimeMs }))
    .sort((a, b) => b.mtimeMs - a.mtimeMs)[0].file;
}

function roundCents(value) {
  return Math.round(Number(value) * 100) / 100;
}

function finiteNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function nonEmpty(value) {
  return typeof value === 'string' ? value.trim().length > 0 : value !== null && value !== undefined;
}

function loadJsonl(filePath) {
  if (!fs.existsSync(filePath)) return [];
  return fs.readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line, index) => {
      try {
        return { ok: true, value: JSON.parse(line), line: index + 1 };
      } catch (error) {
        return { ok: false, error: error.message, line: index + 1, raw: line };
      }
    });
}

function dataFileCandleCount(dataFile) {
  const resolved = path.isAbsolute(dataFile) ? dataFile : path.resolve(PROJECT_ROOT, dataFile);
  const parsed = readJson(resolved);
  const candles = Array.isArray(parsed) ? parsed : parsed.candles;
  if (!Array.isArray(candles)) {
    throw new Error(`Unable to count candles in ${resolved}`);
  }
  return {
    dataFile: resolved,
    expectedCandles: candles.length,
    startTimestamp: timestampOf(candles[0]),
    endTimestamp: timestampOf(candles[candles.length - 1]),
  };
}

function timestampOf(candle) {
  const value = candle && (candle.timestamp ?? candle.t ?? candle.time);
  const numeric = typeof value === 'string' ? Date.parse(value) : Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function validateJsonSchemaObject(schema, value, label, errors) {
  if (!schema || typeof schema !== 'object') return;
  if (Array.isArray(schema.type)) {
    const matches = schema.type.some(type => {
      if (type === 'null') return value === null;
      if (type === 'object') return value && typeof value === 'object' && !Array.isArray(value);
      if (type === 'array') return Array.isArray(value);
      if (type === 'integer') return Number.isInteger(value);
      if (type === 'number') return Number.isFinite(Number(value));
      return typeof value === type;
    });
    if (!matches) errors.push(`${label} expected ${schema.type.join('|')}`);
    if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
      errors.push(`${label} enum mismatch (${value})`);
    }
    return;
  }
  if (schema.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      errors.push(`${label} expected object`);
      return;
    }
    for (const required of schema.required || []) {
      if (!Object.prototype.hasOwnProperty.call(value, required)) {
        errors.push(`${label}.${required} missing`);
      }
    }
    const props = schema.properties || {};
    for (const [key, childSchema] of Object.entries(props)) {
      if (value[key] !== undefined) {
        validateJsonSchemaObject(childSchema, value[key], `${label}.${key}`, errors);
      }
    }
    return;
  }
  if (schema.type === 'array') {
    if (!Array.isArray(value)) {
      errors.push(`${label} expected array`);
      return;
    }
    value.forEach((item, index) => validateJsonSchemaObject(schema.items, item, `${label}[${index}]`, errors));
    return;
  }
  if (schema.type === 'string' && typeof value !== 'string') errors.push(`${label} expected string`);
  if (schema.type === 'integer' && !Number.isInteger(value)) errors.push(`${label} expected integer`);
  if (schema.type === 'number' && !Number.isFinite(Number(value))) errors.push(`${label} expected number`);
  if (schema.type === 'boolean' && typeof value !== 'boolean') errors.push(`${label} expected boolean`);
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
    errors.push(`${label} enum mismatch (${value})`);
  }
}

function normalizeTradeIdSet(tradeIds) {
  if (!tradeIds) return new Set();
  return new Set(Array.from(tradeIds).filter(nonEmpty).map(tradeId => String(tradeId)));
}

function validateDecisionLedgers(ledgerDir, options = {}) {
  const schema = readJson(DECISION_LEDGER_SCHEMA_PATH);
  const decisionFiles = listFilesRecursive(ledgerDir, file => /decisions_.*\.jsonl$/.test(path.basename(file)));
  const expectedTradeIds = normalizeTradeIdSet(options.expectedTradeIds);
  const scopeToExpectedTradeIds = options.scopeToExpectedTradeIds === true;
  const errors = [];
  const tradeIds = new Set();
  const ignoredFiles = [];
  let ignoredRows = 0;
  let rows = 0;
  for (const file of decisionFiles) {
    const parsedRows = loadJsonl(file);
    if (scopeToExpectedTradeIds) {
      const fileHasExpectedTrade = parsedRows.some(parsed => parsed.ok && expectedTradeIds.has(String(parsed.value?.tradeId)));
      if (!fileHasExpectedTrade) {
        ignoredFiles.push(file);
        ignoredRows += parsedRows.length;
        continue;
      }
    }
    for (const parsed of parsedRows) {
      if (!parsed.ok) {
        errors.push(`${file}:${parsed.line} JSON parse failed: ${parsed.error}`);
        continue;
      }
      rows += 1;
      if (nonEmpty(parsed.value?.tradeId)) tradeIds.add(String(parsed.value.tradeId));
      validateJsonSchemaObject(schema, parsed.value, `${file}:${parsed.line}`, errors);
    }
  }
  return {
    ok: errors.length === 0,
    rows,
    files: decisionFiles,
    scopedFiles: decisionFiles.filter(file => !ignoredFiles.includes(file)),
    ignoredFiles,
    ignoredRows,
    tradeIds: Array.from(tradeIds).sort(),
    errors,
  };
}

function validateAccounting(report) {
  const trades = Array.isArray(report.trades) ? report.trades : [];
  const startingBalance = finiteNumber(report.summary?.startingBalance ?? report.summary?.initialBalance);
  const finalBalance = finiteNumber(report.summary?.finalBalance);
  const gross = trades.reduce((sum, trade) => sum + (finiteNumber(trade.rawPnlDollars) ?? 0), 0);
  const fees = trades.reduce((sum, trade) => sum + (finiteNumber(trade.feesDollars) ?? 0), 0);
  const expected = startingBalance === null ? null : startingBalance + gross - fees;
  const ok = startingBalance !== null && finalBalance !== null && roundCents(expected) === roundCents(finalBalance);
  return {
    ok,
    startingBalance,
    finalBalance,
    grossPnlDollars: gross,
    feesDollars: fees,
    expectedFinalBalance: expected,
    centDelta: finalBalance === null || expected === null ? null : roundCents(finalBalance - expected),
  };
}

function validateFields(report) {
  const errors = [];
  const trades = Array.isArray(report.trades) ? report.trades : [];
  trades.forEach((trade, index) => {
    for (const field of REQUIRED_TRADE_FIELDS) {
      const value = trade[field];
      if (!nonEmpty(value)) {
        errors.push(`trades[${index}].${field} missing/null`);
      } else if (['entryPrice', 'exitPrice', 'closedOrderQuantity', 'feesDollars', 'netPnlDollars', 'rawPnlDollars', 'mfePercent', 'maePercent'].includes(field)
        && finiteNumber(value) === null) {
        errors.push(`trades[${index}].${field} non-finite`);
      }
    }
  });
  return { ok: errors.length === 0, errors };
}

function validateCoverage(report, expectedCoverage) {
  const coverage = report.dataCoverage || {};
  const expectedCandles = expectedCoverage?.expectedCandles ?? coverage.expectedCandles;
  const candlesProcessed = finiteNumber(coverage.candlesProcessed ?? report.summary?.candlesProcessed);
  const startTimestamp = finiteNumber(coverage.startTimestamp);
  const endTimestamp = finiteNumber(coverage.endTimestamp);
  const errors = [];
  if (!Number.isFinite(expectedCandles)) errors.push('expected candle count missing');
  if (candlesProcessed !== expectedCandles) {
    errors.push(`candlesProcessed ${candlesProcessed} != expected ${expectedCandles}`);
  }
  const hasExpectedStart = expectedCoverage
    && expectedCoverage.startTimestamp !== null
    && expectedCoverage.startTimestamp !== undefined;
  const hasExpectedEnd = expectedCoverage
    && expectedCoverage.endTimestamp !== null
    && expectedCoverage.endTimestamp !== undefined;
  if (hasExpectedStart && startTimestamp !== expectedCoverage.startTimestamp) {
    errors.push(`startTimestamp ${startTimestamp} != requested ${expectedCoverage.startTimestamp}`);
  }
  if (hasExpectedEnd && endTimestamp !== expectedCoverage.endTimestamp) {
    errors.push(`endTimestamp ${endTimestamp} != requested ${expectedCoverage.endTimestamp}`);
  }
  if (coverage.complete !== true) errors.push('dataCoverage.complete is not true');
  return { ok: errors.length === 0, errors, coverage, expectedCoverage };
}

function validatePositionResults(report) {
  const trades = Array.isArray(report.trades) ? report.trades : [];
  const positions = collectPositionResults(trades);
  const errors = positions.errors.map(error => `position row ${error.row}: ${error.code}`);
  if (positions.pending.length) errors.push(`${positions.pending.length} positions have only partial exits`);
  for (const [name, count] of [['summary', report.summary?.totalTrades], ['metrics', report.metrics?.totalTrades]]) {
    if (count !== positions.completed.length) errors.push(`${name}.totalTrades ${count} != completed positions ${positions.completed.length}`);
  }
  if (report.summary?.totalExitEvents !== undefined && report.summary.totalExitEvents !== trades.length) {
    errors.push(`report totalExitEvents ${report.summary.totalExitEvents} != exit rows ${trades.length}`);
  }
  return { ok: errors.length === 0, errors, reportTrades: report.summary?.totalTrades,
    tradeRows: trades.length, positions: positions.completed };
}

function validateWorkerReport(reportPath, expectedCoverage = null, expectedDataset = null) {
  const report = readJson(reportPath);
  const lifecycleResult = validatePositionResults(report);
  const { positions, ...lifecycle } = lifecycleResult;
  const accounting = validateAccounting(report);
  const fields = validateFields(report);
  const coverage = expectedDataset ? validateNativeDatasetReport(report, expectedDataset) : validateCoverage(report, expectedCoverage);
  const checks = {
    accounting,
    lifecycle,
    fields,
    coverage,
  };
  return {
    reportPath,
    status: Object.values(checks).every(check => check.ok) ? 'PASS' : 'FAIL',
    trades: positions.length,
    checks,
  };
}

function integrityBooleans(checks) {
  return {
    identity: Boolean(checks.accounting?.ok),
    lifecycle: Boolean(checks.lifecycle?.ok),
    fields: Boolean(checks.fields?.ok),
    coverage: Boolean(checks.coverage?.ok),
    schema: Boolean(checks.schema?.ok),
    dataParity: Boolean(checks.dataParity?.ok),
  };
}

function validateDataParityStamp(dataParityStamp, matrix) {
  if (Array.isArray(matrix?.dataset?.receipt?.data?.streams)) return validateNativeStreamParity(dataParityStamp, matrix.dataset);
  const errors = [];
  if (!dataParityStamp || dataParityStamp.status !== 'PASS') {
    errors.push('data parity stamp missing or not PASS');
  }
  const stampChecks = dataParityStamp?.checks || {};
  for (const key of ['provenance', 'sameWindow', 'groundTruth']) {
    if (stampChecks[key] !== true) errors.push(`data parity ${key} is not green`);
  }
  const matrixDataFile = matrix?.dataFile
    ? path.resolve(PROJECT_ROOT, matrix.dataFile)
    : null;
  const stampDataFile = dataParityStamp?.dataFile
    ? path.resolve(PROJECT_ROOT, dataParityStamp.dataFile)
    : null;
  if (!stampDataFile) errors.push('data parity stamp missing dataFile');
  if (matrixDataFile && stampDataFile && matrixDataFile !== stampDataFile) {
    errors.push(`data parity dataFile ${stampDataFile} != matrix dataFile ${matrixDataFile}`);
  }
  if (!dataParityStamp?.dataFileSha256) {
    errors.push('data parity stamp missing dataFileSha256');
  } else if (stampDataFile && fs.existsSync(stampDataFile)) {
    const currentSha = sha256File(stampDataFile);
    if (currentSha !== dataParityStamp.dataFileSha256) {
      errors.push('data parity dataFileSha256 does not match current data file');
    }
  }
  if (!dataParityStamp?.stampedAt || Number.isNaN(Date.parse(dataParityStamp.stampedAt))) {
    errors.push('data parity stamp missing stampedAt');
  }
  if (matrix?.dataset) {
    const dataset = validateDatasetReceipt(matrix.dataset);
    errors.push(...dataset.errors);
    const file = dataset.files.length === 1 ? dataset.files[0] : null;
    if (!file || stampDataFile !== file.candleFile || dataParityStamp?.dataFileSha256 !== file.sha256
        || dataParityStamp?.symbol !== file.symbol || dataParityStamp?.timeframe !== file.timeframe) {
      errors.push('single-file parity identity/bytes differ from consumed dataset receipt');
    }
    if (file && !fs.existsSync(file.candleFile)) errors.push('single-file dataset input is unavailable');
  }
  return {
    ok: errors.length === 0,
    status: dataParityStamp?.status || null,
    path: dataParityStamp?.path || null,
    dataFile: dataParityStamp?.dataFile || null,
    dataFileSha256: dataParityStamp?.dataFileSha256 || null,
    stampedAt: dataParityStamp?.stampedAt || null,
    checks: stampChecks,
    ...(matrix?.dataset ? { symbol: dataParityStamp?.symbol || null, timeframe: dataParityStamp?.timeframe || null,
      campaignProvenance: dataParityStamp?.campaignProvenance || null } : {}),
    errors,
  };
}

function stampReport(reportPath, stamp) {
  const report = readJson(reportPath);
  report.integrityStamp = stamp;
  writeJson(reportPath, report);
}

function validateMatrixRun({ matrixReportPath, outputDir = null, dataParityStamp = null }) {
  const matrix = readJson(matrixReportPath);
  const matrixDir = outputDir || path.dirname(matrixReportPath);
  const expectedCoverage = matrix.dataFile ? dataFileCandleCount(matrix.dataFile) : null;
  const workerReports = [];
  const errors = [];
  const bundle = Array.isArray(matrix.dataset?.receipt?.data?.streams);
  if (matrix.dataset) errors.push(...validateDatasetReceipt(matrix.dataset).errors);
  if (matrix.dataset && (!Array.isArray(matrix.results) || matrix.results.length === 0)) errors.push('dataset has no completed worker results');
  let totalTradesFromWorkers = 0;

  for (const result of matrix.results || []) {
    if (!result.reportPath) {
      if (matrix.dataset || Number(result.trades) > 0) errors.push(`${result.name || result.strategy} missing reportPath`);
      continue;
    }
    const reportPath = path.isAbsolute(result.reportPath)
      ? result.reportPath
      : path.resolve(path.dirname(matrixReportPath), result.reportPath);
    if (!fs.existsSync(reportPath)) {
      errors.push(`${result.name || result.strategy} reportPath not found: ${reportPath}`);
      continue;
    }
    const worker = validateWorkerReport(reportPath, expectedCoverage,
      matrix.dataset ? { dataset: matrix.dataset, workerEnv: result.workerEnv } : null);
    if (matrix.dataset) {
      const native = readJson(reportPath);
      if (result.dataset?.sha256 !== matrix.dataset.sha256 || !validateDatasetReceipt(result.dataset).ok) errors.push(`${result.name} dataset differs from Matrix receipt`);
      for (const field of ['inputAdmission', 'dataCoverage', 'configuration']) {
        if (JSON.stringify(result[field]) !== JSON.stringify(native[field])) errors.push(`${result.name} ${field} differs from native report`);
      }
    }
    worker.workerEnv = result.workerEnv;
    workerReports.push(worker);
    totalTradesFromWorkers += worker.trades;
  }

  const matrixTradeCount = (matrix.results || []).reduce((sum, result) => sum + (finiteNumber(result.trades) ?? 0), 0);
  const lifecycleErrors = [];
  if (matrixTradeCount !== totalTradesFromWorkers) {
    lifecycleErrors.push(`matrix trades ${matrixTradeCount} != worker completed positions ${totalTradesFromWorkers}`);
  }
  const reportTradeIds = new Set();
  const windowEndTradeIds = new Set();
  const missingReportTradeIds = [];
  for (const worker of workerReports) {
    const report = readJson(worker.reportPath);
    for (const [index, trade] of (Array.isArray(report.trades) ? report.trades : []).entries()) {
      if (nonEmpty(trade.tradeId)) {
        reportTradeIds.add(String(trade.tradeId));
      } else {
        missingReportTradeIds.push(`${worker.reportPath}:trades[${index}].tradeId missing`);
      }
    }
    for (const position of (Array.isArray(report.windowEndPositions) ? report.windowEndPositions : [])) {
      if (nonEmpty(position.tradeId)) {
        windowEndTradeIds.add(String(position.tradeId));
      }
    }
  }
  if (missingReportTradeIds.length > 0) {
    lifecycleErrors.push(...missingReportTradeIds.slice(0, 20));
    if (missingReportTradeIds.length > 20) {
      lifecycleErrors.push(`${missingReportTradeIds.length - 20} additional report tradeId omissions`);
    }
  }
  const expectedLedgerTradeIds = new Set([...reportTradeIds, ...windowEndTradeIds]);
  const ledgerDir = path.join(matrixDir, 'ledger');
  const schema = validateDecisionLedgers(ledgerDir, {
    expectedTradeIds: expectedLedgerTradeIds,
    scopeToExpectedTradeIds: true,
  });
  if (matrixTradeCount > 0 && schema.scopedFiles.length === 0) {
    lifecycleErrors.push('no isolated decision ledger files found for run');
  }
  const failedConfigs = Array.isArray(matrix.failed) ? matrix.failed : [];
  if (failedConfigs.length > 0) {
    const sample = failedConfigs.slice(0, 20).map(result => {
      const label = result.name || result.strategy || 'unknown';
      return `${label}: ${result.error || `exitCode=${result.exitCode ?? 'unknown'}`}`;
    });
    lifecycleErrors.push(`matrix has ${failedConfigs.length} failed config(s): ${sample.join('; ')}`);
  }
  const ledgerTradeIds = new Set(schema.tradeIds || []);
  const missingLedgerTradeIds = Array.from(reportTradeIds).filter(tradeId => !ledgerTradeIds.has(tradeId));
  if (missingLedgerTradeIds.length > 0) {
    lifecycleErrors.push(`decision ledger missing ${missingLedgerTradeIds.length} report trade group(s): ${missingLedgerTradeIds.slice(0, 20).join(', ')}`);
  }
  const strictLedgerOrphanCheck = workerReports.length <= 1;
  const orphanLedgerTradeIds = strictLedgerOrphanCheck
    ? Array.from(ledgerTradeIds).filter(tradeId => !reportTradeIds.has(tradeId) && !windowEndTradeIds.has(tradeId))
    : [];
  if (strictLedgerOrphanCheck && orphanLedgerTradeIds.length > 0) {
    lifecycleErrors.push(`decision ledger has ${orphanLedgerTradeIds.length} orphan trade group(s): ${orphanLedgerTradeIds.slice(0, 20).join(', ')}`);
  }

  const dataParity = validateDataParityStamp(dataParityStamp, matrix);
  const checks = {
    accounting: { ok: workerReports.every(report => report.checks.accounting.ok), failed: workerReports.filter(report => !report.checks.accounting.ok).map(report => report.reportPath) },
    lifecycle: {
      ok: lifecycleErrors.length === 0 && workerReports.every(report => report.checks.lifecycle.ok),
      errors: lifecycleErrors,
      ledgerTradeGroups: ledgerTradeIds.size,
      reportTradeGroups: reportTradeIds.size,
      strictLedgerOrphanCheck,
      skippedLedgerOrphanCheckReason: strictLedgerOrphanCheck
        ? null
        : 'matrix row contains multiple worker reports in one shared artifact ledger; global ledger extras cannot be assigned to one report without run identity',
    },
    fields: { ok: workerReports.every(report => report.checks.fields.ok), failed: workerReports.filter(report => !report.checks.fields.ok).map(report => ({ reportPath: report.reportPath, errors: report.checks.fields.errors.slice(0, 20) })) },
    coverage: { ok: workerReports.every(report => report.checks.coverage.ok), failed: workerReports.filter(report => !report.checks.coverage.ok).map(report => ({ reportPath: report.reportPath, errors: report.checks.coverage.errors })) },
    schema,
    dataParity,
  };
  const booleans = integrityBooleans(checks);
  const status = errors.length === 0 && Object.values(booleans).every(Boolean) ? 'PASS' : 'FAILED-INTEGRITY';
  const stamp = {
    version: bundle ? 2 : 1,
    status,
    stampedAt: new Date().toISOString(),
    matrixReportPath,
    outputDir: matrixDir,
    trades: matrixTradeCount,
    checks: booleans,
    details: checks,
    errors,
    workerReports: workerReports.map(report => ({
      reportPath: report.reportPath,
      status: report.status,
      trades: report.trades,
      checks: {
        identity: report.checks.accounting.ok,
        lifecycle: report.checks.lifecycle.ok,
        fields: report.checks.fields.ok,
        coverage: report.checks.coverage.ok,
      },
    })),
  };

  for (const worker of workerReports) {
    const workerStampChecks = integrityBooleans({
      accounting: worker.checks.accounting,
      lifecycle: worker.checks.lifecycle,
      fields: worker.checks.fields,
      coverage: worker.checks.coverage,
      schema,
      dataParity: checks.dataParity,
    });
    stampReport(worker.reportPath, {
      version: bundle ? 2 : 1,
      status: worker.status === 'PASS' && Object.values(workerStampChecks).every(Boolean) ? 'PASS' : 'FAILED-INTEGRITY',
      stampedAt: stamp.stampedAt,
      parentMatrixReportPath: matrixReportPath,
      checks: workerStampChecks,
      details: {
        dataParity,
        ...(matrix.dataset ? { dataset: matrix.dataset, workerEnv: worker.workerEnv, coverage: worker.checks.coverage } : {}),
      },
    });
  }
  stampReport(matrixReportPath, stamp);
  return stamp;
}

function findLatestMatrixReport(outputDir) {
  return newestFile(listFilesRecursive(outputDir, file => /^matrix-.*\.json$/.test(path.basename(file))));
}

function assertLabIntegrity(filePath, report) {
  const stamp = report?.integrityStamp;
  if (!stamp || stamp.status !== 'PASS') {
    throw new Error(`Strategy Lab refuses ${filePath}: missing full-green integrityStamp`);
  }
  const checks = stamp.checks || {};
  const required = ['identity', 'lifecycle', 'fields', 'coverage', 'schema'];
  required.push('dataParity');
  for (const key of required) {
    if (checks[key] !== true) {
      throw new Error(`Strategy Lab refuses ${filePath}: integrity ${key} is not green`);
    }
  }
  const dataParity = stamp.details?.dataParity || null;
  if (!dataParity || dataParity.status !== 'PASS') {
    throw new Error(`Strategy Lab refuses ${filePath}: data parity detail missing or not PASS`);
  }
  for (const key of ['provenance', 'sameWindow', 'groundTruth']) {
    if (dataParity.checks?.[key] !== true) {
      throw new Error(`Strategy Lab refuses ${filePath}: data parity ${key} is not green`);
    }
  }
  const dataset = report.dataset || stamp.details?.dataset;
  const bundle = Array.isArray(dataset?.receipt?.data?.streams);
  const nativeEvidenceComplete = !dataset || (Array.isArray(report.results)
    ? report.results.length > 0 && report.results.every(result => result.dataset?.sha256 === dataset.sha256
      && validateDatasetReceipt(result.dataset).ok
      && validateNativeDatasetReport({ summary: { executionComplete: result.executionComplete },
        inputAdmission: result.inputAdmission, dataCoverage: result.dataCoverage, configuration: result.configuration },
      { dataset, workerEnv: result.workerEnv }).ok)
    : validateNativeDatasetReport(report, { dataset, workerEnv: stamp.details?.workerEnv }).ok);
  const provenanceComplete = bundle
    ? stamp.version === 2 && validateNativeStreamParity(dataParity, dataset).ok
    : dataset ? stamp.version === 1 && validateDataParityStamp(dataParity,
      { dataset, dataFile: dataset.receipt?.data?.candleFile }).ok
      : Boolean(dataParity.dataFileSha256 && dataParity.stampedAt);
  const positionEvidenceComplete = !Array.isArray(report.trades) || validatePositionResults(report).ok;
  if (!nativeEvidenceComplete || !provenanceComplete || !positionEvidenceComplete) {
    throw new Error(`Strategy Lab refuses ${filePath}: data parity provenance or position-result evidence incomplete`);
  }
}

module.exports = {
  assertLabIntegrity,
  dataFileCandleCount,
  findLatestMatrixReport,
  validateMatrixRun,
  validateWorkerReport,
  validatePositionResults,
  validateDatasetReceipt,
  validateNativeDatasetReport,
};
