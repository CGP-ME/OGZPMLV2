// Admission boundary probe: the final generated row explicitly names another asset/frame and is incomplete.
// Bounded synthetic replay. TRAI observer explicitly disabled only in this disposable descriptor.
// This cannot verify configured TRAI/LLM parity. No application source or canonical config is edited.
const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=process.cwd(),work='/tmp/independent-a-replay';fs.mkdirSync(work,{recursive:true});
const dataFile=path.join(work,'alpaca-TSLA-15m-synthetic.json');
const candles=Array.from({length:126},(_,i)=>{const mid=100+6*Math.sin(i/10)+i*.025; const open=mid+.3*Math.cos(i/3),close=mid+.35*Math.sin(i/2);return {timestamp:1704205800000+i*900000,open,high:Math.max(open,close)+.65,low:Math.min(open,close)-.65,close,volume:10000+1000*(i%7),symbol:'TSLA',timeframe:'15m',complete:true};});candles[candles.length-1]={...candles[candles.length-1],symbol:'AAPL',timeframe:'1m',complete:false,isClosed:false};fs.writeFileSync(dataFile,JSON.stringify(candles));
const envFile=path.join(work,'synthetic.env');fs.writeFileSync(envFile,'ALPACA_API_KEY=synthetic-unusable-offline\nALPACA_API_SECRET=synthetic-unusable-offline\n');
const builder=require(path.join(root,'tools/backtest-worker-env'));
const env=builder.buildBacktestWorkerEnv({projectRoot:root,dataFile,stateFile:path.join(work,'state.json'),dataDir:path.join(work,'data'),reportTag:'independent-a-replay-v3',outputDir:path.join(work,'reports'),profileName:'current-eval',feeProfileName:'ttp_real',freshStart:true,overrides:{'trai.enabled':false}});
const cmd=['--require',path.join(root,'ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-backtester/backtester_independent_a/fixtures/state-observer-v1.cjs'),path.join(root,'run-empire-v2.js')];const r=cp.spawnSync(process.execPath,cmd,{cwd:root,env:{...env,DOTENV_CONFIG_PATH:envFile},encoding:'utf8',maxBuffer:128*1024*1024});
const artifacts=[];function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())walk(f);else if(f!==envFile)artifacts.push({path:path.relative(work,f),base64:fs.readFileSync(f).toString('base64')});}}walk(work);
process.stdout.write('RESULT_JSON='+JSON.stringify({command:[process.execPath,...cmd],status:r.status,signal:r.signal,error:r.error?String(r.error):null,stdout:r.stdout,stderr:r.stderr,explicitBoundary:'trai.enabled=false in disposable descriptor only; configured TRAI/remote participation is NOT VERIFIED',artifacts})+'\n');
