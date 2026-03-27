<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useBooks } from '@/composables/useBooks'
import type { Book } from '@/types/book'
import AppHeader from '@/components/AppHeader.vue'
import BookCard from '@/components/BookCard.vue'
import { rankBooks } from '@/composables/useRecommendations'
import {
  PERIOD_LABELS, NAT_LABELS, GENRE_LABELS, MOOD_LABELS, STYLE_LABELS,
  PACING_LABELS, LENGTH_LABELS, COMPLEXITY_LABELS, labelOrFallback,
} from '@/utils/labels'
import { ThumbsDown, Clock, Heart, Globe } from 'lucide-vue-next'

// ── Hint primo avvio ─────────────────────────────────────────────────────────
const HINT_KEY = 'uqbar_hint_done'
const hintStep = ref(0) // 0 = nascosto, 1 = azioni, 2 = tag

function initHint() {
  if (!localStorage.getItem(HINT_KEY)) {
    hintStep.value = 1
  }
}
function hintNext() {
  if (hintStep.value < 2) {
    hintStep.value++
  } else {
    hintStep.value = 0
    localStorage.setItem(HINT_KEY, '1')
  }
}
function hintDismiss() {
  hintStep.value = 0
  localStorage.setItem(HINT_KEY, '1')
}

type FilterType =
  | 'genre' | 'mood' | 'style'
  | 'author_nationality' | 'historical_period'
  | 'pacing' | 'length' | 'complexity'
  | 'author'

interface ActiveFilter { type: FilterType; value: string }

const FILTER_MAP: Record<FilterType, Record<string, string>> = {
  genre: GENRE_LABELS,
  mood: MOOD_LABELS,
  style: STYLE_LABELS,
  author_nationality: NAT_LABELS,
  historical_period: PERIOD_LABELS,
  pacing: PACING_LABELS,
  length: LENGTH_LABELS,
  complexity: COMPLEXITY_LABELS,
  author: {},
}

const store = useAppStore()
const { ensureLoaded, books } = useBooks()
const route  = useRoute()
const router = useRouter()

const cardVisible = ref(true)

// ── Navigazione via URL ───────────────────────────────────────────────────────
// viewMode e filterStack sono derivati dalla route, non da ref locali.

const viewMode = computed<'recommend' | 'explore'>(() =>
  route.path.startsWith('/app/explore') ? 'explore' : 'recommend'
)

function parseFilterStack(pathMatch: string | string[]): Array<{ type: FilterType; value: string }> {
  const parts = (Array.isArray(pathMatch) ? pathMatch : [pathMatch]).join('/').split('/').filter(Boolean)
  const stack: Array<{ type: FilterType; value: string }> = []
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const type  = parts[i] as FilterType
    const raw   = parts[i + 1]
    if (!type || !raw) continue
    const value = decodeURIComponent(raw)
    stack.push({ type, value })
  }
  return stack
}

const filterStack = computed(() => {
  if (!route.path.startsWith('/app/explore')) return []
  return parseFilterStack(route.params.pathMatch as string | string[])
})

const activeFilter = computed(() => filterStack.value[filterStack.value.length - 1] ?? null)

function buildExplorePath(stack: Array<{ type: FilterType; value: string }>): string {
  return '/app/explore/' + stack.map(f => `${f.type}/${encodeURIComponent(f.value)}`).join('/')
}

const showAllBooks = ref(false)

// Sincronizza la modalità store con il parametro :mode dell'URL
watch(
  () => route.params.mode,
  (mode) => { if (mode === 'comfort' || mode === 'discovery') store.setMode(mode) },
  { immediate: true },
)

// Reset paginazione e modale al cambio di route
watch(
  () => route.fullPath,
  () => {
    visibleCount.value = PAGE_SIZE
    selectedBook.value = null
    showAllBooks.value  = false
  },
)

onMounted(async () => {
  await ensureLoaded()
  store.loadBooks(books.value)
  initHint()
})

// ── Exploration ─────────────────────────────────────────────────────────────
function filterBooks(pool: Book[], type: FilterType, value: string): Book[] {
  switch (type) {
    case 'genre':             return pool.filter(b => b.genres.includes(value))
    case 'mood':              return pool.filter(b => b.mood.includes(value))
    case 'style':             return pool.filter(b => b.style.includes(value))
    case 'author_nationality': return pool.filter(b => b.author_nationality === value)
    case 'historical_period': return pool.filter(b => b.historical_period === value)
    case 'pacing':            return pool.filter(b => b.pacing === value)
    case 'length':            return pool.filter(b => b.length === value)
    case 'complexity':        return pool.filter(b => b.complexity === value)
    case 'author':            return pool.filter(b => b.author === value)
    default:                  return []
  }
}

const explorationBooks = computed<Book[]>(() => {
  if (filterStack.value.length === 0) return []
  // Applica tutti i filtri dello stack in sequenza (AND)
  let pool = store.allBooks
  for (const f of filterStack.value) {
    pool = filterBooks(pool, f.type, f.value)
  }
  return rankBooks(pool, store.tagWeights, store.mode)
})

const activeFilterLabel = computed(() => {
  if (!activeFilter.value) return ''
  const { type, value } = activeFilter.value
  if (type === 'author') return value
  return labelOrFallback(FILTER_MAP[type], value)
})

function labelForFilter(f: { type: FilterType; value: string }): string {
  if (f.type === 'author') return f.value
  return labelOrFallback(FILTER_MAP[f.type], f.value)
}

