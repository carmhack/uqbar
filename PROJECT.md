# Uqbar - Book Discovery App

## Visione generale

Web app per la scoperta di nuovi libri e autori basata su machine learning.
L'esperienza è semplice, accessibile e piacevole per utenti di qualsiasi età.

---

## Stack tecnico

- **Frontend**: Vue 3 + TypeScript + Vite
- **Icone**: `lucide-vue-next`
- **Backend**: Serverless via [Supabase](https://supabase.com)
  - Auth, database, Edge Functions
  - Tutto gestito tramite migration SQL versionata (no modifiche manuali da dashboard)
- **ML / Raccomandazione**: da definire (possibili opzioni: modello embedded in Edge Function, servizio esterno, pgvector su Supabase)

---

## Sistema di raccomandazione

### Dati certi (feature del modello)

**Relativi all'autore**
- Periodo storico (es. '800, '900, contemporaneo)
- Nazionalità / area geografica
- Generi di riferimento (romanzo, fantasy, saggistica, ecc.)
- Tematiche ricorrenti (amore, guerra, identità, distopia, ecc.)

**Relativi al libro** *(da valutare)*
- Casa editrice *(da decidere se rilevante)*
- Numero di pagine *(da decidere se rilevante)*
- Titolo / keywords nel titolo *(da decidere se rilevante)*

### Feedback continuo

Il sistema raccoglie segnali impliciti ed espliciti durante l'uso:
- Like / dislike su singoli suggerimenti
- Preferenze espresse su specifici attributi ("mi piace lo stile, non il genere")
- Il modello aggiorna il profilo utente incrementalmente

### Azioni card - 3 segnali

| Azione | Icona | Effetto sul modello |
|--------|-------|---------------------|
| **Non fa per me** | `ThumbsDown` | `incorporateSkip()` - penalizza i feature del libro |
| **Non ne sono sicuro** | `Bookmark` | nessun effetto - avanza senza toccare i pesi |
| **Mi interessa** | `Heart` | `incorporateLike()` - rinforza i feature del libro |

> Il concetto di "Salvati" è stato eliminato. Il segnale neutro ("Non ne sono sicuro") avanza il feed senza lasciare traccia persistente.

### Modalità di utilizzo

| Modalità | Comportamento |
|----------|---------------|
| **Comfort** | Raccomanda in base ai gusti consolidati dell'utente |
| **Scoperta** | Porta l'utente fuori dalla propria comfort zone, esplorando attributi distanti dal profilo |

La modalità è impostata durante l'onboarding e modificabile dal profilo.

### Onboarding

Poche domande iniziali per costruire un profilo base prima che l'utente abbia generato feedback:
- Esempi: autori/libri già amati, generi preferiti, lunghezza preferita, lingua originale
- Massimo 5–7 domande, tono leggero e non scolastico
- L'onboarding alimenta il profilo iniziale; il feedback continuo lo affina nel tempo
- Riapribile dal profilo in modalità modifica (`?edit=true`) con campi pre-compilati

---

## Autenticazione

- **Registrazione**: email + password
- **Conferma account**: email di verifica inviata alla registrazione (gestita nativamente da Supabase Auth)
- **Recupero password**: flusso standard via email (reset link), gestito da Supabase Auth
- **Implementazione**: nessuna logica custom necessaria - Supabase Auth copre tutto out of the box

---

## UI / UX

### Principi guida

- **Tema scuro** (riduzione consumo energetico, leggibilità notturna)
- **Accessibilità**: rapporto di contrasto WCAG AA minimo, testi scalabili, target touch generosi
- **Semplicità**: nessun elemento superfluo, gerarchia visiva immediata
- **Target ampio**: dall'adolescente all'utente anziano - no gergo tecnico, icone chiare

### Palette (indicativa)

- Sfondo: `#0f0f0f` / `#1a1a1a`
- Testo primario: `#f0f0f0`
- Accento: da definire (caldo, evoca carta e inchiostro)

---

## Dataset

### Strategia

- Dataset curato manuale per i primi ~1.000 libri (seed iniziale, generato e verificato iterativamente)
- Conservato come file JSON chunked versionati in git (`data/books/`)
- Embedding (vettori pgvector) calcolati offline via script e scritti su Supabase - mai in git
- A regime: pipeline di enrichment da Open Library + LLM per scalare a catalogo più ampio

### Struttura file

```
data/
  books/
    chunk_001.json … chunk_020.json
    index.json         ← mappa chunk_id → array di book id
scripts/
  seed.ts       ← popola Supabase da JSON
  embed.ts      ← calcola embedding e li scrive nel DB
```

### Schema libro (campi ML - no ISBN, no casa editrice)

```json
{
  "id": "slug",
  "title": "Il nome della rosa",
  "author": "Umberto Eco",
  "year": 1980,
  "original_language": "it",
  "author_nationality": "italian",
  "historical_period": "late_20th_century",
  "genres": ["historical_fiction", "mystery", "literary_fiction"],
  "themes": ["religion", "knowledge", "power", "truth", "language"],
  "mood": ["atmospheric", "dark", "contemplative"],
  "style": ["dense", "erudite", "descriptive"],
  "pacing": "slow",
  "length": "long",
  "narrative_perspective": "first_person",
  "setting_type": "historical",
  "target_audience": "adult",
  "complexity": "challenging",
  "series": "standalone"
}
```

### Vocabolario chiuso

**`genres`** (42)
`literary_fiction` `historical_fiction` `fantasy` `science_fiction` `horror` `thriller` `mystery` `crime` `romance` `contemporary_fiction` `magical_realism` `graphic_novel` `essay` `biography` `autobiography` `memoir` `travel` `philosophy` `poetry` `drama` `short_stories` `adventure` `dystopia` `utopia` `satire` `noir` `western` `young_adult` `children` `self_help` `psychology` `sociology` `political` `war` `spy` `gothic` `surrealism` `absurdist` `nature_writing` `classic` `coming_of_age` `postmodern`

**`themes`** (183)
`identity` `coming_of_age` `family` `friendship` `love` `loss` `grief` `war` `survival` `power` `corruption` `justice` `revenge` `redemption` `memory` `time` `mortality` `religion` `faith` `doubt` `nature` `technology` `freedom` `oppression` `exile` `immigration` `colonialism` `racism` `feminism` `gender` `sexuality` `loneliness` `madness` `art` `creativity` `knowledge` `science` `politics` `class` `poverty` `wealth` `trauma` `violence` `childhood` `aging` `death` `transformation` `secrets` `betrayal` `truth` `deception` `courage` `fear` `hope` `despair` `conformity` `rebellion` `apocalypse` `ecology` `language` `myth` `dreams` `inequality` `community` `alienation` `nostalgia` `empire` `morality` `good_vs_evil` `evil` `fate` `illness` `ambition` `marriage` `motherhood` `parenthood` `surveillance` `bureaucracy` `society` `solidarity` `injustice` `existence` `absurdism` `struggle` `pride` `self_deception` `humanity` `happiness` `conspiracy` `history` `youth` `decline` `waiting` `creation` `migration` `obsession` `duty` `guilt` `illusion` `slavery` `solitude` `innocence` `sacrifice` `supernatural` `independence` `beauty` `instinct` `consumerism` `addiction` `entertainment` `depression` `philosophy` `greed` `paralysis` `loyalty` `honor` `desire` `boredom` `labor` `hypocrisy` `optimism` `belonging` `work` `crime` `spirituality` `duality` `life` `enlightenment` `wisdom` `alcoholism` `tradition` `murder` `poetry` `melancholy` `masculinity` `reality` `cult` `transience` `consciousness` `body` `silence` `conscience` `search` `idealism` `sin` `self_discovery` `anger` `destiny` `journey` `legacy` `isolation` `infinity` `trust` `jealousy`

**`mood`** (28)
`melancholic` `dark` `atmospheric` `tense` `suspenseful` `hopeful` `nostalgic` `humorous` `whimsical` `lyrical` `dreamy` `unsettling` `uplifting` `bittersweet` `contemplative` `intense` `playful` `romantic` `bleak` `mysterious` `eerie` `sardonic` `warm` `claustrophobic` `epic` `absurd` `haunting` `visceral`

**`style`** (25)
`minimalist` `maximalist` `dense` `accessible` `experimental` `stream_of_consciousness` `fragmented` `non_linear` `linear` `descriptive` `dialogue_driven` `poetic` `dry` `ironic` `psychological` `immersive` `sparse` `erudite` `colloquial` `unreliable_narrator` `epistolary` `visceral` `diary_form` `lyrical` `confessional`

**`pacing`** `slow` `medium` `moderate` `fast`

**`length`** `short` (<200pp) `medium` (200–400pp) `long` (>400pp)

**`narrative_perspective`** `first_person` `third_person` `third_person_limited` `third_person_omniscient` `second_person` `multiple_pov`

**`setting_type`** `contemporary` `historical` `futuristic` `fantasy_world` `mythological` `space` `post_apocalyptic` `rural` `urban` `suburban` `mixed` `domestic`

**`target_audience`** `children` `young_adult` `adult` `all_ages`

**`complexity`** `accessible` `moderate` `challenging`

**`series`** `standalone` `series`

**`historical_period`** `ancient` `medieval` `renaissance` `early_modern` `19th_century` `early_20th_century` `mid_20th_century` `late_20th_century` `contemporary`

**`original_language`** `it` `en` `fr` `de` `es` `pt` `ru` `ja` `zh` `ar` `nl` `sv` `no` `da` `pl` `cs` `hu` `tr` `ko` `el`

**`author_nationality`** `italian` `british` `american` `french` `german` `spanish` `portuguese` `russian` `japanese` `chinese` `latin_american` `arabic` `scandinavian` `eastern_european` `irish` `australian` `canadian` `african` `indian` `middle_eastern` `dutch` `greek` `turkish` `korean` `polish` `czech` `hungarian` `austrian` `swiss` `belgian`

---

## Database - schema Supabase (bozza)

```sql
-- Da tradurre in migration Supabase

users            -- id, email, created_at (gestito da Supabase Auth)
user_profiles    -- user_id, onboarding_data (jsonb), avatar, level, xp
books            -- id (slug), title, author, year, original_language,
                 -- author_nationality, historical_period,
                 -- genres (text[]), themes (text[]), mood (text[]),
                 -- style (text[]), pacing, length, narrative_perspective,
                 -- setting_type, target_audience, complexity, series,
                 -- embedding (vector)  ← pgvector
user_feedback    -- user_id, book_id, signal_type (like/dislike/skip), created_at
recommendations  -- user_id, book_id, mode (comfort/discovery), score, shown_at
```

---

## Onboarding - 5 step

Costruisce il profilo iniziale dell'utente mappando direttamente sui feature vettoriali del dataset.

| Step | Domanda | Feature estratte |
|------|---------|-----------------|
| 1 | "Tre libri che hai amato" - ricerca e selezione dal dataset | `genres`, `themes`, `mood`, `style`, `historical_period`, `author_nationality` |
| 2 | "Che atmosfera cerchi?" - 4 assi semantici (Tono/Energia/Portata/Registro), 5 dot ciascuno | `moodAxes` (jsonb) |
| 3 | "Come leggi?" - pacing (lenta/bilanciata/rapida) + lunghezza preferita | `pacing`, `length` |
| 4 | "Quanto vuoi essere sfidato?" - tre opzioni visive | `complexity` |
| 5 | "La tua modalità di default" - Comfort o Scoperta | `defaultMode` |

- Massimo 5 step + welcome, tono leggero, nessun gergo tecnico
- I dati vengono salvati in `user_profiles.onboarding_data` (jsonb)
- L'onboarding è saltabile (genera un profilo neutro)
- **Modalità modifica**: richiamabile via `/onboarding?edit=true` dal profilo; tutti i campi vengono pre-compilati con il profilo corrente; al termine ritorna a `/profile`

---

## UI / UX - Design System

### Estetica
- **Stile**: futuristico, minimalista, "floating" - gli elementi sembrano levitare sul background
- **Effetto glassmorphism**: card con `backdrop-filter: blur(20px)`, bordi semitrasparenti, leggera luminosità
- **Background**: glow radiale ambrato fisso su `#08080f`, implementato con `.app-bg` in `App.vue`
- **Typography**: Space Grotesk (bold geometrico, titoli e display) + Inter (sans, UI) - caricate via Google Fonts
- **Animazioni**: `--transition-bounce: 220ms cubic-bezier(0.34, 1.56, 0.64, 1)` per hover/interazioni; transizioni CSS standard per fade/slide

### Token CSS - `src/assets/main.css`

#### Colori
| Token | Valore | Uso |
|-------|--------|-----|
| `--bg-deep` | `#08080f` | sfondo base |
| `--bg-mid` | `#0d0d1a` | sfondo intermedio |
| `--bg-surface` | `rgba(255,255,255,0.04)` | card glass |
| `--bg-surface-hover` | `rgba(255,255,255,0.08)` | card hover (non usato su book-card) |
| `--bg-surface-active` | `rgba(255,255,255,0.12)` | card/btn pressed |
| `--border` | `rgba(255,255,255,0.10)` | bordi glass |
| `--border-glow` | `rgba(200,169,110,0.30)` | bordo ambrato on-focus |
| `--text-primary` | `#f0f0f0` | testo principale |
| `--text-muted` | `rgba(240,240,240,0.45)` | testo secondario |
| `--text-faint` | `rgba(240,240,240,0.25)` | metadati, label tenue |
| `--accent` | `#c8a96e` | ambra/oro - accento principale |
| `--accent-bright` | `#dfc08a` | accento luminoso (hover) |
| `--accent-glow` | `rgba(200,169,110,0.18)` | background glow accento |
| `--accent-glow-strong` | `rgba(200,169,110,0.35)` | box-shadow glow intenso |
| `--comfort` | `#6e9fcf` | blu - modalità comfort |
| `--comfort-glow` | `rgba(110,159,207,0.20)` | glow comfort |
| `--discovery` | `#c86e8a` | rosa/magenta - modalità scoperta |
| `--discovery-glow` | `rgba(200,110,138,0.20)` | glow discovery |

#### Spazio, raggi, ombre, transizioni
| Token | Valore |
|-------|--------|
| `--radius-sm` | `8px` |
| `--radius-md` | `16px` |
| `--radius-lg` | `24px` |
| `--radius-full` | `999px` |
| `--shadow-float` | `0 8px 32px rgba(0,0,0,0.50), 0 2px 8px rgba(0,0,0,0.30)` |
| `--shadow-glow-accent` | `0 0 40px var(--accent-glow), 0 0 80px rgba(200,169,110,0.07)` |
| `--transition-fast` | `150ms ease-out` |
| `--transition-base` | `280ms ease-out` |
| `--transition-slow` | `480ms ease-out` |
| `--transition-bounce` | `220ms cubic-bezier(0.34, 1.56, 0.64, 1)` |
| `--font-display` | `'Space Grotesk', sans-serif` |
| `--font-serif` | `'Space Grotesk', sans-serif` |
| `--font-sans` | `'Inter', system-ui, sans-serif` |

#### Classi utility globali
| Classe | Descrizione |
|--------|-------------|
| `.glass` | Card glassmorphism (bg-surface + blur + border + radius-lg + shadow-float) |
| `.btn` | Base pulsante (padding, border, radius-full, bounce transition) |
| `.btn-accent` | Pulsante accento ambrato |
| `.btn-comfort` | Pulsante comfort blu - `.active` → background pieno |
| `.btn-discovery` | Pulsante discovery rosa - `.active` → background pieno |
| `.btn-lg` | Variante large (padding aumentato) |
| `.chip` | Tag/badge piccolo (radius-full, border glass) |
| `.chip.selected` | Chip selezionato (accento ambrato) |
| `.title-serif` | Titolo Space Grotesk weight 800, letter-spacing -0.03em |
| `.label` | Label uppercase tiny (0.7rem, letter-spacing) |
| `.fade-*` | Transizione Vue `<Transition name="fade">` |
| `.slide-up-*` | Transizione Vue `<TransitionGroup name="slide-up">` |
| `.slide-right-*` | Transizione Vue `<Transition name="slide-right">` |

---

## Flussi utente

### Onboarding (5 step + welcome)

**Step 0 - Welcome**
- Titolo: "Trova il prossimo libro che fa per te"
- Sottotitolo: "Cinque domande sui tuoi gusti di lettura."
- CTA primario + pulsante "Salta" sempre visibile in tutti gli step

**Step 1 - Libri amati**
- Input con debounce 180ms → dropdown ricerca (chiudibile con click fuori)
- Max 3 libri, rimuovibili

**Step 2 - Atmosfera**
- 4 assi semantici con 5 dot ciascuno: Tono, Energia, Portata, Registro
- Default: 3 (neutro) - sempre valido

**Step 3 - Come leggi?**
- Ritmo (Lenta / Bilanciata / Rapida) + Lunghezza (Corto / Medio / Lungo)

**Step 4 - Tipo di lettura**
- Scorrevole / Denso / Esigente

**Step 5 - Da dove partiamo?**
- Comfort vs Scoperta

**Navigazione onboarding**
- Progress bar in alto
- "← Indietro" da step 2 in poi
- "Salta" discreto su tutti gli step
- In modalità modifica: pulsante finale "Salva modifiche →" → torna a `/profile`

---

### Discovery (schermata principale - `/app`)

**Card libro** (max-width 520px, glassmorphism):
- Chip nazionalità + periodo storico
- Titolo (Space Grotesk 800, clamp 1.6–2.2rem)
- Autore (bold) · Anno (text-muted)
- Divider + chip generi (cliccabili → attivano explore) + mood list (cliccabili)
- Indicatori Ritmo / Lunghezza / Livello (cliccabili)
- 3 pulsanti azione con icone Lucide (griglia asimmetrica 1fr 1.4fr 1fr):
  - **Non fa per me** (`ThumbsDown`) - bordo tenue, rosso all'hover con icona ruotata
  - **Non ne sono sicuro** (`Bookmark`) - neutro, si illumina all'hover
  - **Mi interessa** (`Heart`) - dorato, glow ambrato all'hover, icona scala ×1.18
- Card hover: solo `translateY(-4px)`, nessun cambio colore/bordo

**Animazione card**: entrata con spring dal basso, uscita fade; transizione CSS `out-in`

**Hint system - primo avvio** (localStorage-gated, chiave `uqbar_hint_seen`):
- Step 1: tooltip "Tocca un'etichetta per esplorare" sui chip genere
- Step 2: tooltip "Usa i filtri per navigare il catalogo" sull'explore bar
- Avanzamento al primo tap su un chip; chiusura al tap fuori dal tooltip

**Explore bar** (visibile quando `viewMode === 'explore'`):
- Barra in cima con breadcrumb navigabile degli step del filtro (filterStack)
- `filterStack`: array di `{ type, value }` - ogni click aggiunge un livello
- Click su un breadcrumb → trotca lo stack a quel livello (`restartFrom`)
- ↺ pulsante restart → svuota lo stack e torna alla view principale
- Mostra tag cloud con gruppi (Atmosfera, Genere, Stile, Lettura, Contesto)
- Tag colorati per categoria, dimensione proporzionale al conteggio (tag-sm → tag-xl)
- Sezione "Alcuni libri" con preview tile (6 libri) + lista espandibile (load more)
- Click su un libro → modale di dettaglio

---

### Profilo (`/profile`)

- **Header**: ← Libri + logo (variante `profile`)
- **Statistiche**: N libri esplorati · N ti interessano
- **Sezione "Le tue preferenze"**: card glass con modalità/ritmo/lunghezza/livello + assi atmosfera read-only
  - Pulsante "Modifica" → `/onboarding?edit=true`
- **Sezione "Ti interessa"**: lista `BookListItem` con `removable=true`
  - Click su libro → modale dettaglio con titolo/autore/anno/generi/mood + link Wikipedia
  - ✕ su riga → `store.unlikeBook(id)` (rimuove da liked e aggiorna pesi)
- Sezione "Salvati" **eliminata** - il concetto non esiste più

---

### Catalogo (`/dataset`)

- Rotta dedicata (`DatasetView`) raggiungibile dal link "Catalogo" nell'header
- Navigazione: AppHeader variante `app` con link "Catalogo" attivo

---

## Architettura store - `src/stores/app.ts`

Pinia store con persistenza su `localStorage` (chiave `uqbar_store`).

### Stato persistito

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `onboardingComplete` | `boolean` | Guard di routing |
| `onboardingProfile` | `Partial<OnboardingProfile>` | Preferenze onboarding |
| `mode` | `'comfort' \| 'discovery'` | Modalità attiva |
| `tagWeights` | `TagWeights` | Vettore di pesi feature |
| `likedIds` | `string[]` | ID libri liked |
| `skippedIds` | `string[]` | ID libri skippati |
| `likedBooksList` | `Book[]` | Oggetti libro liked (denormalizzati per profilo) |

> `savedIds` / `savedBooksList` non esistono più.

### Azioni chiave

| Azione | Effetto |
|--------|---------|
| `likeBook(book)` | push a likedIds + likedBooksList, `incorporateLike()`, advance |
| `skipBook(id)` | push a skippedIds, `incorporateSkip()`, advance |
| `passBook()` | advance senza modificare i pesi ("Non ne sono sicuro") |
| `unlikeBook(id)` | rimuove da likedIds + likedBooksList, persist |
| `completeOnboarding(profile)` | salva profilo, `buildProfileVector()`, complete flag |
| `setMode(m)` | cambia modalità Comfort/Scoperta |

### Feed (`feedBooks` computed)

```ts
const seen = new Set([...likedSet.value, ...skippedSet.value])
const unseen = allBooks.value.filter(b => !seen.has(b.id))
return rankBooks(unseen, tagWeights.value, mode.value)
```

I libri passati (`passBook`) non finiscono in `seen` - possono riapparire nel feed.

---

## Router - `src/router/index.ts`

| Path | Name | Component |
|------|------|-----------|
| `/` | - | redirect → `/app` |
| `/onboarding` | `onboarding` | `OnboardingView.vue` |
| `/app` | `app` | `DiscoveryView.vue` |
| `/profile` | `profile` | `ProfileView.vue` |
| `/dataset` | `dataset` | `DatasetView.vue` |

**Guard `beforeEach`**: se `!store.onboardingComplete` e la rotta non è `onboarding` → redirect a `/onboarding`.
La guard non blocca `/onboarding?edit=true` (stesso name `onboarding`).

---

## Stato implementazione

### Frontend - completato ✅

| File | Stato | Note |
|------|-------|------|
| `src/types/book.ts` | ✅ | `Book`, `OnboardingProfile`, `AppMode` |
| `src/stores/app.ts` | ✅ | Pinia store - mode, feed, like/skip/pass/unlike; niente "saved" |
| `src/router/index.ts` | ✅ | Routes `/onboarding`, `/app`, `/profile`, `/dataset`, guard beforeEach |
| `src/assets/main.css` | ✅ | Design system completo - `.glass:hover` non altera colori su `.book-card` |
| `src/composables/useBooks.ts` | ✅ | Caricamento lazy 20 chunk, search, randomBooks |
| `src/composables/useRecommendations.ts` | ✅ | buildProfileVector, incorporateLike, incorporateSkip, rankBooks |
| `src/utils/labels.ts` | ✅ | Mappe traduzione (generi, mood, ritmo, lunghezza, complessità, periodo, nazionalità, modalità) + `labelOrFallback()` |
| `src/components/AppHeader.vue` | ✅ | `variant="app"` → logo + link "Catalogo" + btn profilo; `variant="profile"` → back + logo |
| `src/components/BookListItem.vue` | ✅ | Riga libro - prop `removable` + emit `remove` |
| `src/App.vue` | ✅ | RouterView + `.app-bg` glow + Transition fade |
| `src/main.ts` | ✅ | Import CSS, Pinia, Router, mount |
| `src/views/OnboardingView.vue` | ✅ | 5 step + welcome; modalità modifica (`?edit=true`) con prefill; ritorna a `/profile` |
| `src/views/DiscoveryView.vue` | ✅ | Card + pulsanti Lucide; hint system; explore bar con filterStack + breadcrumb + restart |
| `src/views/ProfileView.vue` | ✅ | Statistiche; preferenze read-only + "Modifica"; liked con modale + unlike; no "Salvati" |
| `src/views/DatasetView.vue` | ✅ | Vista catalogo dataset |

### Dataset - completato ✅

| Metrica | Valore |
|---------|--------|
| Libri totali | **867** |
| Chunk | 20 (`chunk_001.json` … `chunk_020.json`) |
| Validation | ✅ tutti puliti (`npx tsx scripts/validate.ts`) |
| Distribuzione geografica | Europa 519 (IT 182, US 133, UK 71, FR 62), Americhe 215, Asia 84, Africa/MO 37, Oceania 12 |
| Distribuzione periodi | late_20th 262, mid_20th 236, contemporary 152, early_20th 108, 19th_century 84 |

### Script disponibili

| Script | Comando | Funzione |
|--------|---------|---------|
| `scripts/validate.ts` | `npx tsx scripts/validate.ts` | Valida vocabolario chiuso su tutti i chunk |
| `scripts/audit_ids.mjs` | `node scripts/audit_ids.mjs` | Verifica coerenza ID ↔ titolo |
| `scripts/stats.mjs` | `node scripts/stats.mjs` | Statistiche distribuzione dataset |
| `scripts/seed.ts` | ⏳ da creare | Popola Supabase dai JSON |
| `scripts/embed.ts` | ⏳ da creare | Calcola embedding pgvector |

### Da fare ⏳

- Auth screens (login / register)
- SQL migration Supabase (schema completo)
- `scripts/seed.ts` + `scripts/embed.ts`
- Integrazione Supabase Auth nel router guard
- Sistema di raccomandazione (Edge Function o pgvector similarity)
- Gamification (avatar, livelli, XP)
- PWA / ottimizzazioni mobile
- Backend reale: sostituire feed casuale con raccomandazioni personalizzate

  - Auth, database, Edge Functions
  - Tutto gestito tramite migration SQL versionata (no modifiche manuali da dashboard)
- **ML / Raccomandazione**: da definire (possibili opzioni: modello embedded in Edge Function, servizio esterno, pgvector su Supabase)

---

## Sistema di raccomandazione

### Dati certi (feature del modello)

**Relativi all'autore**
- Periodo storico (es. '800, '900, contemporaneo)
- Nazionalità / area geografica
- Generi di riferimento (romanzo, fantasy, saggistica, ecc.)
- Tematiche ricorrenti (amore, guerra, identità, distopia, ecc.)

**Relativi al libro** *(da valutare)*
- Casa editrice *(da decidere se rilevante)*
- Numero di pagine *(da decidere se rilevante)*
- Titolo / keywords nel titolo *(da decidere se rilevante)*

### Feedback continuo

Il sistema raccoglie segnali impliciti ed espliciti durante l'uso:
- Like / dislike su singoli suggerimenti
- Preferenze espresse su specifici attributi ("mi piace lo stile, non il genere")
- Libri salvati, ignorati, aggiunti a liste
- Il modello aggiorna il profilo utente incrementalmente

### Modalità di utilizzo

| Modalità | Comportamento |
|----------|---------------|
| **Comfort** | Raccomanda in base ai gusti consolidati dell'utente |
| **Scoperta** | Porta l'utente fuori dalla propria comfort zone, esplorando attributi distanti dal profilo |

Le due modalità sono selezionabili dall'utente in qualsiasi momento.

### Onboarding

Poche domande iniziali per costruire un profilo base prima che l'utente abbia generato feedback:
- Esempi: autori/libri già amati, generi preferiti, lunghezza preferita, lingua originale
- Massimo 5–7 domande, tono leggero e non scolastico
- L'onboarding alimenta il profilo iniziale; il feedback continuo lo affina nel tempo

---

## Autenticazione

- **Registrazione**: email + password
- **Conferma account**: email di verifica inviata alla registrazione (gestita nativamente da Supabase Auth)
- **Recupero password**: flusso standard via email (reset link), gestito da Supabase Auth
- **Implementazione**: nessuna logica custom necessaria - Supabase Auth copre tutto out of the box

---

## UI / UX

### Principi guida

- **Tema scuro** (riduzione consumo energetico, leggibilità notturna)
- **Accessibilità**: rapporto di contrasto WCAG AA minimo, testi scalabili, target touch generosi
- **Semplicità**: nessun elemento superfluo, gerarchia visiva immediata
- **Target ampio**: dall'adolescente all'utente anziano - no gergo tecnico, icone chiare

### Palette (indicativa)

- Sfondo: `#0f0f0f` / `#1a1a1a`
- Testo primario: `#f0f0f0`
- Accento: da definire (caldo, evoca carta e inchiostro)

---

## Gamification

- **Avatar letterario**: l'utente sceglie o sblocca un avatar ispirato al mondo dei libri (es. personaggi archetipici: l'Esploratore, il Saggio, il Cantastorie)
- **Sistema di livelli con titoli letterari**: avanzamento basato sull'attività (es. *Lettore Curioso → Bibliofilo → Guardiano delle Pagine → ...*)
- I livelli sbloccano contenuti o funzionalità aggiuntive (da definire)

