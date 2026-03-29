---
name: book-dataset-generator
description: "Use when: generating books for the dataset, adding books to a chunk, creating new book entries, expanding the book catalogue, aggiungere libri al dataset, generare libri per il dataset, creare nuove voci di libri. Handles ID generation, deduplication, closed-vocabulary enforcement, chunk placement, and index.json update."
---

# Book Dataset Generator

## Scopo

Skill per generare nuovi libri da aggiungere al dataset `data/books/`.  
Ogni esecuzione deve:
1. Raccogliere il contesto esistente (chunk + index)
2. Generare libri validi con ID coerenti
3. Verificare duplicati
4. Usare solo tag dal vocabolario chiuso
5. Scrivere nel chunk corretto e aggiornare `index.json`

---

## Workflow Step-by-Step

### STEP 1 - Leggi il contesto esistente

Prima di generare qualsiasi libro, leggi obbligatoriamente:

- `data/books/index.json` → contiene `ids` (lista ID), ma anche il campo `books` con `id`, `title`, `author` per ogni libro. **Usalo per la deduplicazione**: non devi leggere i chunk, basta confrontare title+author con `index.json["books"]`.
- L'ultimo chunk - trovalo con:
  ```bash
  ls data/books/chunk_*.json | sort | tail -1
  ```
  Leggilo per capire quanti libri contiene e se c'è spazio.

**Se esiste `data/books/wishlist.json`**, leggila: contiene una lista di titoli pronti da generare, con una direttiva e un campo `hint` (nazionalità + periodo). Poi esegui:
```bash
node scripts/wishlist_status.mjs
```
per vedere quanti titoli della wishlist sono già nel dataset e quali rimangono da generare. Lavora sui titoli della wishlist in ordine, a gruppi di 20-25 per sessione.

**Se non c'è wishlist o l'utente non ha specificato nazionalità/periodo**, esegui:
```bash
node scripts/stats.mjs
```
Questo mostra la distribuzione attuale per continente, nazionalità e periodo storico. Usalo per **bilanciare il dataset**: preferisci nazionalità o periodi storici sottorappresentati anziché aggiungere altri libri di letterature già abbondanti (es. americana, britannica, italiana).

> Regola chunk: ogni chunk deve contenere al massimo **50 libri**. Se l'ultimo chunk è pieno, crea un nuovo file `chunk_0NN.json` con numerazione progressiva (es. `chunk_013.json`).

---

### STEP 2 - Genera i libri

Genera i libri richiesti nel formato JSON esatto (vedi struttura sotto).  
Per ogni libro:

1. **Genera il titolo e i metadati** in base alla richiesta dell'utente
2. **Genera l'ID** seguendo le regole di normalizzazione (vedi sezione ID)
3. **Scegli i tag** esclusivamente dal vocabolario chiuso (vedi sezione Vocabolario)

La verifica duplicati avviene interamente nello STEP 3.

---

### STEP 3 - Verifica duplicati

**Prima di scrivere qualsiasi file**, controlla che:

- Nessun `id` generato esista già in `data/books/index.json["ids"]`
- Nessun `title` + `author` combined esistano già in `data/books/index.json["books"]` — **non serve leggere i chunk**, il campo `books` dell'index contiene tutti i titoli e autori
- Nessun ID sia duplicato **tra i nuovi libri stessi** che stai generando in questa sessione

Se trovi un duplicato → scarta il libro e segnalalo all'utente.

---

### STEP 4 - Scrivi i file

