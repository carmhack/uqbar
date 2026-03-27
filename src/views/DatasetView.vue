<script setup lang="ts">
import { computed, onMounted } from 'vue'
import AppHeader from '@/components/AppHeader.vue'
import { useBooks } from '@/composables/useBooks'
import type { Book } from '@/types/book'
import {
  PERIOD_LABELS, NAT_LABELS, GENRE_LABELS, MOOD_LABELS, STYLE_LABELS,
  CONTINENT_LABELS, NAT_TO_CONTINENT, labelOrFallback,
} from '@/utils/labels'

const { books, loading, ensureLoaded } = useBooks()
onMounted(() => ensureLoaded())

// ── Distribuzione per periodo ────────────────────────────────────────────────
const PERIOD_ORDER = [
  'ancient', 'medieval', 'renaissance', 'early_modern', '19th_century',
  'early_20th_century', 'mid_20th_century', 'late_20th_century', 'contemporary',
]

const periodDist = computed(() => {
  if (!books.value.length) return []
  const counts: Record<string, number> = {}
  for (const b of books.value) counts[b.historical_period] = (counts[b.historical_period] ?? 0) + 1
  const max = Math.max(...Object.values(counts))
  const total = books.value.length
  return PERIOD_ORDER
    .filter((p) => p in counts)
    .map((p) => ({
      key: p,
      label: PERIOD_LABELS[p] ?? p,
      count: counts[p]!,
      pct: Math.round((counts[p]! / total) * 100),
      barWidth: Math.round((counts[p]! / max) * 100),
    }))
})

// ── Distribuzione per area geografica ───────────────────────────────────────
const CONTINENT_ORDER = ['europe', 'americas', 'asia', 'africa']

const continentGroups = computed(() => {
  if (!books.value.length) return []
  const natCounts: Record<string, number> = {}
  for (const b of books.value) natCounts[b.author_nationality] = (natCounts[b.author_nationality] ?? 0) + 1
  const total = books.value.length
  const maxNat = Math.max(...Object.values(natCounts))

  const groups: Record<string, Array<{ nat: string; label: string; count: number; pct: number; barWidth: number }>> = {}
  for (const [nat, count] of Object.entries(natCounts)) {
    const cont = NAT_TO_CONTINENT[nat] ?? 'other'
    if (!groups[cont]) groups[cont] = []
    groups[cont]!.push({
      nat,
      label: NAT_LABELS[nat] ?? labelOrFallback({}, nat),
      count,
      pct: Math.round((count / total) * 100),
      barWidth: Math.round((count / maxNat) * 100),
    })
  }
  for (const g of Object.values(groups)) g.sort((a, b) => b.count - a.count)

  return CONTINENT_ORDER
    .filter((c) => groups[c])
    .map((c) => ({ key: c, label: CONTINENT_LABELS[c] ?? c, entries: groups[c]! }))
})

// ── Vocabolario usato nel dataset ────────────────────────────────────────────
function topValues(field: keyof Pick<Book, 'genres' | 'themes' | 'mood' | 'style'>) {
  const counts: Record<string, number> = {}
  for (const b of books.value) (b[field] as string[]).forEach((v) => { counts[v] = (counts[v] ?? 0) + 1 })
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([key, count]) => ({ key, count }))
}

const usedGenres  = computed(() => topValues('genres'))
const usedThemes  = computed(() => topValues('themes'))
const usedMoods   = computed(() => topValues('mood'))
const usedStyles  = computed(() => topValues('style'))

// ── Conteggi riepilogo ───────────────────────────────────────────────────────
const totalBooks     = computed(() => books.value.length)
const totalNat       = computed(() => new Set(books.value.map((b) => b.author_nationality)).size)
const totalPeriods   = computed(() => new Set(books.value.map((b) => b.historical_period)).size)
</script>