function explore(type: FilterType, value: string) {
  if (!value) return
  const newStack = [...filterStack.value, { type, value }]
  router.push(buildExplorePath(newStack))
}

function navigateToIndex(i: number) {
  router.push(buildExplorePath(filterStack.value.slice(0, i + 1)))
}

function restartFrom(i: number) {
  const item = filterStack.value[i]
  if (item) router.push(buildExplorePath([item]))
}

function newSuggestion() {
  router.push('/app/' + store.mode)
}

// ── Related tag cloud ────────────────────────────────────────────────────────
interface RelatedTag { type: FilterType; value: string; label: string; count: number }
interface TagGroup { key: string; label: string; tags: RelatedTag[] }

function countTagValues(
  pool: Book[],
  getter: (b: Book) => string[],
  type: FilterType,
  excludeValue?: string,
): RelatedTag[] {
  const map: Record<string, number> = {}
  for (const book of pool) {
    for (const v of getter(book)) {
      if (v === excludeValue) continue
      map[v] = (map[v] ?? 0) + 1
    }
  }
  return Object.entries(map)
    .filter(([, c]) => c >= 2)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 9)
    .map(([value, count]) => ({
      type,
      value,
      label: labelOrFallback(FILTER_MAP[type], value),
      count,
    }))
}

const relatedTagGroups = computed((): TagGroup[] => {
  const pool = explorationBooks.value
  if (pool.length === 0) return []
  const cur = activeFilter.value

  const groups: TagGroup[] = []

  const moodTags = countTagValues(pool, b => b.mood, 'mood', cur?.type === 'mood' ? cur.value : undefined)
  if (moodTags.length) groups.push({ key: 'mood', label: 'Atmosfera', tags: moodTags })

  const genreTags = countTagValues(pool, b => b.genres, 'genre', cur?.type === 'genre' ? cur.value : undefined)
  if (genreTags.length) groups.push({ key: 'genre', label: 'Genere', tags: genreTags })

  const styleTags = countTagValues(pool, b => b.style, 'style', cur?.type === 'style' ? cur.value : undefined)
  if (styleTags.length) groups.push({ key: 'style', label: 'Stile', tags: styleTags })

  const readingTags = [
    ...countTagValues(pool, b => [b.pacing], 'pacing', cur?.type === 'pacing' ? cur.value : undefined),
    ...countTagValues(pool, b => [b.length], 'length', cur?.type === 'length' ? cur.value : undefined),
    ...countTagValues(pool, b => [b.complexity], 'complexity', cur?.type === 'complexity' ? cur.value : undefined),
  ]
  if (readingTags.length) groups.push({ key: 'reading', label: 'Lettura', tags: readingTags })

  const contextTags = [
    ...countTagValues(pool, b => [b.author_nationality], 'author_nationality', cur?.type === 'author_nationality' ? cur.value : undefined),
    ...countTagValues(pool, b => [b.historical_period], 'historical_period', cur?.type === 'historical_period' ? cur.value : undefined),
  ]
  if (contextTags.length) groups.push({ key: 'context', label: 'Contesto', tags: contextTags })

  return groups
})

function tagSizeClass(count: number, total: number): string {
  const r = count / total
  if (r > 0.55) return 'tag-xl'
  if (r > 0.35) return 'tag-lg'
  if (r > 0.18) return 'tag-md'
  return 'tag-sm'
}

function tagRotation(groupKey: string, index: number): number {
  return (seededRandom(groupKey.charCodeAt(0) * 17 + index * 31) - 0.5) * 4
}

// ── Recommendation card actions ──────────────────────────────────────────────
async function like() {
  if (!store.currentBook) return
  const book = store.currentBook
  await animateCard()
  store.likeBook(book)
}

async function skip() {
  if (!store.currentBook) return
  await animateCard()
  store.skipBook(store.currentBook.id)
}

async function save() {
  if (!store.currentBook) return
  const id = store.currentBook.id
  await animateCard()
  store.passBook(id)
}

async function animateCard() {
  cardVisible.value = false
  await new Promise(r => setTimeout(r, 220))
  cardVisible.value = true
}

const PAGE_SIZE = 24
const visibleCount = ref(PAGE_SIZE)
const selectedBook = ref<Book | null>(null)

// (reset avviene nel watch route.fullPath sopra)

const visibleExplorationBooks = computed(() =>
  explorationBooks.value.slice(0, visibleCount.value)
)

function loadMore() {
  visibleCount.value += PAGE_SIZE
}

function openBook(book: Book) {
  selectedBook.value = book
}

function closeBook() {
  selectedBook.value = null
}

// Adapter per BookCard che accetta string ma explore() richiede FilterType
function handleExplore(type: string, value: string) {
  explore(type as FilterType, value)
}

// Pseudo-random deterministico (seed basato sull'indice)
function seededRandom(seed: number): number {
  const x = Math.sin(seed + 1) * 10000
  return x - Math.floor(x)
}

const TILE_W = 140
const TILE_H_EST = 68  // altezza stimata tile incluso padding
const TILE_GAP = 22   // spazio minimo tra tile
const CANVAS_PAD = 14
const CANVAS_W = 556  // larghezza canvas usabile

function scatterCanvasHeight(count: number): number {
  return Math.max(900, count * 54)
}

