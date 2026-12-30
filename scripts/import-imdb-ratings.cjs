const fs = require('fs');
const path = require('path');
const vm = require('vm');
const input = process.argv[2];
if (!input || input.startsWith('--')) {
  console.error('Usage: node scripts/import-imdb-ratings.cjs ratings.json [--dry-run]');
  process.exit(1);
}
const file = path.resolve(__dirname, '..', 'catalog.js');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(file, 'utf8'), ctx, { timeout: 5000 });
const feed = JSON.parse(fs.readFileSync(path.resolve(input), 'utf8'));
if (!feed || Array.isArray(feed) || typeof feed !== 'object') throw Error('Expected an IMDb ID to rating object');
for (const [id, n] of Object.entries(feed)) {
  if (!/^tt[0-9]+$/.test(id) || !Number.isFinite(n) || n < 1 || n > 10 || Math.abs(n * 10 - Math.round(n * 10)) > 1e-8) throw Error('Invalid entry: ' + id);
}
let matched = 0;
const now = new Date().toISOString();
const catalog = ctx.window.CATALOG.map(item => {
  if (!Object.hasOwn(feed, item.imdb)) return item;
  matched++;
  return { ...item, imdbRating: feed[item.imdb], imdbRatingSource: 'licensed import', imdbImportedAt: now };
});
console.log('Matched catalog entries:', matched);
if (!process.argv.includes('--dry-run') && matched) {
  fs.writeFileSync(file + '.tmp', '// Film.uz catalog. IMDb ratings from checked pages or licensed import.\nwindow.CATALOG = ' + JSON.stringify(catalog) + ';\n');
  fs.renameSync(file + '.tmp', file);
}
