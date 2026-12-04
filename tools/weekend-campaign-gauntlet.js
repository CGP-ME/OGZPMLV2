#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const ConfigLoader = require('../foundation/ConfigLoader');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const RUNNER = path.join(PROJECT_ROOT, 'run-empire-v2.js');
const WEEKEND_CAMPAIGN_CONFIG = ConfigLoader.getInternalsFileValue('tooling.weekendCampaign');
const CAMPAIGN_ROOT = path.resolve(PROJECT_ROOT, WEEKEND_CAMPAIGN_CONFIG.campaignRoot);

const {
  ALL_STRATEGIES,
  DATA_SHORTCUTS,
  STOCK_TICKERS,
} = require('./matrix-sweep');
const { resolveInstrumentFromDataFile } = require('./instrument-env');
const {
  buildWorkerBaseEnv,
  buildBacktestWorkerEnv,
  summarizeWorkerEnv,
  removeBacktestRunDescriptor,
} = require('./backtest-worker-env');
const { resolveTuningProfile } = require('./tuning-profiles');
const { resolveFeeProfile } = require('./fee-profiles');
const {
  findLatestMatrixReport,
  validateMatrixRun,
} = require('./campaign-integrity');
const {
  loadLiveReferenceCredentials,
  runDataParityCheck,
} = require('./data-parity-check');

const DEFAULT_SMOKE_DATA = WEEKEND_CAMPAIGN_CONFIG.defaultSmokeData;
const DEFAULT_FEE_PROFILE = WEEKEND_CAMPAIGN_CONFIG.defaultFeeProfile;
const DEFAULT_BASELINE_PROFILE = WEEKEND_CAMPAIGN_CONFIG.defaultBaselineProfile;
const DEFAULT_TREY_PROFILE = WEEKEND_CAMPAIGN_CONFIG.defaultTreyProfile;
const DEFAULT_PHASE = WEEKEND_CAMPAIGN_CONFIG.defaultPhase;
const DEFAULT_DISK_RESERVE_MIB = WEEKEND_CAMPAIGN_CONFIG.defaultDiskReserveMiB;
const LOW_DISK_STATUS = WEEKEND_CAMPAIGN_CONFIG.lowDiskStatus;
const DEFAULT_CAMPAIGN_SYMBOLS = Object.freeze(
  STOCK_TICKERS.filter(symbol => !String(symbol).includes('-'))
);
const EXPECTED_SIGNAL_FREQUENCY = Object.freeze({
  RSI: { minPerSession: 1, maxPerSession: 15, source: 'class-band' },
  EMASMACrossover: { minPerSession: 10, maxPerSession: 80, source: 'class-band' },
  MADynamicSR: { minPerSession: 10, maxPerSession: 70, source: 'class-band' },
  LiquiditySweep: { minPerSession: 0.5, maxPerSession: 5, source: 'class-band' },
  SmartMoneySweep: { minPerSession: 2, maxPerSession: 15, source: 'class-band' },
  OGZTPO: { minPerSession: 0.1, maxPerSession: 2, source: 'class-band' },
  OpeningRangeBreakout: { minPerSession: 0.1, maxPerSession: 2, source: 'class-band' },
  CandlePattern: { minPerSession: 10, maxPerSession: 80, source: 'class-band' },
  NoWickImbalance: { minPerSession: 0.2, maxPerSession: 4, source: 'class-band' },
  BreakRetest: { minPerSession: 0.2, maxPerSession: 4, source: 'class-band' },
  DonchianBreakout: { minPerSession: 1, maxPerSession: 8, source: 'class-band' },
  PropSafeEMAPullback: { minPerSession: 3, maxPerSession: 7, source: 'operator-2026-07-03' },
  EMATrendRetest: { minPerSession: 3, maxPerSession: 12, source: 'class-band' },
  RSI2MeanReversion: { minPerSession: 2, maxPerSession: 12, source: 'class-band' },
  TimeSeriesMomentum: { minPerSession: 4, maxPerSession: 20, source: 'class-band' },
});

function usage(exitCode = 0) {
  const lines = [
    'Usage:',
    '  node tools/weekend-campaign-gauntlet.js smoke [--data=tsla-unseen] [--fee-profile=ttp_real] [--run-id=<id>]',
    '  node tools/weekend-campaign-gauntlet.js plan [--symbols=tsla,spy,qqq,nvda,riot,mara,coin] [--phase=conf] [--run-id=<id>]',
    '  node tools/weekend-campaign-gauntlet.js parity --manifest=<path> [--reference-dir=<dir>|--live-reference=alpaca]',
    '  node tools/weekend-campaign-gauntlet.js launch --manifest=<path> [--resume] [--min-free-mib=<mib>] [--projected-mib-per-run=<mib>] [--disk-reserve-mib=10240]',
    '  node tools/weekend-campaign-gauntlet.js stop --manifest=<path>',
    '  node tools/weekend-campaign-gauntlet.js status --manifest=<path>',
    '',
    'Smoke writes smoke-summary.json and refuses to greenlight launch if any roster row fails.',
    'Launch writes manifest.json, heartbeat.json, per-run status JSON, and full per-run logs.',
  ];
  process.stdout.write(`${lines.join('\n')}\n`);
  process.exit(exitCode);
}

function parseArgs(argv) {
  const command = argv[2];
  const options = { _: [] };
  for (const arg of argv.slice(3)) {
    if (!arg.startsWith('--')) {
      options._.push(arg);
      continue;
    }
    const eq = arg.indexOf('=');
    if (eq === -1) {
      options[arg.slice(2)] = true;
    } else {
      options[arg.slice(2, eq)] = arg.slice(eq + 1);
    }
  }
  return { command, options };
}

function isoStamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function safeName(value) {
  return String(value).replace(/[^a-zA-Z0-9_.-]/g, '_');
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function writeJson(filePath, payload) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(payload, null, 2)}\n`);
}

function appendLogHeader(logPath, title, payload) {
  ensureDir(path.dirname(logPath));
  fs.appendFileSync(logPath, [
    `# ${title}`,
    `# startedAt=${new Date().toISOString()}`,
    `# cwd=${PROJECT_ROOT}`,
    `# ${JSON.stringify(payload)}`,
    '',
  ].join('\n'));
}

function resolveDataFile(dataArg) {
  const key = dataArg ?? DEFAULT_SMOKE_DATA;
  const shortcut = DATA_SHORTCUTS[key];
  const dataFile = shortcut || key;
  const absolute = path.resolve(PROJECT_ROOT, dataFile);
  if (!fs.existsSync(absolute)) {
    throw new Error(`Data file not found for '${key}': ${absolute}`);
  }
  return dataFile;
}

function parseList(value, fallback) {
  if (value === undefined || value === null) return [...fallback];
  const parsed = String(value)
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
  if (parsed.length === 0) throw new Error('Explicit list input must contain at least one value');
  return parsed;
}

function strategyOverrides(strategy) {
  return {
    'strategies.soloFilter': [strategy],
  };
}

function buildRunEnv({ dataFile, outputDir, stateFile, dataDir, reportTag, strategy, profileName, feeProfileName }) {
  const instrumentIdentity = resolveInstrumentFromDataFile(dataFile);
  return buildBacktestWorkerEnv({
    sourceEnv: process.env,
    projectRoot: PROJECT_ROOT,
    dataFile,
    stateFile,
    dataDir,
    reportTag,
    outputDir,
    freshStart: false,
    overrides: strategyOverrides(strategy),
    instrumentIdentity,
    profileName,
    feeProfileName,
  });
}

function runNodeProcess({ args, env, logPath, statusPath, label, onSpawn }) {
  return new Promise((resolve) => {
    const startedAt = new Date().toISOString();
    writeJson(statusPath, {
      label,
      status: 'running',
      startedAt,
      command: [process.execPath, ...args],
      logPath,
    });
    appendLogHeader(logPath, label, { args });

    const child = spawn(process.execPath, args, {
      cwd: PROJECT_ROOT,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    if (typeof onSpawn === 'function') {
      onSpawn(child);
    }
    const stream = fs.createWriteStream(logPath, { flags: 'a' });
    child.stdout.pipe(stream, { end: false });
    child.stderr.pipe(stream, { end: false });
    child.on('error', (error) => {
      stream.write(`\n[spawn-error] ${error.stack || error.message}\n`);
    });
    child.on('close', (exitCode, signal) => {
      const finishedAt = new Date().toISOString();
      stream.write(`\n# finishedAt=${finishedAt} exitCode=${exitCode} signal=${signal || ''}\n`);
      stream.end();
      const status = {
        label,
        status: exitCode === 0 ? 'done' : 'failed',
        startedAt,
        finishedAt,
        exitCode,
        signal,
        command: [process.execPath, ...args],
        logPath,
      };
      writeJson(statusPath, status);
      resolve(status);
    });
  });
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

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readJsonl(filePath) {
  if (!fs.existsSync(filePath)) return [];
  return fs.readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line, index) => {
      try {
        return JSON.parse(line);
      } catch (error) {
        return { parseError: error.message, lineNumber: index + 1, raw: line };
      }
    });
}

function loadLedgerRecords(outputDir) {
  const ledgerDir = path.join(outputDir, 'ledger');
  const autopsyFiles = listFilesRecursive(ledgerDir, file => /autopsy_.*\.jsonl$/.test(path.basename(file)));
  const decisionFiles = listFilesRecursive(ledgerDir, file => /decisions_.*\.jsonl$/.test(path.basename(file)));
  const rejectionFiles = listFilesRecursive(ledgerDir, file => /rejections_.*\.jsonl$/.test(path.basename(file)));
  return {
    autopsyFiles,
    decisionFiles,
    rejectionFiles,
    autopsies: autopsyFiles.flatMap(readJsonl),
    decisions: decisionFiles.flatMap(readJsonl),
    rejections: rejectionFiles.flatMap(readJsonl),
  };
}

function loadReport(outputDir) {
  const reportPath = newestFile(listFilesRecursive(outputDir, file => /^report.*\.json$/.test(path.basename(file))));
  if (!reportPath) return { reportPath: null, report: null };
  return { reportPath, report: readJson(reportPath) };
}

function namesFrom(value) {
  if (!Array.isArray(value)) return [];
  return value.map(item => item && (item.name || item.strategyName)).filter(Boolean);
}

function countStrategyEvidence(strategy, ledgers) {
  let signalCount = 0;
  let competingCount = 0;
  let filteredCount = 0;
  let decisionSignalCount = 0;
  let rejectionCount = 0;
  let warmupBars = null;
  let atrContributorCount = 0;

  for (const record of ledgers.autopsies) {
    for (const signal of record.strategySignals || []) {
      if ((signal.name || signal.strategyName) !== strategy) continue;
      signalCount += 1;
      if (Number.isFinite(Number(signal.warmupBars))) {
        warmupBars = Number(signal.warmupBars);
      }
      const contributors = signal.decisionAttribution?.contributors || [];
      if (contributors.some(contributor => contributor && contributor.name === 'atr_scaled_exit_contract')) {
        atrContributorCount += 1;
      }
    }
    if (namesFrom(record.orchestratorDecision?.competingStrategies).includes(strategy)) {
      competingCount += 1;
    }
    if (namesFrom(record.orchestratorDecision?.filteredStrategies).includes(strategy)) {
      filteredCount += 1;
    }
  }

  for (const record of ledgers.decisions) {
    if (namesFrom(record.strategySignals).includes(strategy)) {
      decisionSignalCount += 1;
    }
  }
  for (const record of ledgers.rejections) {
    if (record.strategy === strategy || record.strategyName === strategy) {
      rejectionCount += 1;
    }
  }

  return {
    signalCount,
    competingCount,
    filteredCount,
    decisionSignalCount,
    rejectionCount,
    evaluatedCount: signalCount + competingCount + filteredCount + decisionSignalCount + rejectionCount,
    warmupBars,
    atrContributorCount,
  };
}

function tradingSessionKey(timestamp) {
  const numeric = Number(timestamp);
  if (!Number.isFinite(numeric)) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(numeric));
  const year = parts.find(part => part.type === 'year')?.value;
  const month = parts.find(part => part.type === 'month')?.value;
  const day = parts.find(part => part.type === 'day')?.value;
  return year && month && day ? `${year}-${month}-${day}` : null;
}

