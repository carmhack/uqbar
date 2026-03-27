import fs from 'fs';
import path from 'path';

const dir = 'data/books';
const files = fs.readdirSync(dir).filter(f => f.startsWith('chunk_') && f.endsWith('.json')).sort();
let allBooks = [];
for (const f of files) {
  const books = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  allBooks = allBooks.concat(books);
}

const continentMap = {
  italian: 'Europa', british: 'Europa', french: 'Europa', german: 'Europa',
  spanish: 'Europa', portuguese: 'Europa', russian: 'Europa', dutch: 'Europa',
  greek: 'Europa', polish: 'Europa', czech: 'Europa', hungarian: 'Europa',
  austrian: 'Europa', swiss: 'Europa', belgian: 'Europa', scandinavian: 'Europa',
  eastern_european: 'Europa', irish: 'Europa',
  american: 'Americhe', canadian: 'Americhe', latin_american: 'Americhe',
  japanese: 'Asia', chinese: 'Asia', korean: 'Asia', indian: 'Asia',
  turkish: 'Asia', middle_eastern: 'Asia',
  arabic: 'Africa/Medio Oriente', african: 'Africa/Medio Oriente',
  australian: 'Oceania',
};

const byContinent = {};
const byNationality = {};
const byPeriod = {};

for (const b of allBooks) {
  const nat = b.author_nationality || 'unknown';
  const cont = continentMap[nat] || 'Altro';
  byContinent[cont] = (byContinent[cont] || 0) + 1;
  byNationality[nat] = (byNationality[nat] || 0) + 1;
  const period = b.historical_period || 'sconosciuto';
  byPeriod[period] = (byPeriod[period] || 0) + 1;
}

console.log('\n=== DISTRIBUZIONE PER CONTINENTE ===');
Object.entries(byContinent).sort((a,b) => b[1]-a[1]).forEach(([k,v]) => console.log(`  ${k}: ${v}`));

console.log('\n=== DISTRIBUZIONE PER NAZIONALITÀ ===');
Object.entries(byNationality).sort((a,b) => b[1]-a[1]).forEach(([k,v]) => console.log(`  ${k}: ${v}`));

console.log('\n=== DISTRIBUZIONE PER PERIODO STORICO ===');
Object.entries(byPeriod).sort((a,b) => a[0].localeCompare(b[0])).forEach(([k,v]) => console.log(`  ${k}: ${v}`));

console.log('\nTotale libri:', allBooks.length);