---

## Dataset

### Strategia

- Dataset curato manuale per i primi ~1.000 libri (seed iniziale, generato e verificato iterativamente)
- Conservato come file JSON chunked versionati in git (`data/books/`)
- Embedding (vettori pgvector) calcolati offline via script e scritti su Supabase - mai in git
- A regime: pipeline di enrichment da Open Library + LLM per scalare a catalogo più ampio

### Struttura file

```
data/
  books/
    chunk_001.json
    chunk_002.json
    ...
scripts/
  seed.ts       ← popola Supabase da JSON
  embed.ts      ← calcola embedding e li scrive nel DB
```

### Schema libro (campi ML - no ISBN, no casa editrice)

```json
{
  "id": "slug",
  "title": "Il nome della rosa",
  "author": "Umberto Eco",
  "year": 1980,
  "original_language": "it",
  "author_nationality": "italian",
  "historical_period": "late_20th_century",
  "genres": ["historical_fiction", "mystery", "literary_fiction"],
  "themes": ["religion", "knowledge", "power", "truth", "language"],
  "mood": ["atmospheric", "dark", "contemplative"],
  "style": ["dense", "erudite", "descriptive"],
  "pacing": "slow",
  "length": "long",
  "narrative_perspective": "first_person",
  "setting_type": "historical",
  "target_audience": "adult",
  "complexity": "challenging",
  "series": "standalone"
}
```

