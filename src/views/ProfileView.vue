<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import AppHeader from '@/components/AppHeader.vue'
import BookListItem from '@/components/BookListItem.vue'
import BookCard from '@/components/BookCard.vue'
import type { Book } from '@/types/book'
import {
  MODE_LABELS, PACING_LABELS, LENGTH_LABELS, COMPLEXITY_LABELS,
  GENRE_LABELS, MOOD_LABELS, NAT_LABELS, PERIOD_LABELS, STYLE_LABELS,
} from '@/utils/labels'

const router = useRouter()
const store = useAppStore()
const profile = computed(() => store.onboardingProfile)

const MOOD_AXES = [
  { id: 'tone',     labelA: 'Oscuro',  labelB: 'Luminoso' },
  { id: 'energy',   labelA: 'Lento',   labelB: 'Urgente'  },
  { id: 'scope',    labelA: 'Intimo',  labelB: 'Corale'   },
  { id: 'register', labelA: 'Serio',   labelB: 'Ironico'  },
]

const moodAxes = computed(() => profile.value.moodAxes ?? {})
const likedCount   = computed(() => store.likedBooksList.length)
const skippedCount = computed(() => store.skippedEntries.length)
const totalSeen    = computed(() => likedCount.value + skippedCount.value)
const topWeights   = computed(() => store.topTagWeights)

function removeLiked(id: string) {
  store.unlikeBook(id)
}

// ── Modale libro ─────────────────────────────────────────────────────────────
const selectedBook = ref<Book | null>(null)
function openBook(book: Book) { selectedBook.value = book }
function closeBook()          { selectedBook.value = null }

</script>

