<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useBooks } from '@/composables/useBooks'
import type { Book, OnboardingProfile } from '@/types/book'

const router = useRouter()
const route  = useRoute()
const store  = useAppStore()
const { ensureLoaded, search, randomBooks } = useBooks()

const isEditMode = computed(() => route.query.edit === 'true')

const step = ref(0) // 0 = welcome
const TOTAL_STEPS = 5

// ── Step 1: libri amati ──────────────────────────────────
const bookQuery  = ref('')
const results    = ref<Book[]>([])
const lovedBooks = ref<Book[]>([])
const searchOpen = ref(false)
let searchTimer: ReturnType<typeof setTimeout>

function onBookInput() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    results.value = search(bookQuery.value)
  }, 180)
}

function onSearchFocus() {
  searchOpen.value = true
}

function onSearchBlur() {
  // delay per permettere il click sul risultato prima della chiusura
  setTimeout(() => { searchOpen.value = false }, 150)
}

function selectBook(b: Book) {
  if (lovedBooks.value.find(x => x.id === b.id)) return
  if (lovedBooks.value.length >= 3) lovedBooks.value.shift()
  lovedBooks.value.push(b)
  bookQuery.value = ''
  results.value = []
}

function removeBook(id: string) {
  lovedBooks.value = lovedBooks.value.filter(b => b.id !== id)
}

// ── Step 2: assi atmosfera ────────────────────────────────
const MOOD_AXES = [
  {
    id: 'tone',
    labelA: 'Cupo',
    labelB: 'Luminoso',
    descA: 'Temi difficili, tensione, personaggi che non escono indenni',
    descB: 'Calore, speranza - anche tra le difficoltà c\'è luce',
  },
  {
    id: 'energy',
    labelA: 'Contemplativo',
    labelB: 'Adrenalinico',
    descA: 'Ritmo lento, atmosfera densa - si legge per stare dentro la scena',
    descB: 'Non riesci a smettere - un capitolo ancora, poi un altro ancora',
  },
  {
    id: 'scope',
    labelA: 'Intimo',
    labelB: 'Corale',
    descA: 'Una vita, pochi rapporti - tutto il resto è fuori campo',
    descB: 'Più voci, più destini - il quadro è più grande di ogni personaggio',
  },
  {
    id: 'register',
    labelA: 'Serio',
    labelB: 'Ironico',
    descA: 'L\'autore ci crede fino in fondo - nessun ammicco, nessuna rete',
    descB: 'C\'è sempre un secondo strato - si ride anche di cose che fanno male',
  },
]
const moodAxes = ref<Record<string, number>>(
  Object.fromEntries(MOOD_AXES.map(a => [a.id, 3]))
)

// ── Step 3: pacing + length ─────────────────────────────
const PACING_OPTIONS = [
  { value: 'slow',     label: 'Lenta',      desc: 'Il piacere è nella frase, non nell\'arrivo - non si ha fretta di girare pagina' },
  { value: 'moderate', label: 'Bilanciata', desc: 'La storia tira avanti, ma c\'è spazio per respirare - non trascina, non indugia' },
  { value: 'fast',     label: 'Rapida',     desc: 'Apri per un capitolo, chiudi tre ore dopo' },
]
const LENGTH_OPTIONS = [
  { value: 'short',  label: 'Corto',   desc: 'Fino a 200 pagine - tutto ci finisce per un motivo, niente è di troppo' },
  { value: 'medium', label: 'Medio',   desc: '200–400 pagine - abbastanza per costruire, abbastanza per concludere' },
  { value: 'long',   label: 'Lungo',   desc: 'Oltre 400 pagine - un mondo a sé, ci si entra e si perde il filo del tempo' },
]
const selectedPacing = ref('')
const selectedLength = ref('')

// ── Step 4: complexity ──────────────────────────────────
const COMPLEXITY_OPTIONS = [
  { value: 'accessible',  label: 'Scorrevole', desc: 'La storia porta avanti - non serve fermarsi a decifrare niente' },
  { value: 'moderate',    label: 'Denso',      desc: 'Chiede attenzione, ma ripaga - qualcosa resta dopo l\'ultima pagina' },
  { value: 'challenging', label: 'Esigente',   desc: 'Richiede di stare presenti - riletto, ci si trova qualcosa di nuovo' },
]
const selectedComplexity = ref('')

