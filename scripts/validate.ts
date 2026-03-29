#!/usr/bin/env node
/**
 * validate.ts
 * Legge tutti i chunk in data/books/chunk_*.json e:
 *   1. Controlla duplicati di id tra tutti i chunk
 *   2. Valida i valori di ogni campo contro il vocabolario chiuso
 *   3. Verifica che tutti i campi obbligatori siano presenti
 *   4. Rigenera data/books/index.json con gli id unici trovati
 *
 * Esegui con:  npx tsx scripts/validate.ts
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BOOKS_DIR = path.join(__dirname, "../data/books");
const INDEX_FILE = path.join(BOOKS_DIR, "index.json");

// ─── Vocabolario chiuso ───────────────────────────────────────────────────────

const VOCABULARY = {
  genres: new Set([
    "literary_fiction","historical_fiction","fantasy","science_fiction","horror",
    "thriller","mystery","crime","romance","contemporary_fiction","magical_realism",
    "graphic_novel","essay","biography","autobiography","memoir","travel","philosophy",
    "poetry","drama","short_stories","adventure","dystopia","utopia","satire","noir",
    "western","young_adult","children","self_help","psychology","sociology","political",
    "war","spy","gothic","surrealism","absurdist","nature_writing","classic",
    "postmodern","coming_of_age",
  ]),
  themes: new Set([
    "identity","coming_of_age","family","friendship","love","loss","grief","war",
    "survival","power","corruption","justice","revenge","redemption","memory","time",
    "mortality","religion","faith","doubt","nature","technology","freedom","oppression",
    "exile","immigration","colonialism","racism","feminism","gender","sexuality",
    "loneliness","madness","art","creativity","knowledge","science","politics","class",
    "poverty","wealth","trauma","violence","childhood","aging","death","transformation",
    "secrets","betrayal","truth","deception","courage","fear","hope","despair",
    "conformity","rebellion","apocalypse","ecology","language","myth","dreams",
    "inequality","community","alienation","nostalgia","empire","morality","good_vs_evil",
    "evil","fate","illness","ambition","marriage","motherhood","parenthood","surveillance",
    "bureaucracy","society","solidarity","injustice","existence","absurdism","struggle",
    "pride","self_deception","humanity","conspiracy","history","youth",
    "decline","waiting","creation","migration","obsession","duty",
    "guilt","illusion","slavery","solitude",
    "innocence","sacrifice","supernatural","independence","beauty","instinct",
    "consumerism","addiction","entertainment","depression","philosophy","greed","paralysis",
    "loyalty","honor","desire","boredom","hypocrisy","optimism","belonging",
    "work","crime","spirituality","duality","life","wisdom",
    "alcoholism","tradition","murder","poetry","melancholy","masculinity",
    "reality","cult","transience","consciousness",
    "body","silence","conscience","idealism","sin","self_discovery",
    "anger","journey","legacy","infinity",
    "devotion","nihilism","humor","manipulation","ambiguity",
    "adventure","repression","cosmic_horror","tragedy","cruelty","race",
    "ethics","dignity","regret","storytelling","literature","soul",
    "law","journalism","legend","suffering","god","disability",
    "civilization","darkness","shame","revolution","land","apartheid",
    "fertility","intellectual","crisis","coexistence",
    "trust","jealousy",
  ]),
  mood: new Set([
    "melancholic","dark","atmospheric","tense","suspenseful","hopeful","nostalgic",
    "humorous","whimsical","lyrical","dreamy","unsettling","uplifting","bittersweet",
    "contemplative","intense","playful","romantic","bleak","mysterious","eerie",
    "sardonic","warm","claustrophobic","epic","absurd","haunting","visceral",
    "tragic",
  ]),
  style: new Set([
    "minimalist","maximalist","dense","accessible","experimental","stream_of_consciousness",
    "fragmented","non_linear","linear","descriptive","dialogue_driven","poetic","dry",
    "ironic","psychological","immersive","erudite","colloquial",
    "unreliable_narrator","epistolary","visceral","diary_form","lyrical",
    "philosophical","confessional",
  ]),
  pacing: new Set(["slow","medium","fast","moderate"]),
  length: new Set(["short","medium","long"]),
  narrative_perspective: new Set([
    "first_person","third_person","third_person_limited","third_person_omniscient","second_person","multiple_pov",
  ]),
  setting_type: new Set([
    "contemporary","historical","futuristic","fantasy_world","mythological","space",
    "post_apocalyptic","rural","urban","suburban","mixed","domestic",
  ]),
  target_audience: new Set(["children","young_adult","adult","all_ages"]),
  complexity: new Set(["accessible","moderate","challenging"]),
  series: new Set(["standalone","series"]),
  historical_period: new Set([
    "ancient","medieval","renaissance","early_modern","19th_century","early_20th_century",
    "mid_20th_century","late_20th_century","contemporary",
  ]),
  original_language: new Set([
    "it","en","fr","de","es","pt","ru","ja","zh","ar","nl","sv","no","da","pl",
    "cs","hu","tr","ko","el","hr","fa","bn",
  ]),
  author_nationality: new Set([
    "italian","british","american","french","german","spanish","portuguese","russian",
    "japanese","chinese","latin_american","arabic","scandinavian","eastern_european",
    "irish","australian","canadian","african","indian","middle_eastern","dutch","greek",
    "turkish","korean","polish","czech","hungarian","austrian","swiss","belgian",
  ]),
};

const REQUIRED_FIELDS = [
  "id","title","author","year","original_language","author_nationality",
  "historical_period","genres","themes","mood","style","pacing","length",
  "narrative_perspective","setting_type","target_audience","complexity","series",
];

const ARRAY_FIELDS = ["genres","themes","mood","style"] as const;
const ENUM_FIELDS = [
  "pacing","length","narrative_perspective","setting_type",
  "target_audience","complexity","series","historical_period",
  "original_language","author_nationality",
] as const;

// ─── Tipi ────────────────────────────────────────────────────────────────────

interface Book {
  id: string;
  title: string;
  author: string;
  year: number;
  [key: string]: unknown;
}

interface ValidationError {
  chunk: string;
  id: string;
  field: string;
  message: string;
}

// ─── Logica ──────────────────────────────────────────────────────────────────

function loadChunks(): { chunk: string; books: Book[] }[] {
  const files = fs
    .readdirSync(BOOKS_DIR)
    .filter((f) => f.match(/^chunk_\d+\.json$/))
    .sort();

  return files.map((f) => ({
    chunk: f,
    books: JSON.parse(fs.readFileSync(path.join(BOOKS_DIR, f), "utf-8")) as Book[],
  }));
}

function validate(): void {
  const chunks = loadChunks();
  const errors: ValidationError[] = [];
  const idMap = new Map<string, string>(); // id -> chunk
  const allIds: string[] = [];

  for (const { chunk, books } of chunks) {
    for (const book of books) {
      // 1. Campi obbligatori
      for (const field of REQUIRED_FIELDS) {
        if (book[field] === undefined || book[field] === null) {
          errors.push({ chunk, id: book.id ?? "?", field, message: "campo obbligatorio mancante" });
        }
      }

      // 2. Duplicati
      if (idMap.has(book.id)) {
        errors.push({
          chunk,
          id: book.id,
          field: "id",
          message: `duplicato - già presente in ${idMap.get(book.id)}`,
        });
      } else {
        idMap.set(book.id, chunk);
        allIds.push(book.id);
      }

      // 3. Campi array - valori fuori vocabolario
      for (const field of ARRAY_FIELDS) {
        const values = book[field] as string[] | undefined;
        if (!Array.isArray(values)) continue;
        const vocab = VOCABULARY[field];
        for (const v of values) {
          if (!vocab.has(v)) {
            errors.push({ chunk, id: book.id, field, message: `valore fuori vocabolario: "${v}"` });
          }
        }
      }

      // 4. Campi enum - valore singolo fuori vocabolario
      for (const field of ENUM_FIELDS) {
        const value = book[field] as string | undefined;
        if (!value) continue;
        const vocab = VOCABULARY[field as keyof typeof VOCABULARY] as Set<string>;
        if (!vocab.has(value)) {
          errors.push({ chunk, id: book.id, field, message: `valore fuori vocabolario: "${value}"` });
        }
      }
    }
  }

  // ─── Report ───────────────────────────────────────────────────────────────

  const totalBooks = chunks.reduce((sum, c) => sum + c.books.length, 0);
  console.log(`\n📚 Chunk analizzati : ${chunks.length}`);
  console.log(`📖 Libri totali     : ${totalBooks}`);
  console.log(`🔑 ID unici         : ${allIds.length}\n`);

  if (errors.length === 0) {
    console.log("✅ Nessun errore trovato.\n");
  } else {
    console.log(`❌ ${errors.length} errori trovati:\n`);
    for (const e of errors) {
      console.log(`  [${e.chunk}] ${e.id} → ${e.field}: ${e.message}`);
    }
    console.log();
  }

  // ─── Rigenera index.json ──────────────────────────────────────────────────
  // Formato arricchito: oltre agli ID include title+author per deduplicazione
  // rapida senza dover leggere i chunk (basta index.json).

  const allBooksFlat = chunks.flatMap((c) => c.books);
  const seenIds = new Set<string>();
  const booksIndex = allBooksFlat
    .filter((b) => {
      if (seenIds.has(b.id)) return false;
      seenIds.add(b.id);
      return true;
    })
    .map((b) => ({ id: b.id, title: b.title, author: b.author }));

  const index = { total: allIds.length, ids: allIds, books: booksIndex };
  fs.writeFileSync(INDEX_FILE, JSON.stringify(index, null, 2));
  console.log(`📝 index.json aggiornato con ${allIds.length} id unici.\n`);
}

validate();
