'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();

const stage = process.argv[2];
assert.ok(['baseline', 'candidate'].includes(stage));
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-snapshot.json'), 'utf8'));
for (const [relative, content] of Object.entries(pin.files)) {
  if (relative !== 'tools/data-parity-check.js' || stage === 'baseline') {
    fs.writeFileSync(path.join(process.cwd(), relative), content);
  }
}
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const sourceHashes = Object.fromEntries(Object.keys(pin.files).map(relative => [relative, digest(fs.readFileSync(relative))]));
const { runDataParityCheck, summarizeDataFile } = require(path.join(process.cwd(), 'tools/data-parity-check.js'));
const dir = '/tmp/parity-input-identity';
fs.mkdirSync(dir);
const start = Date.parse('2026-01-05T14:30:00.000Z');
const candles = [100, 101, 102].map((price, index) => ({
  t: start + index * 60000, o: price, h: price + 1, l: price - 1, c: price, v: 100 + index,
}));
const data = values => JSON.stringify({ metadata: {
  provider: 'alpaca', feed: 'iex', session: 'rth', timestampConvention: 'bar_start_ms',
}, candles: values }, null, 2) + '\n';
const bytesA = data(candles);
const bytesB = data(candles.map(bar => ({ ...bar, o: bar.o + 50, h: bar.h + 50, l: bar.l + 50, c: bar.c + 50 })));
const campaignPath = path.join(dir, 'alpaca-SYNTH-1m.json');
const referencePath = path.join(dir, 'reference.json');
const journalPath = path.join(dir, 'synthetic-fills.jsonl');
fs.writeFileSync(journalPath, JSON.stringify({ symbol: 'SYNTH', event: 'ENTRY', orderId: 'synthetic-entry', timestamp: start + 1000, entryPrice: 100 }) + '\n');
console.log(JSON.stringify({ kind: 'source', stage, base: pin.base, sourceHashes }));
console.log(JSON.stringify({ kind: 'input', bytesA, bytesB, hashA: digest(bytesA), hashB: digest(bytesB) }));

async function observe(name, replacement, referenceBytes) {
  fs.writeFileSync(campaignPath, bytesA);
  fs.writeFileSync(referencePath, referenceBytes);
  const output = path.join(dir, name + '.stamp.json');
  const pending = runDataParityCheck({
    dataFile: campaignPath, symbol: 'SYNTH', timeframe: '1m', referenceFile: referencePath,
    journalPath, output, sameWindowStart: start, sameWindowEnd: start + 120000,
    spotStart: start, spotEnd: start + 120000, maxCloseBps: 1, maxFillOutsideBps: 1,
  });
  // The actual async reference boundary yields after loading A. A caller writing
  // the same path here reproduces a replacement without mocking production code.
  if (replacement) fs.writeFileSync(campaignPath, replacement);
  const stamp = await pending;
  const saved = JSON.parse(fs.readFileSync(output, 'utf8'));
  assert.deepEqual(saved, stamp);
  assert.equal(stamp.campaignProvenance.candleCount, 3);
  assert.equal(stamp.groundTruth.fillsChecked, 1);
  const matchesCheckedBytes = stamp.dataFileSha256 === digest(bytesA);
  const result = { kind: 'observation', name, stamp, matchesCheckedBytes,
    matchesCurrentPath: stamp.dataFileSha256 === digest(fs.readFileSync(campaignPath)),
    checkedHash: digest(bytesA), currentHash: digest(fs.readFileSync(campaignPath)) };
  console.log(JSON.stringify(result));
  assert.equal(matchesCheckedBytes, stage === 'candidate' || !replacement);
  assert.equal(stamp.sameWindow.closeDeltaBps.max, referenceBytes === bytesA ? 0 : 3333.333333333333);
  assert.equal(stamp.status, referenceBytes === bytesA ? 'PASS' : 'FAILED-DATA-PARITY');
  assert.equal(stamp.checks.groundTruth, true);
  return result;
}

(async () => {
  const results = [];
  results.push(await observe('unchanged', null, bytesA));
  results.push(await observe('replaced-during-reference', bytesB, bytesA));
  results.push(await observe('failed-reference-with-replacement', bytesB, bytesB));
  fs.writeFileSync(campaignPath, bytesA);
  const summary = summarizeDataFile(campaignPath, 'SYNTH', '1m');
  console.log(JSON.stringify({ kind: 'summary', recordedHash: summary.sha256 ?? null, expectedHash: digest(bytesA), candleCount: summary.candleCount }));
  if (stage === 'candidate') assert.equal(summary.sha256, digest(bytesA));
  console.log(JSON.stringify({ kind: 'complete', stage, scenarios: results.length,
    limits: ['Synthetic local reference and journal; no provider or live data.', 'No strategy, worker, full Matrix, browser or runtime acceptance.', 'Thresholds, candle normalization and provenance validation are unchanged.'] }));
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
