'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm');
const h=require('./state-support.cjs');
const root=process.cwd(),axios=require('axios');
const Alpaca=require(root+'/brokers/AlpacaAdapter');
const Kraken=require(root+'/kraken_adapter_simple');
const CandleProcessor=require(root+'/core/CandleProcessor');
const helper=require(root+'/core/CandleHelper');
const {normalizeOhlc,normalizeVolume,toTimestampMs}=require(root+'/foundation/ohlc-normalize');
const source=fs.readFileSync('run-empire-v2.js','utf8');
const ast=require('acorn').parse(source,{ecmaVersion:'latest'});
const owner=ast.body.find(n=>n.type==='ClassDeclaration'&&n.id.name==='OGZPrimeV14Bot');
const method=owner.body.body.find(n=>n.key.name==='_normalizeHydrationCandle');
const normalizer=vm.runInNewContext('(class { '+source.slice(method.start,method.end)+' })',
  {normalizeVolume,ohlcTimestampMs:toTimestampMs});
const hyd=new normalizer();
const alpaca=new Alpaca({mode:'paper',apiKey:'synthetic',apiSecret:'synthetic'});
const kraken=Object.assign(Object.create(Kraken.prototype),{baseUrl:'https://synthetic.invalid',requestWindow:0});
const ms=900000,start=Date.parse('2026-12-01T14:30:00Z'),range={start,end:start+3*ms};
const values=[['absent',undefined],['null',null],['blank',''],['boolean',false],['malformed','12bad'],
  ['negative',-1],['infinite',Infinity],['zero',0],['positive',100],['numeric_string','100']];
(async()=>{
 const rows=[];const original=axios.get;
 try{
  for(const [name,v] of values){
   const valid=['zero','positive','numeric_string'].includes(name),expected=valid?Number(v):null;
   for(const venue of ['alpaca','kraken']){
    const raw=Array.from({length:3},(_,i)=>({t:start+i*ms,etime:start+(i+1)*ms,o:100,h:102,l:99,c:101,
      ...(v===undefined?{}:{v})}));
    axios.get=async()=>venue==='alpaca'?{data:{symbol:'TSLA',next_page_token:null,
      bars:raw.map(c=>({...c,t:new Date(c.t).toISOString()}))}}:
      {data:{error:[],result:{XXBTZUSD:raw.map(c=>[c.t/1000,100,102,99,101,101,c.v,1]),last:range.end/1000}}};
    const get=r=>venue==='alpaca'?alpaca.getCandles('TSLA','15m',3,r):kraken.getHistoricalOHLC('XBTUSD',15,3,r);
    const ordinary=await get(null),bounded=await get(range);
    assert.equal(ordinary[0].v,expected);assert.equal(bounded.coverage.complete,valid);
    if(!valid)assert.equal(bounded.coverage.reason,'provider_volume_unavailable');
    const hydrated=hyd._normalizeHydrationCandle(ordinary[0],'TSLA','15m',ms);
    assert.equal(hydrated!==null,valid);
    for(const input of [{...raw[0]}, {...raw[0],v:undefined,volume:v}]){
      assert.equal(normalizeOhlc(input)[7],expected);assert.equal(helper.v(input),expected);
      assert.equal(helper._v(input),expected);assert.equal(helper.normalize(input).volume,expected);
      assert.equal(hyd._normalizeHydrationCandle(input,'TSLA','15m',ms)!==null,valid);
    }
    const cp=new CandleProcessor({candleTimeframe:'15m',config:{dataFeed:h.loaded.config.dataFeed}});
    const backfill=await cp.attemptBackfill({gapStart:start+ms,gapEnd:start+4*ms,
      broker:{getBrokerName:()=>venue,getCandles:async()=>({candles:ordinary,coverage:{...range,complete:true}})},
      traceContext:{...h.scope(venue==='alpaca'?'TSLA':'BTC-USD'),brokerId:venue,
        assetClass:venue==='alpaca'?'stocks':'crypto',timeframe:'15m'}});
    assert.equal(backfill.coverage.complete,valid,JSON.stringify(backfill));
    assert.equal(backfill.candles.length,valid?2:0);
    rows.push({name,venue,normalizedVolume:ordinary[0].v,hydration:hydrated,
      adapterCoverage:bounded.coverage,backfillCoverage:backfill.coverage,backfillCount:backfill.candles.length});
   }
  }
 }finally{axios.get=original;}
 const hashes=Object.fromEntries(Object.keys(require.cache).filter(f=>f.startsWith(root+'/')&&!f.includes('/node_modules/'))
   .map(f=>[f.slice(root.length+1),crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]));
 hashes['run-empire-v2.js']=crypto.createHash('sha256').update(source).digest('hex');
 console.log('REST_VOLUME_RESULT '+JSON.stringify({rows,hashes,limits:[
   'Actual Alpaca/Kraken REST mapping, shared normalizer/helper, extracted runner hydration parser and CandleProcessor.attemptBackfill.',
   'HTTP replies synthetic. No provider network, live history publication, recovery scheduler or runtime activation.']}));
 process.exit(0);
})().catch(e=>{console.error(e.stack);process.exit(1);});