### Vocabolario chiuso

**`genres`** (42)
`literary_fiction` `historical_fiction` `fantasy` `science_fiction` `horror` `thriller` `mystery` `crime` `romance` `contemporary_fiction` `magical_realism` `graphic_novel` `essay` `biography` `autobiography` `memoir` `travel` `philosophy` `poetry` `drama` `short_stories` `adventure` `dystopia` `utopia` `satire` `noir` `western` `young_adult` `children` `self_help` `psychology` `sociology` `political` `war` `spy` `gothic` `surrealism` `absurdist` `nature_writing` `classic` `coming_of_age` `postmodern`

**`themes`** (183)
`identity` `coming_of_age` `family` `friendship` `love` `loss` `grief` `war` `survival` `power` `corruption` `justice` `revenge` `redemption` `memory` `time` `mortality` `religion` `faith` `doubt` `nature` `technology` `freedom` `oppression` `exile` `immigration` `colonialism` `racism` `feminism` `gender` `sexuality` `loneliness` `madness` `art` `creativity` `knowledge` `science` `politics` `class` `poverty` `wealth` `trauma` `violence` `childhood` `aging` `death` `transformation` `secrets` `betrayal` `truth` `deception` `courage` `fear` `hope` `despair` `conformity` `rebellion` `apocalypse` `ecology` `language` `myth` `dreams` `inequality` `community` `alienation` `nostalgia` `empire` `morality` `good_vs_evil` `evil` `fate` `illness` `ambition` `marriage` `motherhood` `parenthood` `surveillance` `bureaucracy` `society` `solidarity` `injustice` `existence` `absurdism` `struggle` `pride` `self_deception` `humanity` `happiness` `conspiracy` `history` `youth` `decline` `waiting` `creation` `migration` `obsession` `duty` `guilt` `illusion` `slavery` `solitude` `innocence` `sacrifice` `supernatural` `independence` `beauty` `instinct` `consumerism` `addiction` `entertainment` `depression` `philosophy` `greed` `paralysis` `loyalty` `honor` `desire` `boredom` `labor` `hypocrisy` `optimism` `belonging` `work` `crime` `spirituality` `duality` `life` `enlightenment` `wisdom` `alcoholism` `tradition` `murder` `poetry` `melancholy` `masculinity` `reality` `cult` `transience` `consciousness` `body` `silence` `conscience` `search` `idealism` `sin` `self_discovery` `anger` `destiny` `journey` `legacy` `isolation` `infinity` `trust` `jealousy`

