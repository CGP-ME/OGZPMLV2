 'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
require(path.join(process.cwd(),'test/helpers/require-isolation.cjs'))();
const C=require(path.join(process.cwd(),'foundation/ConfigLoader'));
const env={PROFILE:'paper',KRAKEN_API_KEY:'fixture',KRAKEN_API_SECRET:'fixture',ALPACA_API_KEY:'fixture',ALPACA_API_SECRET:'fixture',WEBSOCKET_AUTH_TOKEN:'fixture'};
Object.assign(process.env,env);C.load({role:'bot',loadDotenv:false,silent:true});
const file='config/settings.json',original=fs.readFileSync(file,'utf8'),prefix='positionSizing.learningSizing.';
const hash=()=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function set(object,key,value){const p=key.split('.');const parent=p.slice(0,-1).reduce((o,k)=>o[k],object);if(value===undefined)delete parent[p.at(-1)];else parent[p.at(-1)]=value;}
const bad=[['missing','enabled',undefined],['boolean_number','enabled',1],['minimum_zero','minimumSamples',0],['fraction_sample','minimumSamples',1.1],['beyond_retention','minimumSamples',101],['similarity_high','minimumSimilarity',1.01],['similarity_null','minimumSimilarity',null],['direction_string','sameDirectionOnly','true'],['strategy_number','sameStrategyOnly',0],['tier_missing','tiers.2.minimumSuccessRate',undefined],['rate_negative','tiers.1.minimumSuccessRate',-.1],['equal_thresholds','tiers.2.minimumSuccessRate',.7],['unordered_thresholds','tiers.1.minimumSuccessRate',.85],['multiplier_zero','tiers.3.multiplier',0],['multiplier_string','tiers.2.multiplier','2'],['metadata','calibration',undefined]];
const records=[];
for(const [name,key,value]of bad){const data=JSON.parse(original);set(data,prefix+key,value);fs.writeFileSync(file,JSON.stringify(data));let error=null;try{C.snapshot(env,{role:'bot',loadDotenv:false,silent:true})}catch(e){error=e.message;}assert(error&&error.includes('learningSizing'),name+':'+error);records.push({path:prefix+key,name,kind:'boot',error});}
fs.writeFileSync(file,original);C.load({role:'bot',loadDotenv:false,silent:true,force:true});
for(const [name,key,value]of bad.filter(x=>x[2]!==undefined)){
 const view=C.getSettingsView(),prior=hash(),active=JSON.stringify(C.get('positionSizing.learningSizing'));
 const r=C.saveSettings({requestId:name,expectedRevision:view.configuration.settings,expectedSettingsHash:view.configuration.settingsHash,changes:{[prefix+key]:value}});
 assert(!r.success,name);assert.equal(hash(),prior);assert.equal(JSON.stringify(C.get('positionSizing.learningSizing')),active);records.push({name,kind:'save',reason:r.reason,issues:r.issues});
}
for(const [key,value]of [['enabled',true],['minimumSamples',11],['minimumSimilarity',.7],['sameDirectionOnly',false],['sameStrategyOnly',true],['tiers.1.minimumSuccessRate',.6],['tiers.1.multiplier',1.3],['tiers.2.minimumSuccessRate',.75],['tiers.2.multiplier',1.7],['tiers.3.minimumSuccessRate',.95],['tiers.3.multiplier',2.1]]){
 const view=C.getSettingsView();assert(view.fields[prefix+key].editable);assert(view.fields[prefix+key].label.includes('provisional'));
 const r=C.saveSettings({requestId:key,expectedRevision:view.configuration.settings,expectedSettingsHash:view.configuration.settingsHash,changes:{[prefix+key]:value}});
 assert(r.success,key);assert.equal(C.get(prefix+key),value);records.push({name:key,kind:'saved',value,source:C.getSource(prefix+key),revision:r.configuration.settings});
}
const saved=structuredClone(C.get('positionSizing.learningSizing'));C.load({role:'bot',loadDotenv:false,silent:true,force:true});assert.deepEqual(C.get('positionSizing.learningSizing'),saved);assert.equal(C.getSettingsView().fields[prefix+'minimumSamples'].max,100);
console.log('RESULT '+JSON.stringify({records,reloadPreserved:true,fields:C.getSettingsView().fields[prefix+'minimumSamples']}));
