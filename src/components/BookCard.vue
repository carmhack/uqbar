<script setup lang="ts">
import type { Book } from '@/types/book'
import { Globe, ThumbsDown, Clock, Heart, HeartOff } from 'lucide-vue-next'
import {
  GENRE_LABELS, MOOD_LABELS, STYLE_LABELS,
  PACING_LABELS, LENGTH_LABELS, COMPLEXITY_LABELS,
  NAT_LABELS, PERIOD_LABELS,
} from '@/utils/labels'

const props = withDefaults(defineProps<{
  book: Book
  /** 'feed' = card suggerimento con azioni; 'modal' = modale esplorazione; 'profile' = modale profilo */
  variant?: 'feed' | 'modal' | 'profile'
  /** Punteggio affinità [0,1], mostrato solo in modalità feed */
  score?: number | null
  /** Se il profilo è già inizializzato (ha pesi), mostra il badge affinità */
  hasProfile?: boolean
  /** Il libro è già nella lista "mi interessa" */
  isLiked?: boolean
}>(), {
  variant: 'feed',
  score: null,
  hasProfile: false,
  isLiked: false,
})

const emit = defineEmits<{
  like:    []
  skip:    []
  pass:    []
  remove:  []
  close:   []
  explore: [type: string, value: string]
}>()

function wikiUrl(title: string, author: string) {
  return `https://it.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(`${title} ${author}`)}`
}

function onExplore(type: string, value: string) {
  // In variante feed l'esplorazione è attiva; nelle modali chiude prima
  if (props.variant !== 'feed') emit('close')
  emit('explore', type, value)
}
</script>

