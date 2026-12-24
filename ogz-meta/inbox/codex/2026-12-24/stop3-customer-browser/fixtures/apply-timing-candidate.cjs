'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('node:fs');
const file = 'public/js/panels/configuration-settings.js';
let source = fs.readFileSync(file, 'utf8');
const replacements = [
  ["function effectBucket(effect)", "function effectBuckets(effect)"],
  ["if (/restart/i.test(e)) return 'restart';", "if (/restart/i.test(e)) return ['restart'];\n        if (/(?:^next_|_and_next_)/i.test(e) && /(?:^new_|_and_new_(?:trade|exit_contract))/i.test(e)) return ['next', 'new'];"],
  ["if (/^new_|new[_ ]?trade|new_exit_contract/i.test(e)) return 'new';", "if (/^new_|new[_ ]?trade|new_exit_contract/i.test(e)) return ['new'];"],
  ["return 'lifecycle';", "return ['lifecycle'];"],
  ["return 'next';", "return ['next'];"],
  ["new: 'New trades only'", "new: 'New trades'"],
  ["effectBucket(field.effect) !== effectFilter", "!effectBuckets(field.effect).includes(effectFilter)"],
  ["const bucket = effectBucket(field.effect);", "const buckets = effectBuckets(field.effect);"],
  ["node('span', BUCKET_LABEL[bucket], 'settings-effect')", "node('span', buckets.map(bucket => BUCKET_LABEL[bucket]).join(' / '), 'settings-effect')"],
  ["badge.dataset.bucket = bucket;", "badge.dataset.bucket = buckets[0];"],
  ["effectBucket(field.effect) === effectFilter", "effectBuckets(field.effect).includes(effectFilter)"],
  ["if (field) { const b = node('span', BUCKET_LABEL[effectBucket(field.effect)], 'settings-effect'); b.dataset.bucket = effectBucket(field.effect); line.append(b); }", "if (field) { const buckets = effectBuckets(field.effect); const b = node('span', buckets.map(bucket => BUCKET_LABEL[bucket]).join(' / '), 'settings-effect'); b.dataset.bucket = buckets[0]; line.append(b); }"]
];
for (const [before, after] of replacements) {
  if (source.split(before).length !== 2) throw new Error('Expected exactly one timing site: ' + before);
  source = source.replace(before, after);
}
fs.writeFileSync(file, source);