**`mood`** (28)
`melancholic` `dark` `atmospheric` `tense` `suspenseful` `hopeful` `nostalgic` `humorous` `whimsical` `lyrical` `dreamy` `unsettling` `uplifting` `bittersweet` `contemplative` `intense` `playful` `romantic` `bleak` `mysterious` `eerie` `sardonic` `warm` `claustrophobic` `epic` `absurd` `haunting` `visceral`

**`style`** (25)
`minimalist` `maximalist` `dense` `accessible` `experimental` `stream_of_consciousness` `fragmented` `non_linear` `linear` `descriptive` `dialogue_driven` `poetic` `dry` `ironic` `psychological` `immersive` `sparse` `erudite` `colloquial` `unreliable_narrator` `epistolary` `visceral` `diary_form` `lyrical` `confessional`

**`pacing`** `slow` `medium` `moderate` `fast`

**`length`** `short` (<200pp) `medium` (200–400pp) `long` (>400pp)

**`narrative_perspective`** `first_person` `third_person` `third_person_limited` `third_person_omniscient` `second_person` `multiple_pov`

**`setting_type`** `contemporary` `historical` `futuristic` `fantasy_world` `mythological` `space` `post_apocalyptic` `rural` `urban` `suburban` `mixed` `domestic`

**`target_audience`** `children` `young_adult` `adult` `all_ages`

