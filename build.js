'use strict';
const fs = require('node:fs');
const path = require('node:path');

// Only publish catalogue fields. No private data or server configuration is bundled.
const fields = ['id', 'name', 'brand', 'category', 'image', 'tagline', 'price', 'rating',
  'weight', 'sensor', 'dpi', 'connection', 'battery', 'shape', 'switches', 'pollingRate',
  'feet', 'description', 'pros', 'cons', 'verdict'];

function prepare(rows) {
  if (!Array.isArray(rows) || !rows.length) throw new Error('Expected a list of mice');
  const ids = new Set();
  return rows.map((row, i) => {
    const fail = field => { throw new Error('Invalid ' + field + ' in record ' + (i + 1)); };
    if (!Number.isSafeInteger(row.id) || row.id < 1 || ids.has(row.id)) fail('id');
    ids.add(row.id);
    if (!['lightweight', 'gaming', 'productivity'].includes(row.category)) fail('category');
    if (!Number.isFinite(row.rating) || row.rating < 1 || row.rating > 5) fail('rating');
    if (!row.name || !row.brand) fail('name or brand');
    const item = {};
    for (const field of fields) {
      const value = row[field];
      if (field === 'pros' || field === 'cons') {
        if (!Array.isArray(value) || !value.every(s => typeof s === 'string')) fail(field);
      } else if (!['id', 'rating'].includes(field) && typeof value !== 'string') fail(field);
      item[field] = value;
    }
    if (!/^images\/[a-zA-Z0-9_-]+\.(png|webp|jpe?g|avif)$/i.test(row.image) ||
        !fs.existsSync(path.join(__dirname, 'public', row.image))) fail('product image');
    return item;
  });
}
function build() {
  const rows = prepare(JSON.parse(fs.readFileSync(path.join(__dirname, 'database.json'), 'utf8')));
  const json = JSON.stringify(rows).replaceAll('<', '\\u003c');
  const save = (name, body) => fs.writeFileSync(path.join(__dirname, 'public', name), body);
  save('catalogue.json', json + '\n');
  // Local script data also allows double-clicking index.html without a server.
  save('catalogue.js', '// Built by build.js from database.json\nwindow.HAVE_CATALOGUE = ' + json + ';\n');
  return rows.length;
}
if (require.main === module) console.log('Built ' + build() + ' profiles.');
module.exports = { build, prepare };