function computeScatterPositions(count: number): Array<{ left: number; top: number }> {
  const canvasH = scatterCanvasHeight(count)
  const placed: Array<{ l: number; t: number }> = []

  for (let i = 0; i < count; i++) {
    // Fallback nel caso in cui nessuna posizione libera venga trovata
    let best = { l: CANVAS_PAD, t: CANVAS_PAD + i * (TILE_H_EST + TILE_GAP) }
    const maxW = CANVAS_W - TILE_W - CANVAS_PAD * 2
    const maxH = canvasH - TILE_H_EST - CANVAS_PAD

    for (let a = 0; a < 500; a++) {
      const cl = CANVAS_PAD + seededRandom(i * 41 + a * 13) * maxW
      const ct = seededRandom(i * 41 + a * 13 + 7) * maxH

      const noOverlap = placed.every(
        p =>
          cl + TILE_W + TILE_GAP <= p.l ||
          cl >= p.l + TILE_W + TILE_GAP ||
          ct + TILE_H_EST + TILE_GAP <= p.t ||
          ct >= p.t + TILE_H_EST + TILE_GAP,
      )

      if (noOverlap) {
        best = { l: cl, t: ct }
        break
      }
    }
    placed.push(best)
  }

  return placed.map(p => ({ left: p.l, top: p.t }))
}

const scatterPositions = computed(() =>
  computeScatterPositions(visibleExplorationBooks.value.length),
)

function floatDuration(index: number): number {
  return 3.5 + (index % 5) * 0.6
}

function floatDelay(index: number): number {
  return -(index % 7) * 0.55
}

function wikiUrl(title: string, author: string): string {
  const q = encodeURIComponent(`${title} ${author}`)
  return `https://it.wikipedia.org/wiki/Special:Search?search=${q}`
}
</script>