// ── Step 5: modalità ────────────────────────────────────
const selectedMode = ref<'comfort' | 'discovery' | ''>('')

// ── Navigazione ─────────────────────────────────────────
const canProceed = computed(() => {
  if (step.value === 0) return true
  if (step.value === 1) return lovedBooks.value.length > 0
  if (step.value === 2) return true  // assi: neutralità (3) è una risposta valida
  if (step.value === 3) return !!selectedPacing.value && !!selectedLength.value
  if (step.value === 4) return !!selectedComplexity.value
  if (step.value === 5) return !!selectedMode.value
  return false
})

function next() {
  if (step.value === 0) {
    step.value = 1
    return
  }
  if (step.value < TOTAL_STEPS) {
    step.value++
  } else {
    finish()
  }
}

function finish() {
  const profile: OnboardingProfile = {
    lovedBooks: lovedBooks.value,
    moodAxes: moodAxes.value,
    pacing: selectedPacing.value,
    length: selectedLength.value,
    complexity: selectedComplexity.value,
    defaultMode: (selectedMode.value as 'comfort' | 'discovery') || 'comfort',
  }
  store.completeOnboarding(profile)
  store.setMode(profile.defaultMode)
  router.push(isEditMode.value ? '/app/profile' : `/app/${profile.defaultMode}`)
}

function skip() {
  store.completeOnboarding({
    lovedBooks: [],
    moodAxes: { tone: 3, energy: 3, scope: 3, register: 3 },
    pacing: 'moderate',
    length: 'medium',
    complexity: 'moderate',
    defaultMode: 'comfort',
  })
  router.push('/app/comfort')
}

function skipStep() {
  if (step.value < TOTAL_STEPS) {
    step.value++
  } else {
    finish()
  }
}

function prev() {
  if (step.value > 0) step.value--
}

onMounted(async () => {
  await ensureLoaded()
  // Edit mode: pre-popola i campi con il profilo esistente, inizia dal passo 1
  if (isEditMode.value && store.onboardingProfile) {
    const p = store.onboardingProfile
    if (p.lovedBooks) lovedBooks.value = [...p.lovedBooks]
    if (p.moodAxes) Object.assign(moodAxes.value, p.moodAxes)
    if (p.pacing) selectedPacing.value = p.pacing
    if (p.length) selectedLength.value = p.length
    if (p.complexity) selectedComplexity.value = p.complexity
    if (p.defaultMode) selectedMode.value = p.defaultMode
    step.value = 1
  }
})
</script>

