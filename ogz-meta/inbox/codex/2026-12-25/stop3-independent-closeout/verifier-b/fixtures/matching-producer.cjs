'use strict';
require(process.cwd()+'/test/helpers/require-isolation.cjs')();
const assert=require('assert/strict');const {C,scope,wave,evaluate,seed,reload,UnifiedPatternMemory}=require('./learned-mechanism-current.cjs');
// Independently chosen single contrast: same born-frame history and closes,
// one completed bar has a wider actual range and lower actual volume.
// No RSI, ATR, BB, trend or feature coordinate is replaced after production.
const ordinary=evaluate(wave(false),null);assert(ordinary.feature.available);
const contrast=structuredClone(ordinary.history);const last=contrast.at(-1);
last.h+=.3;last.l-=.3;last.v/=10;
const changed=evaluate(contrast,null);assert(changed.feature.available);
assert.notDeepEqual(changed.feature.features,ordinary.feature.features);
const m=new UnifiedPatternMemory();seed(m,ordinary.feature,ordinary.history.at(-1).etime,10,'long','EMASMACrossover');
const metadata={...scope,featureSchema:ordinary.feature.featureSchema};const select={sameDirectionOnly:true,sameStrategyOnly:false,direction:'long',strategy:'EMASMACrossover'};
const exact=m.getConfidence(ordinary.feature.features,metadata,select),matched=m.getConfidence(changed.feature.features,metadata,select);
reload({enabled:true});const enabled=evaluate(contrast,m);reload({enabled:false});const disabled=evaluate(contrast,m);
const compact=x=>({strategy:x.row.winnerStrategy,direction:x.row.direction,confidence:x.row.confidence,learned:x.row.sizingContributors?.learnedSizing,sizingMultiplier:x.row.sizingMultiplier});
console.log('PRODUCER_MATCH_RESULT '+JSON.stringify({change:{lastBarBefore:ordinary.history.at(-1),lastBarAfter:last},ordinary:{indicators:ordinary.indicators,feature:ordinary.feature},contrast:{indicators:changed.indicators,feature:changed.feature},exact,matched,enabled:compact(enabled),disabled:compact(disabled),limits:['One independently selected candle contrast, not a search for an extreme match.','Actual IndicatorEngine, FeatureExtractor, regime, registered EMA and Orchestrator run through the reused current driver. All indicators derive from these histories.','The retained near-perfect labeled-coordinate contrast separately controls DTO fields; this run does not retroactively make those fields producer-derived.','Synthetic outcomes test matching/sizing mechanism only; no market prevalence, calibrated probability, actual bank or live sizing enablement.']}));m.cleanup().then(()=>process.exit(0));
