'use strict';
require(process.cwd()+'/test/helpers/require-isolation.cjs')();
const fs=require('fs'),assert=require('assert/strict'),cp=require('child_process');
const bundle=JSON.parse(fs.readFileSync(process.argv[2]));
for(const [name,source]of Object.entries(bundle.files)){fs.mkdirSync(require('path').dirname(name),{recursive:true});fs.writeFileSync(name,source);}
fs.writeFileSync(__dirname+'/synthetic-retention.env','ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE='paper';process.env.DOTENV_CONFIG_PATH=__dirname+'/synthetic-retention.env';
const Config=require(process.cwd()+'/foundation/ConfigLoader');Config.load({role:'bot',silent:true});
const view=Config.getSettingsView();
for(const key of ['maxBytes','maxAgeDays','fullPolicy'])assert.equal(view.fields['observability.diagnostics.'+key].editable,true);
const before=Config.getReceipt();const result=Config.saveSettings({requestId:'fixture-retention',expectedRevision:before.settings,expectedSettingsHash:before.settingsHash,changes:{'observability.diagnostics.maxBytes':2097152,'observability.diagnostics.maxAgeDays':3}});
assert.equal(result.success,true,JSON.stringify(result));
const policy=JSON.parse(cp.execFileSync('python3',['-c',"import importlib.util,json; s=importlib.util.spec_from_file_location('r','scripts/diagnostic-retention.py'); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); p,d,c=m.policy(m.ROOT); print(json.dumps({'policy':p,'source':c}))"],{encoding:'utf8'}));
assert.equal(policy.policy.maxBytes,2097152);assert.equal(policy.policy.maxAgeDays,3);assert.equal(policy.policy.fullPolicy,'expire_old_diagnostics');
console.log(JSON.stringify({status:'verified',candidateTree:bundle.tree,customerFieldsEditable:3,actualCanonicalSaveConsumedByMaintenance:true,...policy}));
