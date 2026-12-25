// Verifier B current-source adaptation; see adaptations.json.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert/strict'), zlib = require('zlib');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const unpack = file => JSON.parse(zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync(file)).gzipBase64, 'base64')));
const variant = process.argv[2]; assert.equal(variant,'working');
const files=Object.fromEntries(['config/settings.json','core/OrderExecutor.js','core/StrategyOrchestrator.js','core/ExitContractManager.js','modules/EMASMACrossoverSignal.js','foundation/ConfigLoader.js','run-empire-v2.js'].map(f=>[f,fs.readFileSync(f,'utf8')]));
const executedSourceHashes=Object.fromEntries(Object.entries(files).map(([f,s])=>[f,hash(s)]));
for (const key of ['WEBSOCKET_AUTH_TOKEN','ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET']) process.env[key] = 'ema-controls-unused-isolated-fixture';
const ConfigLoader = require(path.join(process.cwd(), 'foundation/ConfigLoader'));
const originalSettings = JSON.parse(files['config/settings.json']);
function save(changes) { const owner=ConfigLoader.getReceipt(); return ConfigLoader.saveSettings({requestId:'ema-capacity-'+owner.settings,expectedRevision:owner.settings,expectedSettingsHash:owner.settingsHash,changes}); }
function descriptor(overrides) {return {schemaVersion:1,launchProfile:'backtest-all',identity:{broker:'alpaca',assetClass:'stocks',tradingPair:'TSLA',symbols:['TSLA'],candleTimeframe:'15m'},data:{candleFile:'/tmp/ema-candles.json'},report:{tag:'ema-period-fixture',outputDir:'/tmp/ema-output'},state:{stateFile:'/tmp/ema-state.json',dataDir:'/tmp/ema-data',freshStart:true},services:{dashboard:false,notifications:false,sentry:false,webhookOrders:false},feeProfile:'zero',overrides};}
function writeDescriptor(overrides) {const file='/tmp/ema-descriptor.json';fs.writeFileSync(file,JSON.stringify(descriptor(overrides)));process.env.BACKTEST_RUN_DESCRIPTOR_PATH=file;return file;}
function configure(settings) {fs.writeFileSync('config/settings.json',JSON.stringify(settings));return ConfigLoader.load({force:true,silent:true,loadDotenv:false});}
function cfg() {return {...ConfigLoader.get('strategies.EMASMACrossover'),...ConfigLoader.get('strategyBehavior.emaCrossover')};}
function loadedSourceHashes() {return Object.fromEntries(Object.keys(require.cache).filter(f=>f.startsWith(process.cwd()+path.sep)&&!f.includes('/node_modules/')).map(f=>[path.relative(process.cwd(),f),hash(fs.readFileSync(f))]));}
async function emit(result) {const text=zlib.gzipSync(JSON.stringify(result)).toString('base64');for(let offset=0;offset<text.length;offset+=8000){await new Promise((resolve,reject)=>process.stdout.write('\nRESULTGZIP_PART '+(offset/8000)+' '+text.slice(offset,offset+8000)+'\n',error=>error?reject(error):resolve()));}}
module.exports={fs,path,assert,hash,variant,candidate:variant!=='base',ConfigLoader,originalSettings,save,descriptor,writeDescriptor,configure,cfg,loadedSourceHashes,executedSourceHashes,emit};