function countTradingSessions(ledgers) {
  const sessions = new Set();
  for (const record of ledgers.autopsies || []) {
    const key = tradingSessionKey(record.candleTimestamp);
    if (key) sessions.add(key);
  }
  return sessions.size;
}

function evaluateFrequency(strategy, evidence, ledgers) {
  const band = EXPECTED_SIGNAL_FREQUENCY[strategy];
  const sessions = countTradingSessions(ledgers);
  const signalsPerSession = sessions > 0 ? evidence.signalCount / sessions : null;
  if (!band) {
    return {
      ok: false,
      reason: 'missing frequency band',
      sessions,
      signalsPerSession,
      band: null,
    };
  }
  if (!Number.isFinite(signalsPerSession)) {
    return {
      ok: false,
      reason: 'missing session count',
      sessions,
      signalsPerSession,
      band,
    };
  }
  const ok = signalsPerSession >= band.minPerSession && signalsPerSession <= band.maxPerSession;
  return {
    ok,
    reason: ok ? 'in_band' : `signals/session ${signalsPerSession.toFixed(2)} outside ${band.minPerSession}-${band.maxPerSession}`,
    sessions,
    signalsPerSession,
    band,
  };
}

function totalTrades(report) {
  const value = report?.summary?.totalTrades ?? report?.metrics?.totalTrades ?? 0;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function countFrozenAtrPolicies(report) {
  let count = 0;
  for (const trade of report?.trades || []) {
    const contract = trade.frozenExitPolicy?.contract || trade.frozenExitPolicy?.exitContract || null;
    if (!contract) continue;
    const trailingStop = Number(contract.trailingStopPercent);
    const trailingActivation = Number(contract.trailingActivation);
    const stop = Number(contract.stopLossPercent);
    if (Number.isFinite(stop) && stop < 0 && Number.isFinite(trailingStop) && trailingStop > 0 && Number.isFinite(trailingActivation) && trailingActivation >= 0) {
      count += 1;
    }
  }
  return count;
}

async function runBacktest({ rootDir, name, strategy, dataFile, profileName, feeProfileName }) {
  const safe = safeName(name);
  const outputDir = ensureDir(path.join(rootDir, safe));
  const stateFile = path.join(outputDir, 'state.json');
  const dataDir = ensureDir(path.join(outputDir, 'data'));
  const reportTag = safe;
  const env = buildRunEnv({
    dataFile,
    outputDir,
    stateFile,
    dataDir,
    reportTag,
    strategy,
    profileName,
    feeProfileName,
  });
  const workerEnvSummary = summarizeWorkerEnv(env);
  writeJson(path.join(outputDir, 'worker-env.json'), {
    summary: workerEnvSummary,
  });
  const status = await runNodeProcess({
    args: [RUNNER],
    env,
    logPath: path.join(outputDir, 'worker.log'),
    statusPath: path.join(outputDir, 'status.json'),
    label: name,
  });
  removeBacktestRunDescriptor(env);
  const { reportPath, report } = loadReport(outputDir);
  const ledgers = loadLedgerRecords(outputDir);
  return {
    name,
    strategy,
    dataFile,
    profileName,
    feeProfileName,
    outputDir,
    reportPath,
    status,
    workerEnv: workerEnvSummary,
    report,
    ledgers,
  };
}

async function runSmoke(options) {
  const runId = options['run-id'] || `smoke-${isoStamp()}`;
  const rootDir = ensureDir(path.join(CAMPAIGN_ROOT, runId));
  const smokeDir = ensureDir(path.join(rootDir, 'smoke'));
  const dataFile = resolveDataFile(options.data ?? DEFAULT_SMOKE_DATA);
  const feeProfileName = resolveFeeProfile(options['fee-profile'] ?? DEFAULT_FEE_PROFILE).name;
  const baselineProfile = resolveTuningProfile(options.profile ?? DEFAULT_BASELINE_PROFILE).name;
  const treyProfile = resolveTuningProfile(options['trey-profile'] ?? DEFAULT_TREY_PROFILE).name;
  const strategies = parseList(options.strategies, ALL_STRATEGIES);

  const rows = [];
  for (const strategy of strategies) {
    const run = await runBacktest({
      rootDir: smokeDir,
      name: `smoke-${strategy}`,
      strategy,
      dataFile,
      profileName: baselineProfile,
      feeProfileName,
    });
    const evidence = countStrategyEvidence(strategy, run.ledgers);
    const frequency = evaluateFrequency(strategy, evidence, run.ledgers);
    const trades = totalTrades(run.report);
    const verdict = run.status.exitCode === 0 && evidence.evaluatedCount > 0 && (trades >= 1 || evidence.evaluatedCount > 0) && frequency.ok
      ? 'PASS'
      : 'FAIL';
    rows.push({
      strategy,
      evaluated: evidence.evaluatedCount,
      strategySignals: evidence.signalCount,
      frequency,
      trades,
      exitCode: run.status.exitCode,
      verdict,
      outputDir: run.outputDir,
      reportPath: run.reportPath,
      autopsyFiles: run.ledgers.autopsyFiles,
      decisionFiles: run.ledgers.decisionFiles,
      rejectionFiles: run.ledgers.rejectionFiles,
    });
    printSmokeRow(rows[rows.length - 1]);
  }

  const treySpec = await runTreySpecSmoke({
    smokeDir,
    dataFile,
    baselineProfile,
    treyProfile,
    feeProfileName,
  });

  const summary = {
    runId,
    rootDir,
    dataFile,
    feeProfileName,
    baselineProfile,
    treyProfile,
    generatedAt: new Date().toISOString(),
    rows,
    treySpec,
    passed: rows.every(row => row.verdict === 'PASS') && treySpec.verdict === 'PASS',
  };
  const summaryPath = path.join(rootDir, 'smoke-summary.json');
  writeJson(summaryPath, summary);
  printSmokeSummary(summary, summaryPath);
  if (!summary.passed) process.exitCode = 2;
  return summary;
}

async function runTreySpecSmoke({ smokeDir, dataFile, baselineProfile, treyProfile, feeProfileName }) {
  const baseline = await runBacktest({
    rootDir: path.join(smokeDir, 'trey-spec-engagement'),
    name: 'baseline-EMASMACrossover',
    strategy: 'EMASMACrossover',
    dataFile,
    profileName: baselineProfile,
    feeProfileName,
  });
  const trey = await runBacktest({
    rootDir: path.join(smokeDir, 'trey-spec-engagement'),
    name: 'trey-spec-EMASMACrossover',
    strategy: 'EMASMACrossover',
    dataFile,
    profileName: treyProfile,
    feeProfileName,
  });
  const atr = await runBacktest({
    rootDir: path.join(smokeDir, 'trey-spec-engagement'),
    name: 'trey-spec-DonchianBreakout',
    strategy: 'DonchianBreakout',
    dataFile,
    profileName: treyProfile,
    feeProfileName,
  });

  const baselineEvidence = countStrategyEvidence('EMASMACrossover', baseline.ledgers);
  const treyEvidence = countStrategyEvidence('EMASMACrossover', trey.ledgers);
  const atrEvidence = countStrategyEvidence('DonchianBreakout', atr.ledgers);
  const baselineSignals = baselineEvidence.signalCount;
  const treySignals = treyEvidence.signalCount;
  const eventSignalRatio = baselineSignals > 0 ? treySignals / baselineSignals : null;
  const frozenAtrPolicyCount = countFrozenAtrPolicies(atr.report);

  const checks = {
    baselineExitZero: baseline.status.exitCode === 0,
    treyExitZero: trey.status.exitCode === 0,
    atrExitZero: atr.status.exitCode === 0,
    entryEventsReduced: baselineSignals > 0 && treySignals < baselineSignals,
    warmup200Respected: trey.workerEnv.launchProfile === 'backtest-trey-spec'
      && trey.workerEnv.resolved.minCandlesEMA === 200
      && (treyEvidence.warmupBars === null || treyEvidence.warmupBars === 200),
    atrContractsEnabled: atr.workerEnv.resolved.atrContractsEnabled === true,
    atrFrozenPolicyPresent: frozenAtrPolicyCount > 0,
  };

  const verdict = Object.values(checks).every(Boolean) ? 'PASS' : 'FAIL';
  return {
    verdict,
    checks,
    baselineStateSignalCount: baselineSignals,
    treyEventSignalCount: treySignals,
    eventSignalRatio,
    treyWarmupBarsObserved: treyEvidence.warmupBars,
    atrStrategy: 'DonchianBreakout',
    atrTrades: totalTrades(atr.report),
    atrSignalCount: atrEvidence.signalCount,
    atrDecisionContributorCount: atrEvidence.atrContributorCount,
    frozenAtrPolicyCount,
    baselineOutputDir: baseline.outputDir,
    treyOutputDir: trey.outputDir,
    atrOutputDir: atr.outputDir,
  };
}

function printSmokeRow(row) {
  process.stdout.write([
    row.strategy,
    `evaluated=${row.evaluated}`,
    `signals=${row.strategySignals}`,
    `signals/session=${Number.isFinite(row.frequency?.signalsPerSession) ? row.frequency.signalsPerSession.toFixed(2) : 'n/a'}`,
    `trades=${row.trades}`,
    `exit=${row.exitCode}`,
    row.verdict,
  ].join(' | ') + '\n');
}

function printSmokeSummary(summary, summaryPath) {
  process.stdout.write('\nSMOKE MATRIX\n');
  process.stdout.write('strategy | evaluated | signals/session | band | trades | exit code | verdict\n');
  for (const row of summary.rows) {
    const band = row.frequency?.band
      ? `${row.frequency.band.minPerSession}-${row.frequency.band.maxPerSession}`
      : 'missing';
    const rate = Number.isFinite(row.frequency?.signalsPerSession)
      ? row.frequency.signalsPerSession.toFixed(2)
      : 'n/a';
    process.stdout.write(`${row.strategy} | ${row.evaluated} | ${rate} | ${band} | ${row.trades} | ${row.exitCode} | ${row.verdict}\n`);
  }
  process.stdout.write('\nTREY-SPEC ENGAGEMENT\n');
  process.stdout.write(`${JSON.stringify(summary.treySpec, null, 2)}\n`);
  process.stdout.write(`\nsmokeSummary=${summaryPath}\n`);
}

function buildCampaignManifest(options) {
  const runId = options['run-id'] || `campaign-${isoStamp()}`;
  const rootDir = ensureDir(path.join(CAMPAIGN_ROOT, runId));
  const manifestPath = path.join(rootDir, 'manifest.json');
  const symbols = parseList(options.symbols, DEFAULT_CAMPAIGN_SYMBOLS);
  const strategies = parseList(options.strategies, ALL_STRATEGIES);
  const profiles = parseList(options.profiles, [DEFAULT_BASELINE_PROFILE, DEFAULT_TREY_PROFILE]);
  const phase = options.phase || DEFAULT_PHASE;
  const feeProfileName = resolveFeeProfile(options['fee-profile'] ?? DEFAULT_FEE_PROFILE).name;
  const planned = [];

  for (const profile of profiles) {
    resolveTuningProfile(profile);
    for (const symbol of symbols) {
      if (!DATA_SHORTCUTS[symbol]) {
        throw new Error(`Unknown campaign symbol shortcut '${symbol}'`);
      }
      for (const strategy of strategies) {
        planned.push({
          id: safeName(`${profile}-${symbol}-${strategy}-${phase}`),
          profile,
          symbol,
          strategy,
          phase,
          feeProfileName,
          command: [
            process.execPath,
            'tools/matrix-sweep.js',
            `--data=${symbol}`,
            `--solo=${strategy}`,
            `--phase=${phase}`,
            `--profile=${profile}`,
            `--fee-profile=${feeProfileName}`,
            `--output-dir=${path.join(rootDir, 'artifacts', safeName(`${profile}-${symbol}-${strategy}-${phase}`))}`,
          ],
          status: 'planned',
          attempts: 0,
          logPath: path.join(rootDir, 'logs', `${safeName(`${profile}-${symbol}-${strategy}-${phase}`)}.log`),
          statusPath: path.join(rootDir, 'status', `${safeName(`${profile}-${symbol}-${strategy}-${phase}`)}.json`),
          artifactDir: path.join(rootDir, 'artifacts', safeName(`${profile}-${symbol}-${strategy}-${phase}`)),
          integrityPath: path.join(rootDir, 'integrity', `${safeName(`${profile}-${symbol}-${strategy}-${phase}`)}.json`),
          dataParityPath: path.join(rootDir, 'data-parity', `${safeName(symbol)}.json`),
          dataParity: null,
          integrity: null,
        });
      }
    }
  }
  const diskGuard = buildDiskGuardConfig(options, planned.length);

  const manifest = {
    runId,
    rootDir,
    manifestPath,
    heartbeatPath: path.join(rootDir, 'heartbeat.json'),
    generatedAt: new Date().toISOString(),
    doneAt: null,
    status: 'planned',
    stopFile: path.join(rootDir, 'STOP_REQUESTED.json'),
    continueOnFailure: true,
    resumeFromManifest: true,
    diskGuard,
    counts: { planned: planned.length, done: 0, failed: 0, running: 0 },
    planned,
  };
  writeJson(manifestPath, manifest);
  writeHeartbeat(manifest, 'planned');
  return manifest;
}

function writeHeartbeat(manifest, event, currentRun = null) {
  const counts = summarizeManifest(manifest);
  const heartbeat = {
    event,
    updatedAt: new Date().toISOString(),
    runId: manifest.runId,
    status: manifest.status,
    counts,
    currentRun,
    stopRequested: Boolean(manifest.stopRequestedAt),
    lowDiskAbort: manifest.lowDiskAbort || null,
    manifestPath: manifest.manifestPath,
  };
  writeJson(manifest.heartbeatPath, heartbeat);
}

function summarizeManifest(manifest) {
  const counts = { planned: 0, running: 0, done: 0, failed: 0, skipped: 0, 'FAILED-DATA-PARITY': 0, 'FAILED-INTEGRITY': 0, [LOW_DISK_STATUS]: 0 };
  for (const run of manifest.planned || []) {
    counts[run.status] = (counts[run.status] || 0) + 1;
  }
  return counts;
}

function renderIntegrityMark(value) {
  if (value === true) return '✓';
  if (value === false) return '✗';
  return '-';
}

function renderCampaignStatus(manifest) {
  const lines = [];
  lines.push('run | dataParity | trades | identity | lifecycle | fields | coverage | schema | status');
  for (const run of manifest.planned || []) {
    const checks = run.integrity?.checks || {};
    const dataParity = run.dataParity?.status === 'PASS'
      ? '✓'
      : run.dataParity?.status
        ? '✗'
        : '-';
    lines.push([
      run.id,
      dataParity,
      run.integrity?.trades ?? '-',
      renderIntegrityMark(checks.identity),
      renderIntegrityMark(checks.lifecycle),
      renderIntegrityMark(checks.fields),
      renderIntegrityMark(checks.coverage),
      renderIntegrityMark(checks.schema),
      run.status,
    ].join(' | '));
  }
  lines.push('');
  lines.push('aggregate | count');
  const counts = summarizeManifest(manifest);
  for (const [status, count] of Object.entries(counts)) {
    lines.push(`${status} | ${count}`);
  }
  return lines.join('\n');
}

function writeCampaignStatus(manifest) {
  const statusPath = path.join(manifest.rootDir, 'campaign-status.md');
  fs.writeFileSync(statusPath, `${renderCampaignStatus(manifest)}\n`);
  return statusPath;
}

function parsePositiveNumber(value, name) {
  if (value === undefined || value === null || value === '') return null;
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new Error(`${name} must be a non-negative number`);
  }
  return numeric;
}

