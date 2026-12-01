'use strict';
const fs=require('fs'), vm=require('vm'), assert=require('assert'), crypto=require('crypto');
const pins={};
function slice(p,a,b){const x=fs.readFileSync(p,'utf8');pins[p]=crypto.createHash('sha256').update(x).digest('hex');return x.split('\n').slice(a-1,b).join('\n');}
const readout={state:{currentSymbol:'BTC-USD'},isNumericValue:v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v)),updateCell:()=>{},formatVolume:String,clearAll:()=>{},clearIndicatorReadouts:()=>{}};
vm.createContext(readout);vm.runInContext(slice('public/js/panels/live-readouts.js',596,673),readout);
readout.onWatchlistSelect({symbol:'BTC-USD',broker:'kraken'});
assert.equal(readout.state.currentSymbol,'[object Object]');
readout.onPrice({symbol:'TSLA',timeframe:'1m',indicators:{rsi:77,atr:9}});
assert.equal(readout.state.rsi,'77');
let selected=null;
const cot={ChainOfThought:{setSymbol:v=>selected=v}};vm.createContext(cot);vm.runInContext(slice('public/js/panels/chain-of-thought.js',682,688),cot);
cot.onWatchlistSelect({symbol:'BTC-USD',broker:'kraken'});assert.equal(selected,null);
const health={state:{runtimeScope:null,currentSymbol:'BTC-USD',lastStateUpdateAt:1,lastBotThinkingAt:0,lastPriceAt:0,recoveryMode:false,riskPosture:'unknown',brokers:new Map()},HEARTBEAT_FRESH_MS:30000,brokerFromRuntimeScope:()=>null,symbolToBroker:()=>null,routerStateFromBroker:()=>null};
vm.createContext(health);vm.runInContext(slice('public/js/panels/system-health.js',701,735),health);health.recomputeDerivedHealth();
assert.equal(health.state.routerState,'STALE');assert.equal(health.state.riskPosture,'armed');
const tf={document:{getElementById:()=>null},TF_MS:{'1m':60000,'15m':900000}};vm.createContext(tf);vm.runInContext(slice('public/js/panels/candle-countdown.js',41,45),tf);assert.equal(tf.currentTf(),'15m');
console.log(JSON.stringify({at:new Date().toISOString(),pins,observations:{liveReadoutsScope:readout.state.currentSymbol,otherSymbolRsiAccepted:readout.state.rsi,chainOfThoughtScopeAfterWatchlist:selected,staleRouter:health.state.routerState,riskPostureWhileRouterStale:health.state.riskPosture,countdownWithoutLegacySelector:tf.currentTf()},limitations:'Exact selected source functions only, synthetic data and DOM stubs, no browser render or real feeds. Actual v2 absence of legacy selector is separately established by HTML source and generated chart-panel selector.'},null,2));
