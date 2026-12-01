'use strict';
// Restore only public, exact repository Pine source omitted by the isolation
// snapshot's suffix/root allowlist. No production JS or test code is replaced.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process');
const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'corpus-source-v1.json'),'utf8'));
for(const row of rows){
 if(!row.path.endsWith('.pine') || !row.path.startsWith('pine')) throw new Error('Unexpected source path');
 if(crypto.createHash('sha256').update(row.source).digest('hex')!==row.sha256) throw new Error('Source hash mismatch');
 const p=path.join(process.cwd(),row.path);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,row.source);
 console.log(JSON.stringify({restoredSource:row.path,sha256:row.sha256}));
}
const result=cp.spawnSync(process.execPath,['node_modules/jest/bin/jest.js','pine-transpiler/__tests__','--runInBand'],{stdio:'inherit'});
if(result.error) throw result.error;
process.exit(result.status===null?1:result.status);
