'use strict';
const path = require('path');
const fs = require('fs');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const settings = JSON.parse(fs.readFileSync(path.join(root, 'config/settings.json'), 'utf8'));
const internals = JSON.parse(fs.readFileSync(path.join(root, 'config/internals.json'), 'utf8'));
const scratch = fs.mkdtempSync('/tmp/learning-memory-v1-');
let runtime = {
  ...settings, internals,
  mode: { execution: 'paper', backtest: false },
  execution: { tradingPair: 'SYNTH', assetClass: 'stocks' },
  paths: { dataDir: scratch },
};
runtime.patternMemory = { ...settings.patternMemory, persistToDisk: false };
const configStub = {
  get(key, fallback) {
    const value = key.split('.').reduce((v, k) => v == null ? undefined : v[k], runtime);
    return value === undefined ? fallback : value;
  },
  getSection(key) { return this.get(key); },
  load() { return { config: runtime }; },
};
const configPath = require.resolve(path.join(root, 'foundation/ConfigLoader.js'));
require.cache[configPath] = { id: configPath, filename: configPath, loaded: true, exports: configStub };
const { UnifiedPatternMemory } = require(path.join(root, 'core/UnifiedPatternMemory.js'));
const { normalizePatternScope } = require(path.join(root, 'core/PatternScope.js'));
const Pack = require(path.join(root, 'core/TRAIPatternIntegration.js'));
const maturity = require(path.join(root, 'core/PatternMaturity.js'));
const reports = [];
const scope = {symbol:'SYNTH', brokerId:'synthetic', accountId:'synthetic-account', accountIdSource:'fixture', assetClass:'stocks', executionMode:'paper', timeframe:'1m'};
const features = [0.6,0.4,0.2,0.3,0.5,0.7,0.2,0.8,0];
const baseOutcome = {...scope, pnl:1, pnlPercent:1, holdTimeMs:60000, exitReason:'synthetic-close', strategy:'synthetic-short', direction:'short', tradeId:'same-synthetic-parent'};
function record(label, data) { reports.push({label,...data}); console.log(JSON.stringify(reports[reports.length-1])); }
function blankMemory(name) { runtime.paths.dataDir=path.join(scratch,name); return new UnifiedPatternMemory(); }
const memory=blankMemory('direction');
for(let i=0;i<10;i++) assert.equal(memory.recordOutcome(features,baseOutcome),true);
const directionResult=memory.evaluatePattern(features,scope);
assert.equal(directionResult.direction,'buy');
assert.equal(directionResult.confidence,1);
record('short-wins-become-buy-and-duplicate-id-counts',{direction:directionResult.direction,confidence:directionResult.confidence,totalTrades:memory.getConfidence(features,scope).stats.totalTrades,uniqueSuppliedTradeIds:1,storedOutcomeHasDirection:Object.hasOwn(Object.values(memory.patterns)[0].outcomes[0],'direction')});
runtime.features={...runtime.features,enableLearning:false};
assert.equal(memory.recordOutcome(features,{...baseOutcome,pnl:-1}),true);
record('learning-disabled-memory-write',{enableLearning:runtime.features.enableLearning,totalTrades:memory.getConfidence(features,scope).stats.totalTrades});
runtime.mode={execution:'backtest',backtest:true};
const backScope={...scope,executionMode:'backtest'};
const backMemory=blankMemory('backtest');
for(let i=0;i<10;i++) backMemory.recordOutcome(features,{...baseOutcome,...backScope});
fs.mkdirSync(path.dirname(backMemory.storagePath),{recursive:true});
fs.writeFileSync(backMemory.storagePath,JSON.stringify(backMemory._buildSnapshotData()));
const reloaded=new UnifiedPatternMemory();
const readback=reloaded.getConfidence(features,backScope);
assert.equal(readback.source,'learned_success');
record('backtest-reloads-and-queries-synthetic-learned-bank',{persistToDisk:reloaded.config.persistToDisk,saveInBacktest:internals.patternMemory.saveInBacktest,source:readback.source,confidence:readback.confidence,totalTrades:readback.stats.totalTrades});
runtime.mode={execution:'paper',backtest:false};
const mixed=blankMemory('scope');
assert.equal(mixed.recordOutcome(features,{...baseOutcome,executionMode:'live',assetClass:'crypto'}),true);
record('bank-path-does-not-authorize-write-scope',{bankMode:mixed.storageMode,bankBucket:mixed.assetBucket,recordedScope:Object.values(mixed.patterns)[0].scopeKey,defaultAccountAccepted:normalizePatternScope({...scope,accountId:'default',accountIdSource:'default'}).ok});
const pruneMem=blankMemory('prune');
const now=Date.now();
const snapshot={version:2,stats:{},patterns:{p:{signature:'p',status:'promoted',wins:10,losses:0,firstSeen:now,lastSeen:now},n:{signature:'n',status:'neutral',wins:5,losses:5,firstSeen:now,lastSeen:now}}};
fs.mkdirSync(path.dirname(pruneMem.storagePath),{recursive:true});
fs.writeFileSync(pruneMem.storagePath,JSON.stringify(snapshot));
const pruneLoaded=new UnifiedPatternMemory();
runtime.patternMemory.maxPatterns=1;
pruneLoaded.prune();
assert.deepEqual(Object.keys(pruneLoaded.patterns),['n']);
record('cap-prefers-neutral-over-promoted',{kept:Object.values(pruneLoaded.patterns).map(p=>p.status)});
runtime.patternMemory.maxPatterns=settings.patternMemory.maxPatterns;
const badPath=path.join(runtime.paths.dataDir,'invalid-record.json');
fs.writeFileSync(badPath,JSON.stringify({version:2,patterns:{x:{wins:-7,losses:'oops',scopeKey:'anything'}}}));
const accepted=pruneLoaded._loadFromPathOrThrow(badPath);
record('snapshot-header-validation-only',{loaded:accepted.loaded,record:pruneLoaded.patterns.x});
const pack=new Pack();
pack.loaded=true;
pack.patterns=[{id:'HIGH',dimensions:{confTier:'high'},stats:{},confidenceBoost:1.2}];
pack.antiPatterns=[];
record('pack-confidence-unit-mismatch',{fractionInput:0.8,fractionTier:pack._extractDimensions({confidence:0.8},{}).confTier,percentInput:80,percentTier:pack._extractDimensions({confidence:80},{}).confTier,fractionMatches:pack.evaluate({confidence:0.8}).matchedPatterns.length,percentMatches:pack.evaluate({confidence:80}).matchedPatterns.length});
pack.patterns=[];pack.antiPatterns=[{id:'ANTI',dimensions:{},confidencePenalty:0.5}];
record('anti-only-pack',{result:pack.evaluate({confidence:0.8})});
record('maturity-is-observations-not-outcomes',{result:maturity.resolvePatternMaturity({}, {timesSeen:100,wins:0,losses:0,firstSeen:now-3600000,lastSeen:now},now)});
console.log('SYNTHETIC_DIAGNOSTICS_COMPLETE '+JSON.stringify({cases:reports.length,realRuntimeInputs:false,configStub:true}));