**`complexity`** `accessible` `moderate` `challenging`

**`series`** `standalone` `series`

**`historical_period`** `ancient` `medieval` `renaissance` `early_modern` `19th_century` `early_20th_century` `mid_20th_century` `late_20th_century` `contemporary`

**`original_language`** `it` `en` `fr` `de` `es` `pt` `ru` `ja` `zh` `ar` `nl` `sv` `no` `da` `pl` `cs` `hu` `tr` `ko` `el`

**`author_nationality`** `italian` `british` `american` `french` `german` `spanish` `portuguese` `russian` `japanese` `chinese` `latin_american` `arabic` `scandinavian` `eastern_european` `irish` `australian` `canadian` `african` `indian` `middle_eastern` `dutch` `greek` `turkish` `korean` `polish` `czech` `hungarian` `austrian` `swiss` `belgian`

---

## Database - schema Supabase (bozza)

```sql
-- Da tradurre in migration Supabase

users            -- id, email, created_at (gestito da Supabase Auth)
user_profiles    -- user_id, onboarding_data (jsonb), avatar, level, xp
books            -- id (slug), title, author, year, original_language,
                 -- author_nationality, historical_period,
                 -- genres (text[]), themes (text[]), mood (text[]),
                 -- style (text[]), pacing, length, narrative_perspective,
                 -- setting_type, target_audience, complexity, series,
                 -- embedding (vector)  ← pgvector
user_feedback    -- user_id, book_id, signal_type (like/dislike/save/skip), created_at
recommendations  -- user_id, book_id, mode (comfort/discovery), score, shown_at
```