<template>
  <div class="profile-view">

    <AppHeader variant="profile" back-label="Libri" back-to="/app" />

    <!-- Page title -->
    <div class="page-title-wrap">
      <h1 class="title-serif page-title">Il tuo profilo</h1>
      <p class="page-subtitle" v-if="totalSeen > 0">
        {{ totalSeen }} libri esplorati · {{ likedCount }} ti interessano
      </p>
    </div>

    <div class="profile-content">

      <!-- Preferenze -->
      <section class="profile-section">
        <div class="section-title-row">
          <h2 class="section-title label">Le tue preferenze</h2>
          <button class="edit-prefs-btn" @click="router.push('/app/onboarding?edit=true')">Modifica</button>
        </div>

        <div class="pref-card glass">
          <!-- Mode -->
          <div class="pref-row">
            <span class="pref-key">Modalità preferita</span>
            <span class="chip pref-mode" :class="profile.defaultMode === 'discovery' ? 'chip-discovery' : 'chip-comfort'">
              {{ MODE_LABELS[profile.defaultMode ?? 'comfort'] }}
            </span>
          </div>

          <!-- Reading preferences -->
          <div class="pref-row">
            <span class="pref-key">Ritmo di lettura</span>
            <span class="chip">{{ PACING_LABELS[profile.pacing ?? ''] ?? '-' }}</span>
          </div>
          <div class="pref-row">
            <span class="pref-key">Lunghezza</span>
            <span class="chip">{{ LENGTH_LABELS[profile.length ?? ''] ?? '-' }}</span>
          </div>
          <div class="pref-row">
            <span class="pref-key">Tipo di lettura</span>
            <span class="chip">{{ COMPLEXITY_LABELS[profile.complexity ?? ''] ?? '-' }}</span>
          </div>

          <!-- Divider -->
          <div class="pref-divider" />

          <!-- Mood axes -->
          <div class="pref-axes" v-if="Object.keys(moodAxes).length > 0">
            <p class="pref-key" style="margin-bottom: 12px">Atmosfera</p>
            <div
              v-for="axis in MOOD_AXES"
              :key="axis.id"
              class="axis-row"
            >
              <span class="axis-label-a">{{ axis.labelA }}</span>
              <div class="axis-track">
                <button
                  v-for="n in 5"
                  :key="n"
                  class="axis-dot"
                  :class="{ active: (moodAxes[axis.id] ?? 3) === n, center: n === 3 }"
                  disabled
                />
              </div>
              <span class="axis-label-b">{{ axis.labelB }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Gusti appresi dal sistema -->
      <section class="profile-section" v-if="topWeights">
        <h2 class="section-title label">Cosa ho capito che ti piace</h2>
        <div class="taste-card glass">

          <div class="taste-group" v-if="topWeights.genres.length">
            <span class="taste-group-label">Generi</span>
            <div class="taste-tags">
              <div v-for="item in topWeights.genres" :key="item.key" class="taste-tag">
                <span class="taste-name">{{ GENRE_LABELS[item.key] ?? item.key.replace(/_/g,' ') }}</span>
                <div class="taste-bar-track">
                  <div class="taste-bar-fill" :style="{ width: `${Math.min(100, Math.round(item.weight / 6 * 100))}%` }" />
                </div>
              </div>
            </div>
          </div>

          <div class="taste-divider" v-if="topWeights.genres.length && topWeights.moods.length" />

          <div class="taste-group" v-if="topWeights.moods.length">
            <span class="taste-group-label">Atmosfere</span>
            <div class="taste-tags">
              <div v-for="item in topWeights.moods" :key="item.key" class="taste-tag">
                <span class="taste-name">{{ MOOD_LABELS[item.key] ?? item.key.replace(/_/g,' ') }}</span>
                <div class="taste-bar-track">
                  <div class="taste-bar-fill taste-bar-mood" :style="{ width: `${Math.min(100, Math.round(item.weight / 4 * 100))}%` }" />
                </div>
              </div>
            </div>
          </div>

          <div class="taste-divider" v-if="topWeights.moods.length && topWeights.styles.length" />

          <div class="taste-group" v-if="topWeights.styles.length">
            <span class="taste-group-label">Stile</span>
            <div class="taste-tags">
              <div v-for="item in topWeights.styles" :key="item.key" class="taste-tag">
                <span class="taste-name">{{ STYLE_LABELS[item.key] ?? item.key.replace(/_/g,' ') }}</span>
                <div class="taste-bar-track">
                  <div class="taste-bar-fill taste-bar-style" :style="{ width: `${Math.min(100, Math.round(item.weight / 3 * 100))}%` }" />
                </div>
              </div>
            </div>
          </div>

          <p class="taste-note">Aggiornato ad ogni libro che valuti</p>
        </div>
      </section>

      <!-- Libri amati (dall'onboarding) -->
      <section
        class="profile-section"
        v-if="profile.lovedBooks && profile.lovedBooks.length > 0"
      >
        <h2 class="section-title label">Punti di partenza</h2>
        <div class="book-list">
          <BookListItem
            v-for="book in profile.lovedBooks"
            :key="book.id"
            :book="book"
            :show-year="false"
          />
        </div>
      </section>

      <!-- Libri che ti interessano -->
      <section class="profile-section">
        <h2 class="section-title label">
          Ti interessa
          <span class="count-badge" v-if="likedCount > 0">{{ likedCount }}</span>
        </h2>
        <div class="book-list" v-if="store.likedBooksList.length > 0">
          <BookListItem
            v-for="book in store.likedBooksList"
            :key="book.id"
            :book="book"
            :removable="true"
            @remove="removeLiked"
            @click="openBook(book)"
            style="cursor: pointer"
          />
        </div>
        <div class="empty-list" v-else>
          <p class="empty-title">Nessun libro ancora</p>
          <p class="empty-hint">Usa ♥ Mi interessa mentre esplori i libri.</p>
        </div>
      </section>

    </div>

    <!-- ── Modale libro ─────────────────────────────────────────────────── -->
    <Transition name="modal-pop">
      <div v-if="selectedBook" class="modal-overlay" @click.self="closeBook">
        <BookCard
          variant="profile"
          :book="selectedBook"
          :is-liked="true"
          @close="closeBook"
          @remove="removeLiked(selectedBook.id); closeBook()"
        />
      </div>
    </Transition>

  </div>
</template>

<style scoped>
.profile-view {
  position: relative;
  z-index: 1;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* Page title */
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

/* Content */
.profile-content {
  width: 100%;
  max-width: 520px;
  padding: 12px 20px 60px;
  display: flex;
  flex-direction: column;
  gap: 32px;
}

/* Sections */
.profile-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.section-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
}
.edit-prefs-btn {
  background: none;
  border: none;
  font-family: var(--font-sans);
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 0;
  transition: color var(--transition-fast);
}
.edit-prefs-btn:hover {
  color: var(--accent);
}
.count-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 10px;
  background: var(--accent-glow);
  border: 1px solid rgba(200,169,110,0.3);
  color: var(--accent);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}

/* Preferences card */
.pref-card {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* ── Gusti appresi ──────────────────────────────────────────────────── */
.taste-card {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.taste-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.taste-group-label {
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-faint);
}
.taste-tags {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.taste-tag {
  display: flex;
  align-items: center;
  gap: 10px;
}
.taste-name {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-primary);
  width: 130px;
  flex-shrink: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.taste-bar-track {
  flex: 1;
  height: 4px;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 999px;
  overflow: hidden;
}
.taste-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--comfort), var(--accent));
  transition: width 600ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.taste-bar-mood  { background: linear-gradient(90deg, #8878e0, var(--comfort)); }
.taste-bar-style { background: linear-gradient(90deg, var(--accent), #e09e78); }
.taste-divider {
  height: 1px;
  background: var(--border);
}
.taste-note {
  font-size: 0.72rem;
  color: var(--text-faint);
  text-align: right;
  margin: 0;
  margin-top: -4px;
}
.pref-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.pref-key {
  font-size: 0.88rem;
  color: var(--text-muted);
}
.pref-divider {
  height: 1px;
  background: var(--border);
  margin: 2px 0;
}
.chip-comfort {
  background: var(--comfort-glow);
  border-color: var(--comfort);
  color: var(--comfort);
}
.chip-discovery {
  background: var(--discovery-glow);
  border-color: var(--discovery);
  color: var(--discovery);
}

/* Dataset link */
.dataset-link {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 16px 20px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  cursor: pointer;
  text-align: left;
  transition: background var(--transition-fast), border-color var(--transition-fast);
  color: inherit;
  font-family: inherit;
}
.dataset-link:hover {
  background: var(--bg-surface-hover);
  border-color: rgba(255,255,255,0.18);
}
.dataset-link-icon {
  font-size: 1.25rem;
  color: var(--accent);
  flex-shrink: 0;
}
.dataset-link-text {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dataset-link-title {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-primary);
}
.dataset-link-sub {
  font-size: 0.76rem;
  color: var(--text-faint);
}
.dataset-link-arrow {
  color: var(--text-faint);
  font-size: 1rem;
  flex-shrink: 0;
}

/* Mood axes (read-only) */
.pref-axes {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.axis-row {
  display: grid;
  grid-template-columns: 68px 1fr 68px;
  align-items: center;
  gap: 10px;
}
.axis-label-a {
  font-size: 0.78rem;
  color: var(--text-faint);
  text-align: right;
}
.axis-label-b {
  font-size: 0.78rem;
  color: var(--text-faint);
  text-align: left;
}
.axis-track {
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;
  padding: 4px 0;
}
.axis-track::before {
  content: '';
  position: absolute;
  inset: 50% 8px;
  height: 1px;
  background: var(--border);
  transform: translateY(-50%);
}
.axis-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--bg-surface-active);
  border: 1.5px solid var(--border);
  cursor: default;
  position: relative;
  z-index: 1;
  padding: 0;
  transition: background var(--transition-fast), border-color var(--transition-fast);
}
.axis-dot.center {
  width: 8px;
  height: 8px;
}
.axis-dot.active {
  background: var(--accent);
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-glow);
}

/* Book list with gap between items */
.book-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* Empty state */
.empty-list {
  padding: 24px 20px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  backdrop-filter: blur(12px);
  text-align: center;
}
.empty-title {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 4px;
}
.empty-hint {
  font-size: 0.82rem;
  color: var(--text-muted);
  line-height: 1.5;
}

/* ── Modale libro ────────────────────────────────────────────────────── */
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
  box-shadow: 0 8px 40px rgba(0,0,0,0.5);
}
.modal-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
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
.modal-close:hover { color: var(--text-primary); }
.modal-title-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.modal-title {
  font-size: clamp(1.4rem, 4vw, 1.9rem);
  color: var(--text-primary);
  line-height: 1.1;
  margin: 0;
  flex: 1;
}
.wiki-btn {
  flex-shrink: 0;
  margin-top: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px; height: 28px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: rgba(255,255,255,0.04);
  color: var(--text-muted);
  text-decoration: none;
  transition: color var(--transition-fast), border-color var(--transition-fast), background var(--transition-fast);
}
.wiki-btn:hover { color: var(--text-primary); border-color: rgba(255,255,255,0.3); background: rgba(255,255,255,0.1); }
.wiki-icon { width: 14px; height: 14px; fill: currentColor; }
.modal-author {
  font-size: 0.95rem;
  color: var(--text-muted);
  margin: 0;
}
.modal-year { color: var(--text-faint); }
.card-divider { height: 1px; background: var(--border); }
.tag-row { display: flex; flex-wrap: wrap; gap: 6px; }
.genre-chip {
  display: inline-flex; align-items: center;
  padding: 4px 12px; border-radius: var(--radius-full);
  background: var(--accent-glow); border: 1px solid rgba(200,169,110,0.25);
  color: var(--accent); font-size: 0.75rem;
}
.mood-row { display: flex; flex-wrap: wrap; gap: 0; }
.mood-dot {
  font-size: 0.92rem; color: var(--text-muted); font-style: italic;
}
.mood-dot::before { content: ' · '; color: var(--text-faint); }
.mood-dot:first-child::before { content: ''; }
.indicators { display: flex; gap: 20px; }
.indicator { display: flex; flex-direction: column; gap: 2px; }
.indicator .label { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-faint); }
.indicator-val { font-size: 0.88rem; font-weight: 600; color: var(--text-primary); }
.modal-remove-btn {
  align-self: flex-start;
  background: none;
  border: none;
  font-family: var(--font-sans);
  font-size: 0.78rem;
  font-weight: 600;
  color: rgba(220, 100, 100, 0.7);
  cursor: pointer;
  padding: 0;
  letter-spacing: 0.02em;
  transition: color var(--transition-fast);
}
.modal-remove-btn:hover { color: rgba(240, 130, 130, 1); }

/* Modale transition */
.modal-pop-enter-active {
  transition: opacity 200ms ease, transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.modal-pop-leave-active {
  transition: opacity 160ms ease, transform 160ms ease;
}
.modal-pop-enter-from { opacity: 0; transform: scale(0.88) translateY(32px); }
.modal-pop-leave-to   { opacity: 0; transform: scale(0.95) translateY(8px); }
</style>
