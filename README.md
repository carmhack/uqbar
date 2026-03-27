# uqbar

**la mappa delle tue prossime letture**

uqbar è un sistema di raccomandazione libraria content-based: impara dai tuoi gusti e suggerisce libri simili a quelli che ami — senza pubblicità, senza accordi con case editrici, con un algoritmo trasparente e consultabile.

## Funzionalità

- **Onboarding** guidato: libri amati, preferenze di atmosfera, lunghezza, complessità
- **Feed personalizzato** in due modalità:
  - *Comfort* — libri vicini al tuo profilo consolidato
  - *Scoperta* — autori e territori lontani dalle tue abitudini
- **Esplorazione per tag** — genere, atmosfera, stile, nazionalità, periodo storico
- **Profilo persistente** sincronizzato su Supabase (likes, skips, preferenze)
- **Autenticazione** email + password con conferma email e reset password
- **Catalogo pubblico** di 867 libri selezionati, consultabile senza registrazione

## Stack

| Layer | Tecnologia |
|-------|-----------|
| Frontend | Vue 3 + TypeScript + Vite |
| State management | Pinia |
| Routing | Vue Router |
| Backend / Auth | Supabase (Auth + PostgreSQL + RLS) |
| Deploy | Netlify |
| Icone | lucide-vue-next |

## Algoritmo

Il motore è un classificatore content-based con similarità coseno. Ogni libro è rappresentato come un vettore di `TagWeights` su un vocabolario chiuso di attributi (generi, atmosfere, stili, ritmo, lunghezza, complessità, nazionalità, periodo storico). Il profilo utente è un vettore della stessa forma, aggiornato incrementalmente ad ogni like/skip.

Dettagli completi nell'[AlgorithmView](/algorithm) dell'app o in `src/recommendations/ContentBasedEngine.ts`.

## Dataset

867 libri in 20 chunk JSON versionati in `data/books/`. Nessun ISBN, nessuna casa editrice — solo attributi rilevanti per la raccomandazione. Il catalogo è statico e distribuito come asset, senza database.

## Sviluppo locale

```sh
# Installa le dipendenze
npm install

# Copia le variabili d'ambiente
cp .env.example .env.local
# → inserisci VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY

# Avvia il dev server
npm run dev

# Type-check
npm run type-check

# Build di produzione
npm run build

# Test
npm run test:unit
```

## Variabili d'ambiente

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

## Struttura del progetto

```
src/
  views/          # Pagine (Landing, Login, Signup, Discovery, Profile, Onboarding, …)
  components/     # AppHeader, BookCard, BookListItem, AuthCard
  composables/    # useBooks, useRecommendations, useProfile
  recommendations/ # ContentBasedEngine, tagMappings
  stores/         # Pinia store (app.ts)
  router/         # Vue Router + guard sincrono
  types/          # book.ts
  utils/          # labels.ts (vocabolario → etichette italiane)
data/
  books/          # chunk_001.json … chunk_020.json + index.json
```