<template>
  <div class="book-card glass" :class="`book-card--${variant}`">

    <!-- ── Meta chips ──────────────────────────────────────────────── -->
    <div class="card-meta">
      <!-- Affinità (solo feed, dopo onboarding) -->
      <div
        v-if="variant === 'feed' && score !== null && hasProfile"
        class="chip score-chip"
      >
        {{ Math.round(score * 100) }}% affinità
        <div class="score-tooltip">
          <div class="score-tooltip-inner">
            <p class="score-tooltip-text">
              Quanto questo libro si avvicina al tuo profilo, calcolato sui generi, atmosfere e stile che hai valutato finora.
            </p>
            <router-link to="/algorithm" class="score-tooltip-link">Come funziona →</router-link>
          </div>
        </div>
      </div>

      <button class="chip chip-btn" @click="onExplore('author_nationality', book.author_nationality)">
        {{ NAT_LABELS[book.author_nationality] ?? book.author_nationality }}
      </button>
      <button class="chip chip-btn" @click="onExplore('historical_period', book.historical_period)">
        {{ PERIOD_LABELS[book.historical_period] ?? book.historical_period }}
      </button>

      <!-- Badge + chiudi (solo nelle modali) -->
      <div v-if="variant !== 'feed'" class="meta-right">
        <span v-if="isLiked" class="status-badge liked">✓ Ti interessa</span>
        <button class="modal-close" @click="emit('close')" aria-label="Chiudi">✕</button>
      </div>
    </div>

    <!-- ── Titolo + Wikipedia ──────────────────────────────────────── -->
    <div class="title-row">
      <component :is="variant === 'feed' ? 'h1' : 'h2'" class="title-serif book-title">{{ book.title }}</component>
      <a
        :href="wikiUrl(book.title, book.author)"
        target="_blank"
        rel="noopener noreferrer"
        class="wiki-btn"
        title="Cerca su Wikipedia"
        aria-label="Cerca su Wikipedia"
      >
        <Globe class="wiki-icon" :size="20" :stroke-width="1.75" aria-hidden="true" />
      </a>
    </div>
    <p class="book-author">
      <button class="author-btn" @click="onExplore('author', book.author)">{{ book.author }}</button>
      <span class="book-year"> · {{ book.year }}</span>
    </p>

    <div class="card-divider" />

    <!-- ── Tag generi ──────────────────────────────────────────────── -->
    <div class="tag-row">
      <button
        v-for="g in book.genres.slice(0, 3)"
        :key="g"
        class="chip genre-chip chip-btn"
        @click="onExplore('genre', g)"
      >{{ GENRE_LABELS[g] ?? g.replace(/_/g, ' ') }}</button>
    </div>

    <!-- ── Mood ────────────────────────────────────────────────────── -->
    <div class="mood-row">
      <button
        v-for="m in book.mood.slice(0, 4)"
        :key="m"
        class="mood-dot mood-btn"
        @click="onExplore('mood', m)"
      >{{ MOOD_LABELS[m] ?? m }}</button>
    </div>

    <!-- ── Indicatori ──────────────────────────────────────────────── -->
    <div class="indicators">
      <div class="indicator">
        <span class="label">Ritmo</span>
        <button class="indicator-val indicator-btn" @click="onExplore('pacing', book.pacing)">
          {{ PACING_LABELS[book.pacing] ?? book.pacing }}
        </button>
      </div>
      <div class="indicator">
        <span class="label">Lunghezza</span>
        <button class="indicator-val indicator-btn" @click="onExplore('length', book.length)">
          {{ LENGTH_LABELS[book.length] ?? book.length }}
        </button>
      </div>
      <div class="indicator">
        <span class="label">Livello</span>
        <button class="indicator-val indicator-btn" @click="onExplore('complexity', book.complexity)">
          {{ COMPLEXITY_LABELS[book.complexity] ?? book.complexity }}
        </button>
      </div>
    </div>

    <!-- ── Azioni: feed ────────────────────────────────────────────── -->
    <div v-if="variant === 'feed'" class="card-actions">
      <button class="action-btn action-skip" @click="emit('skip')" title="Non fa per me">
        <ThumbsDown class="action-icon" :size="24" :stroke-width="1.75" />
      </button>
      <button class="action-btn action-pass" @click="emit('pass')" title="Non ne sono sicuro">
        <Clock class="action-icon" :size="24" :stroke-width="1.75" />
        <span class="action-label-pass">Non ne sono sicuro</span>
      </button>
      <button class="action-btn action-like" @click="emit('like')" title="Mi interessa">
        <Heart class="action-icon" :size="24" :stroke-width="1.75" />
      </button>
    </div>

    <!-- ── Azioni: modale esplorazione ────────────────────────────── -->
    <div v-else-if="variant === 'modal' && !isLiked" class="card-actions card-actions--single">
      <button class="action-btn action-like action-like--full" @click="emit('like')">
        <Heart class="action-icon" :size="24" :stroke-width="1.75" />
        <span class="action-label">Mi interessa</span>
      </button>
    </div>

    <!-- ── Azioni: modale profilo ──────────────────────────────────── -->
    <div v-else-if="variant === 'profile'" class="card-actions card-actions--single">
      <button class="action-btn action-skip action-skip--full" @click="emit('remove')">
        <HeartOff class="action-icon" :size="24" :stroke-width="1.75" />
        <span class="action-label-skip">Rimuovi dalla lista</span>
      </button>
    </div>

  </div>
</template>

<style scoped>
/* ── Layout base ────────────────────────────────────────────────────── */
.book-card {
  position: relative;
  width: 100%;
  padding: 24px 24px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  box-shadow: var(--shadow-float);
  /* Disabilita il scale del glass globale sul hover — la card non deve rimbalzare */
  transition: background var(--transition-fast), border-color var(--transition-fast);
}
.book-card:hover {
  background: var(--bg-surface-hover);
  border-color: rgba(255,255,255,0.18);
  transform: none;
}

/* Modal/profile: larghezza massima e altezza controllata */
.book-card--modal,
.book-card--profile {
  max-width: 460px;
  max-height: 85dvh;
  overflow-y: auto;
}

/* ── Meta ───────────────────────────────────────────────────────────── */
.card-meta {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  align-items: center;
}
/* Raggruppa badge + close a destra */
.meta-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
}

/* ── Titolo ─────────────────────────────────────────────────────────── */
.title-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.book-title {
  font-size: clamp(1.6rem, 5vw, 2.2rem);
  color: var(--text-primary);
  line-height: 1.1;
  margin: 0;
}
.book-author {
  font-size: 0.95rem;
  color: var(--text-muted);
  font-weight: 400;
  margin: 0;
}
.book-year { color: var(--text-muted); }