---

---

## Onboarding - 5 step

Costruisce il profilo iniziale dell'utente mappando direttamente sui feature vettoriali del dataset.

| Step | Domanda | Feature estratte |
|------|---------|-----------------|
| 1 | "Tre libri che hai amato" - ricerca e selezione dal dataset | `genres`, `themes`, `mood`, `style`, `historical_period`, `author_nationality` |
| 2 | "Che atmosfera cerchi?" - selezione visiva multipla di mood | `mood[]` |
| 3 | "Come leggi?" - pacing (veloce/lento) + lunghezza preferita | `pacing`, `length` |
| 4 | "Quanto vuoi essere sfidato?" - tre opzioni visive | `complexity` |
| 5 | "La tua modalità di default" - Comfort o Scoperta | modalità iniziale |

- Massimo 5 step, tono leggero, nessun gergo tecnico
- I dati vengono salvati in `user_profiles.onboarding_data` (jsonb)
- L'onboarding è saltabile (genera un profilo neutro)

---

## UI / UX - Design System

### Estetica
- **Stile**: futuristico, minimalista, "floating" - gli elementi sembrano levitare sul background
- **Effetto glassmorphism**: card con `backdrop-filter: blur(20px)`, bordi semitrasparenti, leggera luminosità
- **Background**: glow radiale ambrato fisso su `#08080f`, implementato con `.app-bg` in `App.vue`
- **Typography**: Space Grotesk (bold geometrico, titoli e display) + Inter (sans, UI) - caricate via Google Fonts
- **Animazioni**: `--transition-bounce: 220ms cubic-bezier(0.34, 1.56, 0.64, 1)` per hover/interazioni; transizioni CSS standard per fade/slide

