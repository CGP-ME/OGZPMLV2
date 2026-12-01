'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const results = [];
let parsed = 0;
function check(source, file, line, kind) {
  parsed++;
  try { new vm.Script(source, { filename: file, lineOffset: line - 1 }); }
  catch (e) { results.push({ file, line, kind, error: e.message, sourceSha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') }); }
}
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, entry.name);
    if (entry.isDirectory()) { walk(f); continue; }
    if (f.endsWith('.js')) {
      const src = fs.readFileSync(f, 'utf8');
      if (/^\s*(?:import\s|export\s)/m.test(src)) continue;
      check(src, f, 1, 'classic-js');
    }
    if (!f.endsWith('.html') || f === 'public/settings.html') continue;
    const src = fs.readFileSync(f, 'utf8');
    const re = /<script\b([^>]*)>([\s\S]*?)(?:<\/script\s*>|$)/gi;
    for (const match of src.matchAll(re)) {
      const attrs = match[1];
      if (/\bsrc\s*=/i.test(attrs)) continue;
      const type = /\btype\s*=\s*['"]([^'"]+)['"]/i.exec(attrs)?.[1];
      if (type && !['text/javascript', 'application/javascript'].includes(type)) continue;
      check(match[2], f, src.slice(0, match.index).split('\n').length, 'inline-classic');
    }
  }
}
walk('public');
console.log(JSON.stringify({ at: new Date().toISOString(), parsed, syntaxErrors: results, limitation: 'Compilation only, no page code executed; ES modules, text/x-dc component DSL, and untracked settings bundle excluded. Browser runtime, rendering, CSP, network and deployment unproved.' }, null, 2));
