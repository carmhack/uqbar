<template>
  <div class="landing">

    <section class="hero">
      <img src="/logo_uqbar.png" alt="uqbar" class="hero-logo" />
      <h1 class="hero-title">uqbar</h1>
      <p class="hero-sub">la mappa delle tue prossime letture</p>
      <p class="hero-desc">
        Un sistema di raccomandazione che impara dai tuoi gusti letterari per
        suggerirti libri che amerai
      </p>
      <div class="hero-cta">
        <RouterLink :to="{ name: 'signup' }" class="btn btn-accent btn-lg">Inizia ora</RouterLink>
        <RouterLink :to="{ name: 'login' }" class="btn btn-lg">Hai già un account</RouterLink>
      </div>
    </section>

    <section class="stats-section">
      <p class="section-eyebrow">Il catalogo</p>
      <div class="stats-grid">
        <div class="stat-card">
          <span class="stat-number">{{ catalogStats?.total ?? '-' }}</span>
          <span class="stat-label">libri selezionati</span>
        </div>
        <div class="stat-card">
          <span class="stat-number">{{ catalogStats?.nats ?? '-' }}</span>
          <span class="stat-label">nazionalità</span>
        </div>
        <div class="stat-card">
          <span class="stat-number">{{ catalogStats?.periods ?? '-' }}</span>
          <span class="stat-label">periodi storici</span>
        </div>
        <div class="stat-card">
          <span class="stat-number">{{ catalogStats?.genres ?? '-' }}</span>
          <span class="stat-label">generi</span>
        </div>
        <div class="stat-card">
          <span class="stat-number">{{ catalogStats?.moods ?? '-' }}</span>
          <span class="stat-label">atmosfere</span>
        </div>
        <div class="stat-card">
          <span class="stat-number">{{ catalogStats?.styles ?? '-' }}</span>
          <span class="stat-label">stili narrativi</span>
        </div>
      </div>
    </section>

    <section class="vocab-section">
      <p class="section-eyebrow">Il vocabolario</p>
      <h2 class="section-title">Ogni libro è descritto con precisione</h2>
      <p class="section-body">
        Ogni libro viene classificato con un vocabolario
        chiuso di attributi — genere, atmosfera, stile, ritmo, lunghezza, complessità —
        che il motore usa per costruire la tua impronta di lettura.
      </p>
      <div class="tag-cloud">
        <span v-for="tag in sampleTags" :key="tag.label" class="tag-pill" :class="tag.type">
          {{ tag.label }}
        </span>
      </div>
    </section>

    <section class="pillars-section">
      <p class="section-eyebrow">Come funziona</p>
      <div class="pillars-grid">
        <div class="pillar-card">
          <span class="pillar-icon">◎</span>
          <h3 class="pillar-title">Impara dai tuoi gusti</h3>
          <p class="pillar-body">
            Ogni like, skip e preferenza costruisce un vettore del tuo profilo.
            Il motore content-based calcola la similarità coseno tra quel vettore
            e ogni libro del catalogo.
          </p>
        </div>
        <div class="pillar-card">
          <span class="pillar-icon">◌</span>
          <h3 class="pillar-title">Il tuo gusto, non la media</h3>
          <p class="pillar-body">
            I sistemi collaborativi convergono verso ciò che piace alla
            maggioranza - e finiscono per raccomandare sempre gli stessi
            bestseller. Uqbar usa solo il tuo vettore personale: nessun
            dato di altri utenti influenza le tue raccomandazioni.
          </p>
        </div>
        <div class="pillar-card">
          <span class="pillar-icon">◈</span>
          <h3 class="pillar-title">Trasparente per scelta</h3>
          <p class="pillar-body">
            Puoi vedere il catalogo completo, esplorare per genere, atmosfera
            o periodo storico. Puoi leggere come funziona l'algoritmo.
            Non hai bisogno di fidarti alla cieca.
          </p>
        </div>
      </div>
    </section>

    <section class="modes-section">
      <p class="section-eyebrow">Due modalità</p>
      <div class="modes-grid">
        <div class="mode-card mode-card--comfort">
          <h3 class="mode-title">Comfort</h3>
          <p class="mode-body">
            Il sistema ti mostra libri molto vicini al tuo profilo.
            Idéale quando vuoi qualcosa di familiare, che sai già che ti piacerà.
          </p>
        </div>
        <div class="mode-card mode-card--discovery">
          <h3 class="mode-title">Scoperta</h3>
          <p class="mode-body">
            Il sistema forza la diversità. Libri lontani dalle abitudini,
            da autori che non conosci, in territori che non hai esplorato.
          </p>
        </div>
      </div>
    </section>

    <section class="footer-cta">
      <h2 class="footer-cta-title">Pronto a scoprire il prossimo libro?</h2>
      <RouterLink :to="{ name: 'signup' }" class="btn btn-accent btn-lg">
        Crea il tuo profilo - è gratis
      </RouterLink>
      <p class="footer-links">
        <RouterLink :to="{ name: 'dataset' }">Esplora il catalogo</RouterLink>
        <span class="footer-sep">·</span>
        <RouterLink :to="{ name: 'algorithm' }">Come funziona l'algoritmo</RouterLink>
      </p>
    </section>

  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useBooks } from '@/composables/useBooks'

