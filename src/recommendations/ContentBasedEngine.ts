/**
 * RecommendationEngine
 *
 * Contiene tutta la logica di content-based filtering: costruzione del profilo,
 * aggiornamento online, scoring e ranking. È indipendente da Vue e dal router -
 * può essere testato o sostituito senza toccare il composable.
 *
 * Interfaccia pubblica:
 *   engine.buildProfile(profile)        → TagWeights
 *   engine.incorporateLike(w, book)     → TagWeights
 *   engine.incorporateSkip(w, book)     → TagWeights
 *   engine.score(w, book)               → number [0, 1]
 *   engine.rank(books, w, mode)         → Book[]
 */

import type { Book, OnboardingProfile, AppMode } from '@/types/book'
import {
  AXIS_MAPPINGS,
  TAG_WEIGHTS,
  ONBOARDING_BOOK_WEIGHTS,
  LIKE_UPDATE_WEIGHTS,
  SKIP_PENALTY,
} from '@/recommendations/tagMappings'

export type TagWeights = Record<string, number>

export class ContentBasedEngine {

  // ─── Costruzione profilo ──────────────────────────────────────────────────

  buildProfile(profile: OnboardingProfile): TagWeights {
    const w: TagWeights = {}
    const inc = (tag: string, weight: number) => { w[tag] = (w[tag] ?? 0) + weight }

    // Libri amati - ancora principale del profilo
    for (const book of profile.lovedBooks) {
      for (const g of book.genres) inc(g, ONBOARDING_BOOK_WEIGHTS.genre)
      for (const m of book.mood)   inc(m, ONBOARDING_BOOK_WEIGHTS.mood)
      for (const s of book.style)  inc(s, ONBOARDING_BOOK_WEIGHTS.style)
      inc(book.pacing,     ONBOARDING_BOOK_WEIGHTS.pacing)
      inc(book.length,     ONBOARDING_BOOK_WEIGHTS.length)
      inc(book.complexity, ONBOARDING_BOOK_WEIGHTS.complexity)
    }

    // Assi atmosfera (1–5, 3 = neutro)
    for (const axis of AXIS_MAPPINGS) {
      this._applyAxis(profile.moodAxes[axis.key] ?? 3, axis.tagsLow, axis.tagsHigh, inc)
    }

    // Preferenze dirette - segnale forte
    if (profile.pacing)     inc(profile.pacing,     3)
    if (profile.length)     inc(profile.length,     3)
    if (profile.complexity) inc(profile.complexity, 2)

    return w
  }

  // ─── Aggiornamento online ─────────────────────────────────────────────────

  incorporateLike(w: TagWeights, book: Book): TagWeights {
    const updated = { ...w }
    const inc = (tag: string, weight: number) => { updated[tag] = (updated[tag] ?? 0) + weight }
    for (const g of book.genres) inc(g, LIKE_UPDATE_WEIGHTS.genre)
    for (const m of book.mood)   inc(m, LIKE_UPDATE_WEIGHTS.mood)
    for (const s of book.style)  inc(s, LIKE_UPDATE_WEIGHTS.style)
    inc(book.pacing,     LIKE_UPDATE_WEIGHTS.pacing)
    inc(book.length,     LIKE_UPDATE_WEIGHTS.length)
    inc(book.complexity, LIKE_UPDATE_WEIGHTS.complexity)
    return updated
  }

  /** Annulla un like precedente sottraendo gli stessi pesi aggiunti da incorporateLike. */
  incorporateUnlike(w: TagWeights, book: Book): TagWeights {
    const updated = { ...w }
    const dec = (tag: string, weight: number) => {
      if (updated[tag] !== undefined) updated[tag] = Math.max(0, updated[tag]! - weight)
    }
    for (const g of book.genres) dec(g, LIKE_UPDATE_WEIGHTS.genre)
    for (const m of book.mood)   dec(m, LIKE_UPDATE_WEIGHTS.mood)
    for (const s of book.style)  dec(s, LIKE_UPDATE_WEIGHTS.style)
    dec(book.pacing,     LIKE_UPDATE_WEIGHTS.pacing)
    dec(book.length,     LIKE_UPDATE_WEIGHTS.length)
    dec(book.complexity, LIKE_UPDATE_WEIGHTS.complexity)
    return updated
  }

