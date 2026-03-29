/**
 * wishlist_status.mjs
 * Confronta wishlist.json con index.json e mostra:
 *   - Quanti titoli della wishlist sono già nel dataset
 *   - Quanti sono da generare (con lista)
 *
 * Uso: node scripts/wishlist_status.mjs
 */
import fs from 'fs';

const index   = JSON.parse(fs.readFileSync('data/books/index.json',   'utf8'));
const wishlist = JSON.parse(fs.readFileSync('data/books/wishlist.json', 'utf8'));

function normalize(s) {
  return s.toLowerCase()
    .replace(/[àáâã]/g, 'a').replace(/[èéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i').replace(/[òóôõ]/g, 'o')
    .replace(/[ùúûü]/g, 'u').replace(/[ñ]/g, 'n')
    .replace(/[ç]/g, 'c').replace(/[ß]/g, 'ss')
    .replace(/[''ʼ`"]/g, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const existingBooks = (index.books || []).map(b => ({
  titleNorm:  normalize(b.title),
  authorNorm: normalize(b.author),
}));

function isAlreadyPresent(title, author) {
  const tn = normalize(title);
  const an = normalize(author);
  return existingBooks.some(b => b.titleNorm === tn && b.authorNorm === an);
}

const already = [];
const todo    = [];

for (const item of wishlist.items) {
  if (isAlreadyPresent(item.title, item.author)) {
    already.push(item);
  } else {
    todo.push(item);
  }
}

const groups = {};
for (const item of todo) {
  const g = item.hint || 'altro';
  (groups[g] = groups[g] || []).push(item);
}

console.log(`\n📋 Wishlist: ${wishlist.items.length} titoli`);
console.log(`✅ Già presenti nel dataset : ${already.length}`);
console.log(`📥 Da generare             : ${todo.length}\n`);

if (todo.length > 0) {
  console.log('=== DA GENERARE ===\n');
  for (const [group, items] of Object.entries(groups).sort()) {
    console.log(`  [${group}]`);
    for (const item of items) {
      console.log(`    • ${item.title} — ${item.author}`);
    }
    console.log();
  }
}

if (already.length > 0) {
  console.log(`=== GIÀ PRESENTI (${already.length}) ===`);
  for (const item of already) {
    console.log(`  ✓ ${item.title} — ${item.author}`);
  }
  console.log();
}