const { books, ensureLoaded } = useBooks()
onMounted(() => ensureLoaded())

const catalogStats = computed(() => {
  const b = books.value
  if (!b.length) return null
  return {
    total:      b.length,
    nats:       new Set(b.map(x => x.author_nationality)).size,
    periods:    new Set(b.map(x => x.historical_period)).size,
    genres:     new Set(b.flatMap(x => x.genres)).size,
    moods:      new Set(b.flatMap(x => x.mood)).size,
    styles:     new Set(b.flatMap(x => x.style)).size,
  }
})

const sampleTags = [
  { label: 'Narrativa',         type: 'genre' },
  { label: 'Fantasy',           type: 'genre' },
  { label: 'Storico',           type: 'genre' },
  { label: 'Distopia',          type: 'genre' },
  { label: 'Realismo magico',   type: 'genre' },
  { label: 'Saggio',            type: 'genre' },
  { label: 'malinconico',       type: 'mood' },
  { label: 'atmosferico',       type: 'mood' },
  { label: 'lirico',            type: 'mood' },
  { label: 'inquietante',       type: 'mood' },
  { label: 'epico',             type: 'mood' },
  { label: 'onirico',           type: 'mood' },
  { label: 'Minimalista',       type: 'style' },
  { label: 'Flusso di coscienza', type: 'style' },
  { label: 'Non lineare',       type: 'style' },
  { label: 'Ironico',           type: 'style' },
  { label: 'Psicologico',       type: 'style' },
  { label: 'Erudito',           type: 'style' },
  { label: '\'800',             type: 'period' },
  { label: 'Metà \'900',        type: 'period' },
  { label: 'Contemporaneo',     type: 'period' },
  { label: 'Russo',             type: 'nat' },
  { label: 'Latinoamericano',   type: 'nat' },
  { label: 'Giapponese',        type: 'nat' },
]
</script>

<style scoped>
/* ── Layout ────────────────────────────────────────────────────────────── */
.landing {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0;
  width: 100%;
  overflow-x: hidden;
}

/* ── Sezione generica ──────────────────────────────────────────────────── */
section {
  width: 100%;
  max-width: 720px;
  padding: 80px 24px;
}

.section-eyebrow {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 1rem;
}

.section-title {
  font-family: 'Space Grotesk', sans-serif;
  font-size: clamp(1.5rem, 4vw, 2rem);
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.2;
  margin-bottom: 1rem;
}

.section-body {
  font-size: 1rem;
  color: var(--text-muted);
  line-height: 1.7;
  max-width: 560px;
}

/* ── Hero ──────────────────────────────────────────────────────────────── */
.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding-top: 100px;
  padding-bottom: 80px;
  gap: 0;
}

.hero-logo {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 1.5rem;
  box-shadow: 0 0 60px rgba(200, 169, 110, 0.2);
}

.hero-title {
  font-family: 'Space Grotesk', sans-serif;
  font-size: clamp(3rem, 10vw, 5rem);
  font-weight: 800;
  color: var(--accent);
  letter-spacing: -0.04em;
  line-height: 1;
  margin-bottom: 0.5rem;
}

.hero-sub {
  font-size: clamp(0.95rem, 2.5vw, 1.15rem);
  color: var(--text-muted);
  letter-spacing: 0.01em;
  margin-bottom: 1.75rem;
}

