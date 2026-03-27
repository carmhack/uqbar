<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'
</script>

<template>
  <div class="algo-view">

    <AppHeader variant="profile" back-label="Libri" back-to="/app" />

    <div class="algo-content">
      <div class="algo-header">
        <h1 class="title-serif algo-title">Come funziona</h1>
        <p class="algo-subtitle">
          Come uqbar capisce cosa potrebbe piacerti
        </p>
      </div>

      <!-- Sezione 1 -->
      <section class="algo-section glass">
        <h2 class="algo-section-title">Il tuo profilo</h2>
        <p class="algo-text">
          Ogni libro nel catalogo è descritto da un insieme di caratteristiche: generi, atmosfere, stile narrativo, ritmo, lunghezza e livello di complessità. Quando esprimi una preferenza - scegliendo libriche ami nell'onboarding o valutando quelli suggeriti - il sistema costruisce un <strong>vettore di pesi</strong>: una mappa che assegna un valore a ciascuna di queste caratteristiche in base a quanto le hai incontrate nei libri che ti sono piaciuti.
        </p>
        <div class="algo-example">
          <span class="algo-example-label">Esempio</span>
          <p class="algo-example-text">
            Se hai indicato tre romanzi storici come libri amati e hai messo "piaciuto" su altri due, il peso del tag <em>historical_fiction</em> nel tuo profilo sarà alto. Se invece hai scartato libri di fantascienza, il peso di <em>science_fiction</em> sarà basso o nullo.
          </p>
        </div>
      </section>

      <!-- Sezione 2 -->
      <section class="algo-section glass">
        <h2 class="algo-section-title">Il punteggio di affinità</h2>
        <p class="algo-text">
          Per ogni libro da mostrare, il sistema calcola quanto il suo "vettore" si avvicina al tuo profilo usando la <strong>cosine similarity</strong>: misura l'angolo tra i due vettori nello spazio dei tag, indipendentemente dalla magnitudine. Il risultato è un numero tra 0 e 1, mostrato in percentuale sul badge della card.
        </p>
        <div class="algo-formula">
          <span class="algo-formula-text">affinità = (profilo · libro) / (|profilo| × |libro|)</span>
        </div>
        <p class="algo-text">
          Un punteggio del <strong>70%</strong> significa che il libro condivide molte caratteristiche con i tuoi gusti appresi. Un punteggio basso non vuol dire che il libro sia brutto - in modalità <em>Scoperta</em> vengono proposti deliberatamente libri con affinità media, per portarti fuori dalla zona di comfort.
        </p>
      </section>

      <!-- Sezione 3 -->
      <section class="algo-section glass">
        <h2 class="algo-section-title">Come si aggiorna</h2>
        <div class="algo-actions-grid">
          <div class="algo-action">
            <span class="algo-action-icon algo-action-like">♥</span>
            <div>
              <strong>Mi interessa</strong>
              <p>Aumenta i pesi di generi, atmosfere e stile del libro. Segnale forte.</p>
            </div>
          </div>
          <div class="algo-action">
            <span class="algo-action-icon algo-action-skip">✕</span>
            <div>
              <strong>Non fa per me</strong>
              <p>Riduce leggermente i pesi dei generi e delle atmosfere del libro.</p>
            </div>
          </div>
          <div class="algo-action">
            <span class="algo-action-icon algo-action-pass">?</span>
            <div>
              <strong>Non ne sono sicuro</strong>
              <p>Non modifica il profilo. Il libro può riapparire in seguito.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Sezione 4 -->
      <section class="algo-section glass">
        <h2 class="algo-section-title">Modalità Comfort e Scoperta</h2>
        <p class="algo-text">
          In modalità <strong>Comfort</strong> i libri vengono ordinati per affinità decrescente: vedrai prima i libri più simili al tuo profilo.
        </p>
        <p class="algo-text">
          In modalità <strong>Scoperta</strong> la funzione di ordinamento premia invece i libri con affinità <em>media</em> (né troppo vicini né troppo lontani), usando la curva <code>u(s) = s × (1−s) × 4</code>. Una piccola componente casuale evita che la lista sia sempre identica.
        </p>
      </section>

    </div>
  </div>
</template>

<style scoped>
.algo-view {
  position: relative;
  z-index: 1;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.algo-content {
  width: 100%;
  max-width: 560px;
  padding: 24px 20px 80px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.algo-header {
  padding: 12px 0 4px;
}
.algo-title {
  font-size: clamp(1.8rem, 6vw, 2.4rem);
  color: var(--text-primary);
}
.algo-subtitle {
  margin-top: 8px;
  font-size: 0.95rem;
  color: var(--text-muted);
  line-height: 1.5;
}

.algo-section {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.algo-section-title {
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
}
.algo-text {
  font-size: 0.9rem;
  color: rgba(240, 240, 240, 0.65);
  line-height: 1.7;
  margin: 0;
}
.algo-text strong { color: var(--text-primary); }
.algo-text em     { color: var(--accent); font-style: normal; }
.algo-text code   {
  background: rgba(255,255,255,0.08);
  border-radius: 4px;
  padding: 1px 5px;
  font-family: monospace;
  font-size: 0.85em;
  color: var(--accent);
}

.algo-example {
  background: rgba(200, 169, 110, 0.07);
  border-left: 2px solid var(--accent);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  padding: 12px 14px;
}
.algo-example-label {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent);
  display: block;
  margin-bottom: 6px;
}
.algo-example-text {
  font-size: 0.85rem;
  color: rgba(240, 240, 240, 0.6);
  line-height: 1.6;
  margin: 0;
}
.algo-example-text em { color: var(--accent); font-style: normal; }

.algo-formula {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 12px 16px;
  text-align: center;
}
.algo-formula-text {
  font-family: monospace;
  font-size: 0.9rem;
  color: var(--accent);
  letter-spacing: 0.02em;
}

/* Azioni griglia */
.algo-actions-grid {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.algo-action {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}
.algo-action-icon {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  font-weight: 700;
  flex-shrink: 0;
}
.algo-action-like { background: rgba(200, 169, 110, 0.15); color: var(--accent); }
.algo-action-skip { background: rgba(220, 70, 70, 0.12);  color: rgba(240, 120, 120, 1); }
.algo-action-pass { background: rgba(255, 255, 255, 0.06); color: var(--text-muted); }
.algo-action strong {
  display: block;
  font-size: 0.9rem;
  color: var(--text-primary);
  margin-bottom: 2px;
}
.algo-action p {
  font-size: 0.83rem;
  color: rgba(240, 240, 240, 0.55);
  line-height: 1.5;
  margin: 0;
}
</style>