<template>
  <div class="onboarding">
    <div class="onboarding-panel">

      <!-- Progress bar -->
      <div v-if="step > 0" class="progress-wrap">
        <div class="progress-bar">
          <div
            class="progress-fill"
            :style="{ width: `${(step / TOTAL_STEPS) * 100}%` }"
          />
        </div>
        <span class="label">{{ step }} / {{ TOTAL_STEPS }}</span>
      </div>

    <Transition name="slide-right" mode="out-in">

      <!-- ── Step 0: Welcome ────────────────────────────── -->
      <div v-if="step === 0" key="welcome" class="step welcome-step">
        <img src="/logo_uqbar.png" alt="uqbar" class="logo-mark" />
        <h1 class="title-serif welcome-title">
          Trova il prossimo libro che fa per te
        </h1>
        <p class="welcome-sub">
          Cinque domande sui tuoi gusti di lettura.<br>
          Ti suggeriamo libri in linea con quello che ami.
        </p>
      </div>

      <!-- ── Step 1: Libri amati ────────────────────────── -->
      <div v-else-if="step === 1" key="s1" class="step">
        <p class="step-eyebrow label">Passo 1 di 5</p>
        <h2 class="title-serif step-title">
          Tre libri che hai amato
        </h2>
        <p class="step-desc">Anche uno solo va bene. Cercali per titolo o autore.</p>

        <div class="search-wrap">
          <input
            v-model="bookQuery"
            class="search-input"
            type="text"
            placeholder="es. Il nome della rosa, Calvino…"
            autocomplete="off"
            spellcheck="false"
            @input="onBookInput"
            @focus="onSearchFocus"
            @blur="onSearchBlur"
          />
          <Transition name="fade">
            <ul v-if="results.length && searchOpen" class="search-results glass">
              <li
                v-for="b in results"
                :key="b.id"
                class="result-item"
                @click="selectBook(b)"
              >
                <span class="result-title">{{ b.title }}</span>
                <span class="result-author text-muted">{{ b.author }}</span>
              </li>
            </ul>
          </Transition>
        </div>

        <div class="loved-books">
          <TransitionGroup name="slide-up">
            <div
              v-for="b in lovedBooks"
              :key="b.id"
              class="loved-book glass"
            >
              <div>
                <div class="loved-title">{{ b.title }}</div>
                <div class="loved-author">{{ b.author }}</div>
              </div>
              <button class="btn-remove" @click="removeBook(b.id)" aria-label="Rimuovi">✕</button>
            </div>
          </TransitionGroup>
        </div>
      </div>

      <!-- ── Step 2: Assi atmosfera ──────────────────────── -->
      <div v-else-if="step === 2" key="s2" class="step">
        <p class="step-eyebrow label">Passo 2 di 5</p>
        <h2 class="title-serif step-title">Che atmosfera cerchi?</h2>
        <p class="step-desc">Posiziona ogni cursore. Lascialo al centro se ti è indifferente.</p>

        <div class="axis-list">
          <div v-for="ax in MOOD_AXES" :key="ax.id" class="axis-row">
            <div class="axis-labels">
              <span class="axis-label-a">{{ ax.labelA }}</span>
              <span class="axis-label-b">{{ ax.labelB }}</span>
            </div>
            <div class="axis-dots">
              <button
                v-for="n in 5"
                :key="n"
                class="axis-dot"
                :class="{ active: moodAxes[ax.id] === n, center: n === 3 }"
                :aria-label="`${ax.labelA} / ${ax.labelB}: ${n}`"
                @click="moodAxes[ax.id] = n"
              />
            </div>
            <div class="axis-descs">
              <span class="axis-desc-a">{{ ax.descA }}</span>
              <span class="axis-desc-b">{{ ax.descB }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- ── Step 3: Pacing + Length ─────────────────────── -->
      <div v-else-if="step === 3" key="s3" class="step">
        <p class="step-eyebrow label">Passo 3 di 5</p>
        <h2 class="title-serif step-title">Come leggi?</h2>

        <p class="step-sub-label label">Ritmo narrativo</p>
        <div class="option-list">
          <button
            v-for="opt in PACING_OPTIONS"
            :key="opt.value"
            class="option-card"
            :class="{ active: selectedPacing === opt.value }"
            @click="selectedPacing = opt.value"
          >
            <div>
              <div class="option-label">{{ opt.label }}</div>
              <div class="option-desc">{{ opt.desc }}</div>
            </div>
          </button>
        </div>

        <p class="step-sub-label label" style="margin-top: 28px">Lunghezza preferita</p>
        <div class="length-row">
          <button
            v-for="opt in LENGTH_OPTIONS"
            :key="opt.value"
            class="length-card"
            :class="{ active: selectedLength === opt.value }"
            @click="selectedLength = opt.value"
          >
            <div class="option-label">{{ opt.label }}</div>
            <div class="option-desc">{{ opt.desc }}</div>
          </button>
        </div>
      </div>

      <!-- ── Step 4: Complexity ─────────────────────────── -->
      <div v-else-if="step === 4" key="s4" class="step">
        <p class="step-eyebrow label">Passo 4 di 5</p>
        <h2 class="title-serif step-title">Che tipo di lettura cerchi?</h2>
        <p class="step-desc">Non è una questione di intelligenza - è di energia e intenzione.</p>

        <div class="option-list">
          <button
            v-for="opt in COMPLEXITY_OPTIONS"
            :key="opt.value"
            class="option-card"
            :class="{ active: selectedComplexity === opt.value }"
            @click="selectedComplexity = opt.value"
          >
            <div>
              <div class="option-label">{{ opt.label }}</div>
              <div class="option-desc">{{ opt.desc }}</div>
            </div>
          </button>
        </div>
      </div>

      <!-- ── Step 5: Modalità ───────────────────────────── -->
      <div v-else-if="step === 5" key="s5" class="step">
        <p class="step-eyebrow label">Passo 5 di 5</p>
        <h2 class="title-serif step-title">Da dove partiamo?</h2>
        <p class="step-desc">Puoi cambiare in qualsiasi momento, anche a metà sessione.</p>

        <div class="mode-cards">
          <button
            class="mode-card"
            :class="{ active: selectedMode === 'comfort' }"
            @click="selectedMode = 'comfort'"
          >
            <div class="mode-name comfort-color">Comfort</div>
            <p class="mode-desc">Libri in linea con quello che hai già amato - ci si ritrova, si approfondisce.</p>
          </button>
          <button
            class="mode-card"
            :class="{ active: selectedMode === 'discovery' }"
            @click="selectedMode = 'discovery'"
          >
            <div class="mode-name discovery-color">Scoperta</div>
            <p class="mode-desc">Libri fuori dai tuoi schemi - qualcosa che non avresti scelto da solo.</p>
          </button>
        </div>
      </div>

    </Transition>

      <!-- Navigazione -->
      <div class="bottom-cta">
        <button v-if="step > 1" class="btn nav-back" @click="prev">← Indietro</button>
        <button
          class="btn btn-accent btn-lg nav-next"
          :disabled="step > 0 && !canProceed"
          @click="next"
        >
          {{ step === 0 ? 'Iniziamo →' : step === TOTAL_STEPS ? (isEditMode ? 'Salva →' : 'Inizia a scoprire →') : 'Avanti →' }}
        </button>
        <button v-if="step >= 1 && step < TOTAL_STEPS" class="btn nav-skip" @click="skipStep">Salta</button>
        <button v-if="!isEditMode && step === 0" class="btn nav-skip" @click="skip">Salta tutto</button>
      </div>

    </div>
  </div>
</template>

<style scoped>
.onboarding {
  position: relative;
  z-index: 1;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 20px;
}

.onboarding-panel {
  width: 100%;
  max-width: 480px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* Progress */
.progress-wrap {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
}
.progress-bar {
  flex: 1;
  height: 2px;
  background: var(--border);
  border-radius: 2px;
  overflow: hidden;
}
.progress-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 2px;
  transition: width var(--transition-slow);
  box-shadow: 0 0 8px var(--accent-glow-strong);
}

/* Step container */
.step {
  width: 100%;
  max-width: 480px;
}

/* Welcome */
.welcome-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 14px;
}
.logo-mark {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  object-fit: cover;
  display: block;
  margin: 0 auto 12px;
}
.welcome-title {
  font-size: clamp(2.4rem, 7vw, 3.4rem);
  color: var(--text-primary);
  line-height: 1.08;
}
.welcome-sub {
  font-size: 1.2rem;
  line-height: 1.6;
  color: var(--text-muted);
  max-width: 480px;
}
@media (max-width: 480px) {
  .welcome-title { font-size: 3rem; text-wrap: balance; }
  .welcome-sub   { font-size: 1.35rem; text-wrap: balance; }
}
.welcome-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
}
.skip-btn {
  background: transparent;
  border-color: transparent;
  color: var(--text-faint);
  font-size: 0.8rem;
}
.skip-btn:hover {
  color: var(--text-muted);
  background: transparent;
}