function buildDiskGuardConfig(options, plannedCount = 0) {
  const reserveMiB = parsePositiveNumber(options['disk-reserve-mib'], 'disk-reserve-mib') ?? DEFAULT_DISK_RESERVE_MIB;
  const minFreeMiB = parsePositiveNumber(options['min-free-mib'], 'min-free-mib');
  const projectedMiBPerRun = parsePositiveNumber(options['projected-mib-per-run'], 'projected-mib-per-run') ?? 0;
  return {
    reserveMiB,
    minFreeMiB,
    projectedMiBPerRun,
    plannedCount,
    projectedTotalMiB: projectedMiBPerRun * plannedCount,
  };
}

function getDiskFreeMiB(targetPath) {
  const existingPath = fs.existsSync(targetPath)
    ? targetPath
    : path.dirname(targetPath);
  const stats = fs.statfsSync(existingPath);
  return (Number(stats.bavail) * Number(stats.bsize)) / (1024 * 1024);
}

function remainingRunsForDisk(manifest) {
  return (manifest.planned || []).filter(run => !(run.status === 'done' && run.integrity?.status === 'PASS')).length;
}

function resolveLaunchDiskGuard(manifest, options) {
  const base = manifest.diskGuard || {};
  const reserveOverride = parsePositiveNumber(options['disk-reserve-mib'], 'disk-reserve-mib');
  const minFreeOverride = parsePositiveNumber(options['min-free-mib'], 'min-free-mib');
  const projectedOverride = parsePositiveNumber(options['projected-mib-per-run'], 'projected-mib-per-run');
  return {
    reserveMiB: reserveOverride ?? base.reserveMiB ?? DEFAULT_DISK_RESERVE_MIB,
    minFreeMiB: minFreeOverride ?? base.minFreeMiB ?? null,
    projectedMiBPerRun: projectedOverride ?? base.projectedMiBPerRun ?? 0,
  };
}