<template>
  <div class="discovery">

    <AppHeader />

    <!-- ── Mode switcher ─────────────────────────────────────────────── -->
    <div v-if="viewMode === 'recommend'" class="mode-switcher">
      <div class="mode-toggle">
        <button
          class="mode-btn"
          :class="{ active: store.mode === 'comfort' }"
          @click="router.push('/app/comfort')"
        >Comfort</button>
        <button
          class="mode-btn"
          :class="{ active: store.mode === 'discovery' }"
          @click="router.push('/app/discovery')"
        >Scoperta</button>
      </div>
      <Transition name="fade" mode="out-in">
        <p :key="store.mode" class="mode-desc">
          <template v-if="store.mode === 'comfort'">
            Cose che probabilmente ti piaceranno già - nessuna sorpresa
          </template>
          <template v-else>
            Libri che non avresti pescato da solo - qualcuno simile a te li ha amati
          </template>
        </p>
      </Transition>
    </div>

    <Transition name="bar-fade">
      <div v-if="viewMode === 'explore'" class="explore-bar">
        <button class="back-btn-exp" @click="newSuggestion">
          <span class="back-arrow">←</span>
          <span>Nuovo suggerimento</span>
        </button>
        <nav class="breadcrumb" aria-label="Percorso esplorazione">
          <template v-for="(f, i) in filterStack" :key="i">
            <span v-if="i > 0" class="breadcrumb-sep" aria-hidden="true">›</span>
            <button
              class="breadcrumb-item"
              :class="{ 'breadcrumb-current': i === filterStack.length - 1 }"
              @click="navigateToIndex(i)"
            >{{ labelForFilter(f) }}</button><button
              v-if="i > 0"
              class="breadcrumb-restart"
              :title="`Riparti da «${labelForFilter(f)}»`"
              :aria-label="`Riparti da «${labelForFilter(f)}»`"
              @click.stop="restartFrom(i)"
            >↺</button>
          </template>
        </nav>
      </div>
    </Transition>

    <!-- ── RECOMMENDATION mode ───────────────────────────────────── -->
    <main v-if="viewMode === 'recommend'" class="card-stage">
      <Transition name="fade" mode="out-in">
        <div
          v-if="store.currentBook && cardVisible"
          :key="store.currentBook.id"
          class="book-card glass"
        >
          <!-- Nationality + period + affinity chip -->
          <div class="card-meta">
            <div
              v-if="store.currentBookScore !== null && Object.keys(store.tagWeights).length > 0"
              class="chip score-chip"
            >
              {{ Math.round(store.currentBookScore * 100) }}% affinità
              <div class="score-tooltip">
                <div class="score-tooltip-inner">
                  <p class="score-tooltip-text">
                    Quanto questo libro si avvicina al tuo profilo, calcolato sui generi, atmosfere e stile che hai valutato finora.
                  </p>
                  <router-link to="/algorithm" class="score-tooltip-link">Come funziona →</router-link>
                </div>
              </div>
            </div>
            <button class="chip chip-btn" @click="explore('author_nationality', store.currentBook.author_nationality)">
              {{ NAT_LABELS[store.currentBook.author_nationality] ?? store.currentBook.author_nationality }}
            </button>
            <button class="chip chip-btn" @click="explore('historical_period', store.currentBook.historical_period)">
              {{ PERIOD_LABELS[store.currentBook.historical_period] ?? store.currentBook.historical_period }}
            </button>
          </div>

          <!-- Title & author -->
          <div class="title-row">
            <h1 class="title-serif book-title">{{ store.currentBook.title }}</h1>
            <a
              :href="wikiUrl(store.currentBook.title, store.currentBook.author)"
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
            <button class="author-btn" @click="explore('author', store.currentBook.author)">
              {{ store.currentBook.author }}
            </button>
            <span class="book-year"> · {{ store.currentBook.year }}</span>
          </p>

          <div class="card-divider" />

          <!-- Genres -->
          <div class="tag-row">
            <button
              v-for="g in store.currentBook.genres.slice(0, 3)"
              :key="g"
              class="chip genre-chip chip-btn"
              @click="explore('genre', g)"
            >{{ GENRE_LABELS[g] ?? g.replace(/_/g, ' ') }}</button>
          </div>

          <!-- Mood -->
          <div class="mood-row">
            <button
              v-for="m in store.currentBook.mood.slice(0, 4)"
              :key="m"
              class="mood-dot mood-btn"
              @click="explore('mood', m)"
            >{{ MOOD_LABELS[m] ?? m }}</button>
          </div>

          <!-- Indicators -->
          <div class="indicators">
            <div class="indicator">
              <span class="label">Ritmo</span>
              <button class="indicator-val indicator-btn" @click="explore('pacing', store.currentBook.pacing)">
                {{ PACING_LABELS[store.currentBook.pacing] ?? store.currentBook.pacing }}
              </button>
            </div>
            <div class="indicator">
              <span class="label">Lunghezza</span>
              <button class="indicator-val indicator-btn" @click="explore('length', store.currentBook.length)">
                {{ LENGTH_LABELS[store.currentBook.length] ?? store.currentBook.length }}
              </button>
            </div>
            <div class="indicator">
              <span class="label">Livello</span>
              <button class="indicator-val indicator-btn" @click="explore('complexity', store.currentBook.complexity)">
                {{ COMPLEXITY_LABELS[store.currentBook.complexity] ?? store.currentBook.complexity }}
              </button>
            </div>
          </div>

          <!-- Actions -->
          <div class="card-actions">
            <button class="action-btn action-skip" @click="skip" title="Non fa per me">
              <ThumbsDown class="action-icon" :size="24" :stroke-width="1.75" />
            </button>
            <button class="action-btn action-pass" @click="save" title="Non ne sono sicuro">
              <Clock class="action-icon" :size="24" :stroke-width="1.75" />
              <span class="action-label-pass">Non ne sono sicuro</span>
            </button>
            <button class="action-btn action-like" @click="like" title="Mi interessa">
              <Heart class="action-icon" :size="24" :stroke-width="1.75" />
            </button>
          </div>
        </div>

        <div v-else-if="!store.currentBook" key="empty" class="empty-state">
          <p class="title-serif" style="font-size:1.5rem">Hai esplorato tutto per ora.</p>
          <p style="color:var(--text-muted);margin-top:8px">Torna presto, ne arrivano di nuovi.</p>
        </div>
      </Transition>

      <!-- Hint step 1: azioni (fuori dalla card) -->
      <Transition name="hint-pop">
        <div v-if="hintStep === 1" class="hint-box">
          <div class="hint-step-badge">1 / 2</div>
          <p class="hint-text"><strong>Tre azioni, tre segnali</strong><br>❤️ <em>Mi interessa</em> — il sistema capisce i tuoi gusti.<br>👎 <em>Non fa per me</em> — evita libri simili in futuro.<br>⏰ <em>Non ne sono sicuro</em> — passa avanti senza influenzare nulla.</p>
          <div class="hint-footer">
            <button class="hint-skip" @click="hintDismiss">Salta</button>
            <button class="hint-next" @click="hintNext">Avanti →</button>
          </div>
        </div>
      </Transition>

      <!-- Hint step 2: tag (fuori dalla card) -->
      <Transition name="hint-pop">
        <div v-if="hintStep === 2" class="hint-box">
          <div class="hint-step-badge">2 / 2</div>
          <p class="hint-text"><strong>I tag sono cliccabili</strong><br>Ogni etichetta colorata — genere, atmosfera, nazionalità — è un filtro. Cliccaci sopra per esplorare tutti i libri con quella caratteristica.</p>
          <div class="hint-footer">
            <button class="hint-skip" @click="hintDismiss">Chiudi</button>
            <button class="hint-next" @click="hintNext">Capito ✓</button>
          </div>
        </div>
      </Transition>
    </main>

    <!-- ── EXPLORATION mode ───────────────────────────────────────── -->
    <main v-else class="explore-stage">

      <div v-if="explorationBooks.length === 0" class="empty-state">
        <p class="title-serif" style="font-size:1.2rem">Nessun libro trovato.</p>
      </div>

      <template v-else>

        <!-- Hero count -->
        <div class="explore-hero">
          <span class="explore-hero-count">{{ explorationBooks.length }}</span>
          <span class="explore-hero-label">libri</span>
        </div>

        <!-- Tag cloud -->
        <Transition name="fade" mode="out-in">
          <div v-if="!showAllBooks" :key="activeFilter?.value" class="tag-cloud-wrap">

            <div
              v-for="group in relatedTagGroups"
              :key="group.key"
              class="tag-group"
              :data-group="group.key"
            >
              <span class="tag-group-label">{{ group.label }}</span>
              <div class="tag-group-tags">
                <button
                  v-for="(tag, i) in group.tags"
                  :key="`${tag.type}:${tag.value}`"
                  class="explore-tag"
                  :class="[tagSizeClass(tag.count, explorationBooks.length), `tag-cat-${group.key}`]"
                  :style="{ transform: `rotate(${tagRotation(group.key, i)}deg)` }"
                  @click="explore(tag.type, tag.value)"
                >
                  {{ tag.label }}<sup class="tag-sup">{{ tag.count }}</sup>
                </button>
              </div>
            </div>

            <!-- Book previews -->
            <div class="previews-section">
              <div class="previews-header">
                <span class="tag-group-label">Alcuni libri</span>
                <button
                  v-if="explorationBooks.length > 6"
                  class="show-all-btn"
                  @click="showAllBooks = true"
                >
                  Tutti i {{ explorationBooks.length }} →
                </button>
              </div>
              <div class="preview-list">
                <div
                  v-for="book in explorationBooks.slice(0, 6)"
                  :key="book.id"
                  class="preview-tile glass"
                  :class="{
                    'tile-liked': store.likedSet.has(book.id),
                  }"
                  @click="openBook(book)"
                >
                  <span class="preview-title">{{ book.title }}</span>
                  <span class="preview-author">{{ book.author }}</span>
                </div>
              </div>
            </div>
          </div>
        </Transition>

        <!-- Scatter canvas (tutti i libri) -->
        <Transition name="fade" mode="out-in">
          <div v-if="showAllBooks" key="scatter">
            <button class="back-to-tags-btn" @click="showAllBooks = false">← Torna ai tag</button>
            <div
              class="scatter-canvas"
              :style="{ height: scatterCanvasHeight(visibleExplorationBooks.length) + 'px' }"
            >
              <div
                v-for="(book, i) in visibleExplorationBooks"
                :key="book.id"
                class="grid-tile"
                :class="{
                  'tile-liked': store.likedSet.has(book.id),
                }"
                :style="{
                  left: (scatterPositions[i]?.left ?? 0) + 'px',
                  top:  (scatterPositions[i]?.top ?? 0) + 'px',
                  animationDuration: `${floatDuration(i)}s`,
                  animationDelay: `${floatDelay(i)}s`,
                }"
                @click="openBook(book)"
              >
                <span class="tile-title">{{ book.title }}</span>
              </div>
            </div>
            <div v-if="visibleCount < explorationBooks.length" class="load-more-wrap">
              <button class="load-more-btn" @click="loadMore">
                Carica altri ({{ explorationBooks.length - visibleCount }} rimasti)
              </button>
            </div>
          </div>
        </Transition>

      </template>

      <!-- Modale libro selezionato -->
      <Transition name="modal-pop">
        <div v-if="selectedBook" class="modal-overlay" @click.self="closeBook">
          <BookCard
            variant="modal"
            :book="selectedBook"
            :is-liked="store.likedSet.has(selectedBook.id)"
            @close="closeBook"
            @like="store.likeBook(selectedBook); closeBook()"
            @explore="handleExplore"
          />
        </div>
      </Transition>

    </main>

  </div>
