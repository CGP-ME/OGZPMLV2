"use strict";
// Explicit synthetic fee/quantity facts through real FeeModel and BacktestRecorder.
const assert = require('assert');
const FeeModel = require(process.cwd() + '/core/FeeModel');
const Recorder = require(process.cwd() + '/core/BacktestRecorder');
const scope = {symbol:'TSLA',brokerId:'alpaca',accountId:'backtest',accountIdSource:'backtest',assetClass:'stocks',executionMode:'backtest',timeframe:'15m',scopeKey:'backtest:alpaca:backtest:stocks:TSLA:15m'};
const tests = [
 {name:'long_minimum_split',direction:'long',entry:100,quantity:10,chunks:[4,6],prices:[100,100],fees:{model:'per_share_minimum',perShare:.005,minOrderFee:.75}},
 {name:'short_fractional_half',direction:'short',entry:10,quantity:25,chunks:[12.5,12.5],prices:[9.9,9.8],fees:{model:'per_share_minimum',perShare:.005,minOrderFee:.75}},
 {name:'quantity_crosses_minimum',direction:'long',entry:10,quantity:400,chunks:[50,350],prices:[10,10],fees:{model:'per_share_minimum',perShare:.005,minOrderFee:.75}},
 {name:'asymmetric_percentage',direction:'long',entry:100,quantity:10,chunks:[4,6],prices:[110,95],fees:{model:'percent',makerFee:.001,takerFee:.003}},
 {name:'zero_fee_short',direction:'short',entry:100,quantity:10,chunks:[3,7],prices:[99,102],fees:{model:'percent',makerFee:0,takerFee:0}},
 {name:'single_close',direction:'long',entry:100,quantity:10,chunks:[10],prices:[101],fees:{model:'per_share_minimum',perShare:.005,minOrderFee:.75}}
];
const results=[];
for (const tc of tests) {
 const model=new FeeModel(tc.fees), recorder=new Recorder({startingBalance:10000,feeModel:model});
 const entryFee=model.calculateOrderFee({notionalUsd:tc.entry*tc.quantity,quantity:tc.quantity,side:'entry'});
 let remaining=tc.quantity, expectedFees=entryFee, gross=0;
 for (let i=0;i<tc.chunks.length;i++) {
  const qty=tc.chunks[i], price=tc.prices[i];
  const exitFee=model.calculateOrderFee({notionalUsd:price*qty,quantity:qty,side:'exit'});
  expectedFees+=exitFee; gross+=(tc.direction==='long'?price-tc.entry:tc.entry-price)*qty;
  recorder.recordTrade({...scope,tradeId:tc.name,direction:tc.direction,entryPrice:tc.entry,exitPrice:price,
   entryTime:1704205800000,exitTime:1704206700000+i*900000,entryOrderQuantity:tc.quantity,
   remainingOrderQuantityBeforeExit:remaining,closedOrderQuantity:qty,exitOrderQuantity:qty,
   entryFeeQuantity:qty,exitFeeQuantity:qty,entryOrderFeeDollars:entryFee,exitFeeDollars:exitFee,
   isPartialClose:i<tc.chunks.length-1,partialFraction:qty/remaining,strategyName:'EMASMACrossover'});
  remaining-=qty;
 }
 const summary=recorder.getSummary();
 results.push({name:tc.name,entryFee,expectedFees,gross,actualFees:summary.totalFeesPaid,net:summary.netPnlDollars,
   expectedNet:gross-expectedFees,feeDifference:summary.totalFeesPaid-expectedFees,rows:recorder.trades,summary});
}
console.log('FEE_COMPONENT_RESULT '+JSON.stringify(results));