function checkDiskGuard(manifest, options = {}) {
  const guard = resolveLaunchDiskGuard(manifest, options);
  const remainingRuns = remainingRunsForDisk(manifest);
  const projectedRemainingMiB = guard.projectedMiBPerRun * remainingRuns;
  const requiredMiB = Math.max(
    guard.minFreeMiB ?? 0,
    guard.reserveMiB + projectedRemainingMiB
  );
  const availableMiB = getDiskFreeMiB(manifest.rootDir || path.dirname(manifest.manifestPath));
  return {
    ok: availableMiB >= requiredMiB,
    checkedAt: new Date().toISOString(),
    availableMiB,
    requiredMiB,
    reserveMiB: guard.reserveMiB,
    minFreeMiB: guard.minFreeMiB,
    projectedMiBPerRun: guard.projectedMiBPerRun,
    projectedRemainingMiB,
    remainingRuns,
  };
}

function stopFilePath(manifest) {
  return manifest.stopFile || path.join(manifest.rootDir || path.dirname(manifest.manifestPath), 'STOP_REQUESTED.json');
}

function hasStopRequest(manifest) {
  return Boolean(manifest.stopRequestedAt) || fs.existsSync(stopFilePath(manifest));
}

function clearStopRequest(manifest) {
  const filePath = stopFilePath(manifest);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  delete manifest.stopRequestedAt;
  delete manifest.stopReason;
  delete manifest.stopRequestedBy;
}