### Token CSS - `src/assets/main.css`

#### Colori
| Token | Valore | Uso |
|-------|--------|-----|
| `--bg-deep` | `#08080f` | sfondo base |
| `--bg-mid` | `#0d0d1a` | sfondo intermedio |
| `--bg-surface` | `rgba(255,255,255,0.04)` | card glass |
| `--bg-surface-hover` | `rgba(255,255,255,0.08)` | card hover |
| `--bg-surface-active` | `rgba(255,255,255,0.12)` | card/btn pressed |
| `--border` | `rgba(255,255,255,0.10)` | bordi glass |
| `--border-glow` | `rgba(200,169,110,0.30)` | bordo ambrato on-focus |
| `--text-primary` | `#f0f0f0` | testo principale |
| `--text-muted` | `rgba(240,240,240,0.45)` | testo secondario |
| `--text-faint` | `rgba(240,240,240,0.25)` | metadati, label tenue |
| `--accent` | `#c8a96e` | ambra/oro - accento principale |
| `--accent-bright` | `#dfc08a` | accento luminoso (hover) |
| `--accent-glow` | `rgba(200,169,110,0.18)` | background glow accento |
| `--accent-glow-strong` | `rgba(200,169,110,0.35)` | box-shadow glow intenso |
| `--comfort` | `#6e9fcf` | blu - modalità comfort |
| `--comfort-glow` | `rgba(110,159,207,0.20)` | glow comfort |
| `--discovery` | `#c86e8a` | rosa/magenta - modalità scoperta |
| `--discovery-glow` | `rgba(200,110,138,0.20)` | glow discovery |

#### Spazio, raggi, ombre, transizioni
| Token | Valore |
|-------|--------|
| `--radius-sm` | `8px` |
| `--radius-md` | `16px` |
| `--radius-lg` | `24px` |
| `--radius-full` | `999px` |
| `--shadow-float` | `0 8px 32px rgba(0,0,0,0.50), 0 2px 8px rgba(0,0,0,0.30)` |
| `--shadow-glow-accent` | `0 0 40px var(--accent-glow), 0 0 80px rgba(200,169,110,0.07)` |
| `--transition-fast` | `150ms ease-out` |
| `--transition-base` | `280ms ease-out` |
| `--transition-slow` | `480ms ease-out` |
| `--transition-bounce` | `220ms cubic-bezier(0.34, 1.56, 0.64, 1)` |
| `--font-display` | `'Space Grotesk', sans-serif` |
| `--font-serif` | `'Space Grotesk', sans-serif` |
| `--font-sans` | `'Inter', system-ui, sans-serif` |

#### Classi utility globali
| Classe | Descrizione |
|--------|-------------|
| `.glass` | Card glassmorphism (bg-surface + blur + border + radius-lg + shadow-float) |
| `.btn` | Base pulsante (padding, border, radius-full, bounce transition) |
| `.btn-accent` | Pulsante accento ambrato |
| `.btn-comfort` | Pulsante comfort blu - `.active` → background pieno (senza glow) |
| `.btn-discovery` | Pulsante discovery rosa - `.active` → background pieno (senza glow) |
| `.btn-lg` | Variante large (padding aumentato) |
| `.chip` | Tag/badge piccolo (radius-full, border glass) |
| `.chip.selected` | Chip selezionato (accento ambrato) |
| `.title-serif` | Titolo Space Grotesk weight 800, letter-spacing -0.03em |
| `.label` | Label uppercase tiny (0.7rem, letter-spacing) |
| `.fade-*` | Transizione Vue `<Transition name="fade">` |
| `.slide-up-*` | Transizione Vue `<TransitionGroup name="slide-up">` |
| `.slide-right-*` | Transizione Vue `<Transition name="slide-right">` |

### Onboarding (5 step + welcome)

**Step 0 - Welcome**
- Titolo: "Trova il prossimo libro che fa per te"
- Sottotitolo esplicito (1.2rem): "Cinque domande sui tuoi gusti di lettura. Ti suggeriamo libri in linea con quello che ami."
- CTA primario + pulsante "Salta" sempre visibile in tutti gli step

**Step 1 - Libri amati**
- Input con debounce 180ms → dropdown ricerca (chiudibile con click fuori, riaperto al focus)
- Max 3 libri, rimuovibili, border-radius coerente con input

**Step 2 - Atmosfera**
- 4 assi semantici con 5 dot ciascuno (no emoji): Tono, Energia, Portata, Registro
- Default: 3 (neutro) - sempre valido, non richiede selezione

**Step 3 - Come leggi?**
- Ritmo (Lenta / Bilanciata / Rapida) + Lunghezza (Corto / Medio / Lungo)

**Step 4 - Tipo di lettura**
- Scorrevole / Denso / Esigente