.hero-desc {
  font-size: clamp(1rem, 2.5vw, 1.1rem);
  color: var(--text-muted);
  line-height: 1.7;
  max-width: 480px;
  margin-bottom: 2.5rem;
}

.hero-cta {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
}

.btn-lg {
  padding: 14px 28px;
  font-size: 1rem;
  font-weight: 700;
  font-family: 'Space Grotesk', sans-serif;
}

/* ── Stats ─────────────────────────────────────────────────────────────── */
.stats-section {
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  padding-top: 56px;
  padding-bottom: 56px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-top: 1.5rem;
}

.stat-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 20px 12px;
}

.stat-number {
  font-family: 'Space Grotesk', sans-serif;
  font-size: clamp(1.6rem, 5vw, 2rem);
  font-weight: 800;
  color: var(--accent);
  line-height: 1;
}

.stat-label {
  font-size: 0.78rem;
  color: var(--text-muted);
  text-align: center;
  font-weight: 500;
}

/* ── Vocabolario ───────────────────────────────────────────────────────── */
.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 1.75rem;
}

.tag-pill {
  padding: 5px 12px;
  border-radius: var(--radius-full);
  font-size: 0.82rem;
  font-weight: 600;
  border: 1px solid transparent;
}

.tag-pill.genre {
  background: var(--accent-glow);
  border-color: rgba(200, 169, 110, 0.3);
  color: var(--accent-bright);
}

.tag-pill.mood {
  background: rgba(200, 110, 138, 0.12);
  border-color: rgba(200, 110, 138, 0.3);
  color: #e8809a;
}

.tag-pill.style {
  background: rgba(110, 159, 207, 0.12);
  border-color: rgba(110, 159, 207, 0.3);
  color: #90c0e8;
}

.tag-pill.period {
  background: rgba(140, 200, 140, 0.1);
  border-color: rgba(140, 200, 140, 0.25);
  color: #90d090;
}

.tag-pill.nat {
  background: rgba(200, 180, 120, 0.1);
  border-color: rgba(200, 180, 120, 0.25);
  color: #d0ba80;
}

/* ── Pillar cards ──────────────────────────────────────────────────────── */
.pillars-section {
  border-top: 1px solid var(--border);
}

.pillars-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 1.5rem;
}

.pillar-card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 28px 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.pillar-icon {
  font-size: 1.5rem;
  color: var(--accent);
  line-height: 1;
}

.pillar-title {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--text-primary);
}

.pillar-body {
  font-size: 0.9rem;
  color: var(--text-muted);
  line-height: 1.65;
}

/* ── Modalità ──────────────────────────────────────────────────────────── */
.modes-section {
  border-top: 1px solid var(--border);
}

.modes-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-top: 1.5rem;
}

.mode-card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 24px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mode-card--comfort {
  border-color: rgba(110, 159, 207, 0.3);
  background: var(--comfort-glow);
}

.mode-card--discovery {
  border-color: rgba(200, 110, 138, 0.3);
  background: var(--discovery-glow);
}

.mode-title {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 1rem;
  font-weight: 700;
  color: var(--text-primary);
}

.mode-card--comfort .mode-title { color: var(--comfort); }
.mode-card--discovery .mode-title { color: var(--discovery); }

.mode-body {
  font-size: 0.88rem;
  color: var(--text-muted);
  line-height: 1.6;
}

/* ── Footer CTA ────────────────────────────────────────────────────────── */
.footer-cta {
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.5rem;
  padding-bottom: 100px;
}

.footer-cta-title {
  font-family: 'Space Grotesk', sans-serif;
  font-size: clamp(1.4rem, 4vw, 1.8rem);
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.2;
}

.footer-links {
  font-size: 0.88rem;
  color: var(--text-muted);
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
}

.footer-links a {
  color: var(--text-muted);
  text-decoration: none;
  transition: color var(--transition-fast);
}

.footer-links a:hover {
  color: var(--accent);
}

.footer-sep {
  opacity: 0.4;
}

/* ── Responsive ────────────────────────────────────────────────────────── */
@media (max-width: 500px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .modes-grid {
    grid-template-columns: 1fr;
  }
}
</style>
