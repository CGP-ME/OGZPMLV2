"use strict";
const path=require('path');
process.on('exit',exitCode=>{
 const runner=path.join(process.cwd(),'run-empire-v2.js'), sm=path.join(process.cwd(),'core/StateManager.js');
 if(!require.cache[runner]||!require.cache[sm])return;
 const manager=require.cache[sm].exports.getInstance(), state=manager.getState();
 process.stdout.write('FEE_PROOF_STATE '+JSON.stringify({exitCode,initialBalance:state.initialBalance,balance:state.balance,realizedPnL:state.realizedPnL,totalPnL:state.totalPnL,closedTrades:state.closedTrades,activeTrades:manager.getAllTrades()})+'\n');
});