</template>

<style scoped>
/* ── Title row (titolo + link Wikipedia) ───────────────────────────── */
.title-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.title-row .book-title,
.title-row .ei-title {
  margin: 0;
}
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
.wiki-icon {
  width: 20px;
  height: 20px;
}

/* ── Clickable chip button ──────────────────────────────────────────── */
.chip-btn {
  background: none;
  font: inherit;
  cursor: pointer;
  transition: transform var(--transition-fast), opacity var(--transition-fast);
}
.chip-btn:hover {
  transform: translateY(-1px);
  opacity: 0.8;
}
.chip-btn:active {
  transform: scale(0.95);
}
.chip-sm {
  font-size: 0.72rem;
  padding: 3px 10px;
}

/* ── Clickable author name ──────────────────────────────────────────── */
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

/* ── Clickable mood dot ─────────────────────────────────────────────── */
.mood-btn {
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  cursor: pointer;
  transition: color var(--transition-fast);
}
.mood-btn:hover {
  color: var(--text-primary);
}

/* ── Clickable indicator value ──────────────────────────────────────── */
.indicator-btn {
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--text-primary);
  cursor: pointer;
  text-underline-offset: 3px;
  transition: color var(--transition-fast);
}
.indicator-btn:hover {
  color: var(--accent);
  text-decoration: underline;
  text-decoration-color: var(--accent);
}

/* ── Mode switcher ───────────────────────────────────────────────────── */
.mode-switcher {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 20px 20px 0;
  width: 100%;
  max-width: 520px;
}

.mode-toggle {
  display: flex;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--border);
  border-radius: var(--radius-full);
  padding: 4px;
  gap: 2px;
}

.mode-btn {
  padding: 8px 22px;
  border-radius: var(--radius-full);
  border: none;
  background: transparent;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  cursor: pointer;
  color: var(--text-faint);
  transition:
    background var(--transition-fast),
    color var(--transition-fast),
    box-shadow var(--transition-fast);
}
.mode-btn:hover:not(.active) {
  color: var(--text-muted);
  background: rgba(255, 255, 255, 0.06);
}
.mode-btn.active[class*="active"] {
  /* colore dipende dalla variante - overridden sotto */
}
.mode-btn:first-child.active {
  background: var(--comfort);
  color: #fff;
  box-shadow: 0 0 14px rgba(110, 159, 207, 0.35);
}
.mode-btn:last-child.active {
  background: #8878e0;
  color: #fff;
  box-shadow: 0 0 14px rgba(136, 120, 224, 0.40);
}

