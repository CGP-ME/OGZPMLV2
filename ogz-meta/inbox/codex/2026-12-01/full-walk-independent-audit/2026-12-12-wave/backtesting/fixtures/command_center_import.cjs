'use strict';
// Bounded execution of actual page functions, with only DOM registration stubbed.
// Run only through scripts/test-isolated.py. This does not establish browser delivery.
const fs = require('fs');
const vm = require('vm');
const crypto = require('crypto');
const source = 'public/command-center.html';
const bytes = fs.readFileSync(source);
const scripts = [...bytes.toString('utf8').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(match => !/\bsrc\s*=/.test(match[1]) && match[2].trim());
if (scripts.length !== 1) throw new Error(`Expected one page inline script; found ${scripts.length}`);
const registrations = [];
const sandbox = { document: { addEventListener: name => registrations.push(name) }, console };
vm.createContext(sandbox);
vm.runInContext(scripts[0][2], sandbox, { filename: source });
const inputs = {
  numeric_profit_control: 'date,profit\n2026-01-01,10.5\n',
  percent_return: 'date,return\n2026-01-01,5%\n',
  malformed_profit: 'date,profit\n2026-01-01,not-a-number\n',
  tradingview_no_account_or_quantity: 'time,close,high,low,long,short,long sl,long tp,vah,val\n1700000000,100,101,99,1,0,95,110,101,99\n1700000060,110,111,99,0,0,95,110,111,99\n',
  raw_ohlc_rejection_control: 'time,open,high,low,close,volume\n1700000000,100,101,99,100,5\n',
};
const observations = Object.entries(inputs).map(([name, csv]) => {
  sandbox.fixtureCsv = csv;
  const parsed = vm.runInContext('parseCSV(fixtureCsv)', sandbox);
  sandbox.fixtureParsed = parsed;
  const result = vm.runInContext('processData(fixtureParsed)', sandbox);
  if (result?.importError) return { case: name, input: csv, format: parsed.format, importError: result.importError };
  sandbox.fixtureResult = result;
  return { case: name, input: csv, format: parsed.format, source: result?.source,
    summary: result?.summary, trades: result?.trades,
    formattedNetPnl: vm.runInContext('fmtUsd(fixtureResult.summary.netPnL)', sandbox) };
});
console.log(JSON.stringify({ diagnostic: 'command_center_import_functions', source,
  source_sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
  scope: 'Actual parse and metrics functions in VM; DOM event never fired; no browser, network, storage or trading runner',
  registeredEvents: registrations, observations }, null, 2));