<template>
  <div class="dataset-view">
    <AppHeader variant="profile" back-label="Libri" back-to="/app" />

    <div class="page-title-wrap">
      <h1 class="title-serif page-title">Il catalogo</h1>
      <p class="page-subtitle">Composizione e vocabolario del dataset</p>
    </div>

    <div v-if="loading" class="loading-wrap">
      <p class="loading-text">Caricamento…</p>
    </div>

    <div v-else class="dataset-content">

      <!-- ── Numeri chiave ─────────────────────────────────────────────────── -->
      <div class="stats-row">
        <div class="stat-card glass">
          <span class="stat-number">{{ totalBooks }}</span>
          <span class="stat-label label">Libri</span>
        </div>
        <div class="stat-card glass">
          <span class="stat-number">{{ totalNat }}</span>
          <span class="stat-label label">Nazionalità</span>
        </div>
        <div class="stat-card glass">
          <span class="stat-number">{{ totalPeriods }}</span>
          <span class="stat-label label">Periodi</span>
        </div>
      </div>

      <!-- ── Distribuzione per periodo ──────────────────────────────────────── -->
      <section class="dataset-section">
        <h2 class="section-title label">Per periodo storico</h2>
        <div class="glass dist-card">
          <div v-for="entry in periodDist" :key="entry.key" class="dist-row">
            <span class="dist-label">{{ entry.label }}</span>
            <div class="dist-bar-wrap">
              <div class="dist-bar accent" :style="{ width: entry.barWidth + '%' }" />
            </div>
            <span class="dist-count">
              {{ entry.count }}<span class="dist-pct"> · {{ entry.pct }}%</span>
            </span>
          </div>
        </div>
      </section>

      <!-- ── Distribuzione per area geografica ────────────────────────────── -->
      <section class="dataset-section">
        <h2 class="section-title label">Per area geografica</h2>
        <div v-for="group in continentGroups" :key="group.key" class="continent-block">
          <h3 class="continent-title">{{ group.label }}</h3>
          <div class="glass dist-card">
            <div v-for="entry in group.entries" :key="entry.nat" class="dist-row">
              <span class="dist-label">{{ entry.label }}</span>
              <div class="dist-bar-wrap">
                <div class="dist-bar muted" :style="{ width: entry.barWidth + '%' }" />
              </div>
              <span class="dist-count">
                {{ entry.count }}<span class="dist-pct"> · {{ entry.pct }}%</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      <!-- ── Vocabolario ────────────────────────────────────────────────────── -->
      <section class="dataset-section">
        <h2 class="section-title label">Vocabolario</h2>

        <div class="vocab-block glass">

          <div class="vocab-group">
            <h3 class="vocab-title label">
              Generi <span class="vocab-count">{{ usedGenres.length }}</span>
            </h3>
            <div class="chip-wrap">
              <span v-for="g in usedGenres" :key="g.key" class="chip">
                {{ GENRE_LABELS[g.key] ?? labelOrFallback({}, g.key) }}
              </span>
            </div>
          </div>

          <div class="vocab-divider" />

          <div class="vocab-group">
            <h3 class="vocab-title label">
              Temi <span class="vocab-count">{{ usedThemes.length }}</span>
            </h3>
            <div class="chip-wrap">
              <span v-for="t in usedThemes" :key="t.key" class="chip chip-xs">
                {{ labelOrFallback({}, t.key) }}
              </span>
            </div>
          </div>

          <div class="vocab-divider" />

          <div class="vocab-group">
            <h3 class="vocab-title label">
              Atmosfere <span class="vocab-count">{{ usedMoods.length }}</span>
            </h3>
            <div class="chip-wrap">
              <span v-for="m in usedMoods" :key="m.key" class="chip">
                {{ MOOD_LABELS[m.key] ?? labelOrFallback({}, m.key) }}
              </span>
            </div>
          </div>

          <div class="vocab-divider" />

          <div class="vocab-group">
            <h3 class="vocab-title label">
              Stile <span class="vocab-count">{{ usedStyles.length }}</span>
            </h3>
            <div class="chip-wrap">
              <span v-for="s in usedStyles" :key="s.key" class="chip">
                {{ STYLE_LABELS[s.key] ?? labelOrFallback({}, s.key) }}
              </span>
            </div>
          </div>

        </div>
      </section>

    </div>
  </div>
</template>

<style scoped>
.dataset-view {
  position: relative;
  z-index: 1;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* ── Page title ──────────────────────────────────────────────────────────── */
.page-title-wrap {
  width: 100%;
  max-width: 520px;
  padding: 28px 20px 4px;
}
.page-title {
  font-size: clamp(1.8rem, 6vw, 2.4rem);
  color: var(--text-primary);
}
.page-subtitle {
  margin-top: 8px;
  font-size: 0.82rem;
  color: var(--text-faint);
}

/* ── Loading ─────────────────────────────────────────────────────────────── */
.loading-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.loading-text {
  color: var(--text-faint);
  font-size: 0.9rem;
}

/* ── Content ─────────────────────────────────────────────────────────────── */
.dataset-content {
  width: 100%;
  max-width: 520px;
  padding: 20px 20px 72px;
  display: flex;
  flex-direction: column;
  gap: 36px;
}

/* ── Stats row ───────────────────────────────────────────────────────────── */
.stats-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
.stat-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 20px 12px 16px;
  text-align: center;
}
.stat-number {
  font-family: var(--font-display);
  font-size: 2rem;
  font-weight: 800;
  letter-spacing: -0.04em;
  color: var(--accent-bright);
  line-height: 1;
}
.stat-label {
  font-size: 0.68rem;
  color: var(--text-faint);
}

/* ── Sections ────────────────────────────────────────────────────────────── */
.dataset-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.section-title {
  color: var(--text-muted);
}

/* ── Distribution bars ───────────────────────────────────────────────────── */
.dist-card {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.dist-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.dist-label {
  min-width: 120px;
  font-size: 0.82rem;
  color: var(--text-primary);
  flex-shrink: 0;
}
.dist-bar-wrap {
  flex: 1;
  height: 5px;
  background: var(--border);
  border-radius: 3px;
  overflow: hidden;
}
.dist-bar {
  height: 100%;
  border-radius: 3px;
  transition: width 0.6s ease-out;
}
.dist-bar.accent { background: var(--accent); }
.dist-bar.muted  { background: rgba(200, 169, 110, 0.45); }

.dist-count {
  min-width: 64px;
  text-align: right;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-primary);
  flex-shrink: 0;
}
.dist-pct {
  color: var(--text-faint);
  font-weight: 400;
}

/* ── Continent grouping ──────────────────────────────────────────────────── */
.continent-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.continent-title {
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-faint);
  padding-left: 4px;
}

/* ── Vocabulary ──────────────────────────────────────────────────────────── */
.vocab-block {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.vocab-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.vocab-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.72rem;
}
.vocab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 18px;
  padding: 0 6px;
  border-radius: 9px;
  background: var(--accent-glow);
  border: 1px solid rgba(200, 169, 110, 0.25);
  color: var(--accent);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.vocab-divider {
  height: 1px;
  background: var(--border);
}

/* ── Chip wrap ───────────────────────────────────────────────────────────── */
.chip-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.chip-xs {
  font-size: 0.68rem;
  padding: 3px 9px;
}
</style>