.mode-desc {
  font-size: 0.9rem;
  color: rgba(240, 240, 240, 0.65);
  text-align: center;
  line-height: 1.5;
  margin: 0;
  min-height: 1.4em;
}

/* ── Exploration bar ─────────────────────────────────────────────────── */
.explore-bar {
  width: 100%;
  max-width: 620px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 24px 20px 0;
  gap: 10px;
}
.back-btn-exp {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255,255,255,0.04);
  border: 1px solid var(--border);
  border-radius: var(--radius-full);
  color: var(--accent);
  font-family: var(--font-sans);
  font-size: 0.88rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  cursor: pointer;
  padding: 9px 18px;
  white-space: nowrap;
  transition: color var(--transition-fast), background var(--transition-fast), border-color var(--transition-fast), transform var(--transition-bounce);
}
.back-btn-exp:hover {
  background: rgba(255,255,255,0.08);
  border-color: rgba(200,169,110,0.4);
  transform: translateX(-3px);
}
.breadcrumb {
  display: flex;
  align-items: center;
  gap: 0;
  flex-wrap: wrap;
  overflow: visible;
  padding: 4px 0;
}
.breadcrumb-sep {
  color: var(--text-faint);
  font-size: 1rem;
  padding: 0 4px;
  user-select: none;
}
.breadcrumb-item {
  background: none;
  border: none;
  font-family: var(--font-sans);
  font-size: 1.05rem;
  color: var(--text-muted);
  cursor: pointer;
  padding: 2px 2px;
  transition: color var(--transition-fast);
}
.breadcrumb-item:hover {
  color: var(--text-primary);
}
.breadcrumb-current {
  color: var(--text-primary);
  font-weight: 700;
  font-style: italic;
  pointer-events: none;
}
.breadcrumb-restart {
  background: none;
  border: 1px solid var(--border);
  border-radius: 50%;
  color: var(--text-muted);
  font-size: 1.1rem;
  line-height: 1;
  cursor: pointer;
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin: 0 8px;
  vertical-align: middle;
  transition: color var(--transition-fast), border-color var(--transition-fast), background var(--transition-fast), transform var(--transition-bounce);
}
.breadcrumb-restart:hover {
  color: var(--accent);
  border-color: rgba(200,169,110,0.4);
  background: rgba(200,169,110,0.08);
  transform: rotate(-20deg) scale(1.15);
}

/* ── Exploration stage ──────────────────────────────────────────────── */
.explore-stage {
  flex: 1;
  width: 100%;
  max-width: 600px;
  padding: 4px 0 80px;
  display: flex;
  flex-direction: column;
  overflow-x: hidden;
}

/* ── Hero count ─────────────────────────────────────────────────────── */
.explore-hero {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 12px 20px 4px;
}
.explore-hero-count {
  font-family: var(--font-display);
  font-size: 3rem;
  font-weight: 700;
  color: var(--accent);
  line-height: 1;
}
.explore-hero-label {
  font-size: 1.1rem;
  color: var(--text-primary);
  font-weight: 600;
}
.explore-hero-name {
  font-size: 1rem;
  color: var(--text-muted);
  font-style: italic;
  display: none;
}

/* ── Tag cloud ──────────────────────────────────────────────────────── */
.tag-cloud-wrap {
  padding: 8px 20px 0;
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.tag-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.tag-group-label {
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
}
.tag-group-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 8px;
  align-items: center;
}

/* Tag sizes */
.explore-tag {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  border-radius: var(--radius-full);
  border: 1px solid;
  cursor: pointer;
  font-family: var(--font-sans);
  font-weight: 600;
  line-height: 1;
  transition:
    transform 200ms cubic-bezier(0.34, 1.56, 0.64, 1),
    filter var(--transition-fast),
    box-shadow var(--transition-fast);
  will-change: transform;
}
.explore-tag:hover {
  transform: scale(1.12) rotate(0deg) !important;
  filter: brightness(1.3);
  box-shadow: 0 0 16px rgba(200, 169, 110, 0.3);
  z-index: 1;
}
.explore-tag:active {
  transform: scale(0.95) !important;
  transition-duration: 80ms;
}
.tag-sup {
  font-size: 0.6em;
  font-weight: 400;
  opacity: 0.6;
  vertical-align: super;
}

/* Dimensioni */
.tag-xl { font-size: 1.25rem; padding: 8px 18px; }
.tag-lg { font-size: 1rem;    padding: 7px 15px; }
.tag-md { font-size: 0.85rem; padding: 6px 13px; }
.tag-sm { font-size: 0.72rem; padding: 5px 11px; }

/* Colori per categoria */
.tag-cat-mood {
  background: rgba(200, 169, 110, 0.1);
  border-color: rgba(200, 169, 110, 0.4);
  color: var(--accent);
}
.tag-cat-genre {
  background: rgba(120, 160, 220, 0.1);
  border-color: rgba(120, 160, 220, 0.35);
  color: rgb(160, 195, 245);
}
.tag-cat-style {
  background: rgba(180, 120, 220, 0.1);
  border-color: rgba(180, 120, 220, 0.35);
  color: rgb(205, 165, 240);
}
.tag-cat-reading {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.18);
  color: var(--text-primary);
}
.tag-cat-context {
  background: rgba(100, 200, 160, 0.08);
  border-color: rgba(100, 200, 160, 0.3);
  color: rgb(140, 210, 180);
}