/* Step headings */
.step-eyebrow {
  margin-bottom: 6px;
}
.step-title {
  font-size: clamp(1.9rem, 5vw, 2.5rem);
  color: var(--text-primary);
  margin-bottom: 10px;
}
.step-desc {
  color: var(--text-muted);
  font-size: 1rem;
  line-height: 1.55;
  margin-bottom: 20px;
}
.step-sub-label {
  margin-bottom: 12px;
}

/* Book search */
.search-wrap {
  position: relative;
  margin-bottom: 20px;
}
.search-input {
  width: 100%;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 14px 18px;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 1rem;
  outline: none;
  backdrop-filter: blur(12px);
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}
.search-input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-glow);
}
.search-input::placeholder {
  color: var(--text-faint);
}
.search-results {
  position: absolute;
  top: calc(100% + 6px);
  left: 0; right: 0;
  list-style: none;
  z-index: 10;
  max-height: 240px;
  overflow-y: auto;
  padding: 6px;
}
.result-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--transition-fast);
}
.result-item:hover {
  background: var(--bg-surface-hover);
}
.result-title { font-size: 0.9rem; }
.result-author, .text-muted { font-size: 0.78rem; color: var(--text-muted); }

/* Loved books */
.loved-books {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.loved-book {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-radius: var(--radius-md);
}
.loved-title { font-size: 0.9rem; font-weight: 500; }
.loved-author { font-size: 0.78rem; color: var(--text-muted); margin-top: 2px; }
.btn-remove {
  background: none;
  border: none;
  color: var(--text-faint);
  cursor: pointer;
  font-size: 0.85rem;
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  transition: color var(--transition-fast);
  flex-shrink: 0;
}
.btn-remove:hover { color: var(--text-muted); }

/* Axis sliders (step 2) */
.axis-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.axis-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.axis-labels {
  display: flex;
  justify-content: space-between;
}
.axis-label-a,
.axis-label-b {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--text-primary);
}
.axis-dots {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0;
  position: relative;
  padding: 6px 0;
}
.axis-dots::before {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  top: 50%;
  height: 1px;
  background: var(--border);
  pointer-events: none;
}
.axis-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid var(--border);
  background: var(--bg-deep);
  cursor: pointer;
  position: relative;
  z-index: 1;
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-bounce);
  flex-shrink: 0;
}
.axis-dot.center {
  width: 12px;
  height: 12px;
  border-color: rgba(255,255,255,0.2);
}
.axis-dot:hover {
  border-color: var(--accent);
  transform: scale(1.4);
}
.axis-dot.active {
  background: var(--accent);
  border-color: var(--accent);
  transform: scale(1.5);
}
.axis-descs {
  display: flex;
  justify-content: space-between;
}
.axis-desc-a,
.axis-desc-b {
  font-size: 0.8rem;
  color: rgba(240, 240, 240, 0.7);
  max-width: 46%;
  line-height: 1.4;
}
.axis-desc-b { text-align: right; }

