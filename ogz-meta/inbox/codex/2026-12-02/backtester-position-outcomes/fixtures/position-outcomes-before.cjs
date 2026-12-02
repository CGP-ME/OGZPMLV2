"use strict";
// Synthetic fills through actual production state and journal owners. Isolation required.
const fs = require("fs");
const path = require("path");
const assert = require("assert/strict");
const root = process.cwd();
const req = p => require(path.join(root, p));
req("test/helpers/require-isolation.cjs")();
const profileName = process.argv[2];
assert(["zero", "ttp_real"].includes(profileName));
const scratch = fs.mkdtempSync("/tmp/position-outcome-");
const settingsPath = path.join(root, "config/settings.json");
const settings = JSON.parse(fs.readFileSync(settingsPath, "utf8"));
const profile = settings.feeProfiles.definitions[profileName];
for (const [key,value] of Object.entries(profile.overrides)) {
 assert(key.startsWith("fees."));
 settings.fees[key.slice(5)] = value;
}
fs.writeFileSync(settingsPath, JSON.stringify(settings));
const dotenv = path.join(scratch, "inert.env");
fs.writeFileSync(dotenv, "ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n");
process.env.DOTENV_CONFIG_PATH = dotenv;
process.env.PROFILE = "paper";
req("foundation/ConfigLoader").load({ silent: true });
const { StateManager } = req("core/StateManager");
const FeeModel = req("core/FeeModel");
const TradeJournal = req("core/TradeJournal");
const model = FeeModel.fromTradingConfig();
const at = Date.UTC(2025, 0, 2, 15, 0);
const scope = { brokerId: "alpaca", accountId: "synthetic-account", accountIdSource: "broker", assetClass: "stocks", executionMode: "paper", symbol: "TEST", timeframe: "1m" };
const contract = { strategyName: "synthetic-fill-case", useStructuralExits: false, stopLossPercent: -2, takeProfitPercent: 3 };
const cases = [
  { id: "long-partials", direction: "long", legs: [[6,110],[2,105],[2,90]] },
  { id: "short-partials", direction: "short", legs: [[6,90],[2,95],[2,110]] },
  { id: "small-gross-win", direction: "long", legs: [[10,100.1]] }
];
(async () => {
 const receipts = [];
 for (const c of cases) {
  const sm = new StateManager();
  assert.equal(sm.initializeFreshState(10000, { source: "synthetic-position-outcomes" }).success, true);
  const context = { ...scope, orderId: c.id, action: c.direction === "long" ? "BUY" : "SELL_SHORT", direction: c.direction,
   entryStrategy: contract.strategyName, exitContract: contract, entryTime: at,
   entryOrderQuantity: 10, remainingOrderQuantity: 10, entryOrderQuantityUnit: "shares", remainingOrderQuantityUnit: "shares",
   ledgerData: { candleTimestamp: at, strategySignals: [], orchestratorDecision: { winnerStrategy: contract.strategyName, finalConfidence: 0.7, reason: "synthetic fixture" },
    positionSizing: { basePercent: 10, confidenceMultiplier: 1, confluenceMultiplier: 1, finalPercent: 10, finalSizeUsd: 1000, formula: "10 shares times 100 dollars" }, exitContract: contract } };
  assert.equal((await sm.openPosition(1000,100,context)).success,true);
  const entry = sm.get("activeTrades").get(c.id);
  const journal = new TradeJournal({ dataDir: path.join(scratch,c.id), scope, startingBalance: 10000, maxInMemoryTrades: 100, maxEquityPoints: 100 });
  assert(journal.recordEntry({ ...scope, orderId: c.id, direction: context.action, entryPrice: 100, size: 1000, usdValue: 1000, confidence: 70, fees: entry.entryFee, timestamp: at }));
  const legs = [];
  for (const [i,[quantity,price]] of c.legs.entries()) {
   const intentId = `${c.id}-exit-${i}`;
   let trade = sm.get("activeTrades").get(c.id);
   assert.equal((await sm.reserveExitSlot(c.id,intentId,{ submittedAtMs:Date.now(), exitFraction:quantity/trade.remainingOrderQuantity })).reserved,true);
   trade = sm.get("activeTrades").get(c.id);
   const fee = model.calculateOrderFee({notionalUsd:quantity*price,quantity,side:"exit"});
   const fill = { fillId:intentId+"-fill", brokerOrderId:intentId+"-broker", tradeId:c.id,intentId,sourceEventId:intentId+"-event",lifecycleState:"full_fill",
    filledQuantity:quantity,filledQuantityUnit:"shares",filledSizeUsd:quantity*price,fillPrice:price,fee,
    expectedQuantity:quantity,remainingQuantity:trade.remainingOrderQuantity-quantity,
    submittedAtMs:trade.pendingExitIntent.submittedAtMs,confirmedAtMs:Date.now(),eventTimeMs:at+(i+1)*60000,
    expectedTradeRevision:trade.pendingExitIntent.tradeRevision,executionMode:"paper",simulated:true,exitReason:"manual_close" };
   const applied = await sm.applyFill(fill);
   assert.equal(applied.applied,true,JSON.stringify(applied));
   const gross = quantity*(price-100)*(c.direction === "long" ? 1 : -1);
   assert(journal.recordExit({orderId:c.id,fillId:fill.fillId,exitPrice:price,exitSize:quantity*100,pnl:gross,fees:fee,reason:"manual_close",exitTimestamp:fill.eventTimeMs}));
   legs.push({quantity,price,fee,gross,realizedAfter:sm.get("realizedPnL"),stateResult:applied});
  }
  const gross = legs.reduce((sum,x)=>sum+x.gross,0);
  const exitFees = legs.reduce((sum,x)=>sum+x.fee,0);
  const expectedNet = gross-entry.entryFee-exitFees;
  assert(Math.abs(sm.get("realizedPnL")-expectedNet)<1e-8);
  assert(Math.abs(journal.getSnapshot().netPnl-expectedNet)<1e-8);
  assert.equal(sm.get("activeTrades").size,0);
  assert.equal(sm.get("closedTrades").length,1);
  const messages = [];
  sm.dashboardWs = {readyState:1,send:payload=>messages.push(JSON.parse(payload))};
  sm.broadcastToDashboard({}, {source:"synthetic-position-outcomes"});
  receipts.push({case:c.id,profile:profileName,entryFee:entry.entryFee,expectedGross:gross,expectedExitFees:exitFees,expectedNet,
   actualAccountNet:sm.get("realizedPnL"),journalNet:journal.getSnapshot().netPnl,closedRecord:sm.get("closedTrades")[0],legs,dashboard:messages});
 }
 console.log("POSITION_OUTCOMES="+JSON.stringify(receipts));
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
