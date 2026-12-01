'use strict';
require(process.cwd()+'/test/helpers/require-isolation.cjs');
const fs=require('fs'),path=require('path'),crypto=require('crypto'),parser=require('@babel/parser');
const roots=['core','modules','foundation','src','utils','public/js','brokers','adapters'];
const files=[];
function walk(p){if(!fs.existsSync(p))return;for(const d of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,d.name);if(d.isDirectory())walk(f);else if(/\.(?:js|cjs|mjs)$/.test(d.name))files.push(f);}}
roots.forEach(walk);for(const f of fs.readdirSync('.'))if(/\.(?:js|cjs|mjs)$/.test(f))files.push(f);
const interest=/PID|DynamicPositionSizer|StrategyOrchestrator|EMASMA|MADynamicSR|LiquiditySweep|BreakAndRetest|OpeningRange|NoWick|SmartMoney|Donchian|PropSafe|EMATrend|RSI2|TimeSeriesMomentum|RegimeDetector|OptimizedIndicators|FeatureExtractor|PatternQuality|TradeIntelligence|TRAIDecision|registerStrategy|_detect123Pattern|calculatePositionSize|getAllVotes|calculateMACD|determineTrend|captureDecisionMtf|evaluatePattern|analyzePatterns|recordPatternResult|_recordClosedTradePatternOutcome|executeTrade|analyzeAndTrade/;
const manifest=[],hits=[],errors=[];
function label(n){if(!n)return '';if(n.type==='Identifier')return n.name;if(n.type==='StringLiteral'||n.type==='NumericLiteral')return String(n.value);if(n.type==='ThisExpression')return 'this';if(n.type==='MemberExpression'||n.type==='OptionalMemberExpression')return label(n.object)+'.'+label(n.property);return n.type;}
for(const f of [...new Set(files)].sort()){
 const source=fs.readFileSync(f,'utf8');manifest.push({file:f,sha256:crypto.createHash('sha256').update(source).digest('hex'),lines:source.split('\n').length-(source.endsWith('\n')?1:0)});
 let ast;try{ast=parser.parse(source,{sourceType:'unambiguous',allowReturnOutsideFunction:true,plugins:['jsx']});}catch(e){errors.push({file:f,error:e.message});continue;}
 function visit(n){if(!n||typeof n!=='object')return;
  if(['CallExpression','OptionalCallExpression','NewExpression'].includes(n.type)){
   const callee=label(n.callee);const first=n.arguments?.[0];const arg=first?.type==='StringLiteral'?first.value:'';
   if(interest.test(callee)||interest.test(arg))hits.push({file:f,line:n.loc.start.line,type:n.type,callee,arg,source:source.slice(n.start,Math.min(n.end,n.start+350))});
  }
  for(const [k,v] of Object.entries(n)){if(['loc','start','end','extra','comments','tokens'].includes(k))continue;if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v==='object')visit(v);}
 }
 visit(ast);
}
console.log(JSON.stringify({scope:{roots,rootJsFiles:true,excluded:'tests, scripts, archives, inbox, generated public bundle; not a dynamic call graph'},manifest,hits,parseErrors:errors},null,2));
