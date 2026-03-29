import fs from 'fs';

const dir = 'data/books';
const files = fs.readdirSync(dir).filter(f => f.startsWith('chunk_')).sort();

function normalize(str) {
  return str.toLowerCase()
    .replace(/à/g,'a').replace(/á/g,'a').replace(/â/g,'a').replace(/ã/g,'a')
    .replace(/è/g,'e').replace(/é/g,'e').replace(/ê/g,'e').replace(/ë/g,'e')
    .replace(/ì/g,'i').replace(/í/g,'i').replace(/î/g,'i').replace(/ï/g,'i')
    .replace(/ò/g,'o').replace(/ó/g,'o').replace(/ô/g,'o').replace(/õ/g,'o')
    .replace(/ù/g,'u').replace(/ú/g,'u').replace(/û/g,'u').replace(/ü/g,'u')
    .replace(/ñ/g,'n').replace(/ç/g,'c').replace(/ß/g,'ss')
    .replace(/[^a-z0-9 ]/g, '')
    .trim();
}

const issues = [];

for (const f of files) {
  const books = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'));
  for (const b of books) {
    const normTitle = normalize(b.title);
    const titleWords = normTitle.split(/\s+/).filter(w => w.length > 3);
    const idParts = b.id.split('-');

    // Se il titolo ha solo parole ≤ 3 caratteri (es. "Q", "Pan", "Foe", "Le ore"),
    // l'ID è corretto per costruzione: skip.
    if (titleWords.length === 0) continue;

    const overlap = titleWords.filter(w =>
      idParts.some(p => p.includes(w) || w.includes(p))
    );

    if (overlap.length === 0) {
      issues.push({ file: f, id: b.id, title: b.title, author: b.author });
    }
  }
}

if (issues.length === 0) {
  console.log('✅ Nessuna incongruenza ID/titolo trovata.');
} else {
  console.log(`❌ ${issues.length} incongruenze trovate:\n`);
  for (const i of issues) {
    console.log(`  [${i.file}]`);
    console.log(`    id:     ${i.id}`);
    console.log(`    titolo: ${i.title}`);
    console.log(`    autore: ${i.author}`);
    console.log();
  }
}