/* ── Wikipedia ──────────────────────────────────────────────────────── */
.wiki-btn {
  flex-shrink: 0;
  margin-top: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: rgba(255,255,255,0.04);
  color: var(--text-muted);
  text-decoration: none;
  transition: color var(--transition-fast), border-color var(--transition-fast), background var(--transition-fast);
}
.wiki-btn:hover {
  color: var(--text-primary);
  border-color: rgba(255,255,255,0.3);
  background: rgba(255,255,255,0.1);
}
.wiki-icon { width: 20px; height: 20px; }

/* ── Autore ─────────────────────────────────────────────────────────── */
.author-btn {
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  color: var(--text-primary);
  font-weight: 600;
  cursor: pointer;
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 3px;
  transition: color var(--transition-fast), text-decoration-color var(--transition-fast);
}
.author-btn:hover {
  color: var(--accent);
  text-decoration-color: var(--accent);
}

.card-divider {
  height: 1px;
  background: var(--border);
}

/* ── Tag ────────────────────────────────────────────────────────────── */
.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.genre-chip {
  background: var(--accent-glow);
  border-color: rgba(200,169,110,0.25);
  color: var(--accent);
}

/* ── Mood ───────────────────────────────────────────────────────────── */
.mood-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
}
.mood-dot {
  font-size: 0.92rem;
  color: var(--text-muted);
  font-style: italic;
  background: none;
  border: none;
  padding: 0;
  font-family: inherit;
  cursor: pointer;
  transition: color var(--transition-fast);
}
.mood-dot:hover { color: var(--text-primary); }
.mood-dot::before { content: ' · '; color: var(--text-faint); }
.mood-dot:first-child::before { content: ''; }

/* ── Indicatori ─────────────────────────────────────────────────────── */
.indicators {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}
.indicator {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
}
.indicator-val {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--text-primary);
}
.indicator-btn {
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  cursor: pointer;
  text-underline-offset: 3px;
  transition: color var(--transition-fast);
}
.indicator-btn:hover {
  color: var(--accent);
  text-decoration: underline;
  text-decoration-color: var(--accent);
}

/* ── Chip affinità ──────────────────────────────────────────────────── */
.score-chip {
  position: relative;
  background: rgba(62, 198, 178, 0.1);
  border-color: rgba(62, 198, 178, 0.4);
  color: #3ec6b2;
  cursor: default;
  font-weight: 600;
}
.score-chip:hover { background: rgba(62, 198, 178, 0.18); }
.score-tooltip {
  position: absolute;
  top: 100%;
  left: 0;
  width: 280px;
  padding-top: 10px;
  z-index: 10;
  opacity: 0;
  pointer-events: none;
  transform: translateY(-4px);
  transition: opacity 160ms ease, transform 160ms ease;
}
.score-tooltip-inner {
  position: relative;
  background: rgba(18, 18, 28, 0.97);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 12px 14px;
  box-shadow: var(--shadow-float);
  backdrop-filter: blur(12px);
}
.score-chip:hover .score-tooltip { opacity: 1; pointer-events: auto; transform: translateY(0); }
.score-tooltip-text {
  font-size: 0.78rem;
  color: rgba(240, 240, 240, 0.75);
  line-height: 1.55;
  margin: 0 0 10px;
}
.score-tooltip-link {
  font-size: 0.78rem;
  font-weight: 700;
  color: #3ec6b2;
  text-decoration: none;
}
.score-tooltip-link:hover { text-decoration: underline; }
.score-tooltip-inner::before {
  content: '';
  position: absolute;
  top: -5px;
  left: 14px;
  width: 8px;
  height: 8px;
  background: rgba(18, 18, 28, 0.97);
  border-left: 1px solid var(--border);
  border-top: 1px solid var(--border);
  transform: rotate(45deg);
}

/* ── Badge stato ────────────────────────────────────────────────────── */
.status-badge {
  font-size: 0.7rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: var(--radius-full);
  white-space: nowrap;
}
.status-badge.liked {
  background: rgba(200, 169, 110, 0.15);
  color: var(--accent);
  border: 1px solid rgba(200, 169, 110, 0.4);
}