function markCampaignStopped(manifest, event = 'campaign_stopped') {
  manifest.status = 'stopped';
  manifest.stoppedAt = new Date().toISOString();
  manifest.counts = summarizeManifest(manifest);
  writeJson(manifest.manifestPath, manifest);
  writeCampaignStatus(manifest);
  writeHeartbeat(manifest, event);
}

function abortCampaignForLowDisk(manifest, run, diskCheck) {
  const abort = {
    status: LOW_DISK_STATUS,
    abortedAt: new Date().toISOString(),
    runId: run?.id || null,
    ...diskCheck,
  };
  if (run) {
    run.status = LOW_DISK_STATUS;
    run.finishedAt = abort.abortedAt;
    run.lowDiskAbort = abort;
    if (run.statusPath) {
      writeJson(run.statusPath, {
        label: run.id,
        status: LOW_DISK_STATUS,
        finishedAt: abort.abortedAt,
        lowDiskAbort: abort,
      });
    }
  }
  manifest.status = 'aborted_low_disk';
  manifest.lowDiskAbort = abort;
  manifest.doneAt = abort.abortedAt;
  manifest.counts = summarizeManifest(manifest);
  const proofPath = path.join(manifest.rootDir, 'low-disk-abort.json');
  writeJson(proofPath, abort);
  manifest.lowDiskAbort.path = proofPath;
  writeJson(manifest.manifestPath, manifest);
  writeCampaignStatus(manifest);
  writeHeartbeat(manifest, 'campaign_aborted_low_disk', run || null);
  return abort;
}

function referenceFileForSymbol(referenceDir, symbol, timeframe) {
  if (!referenceDir) return null;
  const selected = path.resolve(PROJECT_ROOT, referenceDir, `${symbol}-${timeframe}.json`);
  if (!fs.existsSync(selected)) {
    throw new Error(`Explicit parity reference is missing: ${selected}`);
  }
  return selected;
}

function resolveJournalPathForParity(options) {
  if (options.journal) return path.resolve(PROJECT_ROOT, options.journal);
  return null;
}

function assertCampaignParitySource(options) {
  if (options['reference-dir'] && options['allow-reference-dir'] !== true && options['allow-reference-dir'] !== 'true') {
    throw new Error('Campaign parity requires live Alpaca reference by default; pass --allow-reference-dir=true only for explicit offline forensic runs');
  }
}