/* ── Preview section ────────────────────────────────────────────────── */
.previews-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.previews-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.show-all-btn {
  background: none;
  border: none;
  font-family: var(--font-sans);
  font-size: 1rem;
  font-weight: 700;
  color: var(--accent);
  cursor: pointer;
  padding: 2px 0;
  letter-spacing: 0.04em;
  transition: opacity var(--transition-fast);
}
.show-all-btn:hover { opacity: 0.75; }
.preview-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.preview-tile {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
  transition: background var(--transition-fast), border-color var(--transition-fast), transform var(--transition-bounce);
}
.preview-tile:hover {
  background: rgba(255,255,255,0.09);
  border-color: rgba(255,255,255,0.25);
  transform: translateY(-2px);
}
.preview-title {
  font-size: 1rem;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.3;
}
.preview-author {
  font-size: 0.88rem;
  color: var(--text-muted);
}
.preview-tile.tile-liked { border-color: rgba(200, 169, 110, 0.45); }

/* ── Back to tags button ─────────────────────────────────────────────── */
.back-to-tags-btn {
  background: none;
  border: none;
  font-family: var(--font-sans);
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  padding: 8px 20px 16px;
  display: block;
  transition: color var(--transition-fast);
}
.back-to-tags-btn:hover { color: var(--text-primary); }

/* ── Scatter canvas ─────────────────────────────────────────────────── */
.scatter-canvas {
  position: relative;
  width: 100%;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50%       { transform: translateY(-7px); }
}

.grid-tile {
  position: absolute;
  width: 140px;
  cursor: pointer;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
  background: var(--bg-surface);
  animation: float ease-in-out infinite;
  transition: border-color var(--transition-fast), background var(--transition-fast);
}
.grid-tile:hover {
  border-color: rgba(255,255,255,0.3);
  background: rgba(255,255,255,0.1);
  z-index: 2;
}
.grid-tile:active {
  transform: scale(0.96);
  transition-duration: 60ms;
}
.grid-tile.tile-liked {
  border-color: rgba(200, 169, 110, 0.45);
  background: rgba(200, 169, 110, 0.08);
}
.tile-title {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.3;
}
.tile-author {
  font-size: 0.7rem;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ── Load more ──────────────────────────────────────────────────────── */
.load-more-wrap {
  display: flex;
  justify-content: center;
  padding: 24px 0 8px;
}
.load-more-btn {
  background: none;
  border: 1px solid var(--border);
  border-radius: var(--radius-full);
  color: var(--text-muted);
  font-family: var(--font-sans);
  font-size: 0.82rem;
  font-weight: 600;
  padding: 8px 24px;
  cursor: pointer;
  transition: color var(--transition-fast), border-color var(--transition-fast);
}
.load-more-btn:hover {
  color: var(--text-primary);
  border-color: rgba(255,255,255,0.3);
}

/* ── Modal overlay + card ─────────────────────────────────────────────── */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.65);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  z-index: 100;
}
.modal-card {
  width: 100%;
  max-width: 460px;
  max-height: 90dvh;
  overflow-y: auto;
  padding: 22px 22px 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  box-shadow: var(--shadow-float);
}
.modal-close {
  margin-left: auto;
  background: none;
  border: none;
  color: var(--text-muted);
  font-size: 0.9rem;
  cursor: pointer;
  padding: 2px 6px;
  transition: color var(--transition-fast);
}
.modal-close:hover {
  color: var(--text-primary);
}

/* ── Modal transition ─────────────────────────────────────────────────── */
.modal-pop-enter-active {
  transition: opacity 200ms ease, transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.modal-pop-leave-active {
  transition: opacity 160ms ease, transform 160ms ease;
}
.modal-pop-enter-from {
  opacity: 0;
  transform: scale(0.88) translateY(32px);
}
.modal-pop-leave-to {
  opacity: 0;
  transform: scale(0.95) translateY(8px);
}

.ei-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 2px;
}

/* ── Status badge ───────────────────────────────────────────────────── */
.status-badge {
  font-size: 0.7rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: var(--radius-full);
  margin-left: auto;
}
.status-badge.liked {
  background: rgba(200, 169, 110, 0.15);
  color: var(--accent);
  border: 1px solid rgba(200, 169, 110, 0.4);
}