/* ── Chip btn ───────────────────────────────────────────────────────── */
.chip-btn {
  background: none;
  font: inherit;
  cursor: pointer;
  transition: transform var(--transition-fast), opacity var(--transition-fast);
}
.chip-btn:hover { transform: translateY(-1px); opacity: 0.8; }

/* ── Close ──────────────────────────────────────────────────────────── */
.modal-close {
  background: none;
  border: none;
  color: var(--text-muted);
  font-size: 0.9rem;
  cursor: pointer;
  padding: 2px 6px;
  transition: color var(--transition-fast);
}
.modal-close:hover { color: var(--text-primary); }

/* ── Azioni ─────────────────────────────────────────────────────────── */
.card-actions {
  display: flex;
  align-items: stretch;
  gap: 10px;
  margin-top: 8px;
}
.card-actions--single {
  display: flex;
}
.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 58px;
  padding: 0 12px;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-bounce),
    box-shadow var(--transition-fast);
}
.action-btn:active { transform: scale(0.94) !important; transition-duration: 60ms; }
.action-icon { display: block; transition: transform var(--transition-bounce); }

.action-skip {
  flex: 1 0 0;
  background: transparent;
  border: 1px solid rgba(255,255,255,0.1);
  color: var(--text-faint);
}
.action-skip:hover {
  background: rgba(220,70,70,0.12);
  border-color: rgba(220,80,80,0.4);
  color: rgba(240,120,120,1);
  transform: translateY(-2px);
}
.action-skip:hover .action-icon { color: rgba(240,120,120,1); transform: rotate(-6deg); }

.action-pass {
  flex: 1 0 0;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.15);
  color: var(--text-muted);
  flex-direction: row;
  gap: 0;
  overflow: hidden;
  transition:
    flex-grow 260ms ease,
    gap 260ms ease,
    background var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-bounce),
    box-shadow var(--transition-fast);
}
.action-pass:hover {
  flex-grow: 2;
  gap: 8px;
  background: rgba(255,255,255,0.09);
  border-color: rgba(255,255,255,0.28);
  color: var(--text-primary);
}
.action-label-pass {
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.01em;
  white-space: nowrap;
  color: var(--text-primary);
  max-width: 0;
  overflow: hidden;
  opacity: 0;
  transition: max-width 260ms ease, opacity 180ms ease 100ms;
}
.action-pass:hover .action-label-pass { max-width: 140px; opacity: 1; }

.action-like {
  flex: 2 0 0;
  background: rgba(200,169,110,0.1);
  border: 1px solid rgba(200,169,110,0.38);
  color: var(--accent);
  transition:
    flex-grow 260ms ease,
    background var(--transition-fast),
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}
.card-actions:has(.action-pass:hover) .action-like { flex-grow: 1; }
.action-like:hover {
  background: rgba(200,169,110,0.2);
  border-color: var(--accent);
  box-shadow: 0 4px 18px rgba(200,169,110,0.22);
}

/* Like a larghezza piena (variante modal) */
.action-like--full {
  flex: 1;
  gap: 8px;
}
.action-like .action-label {
  font-size: 0.9rem;
  font-weight: 700;
  letter-spacing: 0.01em;
  color: var(--accent);
  opacity: 0.85;
}

/* Skip a larghezza piena (variante profile — Rimuovi) */
.action-skip--full {
  flex: 1;
  gap: 8px;
  background: rgba(220, 70, 70, 0.08);
  border-color: rgba(220, 80, 80, 0.28);
  color: rgba(240, 120, 120, 0.85);
}
.action-skip--full:hover {
  background: rgba(220, 70, 70, 0.15);
  border-color: rgba(220, 80, 80, 0.45);
  color: rgba(240, 120, 120, 1);
  transform: translateY(-2px);
}
/* Per la versione full non ruotiamo l'icona */
.action-skip--full:hover .action-icon { transform: none; }
.action-label-skip {
  font-size: 0.9rem;
  font-weight: 700;
  letter-spacing: 0.01em;
}
</style>
