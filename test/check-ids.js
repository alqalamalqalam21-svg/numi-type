/* Verify every element id referenced from JS exists in the HTML/templates. */
'use strict';
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/../src/index.html', 'utf8');
const app = fs.readFileSync(__dirname + '/../src/app.js', 'utf8');

const defined = new Set();
for (const src of [html, app]) {
  for (const m of src.matchAll(/id="([A-Za-z0-9_]+)"/g)) defined.add(m[1]);
  for (const m of src.matchAll(/id=' \+ ([A-Za-z0-9_]+)/g)) defined.add(m[1]);
}
const referenced = new Set();
for (const m of app.matchAll(/\$\('([A-Za-z0-9_]+)'\)/g)) referenced.add(m[1]);
for (const m of app.matchAll(/getElementById\('([A-Za-z0-9_]+)'\)/g)) referenced.add(m[1]);

const missing = [...referenced].filter(id => !defined.has(id));
if (missing.length) {
  console.error('MISSING ids (referenced in JS, never defined): ' + missing.join(', '));
  process.exit(1);
}
console.log('All ' + referenced.size + ' referenced ids are defined (' + defined.size + ' ids total).');