1. Apri il chunk di destinazione (l'ultimo, o uno nuovo se necessario)
2. Aggiungi i nuovi libri in fondo all'array JSON del chunk
3. Aggiorna `data/books/index.json`:
   - Aggiungi i nuovi ID in fondo all'array `"ids"`
   - Aggiorna il campo `"total"` con il nuovo conteggio

> Nota: `validate.ts` riscrive l'intero `index.json` come passo finale - l'aggiornamento manuale qui serve solo per mantenere coerenza durante il process. Il passo 5 è quello definitivo.

---

### STEP 5 - Valida

Dopo aver scritto, esegui sempre entrambi:
```bash
npx tsx scripts/validate.ts
node scripts/audit_ids.mjs
```
- `validate.ts` controlla campi obbligatori, vocabolario chiuso, duplicati ID e **rigenera definitivamente `index.json`** (sovrascrive il file con gli ID unici trovati)
- `audit_ids.mjs` verifica che ogni ID contenga almeno una parola significativa del titolo

**Interpretazione dei risultati di `audit_ids.mjs`:**  
Ogni ID deve contenere almeno una parola significativa del titolo italiano. Qualsiasi incongruenza segnalata va corretta, **ad eccezione** dei titoli interamente composti da parole di ≤ 3 caratteri (es. `q`, `pan`, `foe`, `le-ore`, `due-di-due`, `r-u-r`): in questi casi l'ID è corretto per costruzione e la segnalazione è un falso positivo.

Correggi tutti gli errori di `validate.ts` e le incongruenze reali di `audit_ids.mjs` prima di completare.

---

### STEP 6 - Aggiorna la wishlist

Se i libri generati provenivano da `data/books/wishlist.json`, rimuovi dalla wishlist tutti i titoli che sono stati aggiunti con successo al dataset (non quelli scartati come duplicati). Aggiorna il file `wishlist.json` mantenendo la struttura `{directive, generated_at, items}` invariata, semplicemente filtrando l'array `items`.

> Questo mantiene la wishlist sincronizzata: rappresenta sempre e solo i libri ancora da generare.

---

## Struttura JSON di un Libro

Ogni libro deve avere esattamente questi **18 campi**, nell'ordine indicato:

```json
{
  "id": "kebab-case-slug-del-titolo",
  "title": "Titolo del libro",
  "author": "Nome Cognome",
  "year": 1984,
  "original_language": "it",
  "author_nationality": "italian",
  "historical_period": "late_20th_century",
  "genres": ["literary_fiction", "historical_fiction"],
  "themes": ["identity", "memory", "family"],
  "mood": ["melancholic", "atmospheric"],
  "style": ["descriptive", "dense"],
  "pacing": "slow",
  "length": "long",
  "narrative_perspective": "third_person_omniscient",
  "setting_type": "historical",
  "target_audience": "adult",
  "complexity": "challenging",
  "series": "standalone"
}
```

**Campi array** (`genres`, `themes`, `mood`, `style`): minimo 1 valore, massimo ragionevole (non esagerare - 2-4 per `genres`, 3-6 per `themes`, 2-3 per `mood`, 2-3 per `style`).

---

## Regole per la Generazione dell'ID

L'`id` è uno **slug kebab-case** derivato dal titolo. Algoritmo:

1. Prendi il titolo originale
2. Converti in minuscolo
3. Sostituisci i caratteri accentati:
   - à á â ã → a
   - è é ê ë → e
   - ì í î ï → i
   - ò ó ô õ → o
   - ù ú û ü → u
   - ñ → n | ç → c | ß → ss
4. Rimuovi tutti i caratteri non alfanumerici (tranne spazi)
5. Sostituisci gli spazi con `-`
6. Elimina articoli iniziali **solo se rendono l'ID ambiguo** (non è obbligatorio - usa il titolo completo se è univoco)

**Lingua dell'ID - regola fondamentale:**  
Usa **sempre il titolo italiano** dell'opera come base per lo slug, indipendentemente dalla lingua originale.

| Titolo italiano | ID |
|---|---|
| L'attentato (Mulisch) | `lattentato` |
| Taglio del bosco (Bernhard) | `taglio-del-bosco` |
| I vagabondi (Tokarczuk) | `i-vagabondi` |
| A sangue freddo (Capote) | `a-sangue-freddo` |
| Il rosso e il nero (Stendhal) | `il-rosso-e-il-nero` |
| Fame (Hamsun) | `fame` |

Se il titolo italiano coincide con quello originale o con una forma universalmente nota (es. `1984`, `ulisse`, `rayuela`, `lolita`), si usa direttamente.

**Disambiguazione**: se due libri diversi generano lo stesso slug (es. stesso titolo italiano per autori diversi), aggiungi il cognome dell'autore come suffisso: `vergogna-coetzee`.

**Algoritmo slug**: minuscolo → rimuovi diacritici → rimuovi apostrofi senza spazio (L'amica → `lamica`) → sostituisci non-alfanumerici con spazio → collassa in trattino. Gli articoli iniziali (il, la, lo, le, gli, i, un, una) si **mantengono** nell'ID.

**Regola di audit**: almeno una parola significativa del **titolo italiano** (lunghezza > 3 caratteri, dopo normalizzazione) deve comparire come sottostringa nell'ID. Per titoli interamente composti da parole ≤ 3 caratteri (es. `Q`, `Pan`, `Foe`, `Le ore`), l'ID è corretto per costruzione - `audit_ids.mjs` li segnalerà come falsi positivi accettabili. Non inventare slug arbitrari.

---

## Vocabolario Chiuso

Usa **solo i valori elencati** qui sotto. Non inventare nuovi tag. Se un valore che ti serve non esiste, scegli il più vicino semanticamente tra quelli disponibili.

### `genres` (scegli tra):
```
literary_fiction, historical_fiction, fantasy, science_fiction, horror,
thriller, mystery, crime, romance, contemporary_fiction, magical_realism,
graphic_novel, essay, biography, autobiography, memoir, travel, philosophy,
poetry, drama, short_stories, adventure, dystopia, utopia, satire, noir,
western, young_adult, children, self_help, psychology, sociology, political,
war, spy, gothic, surrealism, absurdist, nature_writing, classic,
postmodern, coming_of_age
```

### `themes` (scegli tra):

> ⚠️ **Attenzione**: questi valori esistono in `mood` ma **NON** in `themes` - non usarli qui: `haunting`, `visceral`, `suspenseful`, `eerie`, `sardonic`, `bleak`, `bittersweet`, `whimsical`, `uplifting`, `lyrical`, `dreamy`, `atmospheric`, `tense`, `intense`, `melancholic`, `contemplative`, `warm`, `claustrophobic`, `absurd`, `tragic`, `playful`, `romantic`.

```
identity, coming_of_age, family, friendship, love, loss, grief, war,
survival, power, corruption, justice, revenge, redemption, memory, time,
mortality, religion, faith, doubt, nature, technology, freedom, oppression,
exile, immigration, colonialism, racism, feminism, gender, sexuality,
loneliness, madness, art, creativity, knowledge, science, politics, class,
poverty, wealth, trauma, violence, childhood, aging, death, transformation,
secrets, betrayal, truth, deception, courage, fear, hope, despair,
conformity, rebellion, apocalypse, ecology, language, myth, dreams,
inequality, community, alienation, nostalgia, empire, morality, good_vs_evil,
evil, fate, illness, ambition, marriage, motherhood, parenthood, surveillance,
bureaucracy, society, solidarity, injustice, existence, absurdism, struggle,
pride, self_deception, humanity, conspiracy, history, youth, decline, waiting,
creation, migration, obsession, duty, guilt, illusion, slavery, solitude,
innocence, sacrifice, supernatural, independence, beauty, instinct,
consumerism, addiction, entertainment, depression, philosophy, greed,
paralysis, loyalty, honor, desire, boredom, hypocrisy, optimism, belonging,
work, crime, spirituality, duality, life, wisdom, alcoholism, tradition,
murder, poetry, melancholy, masculinity, reality, cult, transience,
consciousness, body, silence, conscience, idealism, sin, self_discovery,
anger, journey, legacy, infinity, devotion, nihilism, humor, manipulation,
ambiguity, adventure, repression, cosmic_horror, tragedy, cruelty, race,
ethics, dignity, regret, storytelling, literature, soul, law, journalism,
legend, suffering, god, disability, civilization, darkness, shame,
revolution, land, apartheid, fertility, intellectual, crisis, coexistence,
trust, jealousy
```

### `mood` (scegli tra):
```
melancholic, dark, atmospheric, tense, suspenseful, hopeful, nostalgic,
humorous, whimsical, lyrical, dreamy, unsettling, uplifting, bittersweet,
contemplative, intense, playful, romantic, bleak, mysterious, eerie,
sardonic, warm, claustrophobic, epic, absurd, haunting, visceral, tragic
```

### `style` (scegli tra):
```
minimalist, maximalist, dense, accessible, experimental, stream_of_consciousness,
fragmented, non_linear, linear, descriptive, dialogue_driven, poetic, dry,
ironic, psychological, immersive, erudite, colloquial, unreliable_narrator,
epistolary, visceral, diary_form, lyrical, philosophical, confessional
```

### `pacing` (scegli uno):
```
slow | medium | fast | moderate
```

### `length` (scegli uno):
```
short | medium | long
```

### `narrative_perspective` (scegli uno):
```
first_person | third_person | third_person_limited | third_person_omniscient | second_person | multiple_pov
```

### `setting_type` (scegli uno):
```
contemporary | historical | futuristic | fantasy_world | mythological | space |
post_apocalyptic | rural | urban | suburban | mixed | domestic
```

### `target_audience` (scegli uno):
```
children | young_adult | adult | all_ages
```

### `complexity` (scegli uno):
```
accessible | moderate | challenging
```

### `series` (scegli uno):
```
standalone | series
```

### `historical_period` (scegli uno):
```
ancient | medieval | renaissance | early_modern | 19th_century | early_20th_century |
mid_20th_century | late_20th_century | contemporary
```

### `original_language` (scegli uno):
```
it | en | fr | de | es | pt | ru | ja | zh | ar | nl | sv | no | da | pl |
cs | hu | tr | ko | el | hr | fa | bn
```

### `author_nationality` (scegli uno):
```
italian | british | american | french | german | spanish | portuguese | russian |
japanese | chinese | latin_american | arabic | scandinavian | eastern_european |
irish | australian | canadian | african | indian | middle_eastern | dutch | greek |
turkish | korean | polish | czech | hungarian | austrian | swiss | belgian
```

---

## Regola sull'Uso dei Tag Esistenti

**Priorità**: prima di assegnare un tag, verifica se il concetto è già coperto dal vocabolario. Non aggiungere tag "simili" a quelli esistenti con nomi diversi.

Esempi di mapping corretto:
- "lento" → `slow` (non `leisurely`)
- "narratore in prima persona" → `first_person` (non `i_narrator`)
- "amore romantico" → `romantic` in mood + `love` in themes
- "letteratura italiana del '900" → `historical_period: "mid_20th_century"` o `"late_20th_century"`

Se il vocabolario non copre il concetto, scegli il tag più semanticamente vicino e segnalalo all'utente con una nota.

---

## Checklist Finale

Prima di consegnare il risultato, verifica:

- [ ] Tutti i 18 campi obbligatori presenti per ogni libro
- [ ] Nessun ID duplicato rispetto a `index.json` esistente
- [ ] Nessun ID duplicato tra i nuovi libri generati
- [ ] Tutti i valori dei campi array e enum appartengono al vocabolario chiuso
- [ ] Gli ID sono coerenti con i titoli (almeno una parola significativa del titolo è rispecchiata nell'ID)
- [ ] `index.json` aggiornato con i nuovi ID
- [ ] Il chunk di destinazione non supera 50 libri
- [ ] `npx tsx scripts/validate.ts` eseguito senza errori
- [ ] `node scripts/audit_ids.mjs` eseguito senza incongruenze ID/titolo
- [ ] (opzionale) `node scripts/stats.mjs` consultato per verificare che i nuovi libri non squilibrino ulteriormente la distribuzione
