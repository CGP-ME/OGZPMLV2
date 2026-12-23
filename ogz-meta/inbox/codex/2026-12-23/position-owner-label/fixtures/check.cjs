"use strict";
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const variant = process.argv[2], created = [], handlers = new Map(); let panel;
function element() {
 const node = {dataset: {}, children: [], innerHTML: '', textContent: '', className: '',
  classList: {add(){}, remove(){}, toggle(){}}, appendChild(child){this.children.push(child);},
  selectors: new Map(), querySelector(name){
   if(!this.selectors.has(name)) this.selectors.set(name,element()); return this.selectors.get(name);
  }, addEventListener(){}, remove(){}};
 created.push(node); return node;
}
const container=element(), document={getElementById:id=>id==='openPositions'?container:null,createElement:element,head:element()};
const OGZ={register:(name,api)=>{assert.equal(name,'OpenPositions');panel=api;},get:name=>name==='Socket'?{registerHandler:(event,handler)=>handlers.set(event,handler)}:null,bus:{on(){}}};
const context=vm.createContext({window:{OGZ},document,console,setInterval:()=>1,clearInterval(){},setTimeout:fn=>{fn();return 1;},Date});
vm.runInContext(fs.readFileSync('public/js/panels/open-positions.js','utf8'),context);
panel.init(); assert.equal(panel._compute().mounted,true);
const cases=[['long','EMASMACrossover'],['short','OpeningRangeBreakout'],['long',null],['short','<img src=x onerror=alert(1)>']];
const results=[];
for(const [side,strategy] of cases){
 const count=created.length;
 handlers.get('state_update')({type:'state_update',timestamp:1797984900000,state:{positions:[{symbol:'OWNERPROOF',brokerId:'alpaca',side,entryPrice:100,currentPrice:101,sizeUsd:100,openedAt:1797984800000,strategy,tradeId:'synthetic',scopeComplete:true}]}});
 const rows=created.slice(count).filter(n=>n.className==='op-row'); assert.equal(rows.length,1);
 const row=rows[0], label=row.selectors.get('.op-owner');
 assert.equal(panel.getPositions()[0].strategy,strategy);
 if(variant==='base') {assert.equal(label,undefined);assert.ok(!row.innerHTML.includes('op-owner'));}
 else {assert.ok(row.innerHTML.includes('op-owner'));assert.equal(label.textContent,'Strategy: '+(strategy||'Unavailable'));assert.ok(!row.innerHTML.includes('<img'));assert.equal(label.innerHTML,'');}
 results.push({side,strategy,panelOwner:panel.getPositions()[0].strategy,label:label?.textContent??null});
}
handlers.get('state_update')({state:{positions:[]}});assert.equal(panel.getPositions().length,0);panel.teardown();
console.log('POSITION_OWNER_LABEL '+JSON.stringify({variant,results,closedPositionsRemoved:true,limits:['Actual shipped module, handlers and row template executed with a minimal DOM boundary.','No real browser layout, transport or trading claim.']}));
