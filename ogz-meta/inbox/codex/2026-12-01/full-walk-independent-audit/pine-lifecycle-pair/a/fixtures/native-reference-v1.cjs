'use strict';
const fs=require('fs');
const crypto=require('crypto');
const Native=require(process.cwd()+'/modules/SmartMoneySweep');
const TA=require(process.cwd()+'/pine-transpiler/core/PineTALib');
const high=[10,12,11,14,13],low=[8,9,9,10,11],close=[9,11,10,12,12];
const candles=close.map((c,i)=>({timestamp:i+1,open:c,high:high[i],low:low[i],close:c,volume:1}));
console.log(JSON.stringify({case:'native_atr_definition',nativeSourceSha256:crypto.createHash('sha256').update(fs.readFileSync('modules/SmartMoneySweep.js')).digest('hex'),candles,length:3,native:Native.prototype._computeATR.call({},candles,3),pineLibrary:TA.atr(high,low,close,3),injectedInterface:'empty receiver for pure leaf method; no constructor or config load invoked by caller',stubs:[]}));
const sessionReceiver={cashSessionStart:9,cashSessionStartMin:30,cashSessionEndHour:16,cashSessionEndMin:0};
for(const text of ['2026-03-02T13:30:00Z','2026-11-20T13:30:00Z']) {
 const date=new Date(text);
 console.log(JSON.stringify({case:'native_session_month_approximation',utc:text,newYork:date.toLocaleString('en-US',{timeZone:'America/New_York'}),nativeInCash:Native.prototype._inCashSession.call(sessionReceiver,date),injectedInterface:sessionReceiver,stubs:[]}));
}