**Step 5 - Da dove partiamo?**
- Comfort vs Scoperta (no emoji, descrizioni testuali)

**Navigazione**
- Progress bar in alto
- "← Indietro" da step 2 in poi
- "Salta" discreto su tutti gli step (text-faint, no bordo)
- "Iniziamo →" / "Avanti →" / "Inizia a scoprire →" nel bottom-cta unificato

### Layout app principale (`/app`)

- **Header** (`AppHeader` component): logo uqbar (ambrato) + toggle Comfort/Scoperta + pulsante ◎ profilo
- **Card libro** (max-width 520px, glassmorphism):
  - Chip nazionalità + periodo storico
  - Titolo (Space Grotesk 800, clamp 1.6–2.2rem)
  - Autore (bold, text-primary) · Anno (text-muted)
  - Divider + chip generi (ambrati) + mood list (corsivo, text-muted)
  - Indicatori: Ritmo / Lunghezza / Livello
  - 3 pulsanti azione con sfondo colorato distinto:
    - "Non fa per me" (rosso tenue)
    - "Salva" (neutro)
    - "Mi interessa" (ambrato)
- **Animazione card**: entrata con spring dal basso (`cubic-bezier(0.34, 1.56, 0.64, 1)`), uscita verso l'alto; hover: `scale(1.007) translateY(-3px)`

### Layout profilo (`/profile`)

- **Header** (`AppHeader variant="profile"`): ← Libri + logo + spacer
- Statistiche: N libri esplorati · N ti interessano · N salvati
- **Sezione preferenze**: card glass con modalità/ritmo/lunghezza/livello + assi atmosfera read-only
- **Sezioni libri**: "Punti di partenza" (dall'onboarding) / "Ti interessa" / "Salvati"
  - Liste con `BookListItem` component
  - Empty state con titolo prominente + hint

---

## Stato implementazione

### Frontend - completato ✅

| File | Stato | Note |
|------|-------|------|
| `src/types/book.ts` | ✅ | `Book`, `OnboardingProfile`, `AppMode` |
| `src/stores/app.ts` | ✅ | Pinia store - mode, feed, like/skip/save; `likedBooksList`/`savedBooksList` come `ref<Book[]>` persistenti |
| `src/router/index.ts` | ✅ | Routes `/onboarding`, `/app`, `/profile`, guard beforeEach |
| `src/assets/main.css` | ✅ | Design system completo - Space Grotesk, `--transition-bounce`, no glow su pulsanti modalità |
| `src/composables/useBooks.ts` | ✅ | Caricamento lazy 12 chunk, search, randomBooks |
| `src/utils/labels.ts` | ✅ | Tutte le mappe di traduzione (generi, mood, ritmo, lunghezza, complessità, periodo, nazionalità, modalità) + `labelOrFallback()` |
| `src/components/AppHeader.vue` | ✅ | Header condiviso - `variant="app"` (logo+toggle+profilo) / `variant="profile"` (back+logo) |
| `src/components/BookListItem.vue` | ✅ | Riga libro riutilizzabile - glassmorphism, titolo/autore/anno/chip generi |
| `src/App.vue` | ✅ | RouterView + `.app-bg` glow + Transition fade |
| `src/main.ts` | ✅ | Import CSS, Pinia, Router, mount |
| `src/views/OnboardingView.vue` | ✅ | 5 step + welcome; bottom-cta unificato; "Salta" persistente; dropdown con close-on-blur |
| `src/views/DiscoveryView.vue` | ✅ | Schermata principale con card, animazione spring, pulsanti colorati; usa `AppHeader` + utils |
| `src/views/ProfileView.vue` | ✅ | Profilo utente con statistiche, preferenze read-only e liste libri; usa `AppHeader` + `BookListItem` + utils |

### Dataset - completato ✅

| Metrica | Valore |
|---------|--------|
| Libri totali | **505** |
| Chunk | 12 (`chunk_001.json` … `chunk_012.json`) |
| Validation | ✅ tutti puliti (`npx tsx scripts/validate.ts`) |
| Audit ID | ✅ 41 ID corretti, 4 duplicati rimossi e sostituiti |
| Distribuzione geografica | Europa 63.8%, Americhe 22.4%, Asia 8.3% |
| Distribuzione periodi | mid_20th (95), early_20th (94), 19th (81), late_20th (71), contemporary (31) |

### Script disponibili

| Script | Comando | Funzione |
|--------|---------|---------|
| `scripts/validate.ts` | `npx tsx scripts/validate.ts` | Valida vocabolario chiuso su tutti i chunk |
| `scripts/audit_ids.mjs` | `node scripts/audit_ids.mjs` | Verifica coerenza ID ↔ titolo |
| `scripts/stats.mjs` | `node scripts/stats.mjs` | Statistiche distribuzione dataset |
| `scripts/seed.ts` | ⏳ da creare | Popola Supabase dai JSON |
| `scripts/embed.ts` | ⏳ da creare | Calcola embedding pgvector |

### Da fare ⏳

- Auth screens (login / register)
- SQL migration Supabase (schema completo)
- `scripts/seed.ts` + `scripts/embed.ts`
- Integrazione Supabase Auth nel router guard
- Sistema di raccomandazione (Edge Function o pgvector similarity)
- Gamification (avatar, livelli, XP)
- PWA / ottimizzazioni mobile
- Backend reale: sostituire feed casuale con raccomandazioni personalizzate

---

## Dataset - stato finale

- **505 libri** validati in 12 chunk (`data/books/chunk_001.json` → `chunk_012.json`)
- **473 ID unici** dopo pulizia duplicati e correzione 41 ID incongruenti con il titolo
- Script di audit: `scripts/audit_ids.mjs`, statistiche: `scripts/stats.mjs`
- Distribuzione: Europa 64% (IT 16%, US 15%, UK 12%, FR 9%), Americhe 22%, Asia 7%
- Periodi: metà '900 e inizio '900 dominanti (~40%), '800 ~16%, contemporaneo ~10%

---

## Open questions

- [ ] Dove gira il modello di embedding? (OpenAI text-embedding-3-small, modello locale, altro?)
- [ ] Livelli gamification: quanti? cosa sbloccano?