/* Option list (pacing, complexity) */
.option-list { display: flex; flex-direction: column; gap: 8px; }
.option-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  cursor: pointer;
  text-align: left;
  backdrop-filter: blur(12px);
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}
.option-card:hover { background: var(--bg-surface-hover); }
.option-card.active {
  background: var(--accent-glow);
  border-color: var(--accent);
  box-shadow: 0 0 20px var(--accent-glow-strong);
}
.option-icon { font-size: 1.3rem; flex-shrink: 0; }
.option-label { font-size: 1rem; font-weight: 600; color: var(--text-primary); }
.option-desc  { font-size: 0.82rem; color: var(--text-muted); margin-top: 2px; }

/* Length row */
.length-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.length-card {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 12px 10px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  cursor: pointer;
  text-align: left;
  backdrop-filter: blur(12px);
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-bounce);
}
.length-card:hover { background: var(--bg-surface-hover); transform: scale(1.05) translateY(-3px); }
.length-card:active { transform: scale(0.96); transition-duration: 80ms; }
.length-card.active {
  background: var(--accent-glow);
  border-color: var(--accent);
}
.length-card .option-label { font-size: 0.95rem; }
.length-card .option-desc  { font-size: 0.74rem; }

/* Mode cards */
.mode-cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 6px;
}
.mode-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 22px 14px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  cursor: pointer;
  text-align: center;
  backdrop-filter: blur(12px);
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-bounce);
}
.mode-card:hover  { background: var(--bg-surface-hover); transform: scale(1.04) rotate(1deg); }
.mode-card:active  { transform: scale(0.97); transition-duration: 80ms; }
.mode-card.active[class*="comfort"] { background: var(--comfort-glow); border-color: var(--comfort); }
.mode-card:nth-child(1).active {
  background: var(--comfort-glow);
  border-color: var(--comfort);
}
.mode-card:nth-child(2).active {
  background: var(--discovery-glow);
  border-color: var(--discovery);
}
.mode-icon { font-size: 1.8rem; }
.mode-name { font-size: 1.15rem; font-weight: 700; }
.comfort-color   { color: var(--comfort); }
.discovery-color { color: var(--discovery); }
.mode-desc  { font-size: 0.82rem; color: var(--text-muted); line-height: 1.45; }

/* Bottom nav */
.bottom-cta {
  display: flex;
  align-items: center;
  gap: 10px;
}
.nav-back {
  color: var(--text-muted);
  border-color: transparent;
  background: transparent;
  flex-shrink: 0;
}
.nav-back:hover {
  color: var(--text-primary);
  background: var(--bg-surface);
}
.nav-next {
  flex: 1;
}
.nav-skip {
  color: var(--text-faint);
  border-color: transparent;
  background: transparent;
  font-size: 0.82rem;
  flex-shrink: 0;
}
.nav-skip:hover {
  color: var(--text-muted);
  background: transparent;
  transform: none;
}
.btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}
</style>