async function runDataParityForManifest(options) {
  assertCampaignParitySource(options);
  const manifestPath = options.manifest
    ? path.resolve(PROJECT_ROOT, options.manifest)
    : null;
  if (!manifestPath) throw new Error('parity requires --manifest=<path>');
  const manifest = readJson(manifestPath);
  manifest.manifestPath = manifestPath;
  manifest.rootDir = manifest.rootDir || path.dirname(manifestPath);
  const liveReferenceCredentials = loadLiveReferenceCredentials(options['live-reference']);
  const bySymbol = new Map();
  for (const run of manifest.planned || []) {
    if (!bySymbol.has(run.symbol)) bySymbol.set(run.symbol, []);
    bySymbol.get(run.symbol).push(run);
  }

  for (const [symbol, runs] of bySymbol) {
    const dataFile = resolveDataFile(symbol);
    const instrument = resolveInstrumentFromDataFile(dataFile);
    if (!instrument.candleTimeframe) {
      throw new Error(`Campaign data file '${dataFile}' does not identify its candle timeframe`);
    }
    const output = runs[0].dataParityPath || path.join(manifest.rootDir, 'data-parity', `${safeName(symbol)}.json`);
    const referenceFile = referenceFileForSymbol(
      options['reference-dir'],
      symbol,
      instrument.candleTimeframe
    );
    const journalPath = resolveJournalPathForParity(options);
    const stamp = await runDataParityCheck({
      dataFile,
      symbol: instrument.tradingPair,
      timeframe: instrument.candleTimeframe,
      referenceFile,
      liveReference: options['live-reference'],
      credentials: liveReferenceCredentials,
      journalPath,
      output,
      sameWindowStart: options['same-window-start'],
      sameWindowEnd: options['same-window-end'],
      spotStart: options['spot-start'],
      spotEnd: options['spot-end'],
    });
    for (const run of runs) {
      run.dataParityPath = output;
      run.dataParity = {
        status: stamp.status,
        checks: stamp.checks,
        path: output,
        dataFile: stamp.dataFile,
        dataFileSha256: stamp.dataFileSha256,
        symbol: stamp.symbol,
        timeframe: stamp.timeframe,
        stampedAt: stamp.stampedAt,
        selectedInputs: {
          referenceFile,
          liveReference: options['live-reference'] || null,
          journalPath,
        },
      };
    }
    process.stdout.write(`${symbol} | ${stamp.status} | provenance=${stamp.checks.provenance ? 'PASS' : 'FAIL'} sameWindow=${stamp.checks.sameWindow ? 'PASS' : 'FAIL'} groundTruth=${stamp.checks.groundTruth ? 'PASS' : 'FAIL'} | ${output}\n`);
  }

  manifest.dataParityCheckedAt = new Date().toISOString();
  manifest.status = [...bySymbol.values()].flat().some(run => run.dataParity?.status !== 'PASS')
    ? 'data_parity_failed'
    : 'data_parity_passed';
  manifest.counts = summarizeManifest(manifest);
  writeJson(manifestPath, manifest);
  writeCampaignStatus(manifest);
  writeHeartbeat(manifest, 'data_parity_checked');
  return manifest;
}

async function launchCampaign(options) {
  const manifestPath = options.manifest
    ? path.resolve(PROJECT_ROOT, options.manifest)
    : null;
  if (!manifestPath) throw new Error('launch requires --manifest=<path>');
  const manifest = readJson(manifestPath);
  manifest.manifestPath = manifestPath;
  manifest.rootDir = manifest.rootDir || path.dirname(manifestPath);
  manifest.stopFile = manifest.stopFile || path.join(manifest.rootDir, 'STOP_REQUESTED.json');
  if (options.resume) {
    clearStopRequest(manifest);
    for (const run of manifest.planned || []) {
      if (run.status === 'running' || run.status === LOW_DISK_STATUS) {
        run.status = 'planned';
        delete run.lowDiskAbort;
      }
    }
  } else if (hasStopRequest(manifest)) {
    markCampaignStopped(manifest, 'campaign_stop_request_honored');
    return manifest;
  }
  manifest.status = 'running';
  manifest.startedAt = manifest.startedAt || new Date().toISOString();
  writeHeartbeat(manifest, 'campaign_started');

  for (const run of manifest.planned) {
    if (hasStopRequest(manifest)) {
      markCampaignStopped(manifest, 'campaign_stop_request_honored');
      return manifest;
    }
    const diskCheck = checkDiskGuard(manifest, options);
    manifest.diskGuardLastCheck = diskCheck;
    if (!diskCheck.ok) {
      abortCampaignForLowDisk(manifest, run, diskCheck);
      return manifest;
    }
    if (options.resume && run.status === 'done' && run.integrity?.status === 'PASS') {
      continue;
    }
    if (!run.dataParity || run.dataParity.status !== 'PASS') {
      run.status = 'FAILED-DATA-PARITY';
      run.finishedAt = new Date().toISOString();
      run.integrity = null;
      writeJson(manifestPath, { ...manifest, counts: summarizeManifest(manifest) });
      writeCampaignStatus(manifest);
      writeHeartbeat(manifest, 'run_blocked_data_parity', run);
      continue;
    }
    if (options.resume && run.status === 'failed') {
      continue;
    }
    run.status = 'running';
    run.startedAt = new Date().toISOString();
    run.attempts = (run.attempts || 0) + 1;
    run.artifactDir = run.artifactDir || path.join(manifest.rootDir, 'artifacts', run.id);
    run.integrityPath = run.integrityPath || path.join(manifest.rootDir, 'integrity', `${run.id}.json`);
    writeJson(manifestPath, { ...manifest, counts: summarizeManifest(manifest) });
    writeCampaignStatus(manifest);
    writeHeartbeat(manifest, 'run_started', run);
    const status = await runNodeProcess({
      args: run.command.slice(1),
      env: buildWorkerBaseEnv(process.env),
      logPath: run.logPath,
      statusPath: run.statusPath,
      label: run.id,
      onSpawn: (child) => {
        run.childPid = child.pid;
        manifest.currentRun = {
          id: run.id,
          childPid: child.pid,
          startedAt: run.startedAt,
          logPath: run.logPath,
          statusPath: run.statusPath,
        };
        writeJson(manifestPath, { ...manifest, counts: summarizeManifest(manifest) });
        writeHeartbeat(manifest, 'run_spawned', manifest.currentRun);
      },
    });
    delete run.childPid;
    delete manifest.currentRun;
    run.status = status.exitCode === 0 ? 'done' : 'failed';
    run.finishedAt = status.finishedAt;
    run.exitCode = status.exitCode;
    run.signal = status.signal;
    run.matrixReportPath = null;
    run.integrity = null;
    if (status.exitCode === 0) {
      const matrixReportPath = findLatestMatrixReport(run.artifactDir);
      if (!matrixReportPath) {
        run.status = 'FAILED-INTEGRITY';
        run.integrity = {
          status: 'FAILED-INTEGRITY',
          trades: 0,
          checks: { identity: false, lifecycle: false, fields: false, coverage: false, schema: false, dataParity: false },
          errors: ['matrix report missing'],
        };
      } else {
        run.matrixReportPath = matrixReportPath;
        const stamp = validateMatrixRun({
          matrixReportPath,
          outputDir: run.artifactDir,
          dataParityStamp: run.dataParity,
        });
        writeJson(run.integrityPath, stamp);
        run.integrity = {
          status: stamp.status,
          trades: stamp.trades,
          checks: stamp.checks,
          path: run.integrityPath,
        };
        if (stamp.status !== 'PASS') {
          run.status = 'FAILED-INTEGRITY';
        }
      }
    }
    writeJson(manifestPath, { ...manifest, counts: summarizeManifest(manifest) });
    writeCampaignStatus(manifest);
    writeHeartbeat(manifest, 'run_finished', run);
    if (hasStopRequest(manifest)) {
      markCampaignStopped(manifest, 'campaign_stop_request_honored_after_run');
      return manifest;
    }
  }

  manifest.status = manifest.planned.some(run => run.status === 'failed' || run.status === 'FAILED-INTEGRITY' || run.status === 'FAILED-DATA-PARITY')
    ? 'done_with_failures'
    : 'done';
  manifest.doneAt = new Date().toISOString();
  manifest.counts = summarizeManifest(manifest);
  writeJson(manifestPath, manifest);
  writeCampaignStatus(manifest);
  writeHeartbeat(manifest, 'campaign_finished');
  return manifest;
}