  incorporateSkip(w: TagWeights, book: Book): TagWeights {
    const updated = { ...w }
    for (const g of book.genres) {
      if (updated[g] !== undefined) updated[g] = Math.max(0, updated[g]! - SKIP_PENALTY.genre)
    }
    for (const m of book.mood) {
      if (updated[m] !== undefined) updated[m] = Math.max(0, updated[m]! - SKIP_PENALTY.mood)
    }
    return updated
  }

  // ─── Scoring ──────────────────────────────────────────────────────────────

  /** Cosine similarity [0, 1] tra profilo e libro. */
  score(w: TagWeights, book: Book): number {
    const pn = this._profileNorm(w)
    if (pn === 0) return 0.5  // profilo vuoto → tratta tutto uguale
    return this._dotProduct(w, book) / (pn * this._bookNorm(book))
  }

  // ─── Ranking ─────────────────────────────────────────────────────────────

  /** Restituisce i libri ordinati secondo la modalità scelta. */
  rank(books: Book[], w: TagWeights, mode: AppMode): Book[] {
    if (Object.keys(w).length === 0) return this._shuffle([...books])
    return mode === 'comfort' ? this._rankComfort(books, w) : this._rankDiscovery(books, w)
  }

  // ─── Metodi privati ───────────────────────────────────────────────────────

  private _applyAxis(
    value: number,
    tagsLow: string[],
    tagsHigh: string[],
    inc: (tag: string, w: number) => void,
  ) {
    const deviation = value - 3 // [-2, +2]
    if (deviation < -0.5) {
      const strength = Math.abs(deviation)
      for (const t of tagsLow) inc(t, strength)
    } else if (deviation > 0.5) {
      for (const t of tagsHigh) inc(t, deviation)
    }
  }

  private _dotProduct(w: TagWeights, book: Book): number {
    let s = 0
    for (const g of book.genres) s += (w[g] ?? 0) * TAG_WEIGHTS.genre
    for (const m of book.mood)   s += (w[m] ?? 0) * TAG_WEIGHTS.mood
    for (const st of book.style) s += (w[st] ?? 0) * TAG_WEIGHTS.style
    s += (w[book.pacing]     ?? 0) * TAG_WEIGHTS.pacing
    s += (w[book.length]     ?? 0) * TAG_WEIGHTS.length
    s += (w[book.complexity] ?? 0) * TAG_WEIGHTS.complexity
    return s
  }

  private _profileNorm(w: TagWeights): number {
    return Math.sqrt(Object.values(w).reduce((acc, v) => acc + v * v, 0))
  }

  /** Norma approssimata del vettore libro (assume peso 1 per ogni tag presente). */
  private _bookNorm(book: Book): number {
    const n =
      book.genres.length * TAG_WEIGHTS.genre +
      book.mood.length   * TAG_WEIGHTS.mood +
      book.style.length  * TAG_WEIGHTS.style +
      TAG_WEIGHTS.pacing + TAG_WEIGHTS.length + TAG_WEIGHTS.complexity
    return Math.sqrt(n)
  }

  /**
   * Comfort: ordina per similarità decrescente.
   */
  private _rankComfort(books: Book[], w: TagWeights): Book[] {
    return [...books].sort((a, b) => this.score(w, b) - this.score(w, a))
  }

  /**
   * Discovery: premia similarità media con u(s) = s × (1−s) × 4 (parabola, picco a 0.5).
   * Un po' di rumore evita liste deterministiche.
   */
  private _rankDiscovery(books: Book[], w: TagWeights): Book[] {
    return [...books].sort((a, b) => {
      const sa = this.score(w, a)
      const sb = this.score(w, b)
      const ua = sa * (1 - sa) * 4 + (Math.random() - 0.5) * 0.15
      const ub = sb * (1 - sb) * 4 + (Math.random() - 0.5) * 0.15
      return ub - ua
    })
  }

  private _shuffle<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[arr[i], arr[j]] = [arr[j]!, arr[i]!]
    }
    return arr
  }
}

/** Istanza singleton - sufficiente per tutta l'app. */
export const contentBasedEngine = new ContentBasedEngine()