/* ── Bar transition ─────────────────────────────────────────────────── */
.bar-fade-enter-active,
.bar-fade-leave-active {
  transition: opacity 200ms ease, transform 200ms ease;
}
.bar-fade-enter-from,
.bar-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* ── Discovery layout ───────────────────────────────────────────────── */
.discovery {
  position: relative;
  z-index: 1;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* Card stage */
.card-stage {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px 20px 40px;
  width: 100%;
  max-width: 520px;
  gap: 16px;
}

/* Book card */
.book-card {
  position: relative;
  width: 100%;
  padding: 24px 24px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  box-shadow: var(--shadow-float);
}

.card-meta {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.book-title {
  font-size: clamp(1.6rem, 5vw, 2.2rem);
  color: var(--text-primary);
  line-height: 1.1;
}
.book-author {
  font-size: 0.95rem;
  color: var(--text-muted);
  font-weight: 400;
}
.book-year {
  color: var(--text-muted);
}
.card-divider {
  height: 1px;
  background: var(--border);
}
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
.mood-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
}
.mood-dot {
  font-size: 0.92rem;
  color: var(--text-muted);
  font-style: italic;
}
.mood-dot::before {
  content: ' · ';
  color: var(--text-faint);
}
.mood-dot:first-child::before { content: ''; }

/* Indicators */
.indicators {
  display: flex;
  gap: 20px;
  align-items: flex-start;
  justify-content: flex-start;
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

/* Score chip */
.score-chip {
  position: relative;
  background: rgba(62, 198, 178, 0.1);
  border-color: rgba(62, 198, 178, 0.4);
  color: #3ec6b2;
  cursor: default;
  font-weight: 600;
}
.score-chip:hover {
  background: rgba(62, 198, 178, 0.18);
}

/* Tooltip del chip affinità */
.score-tooltip {
  position: absolute;
  top: 100%;        /* attaccato al chip, nessun gap */
  left: 0;
  width: 280px;
  padding-top: 10px; /* crea lo spazio visivo sopra la box */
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
.score-chip:hover .score-tooltip {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0);
}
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
  letter-spacing: 0.02em;
}
.score-tooltip-link:hover {
  text-decoration: underline;
  text-decoration-color: #3ec6b2;
}
/* Freccia del tooltip */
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

/* Action buttons */
.card-actions {
  display: flex;
  align-items: stretch;
  gap: 10px;
  margin-top: 8px;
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
.action-btn:active {
  transform: scale(0.94) !important;
  transition-duration: 60ms;
}
.action-icon {
  display: block;
  transition: transform var(--transition-bounce);
}
/* Skip - minimal, quasi invisibile fino all’hover */
.action-skip {
  flex: 1 0 0;
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: var(--text-faint);
}
.action-skip:hover {
  background: rgba(220, 70, 70, 0.12);
  border-color: rgba(220, 80, 80, 0.4);
  color: rgba(240, 120, 120, 1);
  transform: translateY(-2px);
}
.action-skip:hover .action-icon  { color: rgba(240, 120, 120, 1); transform: rotate(-6deg); }

/* Pass - 1 unità a riposo, diventa 2 all'hover */
.action-pass {
  flex: 1 0 0;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.15);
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
  background: rgba(255, 255, 255, 0.09);
  border-color: rgba(255, 255, 255, 0.28);
  color: var(--text-primary);
}
.action-pass .action-label-pass {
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
.action-pass:hover .action-label-pass {
  max-width: 140px;
  opacity: 1;
}

/* Like - 2 unità a riposo, cede 1 unità quando pass è in hover */
.action-like {
  flex: 2 0 0;
  background: rgba(200, 169, 110, 0.1);
  border: 1px solid rgba(200, 169, 110, 0.38);
  color: var(--accent);
  transition:
    flex-grow 260ms ease,
    background var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-bounce),
    box-shadow var(--transition-fast);
}
.card-actions:has(.action-pass:hover) .action-like {
  flex-grow: 1;
}
.action-like:hover {
  background: rgba(200, 169, 110, 0.2);
  border-color: var(--accent);
  color: var(--accent);
  box-shadow: 0 4px 18px rgba(200, 169, 110, 0.22);
}
.action-like:hover .action-icon  { transform: none; }
.action-like .action-label { color: var(--accent); opacity: 0.85; }

/* Empty */
.empty-state {
  text-align: center;
  padding: 60px 20px;
}

/* Card hover - nessuna animazione */
.book-card:hover {
  background: var(--bg-surface);
  border-color: var(--border);
  transform: none;
}

/* Card transition */
.fade-enter-active {
  transition:
    opacity 280ms ease,
    transform 400ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.fade-leave-active {
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}
.fade-enter-from {
  opacity: 0;
  transform: scale(0.92) translateY(24px);
}
.fade-leave-to {
  opacity: 0;
  transform: scale(0.97) translateY(-12px);
}

/* ── Hint box primo avvio ─────────────────────────────────────────── */
.hint-box {
  width: 100%;
  background: var(--bg-mid);
  border: 1px solid rgba(200, 169, 110, 0.45);
  border-radius: var(--radius-md);
  padding: 16px 18px 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 4px 24px rgba(0,0,0,0.35);
}
.hint-step-badge {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent);
  opacity: 0.8;
}
.hint-text {
  font-size: 0.88rem;
  color: var(--text-muted);
  line-height: 1.55;
  margin: 0;
}
.hint-text strong {
  color: var(--text-primary);
  display: block;
  margin-bottom: 4px;
}
.hint-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.hint-skip {
  background: none;
  border: none;
  font-family: var(--font-sans);
  font-size: 0.78rem;
  color: var(--text-faint);
  cursor: pointer;
  padding: 0;
  transition: color var(--transition-fast);
}
.hint-skip:hover { color: var(--text-muted); }
.hint-next {
  background: rgba(200, 169, 110, 0.12);
  border: 1px solid rgba(200, 169, 110, 0.4);
  border-radius: var(--radius-full);
  color: var(--accent);
  font-family: var(--font-sans);
  font-size: 0.82rem;
  font-weight: 700;
  padding: 6px 16px;
  cursor: pointer;
  transition: background var(--transition-fast), border-color var(--transition-fast);
}
.hint-next:hover {
  background: rgba(200, 169, 110, 0.22);
  border-color: var(--accent);
}

/* Hint transition */
.hint-pop-enter-active {
  transition: opacity 250ms ease, transform 350ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.hint-pop-leave-active {
  transition: opacity 160ms ease, transform 160ms ease;
}
.hint-pop-enter-from {
  opacity: 0;
  transform: translateY(10px) scale(0.95);
}
.hint-pop-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.97);
}
</style>
