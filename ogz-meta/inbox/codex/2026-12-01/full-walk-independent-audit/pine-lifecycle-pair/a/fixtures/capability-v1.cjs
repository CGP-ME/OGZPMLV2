'use strict';
// Bounded language-boundary probe. Payload only computes an in-memory constant.
// No process, environment, file, network, credential or state access in payload.
const Runtime=require(process.cwd()+'/pine-transpiler/core/PineRuntime');
const Scanner=require(process.cwd()+'/pine-transpiler/core/PineFeatureScanner');
const source='//@version=5\nindicator("capability")\ns = "constant"\nf = s.constructor.constructor("return 6 * 7")\nx = f()';
const row={case:'javascript_constructor_constant',source,payloadCapability:'constant arithmetic only'};
try {row.scan=new Scanner().assertImportable(source);}catch(e){row.scanError={code:e.code,message:e.message};}
try {const r=new Runtime(source);row.loadAccepted=true;row.signal=r.evaluate({timestamp:1,open:1,high:2,low:1,close:2,volume:1});row.state={s:r.state.s,fType:typeof r.state.f,x:r.state.x};}
catch(e){row.error={name:e.name,code:e.code,message:e.message};}
console.log(JSON.stringify(row));
