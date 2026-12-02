"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert/strict");
require(path.join(process.cwd(),"test/helpers/require-isolation.cjs"))();
const parser = require("@babel/parser");
function functions(source) {
 const found = {};
 function walk(node) {
  if (!node || typeof node !== "object") return;
  if (node.type === "FunctionDeclaration" && ["updateDisplay","handleStateUpdate"].includes(node.id.name)) found[node.id.name] = source.slice(node.start,node.end);
  for (const value of Object.values(node)) {
   if (Array.isArray(value)) value.forEach(walk);
   else if (value && typeof value === "object") walk(value);
  }
 }
 walk(parser.parse(source));
 assert.equal(Object.keys(found).length,2);
 return Object.values(found).join("\n");
}
const before = JSON.parse(fs.readFileSync(path.join(__dirname,"header-before.json"),"utf8")).source;
const after = fs.readFileSync("public/js/panels/header-strip.js","utf8");
const observations=[];
for (const [label,source] of [["before",before],["after",after]]) {
 const win={textContent:"",classList:{toggle(){},remove(){}}};
 const state={equity:10000,sessionOpenEquity:10000,externalRiskOverride:null,domRefs:{heroSessionMeta:{querySelector:selector=>selector==='[data-k="win"]'?win:null}}};
 const context={state,updateStatusLightDOM(){},updateBotStateBanner(){},recomputeRiskBudget(){}};
 vm.createContext(context);
 vm.runInContext(functions(source),context);
 context.handleStateUpdate({state:{equity:10050,totalPnL:50,tradeCount:1,closedTradeCount:1,winningTrades:1}});
 assert.equal(win.textContent,"100%");
 context.handleStateUpdate({state:{equity:10050,totalPnL:50,tradeCount:1,closedTradeCount:1,winningTrades:null}});
 const unknownText=win.textContent;
 assert.equal(unknownText,label==='before'?'0%':'--');
 context.handleStateUpdate({state:{equity:9999.5,totalPnL:-0.5,tradeCount:1,closedTradeCount:1,winningTrades:0}});
 assert.equal(win.textContent,"0%");
 observations.push({label,unknownOutcomeDisplay:unknownText,knownNetLossDisplay:win.textContent});
}
console.log(JSON.stringify({scope:"Actual header event/display functions with a minimal display target. Status lights and risk callbacks stubbed; not an installed-browser check.",observations}));