function stopCampaign(options) {
  const manifestPath = options.manifest
    ? path.resolve(PROJECT_ROOT, options.manifest)
    : null;
  if (!manifestPath) throw new Error('stop requires --manifest=<path>');
  const manifest = readJson(manifestPath);
  manifest.manifestPath = manifestPath;
  manifest.rootDir = manifest.rootDir || path.dirname(manifestPath);
  manifest.stopFile = manifest.stopFile || path.join(manifest.rootDir, 'STOP_REQUESTED.json');
  const stopRecord = {
    requestedAt: new Date().toISOString(),
    manifestPath,
    reason: options.reason || 'operator_stop',
    mode: 'graceful_after_current_run',
    currentRun: manifest.currentRun || null,
  };
  manifest.stopRequestedAt = stopRecord.requestedAt;
  manifest.stopReason = stopRecord.reason;
  manifest.stopRequestedBy = 'weekend-campaign-gauntlet stop';
  manifest.status = 'stop_requested';
  manifest.counts = summarizeManifest(manifest);
  writeJson(manifest.stopFile, stopRecord);
  writeJson(manifestPath, manifest);
  writeCampaignStatus(manifest);
  writeHeartbeat(manifest, 'stop_requested', manifest.currentRun || null);
  process.stdout.write(`stopRequested=${manifest.stopFile}\nmanifest=${manifestPath}\n`);
  return manifest;
}

function showCampaignStatus(options) {
  const manifestPath = options.manifest
    ? path.resolve(PROJECT_ROOT, options.manifest)
    : null;
  if (!manifestPath) throw new Error('status requires --manifest=<path>');
  const manifest = readJson(manifestPath);
  manifest.manifestPath = manifestPath;
  process.stdout.write(`${renderCampaignStatus(manifest)}\n`);
}

async function main() {
  const { command, options } = parseArgs(process.argv);
  if (!command || command === '--help' || command === 'help') usage(0);
  if (command === 'smoke') {
    await runSmoke(options);
    return;
  }
  if (command === 'plan') {
    const manifest = buildCampaignManifest(options);
    process.stdout.write(`manifest=${manifest.manifestPath}\nheartbeat=${manifest.heartbeatPath}\nplanned=${manifest.planned.length}\n`);
    return;
  }
  if (command === 'parity') {
    const manifest = await runDataParityForManifest(options);
    process.stdout.write(`manifest=${manifest.manifestPath}\nheartbeat=${manifest.heartbeatPath}\nstatus=${manifest.status}\n`);
    return;
  }
  if (command === 'launch') {
    const manifest = await launchCampaign(options);
    process.stdout.write(`manifest=${manifest.manifestPath}\nheartbeat=${manifest.heartbeatPath}\nstatus=${manifest.status}\n`);
    return;
  }
  if (command === 'stop') {
    stopCampaign(options);
    return;
  }
  if (command === 'status') {
    showCampaignStatus(options);
    return;
  }
  usage(1);
}

if (require.main === module) {
  main().catch(error => {
    process.stderr.write(`${error.stack || error.message}\n`);
    process.exit(1);
  });
}

module.exports = {
  buildCampaignManifest,
  countTradingSessions,
  countStrategyEvidence,
  countFrozenAtrPolicies,
  evaluateFrequency,
  EXPECTED_SIGNAL_FREQUENCY,
  assertCampaignParitySource,
  launchCampaign,
  runDataParityForManifest,
  resolveDataFile,
  checkDiskGuard,
  stopCampaign,
  strategyOverrides,
  LOW_DISK_STATUS,
};
