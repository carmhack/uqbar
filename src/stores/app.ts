import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User } from '@supabase/supabase-js'
import type { Book, OnboardingProfile, AppMode } from '@/types/book'
import {
  type TagWeights,
  buildProfileVector,
  incorporateLike,
  incorporateUnlike,
  incorporateSkip,
  rankBooks,
  scoreBook,
} from '@/composables/useRecommendations'
import { supabase } from '@/lib/supabase'
import {
  fetchProfile,
  upsertProfile,
  insertLikedBook,
  deleteLikedBook,
  upsertSkippedBook,
} from '@/composables/useProfile'

const STORAGE_KEY = 'uqbar_store'

function loadFromStorage(): Record<string, unknown> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export const useAppStore = defineStore('app', () => {
  // ── Auth (Supabase) ───────────────────────────────────────────────────────
  const user = ref<User | null>(null)
  const authReady = ref(false)

  // Il listener aggiorna user ad ogni cambio sessione (login, logout, refresh token)
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') {
      user.value = null
      authReady.value = true
      resetState()
      return
    }
    const incomingId = session?.user?.id
    if (incomingId) {
      // Se il localStorage appartiene a un utente diverso, azzera prima di caricare
      const stored = loadFromStorage()
      if (stored.userId && stored.userId !== incomingId) {
        resetState()
      }
    }
    user.value = session?.user ?? null
    authReady.value = true
  })

  async function logout() {
    await supabase.auth.signOut()
  }

  /** Azzera tutto lo stato utente e cancella il localStorage. */
  function resetState() {
    onboardingComplete.value = false
    onboardingProfile.value = {}
    mode.value = 'comfort'
    tagWeights.value = {}
    likedIds.value = []
    likedBooksList.value = []
    skippedEntries.value = []
    totalRatings.value = 0
    passedIds.value = []
    try { localStorage.removeItem(STORAGE_KEY) } catch { /* noop */ }
  }

  /** Carica il profilo remoto da Supabase e idrata lo store (sovrascrive localStorage). */
  async function loadFromSupabase(userId: string): Promise<void> {
    const remote = await fetchProfile(userId)
    if (!remote) return
    onboardingComplete.value = remote.onboardingComplete
    onboardingProfile.value  = remote.onboardingProfile
    mode.value               = remote.mode
    tagWeights.value         = remote.tagWeights
    totalRatings.value       = remote.totalRatings
    likedIds.value           = remote.likedIds
    likedBooksList.value     = remote.likedBooksList
    skippedEntries.value     = remote.skippedEntries
    persist()
  }

  const persisted = loadFromStorage()

  // ── Onboarding ───────────────────────────────────────────────────────────
  const onboardingComplete = ref<boolean>((persisted.onboardingComplete as boolean) ?? false)
  const onboardingProfile  = ref<Partial<OnboardingProfile>>(
    (persisted.onboardingProfile as Partial<OnboardingProfile>) ?? {}
  )

  // ── Mode ─────────────────────────────────────────────────────────────────
  const mode = ref<AppMode>((persisted.mode as AppMode) ?? 'comfort')

  // ── Recommendation weights ────────────────────────────────────────────────
  const tagWeights = ref<TagWeights>((persisted.tagWeights as TagWeights) ?? {})

  // ── Books (caricati a runtime, non persistiti) ───────────────────────────
  const allBooks = ref<Book[]>([])
  const currentIndex = ref(0)

  // IDs come array per serializzazione pulita
  const likedIds       = ref<string[]>((persisted.likedIds as string[]) ?? [])
  const likedBooksList = ref<Book[]>((persisted.likedBooksList as Book[]) ?? [])

  // Soft skip: ogni entry registra l'id e il numero totale di valutazioni al momento dello skip.
  // Il libro rientra nel pool dopo SKIP_COOLDOWN valutazioni successive.
  const SKIP_COOLDOWN = 40
  interface SkipEntry { id: string; skippedAt: number }
  const skippedEntries = ref<SkipEntry[]>(
    // Migrazione da vecchio formato string[] → SkipEntry[]
    (() => {
      const raw = persisted.skippedEntries as SkipEntry[] | undefined
      if (raw && Array.isArray(raw) && raw[0] && typeof raw[0] === 'object') return raw
      // Dati vecchi: array di stringhe — li importiamo come skip "antichi" (skippedAt = 0)
      const legacy = persisted.skippedIds as string[] | undefined
      return (legacy ?? []).map(id => ({ id, skippedAt: 0 }))
    })()
  )
  const totalRatings = ref<number>((persisted.totalRatings as number) ?? 0)

  // ── Migrazione: riconcilia i lovedBooks dell'onboarding con likedIds ──────
  {
    const profile = persisted.onboardingProfile as Partial<OnboardingProfile> | undefined
    const lovedBooks = profile?.lovedBooks ?? []
    const likedSetMig = new Set(likedIds.value)
    for (const book of lovedBooks) {
      if (!likedSetMig.has(book.id)) {
        likedIds.value.push(book.id)
        likedBooksList.value.push(book)
      }
    }
  }

  // Libri "passati" nella sessione corrente — non persistiti, possono riapparire al reload
  const passedIds = ref<string[]>([])

  // Set per lookup O(1)
  const likedSet = computed(() => new Set(likedIds.value))

  // Solo gli skip ancora "attivi" (dentro la finestra di cooldown)
  const skippedSet = computed(() =>
    new Set(
      skippedEntries.value
        .filter(e => totalRatings.value - e.skippedAt < SKIP_COOLDOWN)
        .map(e => e.id)
    )
  )
  const passedSet = computed(() => new Set(passedIds.value))

  // ── Computed ──────────────────────────────────────────────────────────────
  const currentBook = computed(() => feedBooks.value[0] ?? null)
  const likedBooks  = computed(() => likedBooksList.value)

  /** Punteggio [0,1] del libro corrente rispetto al profilo. */
  const currentBookScore = computed(() =>
    currentBook.value ? scoreBook(tagWeights.value, currentBook.value) : null
  )

  /**
   * Top tag per categoria, ordinati per peso decrescente.
   * Utile per mostrare all'utente cosa ha imparato il sistema.
   */
  const topTagWeights = computed(() => {
    const w = tagWeights.value
    if (Object.keys(w).length === 0) return null

    const GENRE_KEYS = ['literary_fiction','historical_fiction','fantasy','science_fiction','horror','thriller','mystery','crime','romance','contemporary_fiction','magical_realism','essay','biography','autobiography','memoir','travel','philosophy','poetry','drama','short_stories','adventure','dystopia','utopia','satire','noir','western','young_adult','children','self_help','psychology','sociology','political','war','spy','gothic','surrealism','absurdist','nature_writing','classic','coming_of_age','postmodern','graphic_novel']
    const MOOD_KEYS  = ['melancholic','dark','atmospheric','tense','suspenseful','hopeful','nostalgic','humorous','whimsical','lyrical','dreamy','unsettling','uplifting','bittersweet','contemplative','intense','playful','romantic','bleak','mysterious','eerie','sardonic','warm','claustrophobic','epic','absurd','haunting','visceral']
    const STYLE_KEYS = ['minimalist','maximalist','dense','accessible','experimental','stream_of_consciousness','fragmented','non_linear','linear','descriptive','dialogue_driven','poetic','dry','ironic','psychological','immersive','sparse','erudite','colloquial','unreliable_narrator','epistolary','visceral','diary_form','lyrical','confessional']

    const pick = (keys: string[], n = 5) =>
      keys
        .filter(k => (w[k] ?? 0) > 0)
        .sort((a, b) => (w[b] ?? 0) - (w[a] ?? 0))
        .slice(0, n)
        .map(k => ({ key: k, weight: w[k]! }))

    return {
      genres: pick(GENRE_KEYS),
      moods:  pick(MOOD_KEYS),
      styles: pick(STYLE_KEYS),
    }
  })

  /** Feed ordinato dal motore di raccomandazione, senza libri già visti. */
  const feedBooks = computed(() => {
    const seen = new Set([...likedSet.value, ...skippedSet.value, ...passedSet.value])
    const unseen = allBooks.value.filter(b => !seen.has(b.id))
    // Se il feed è esaurito dai soli passedIds, mostra communque i passed (senza fare side effect)
    const pool = unseen.length > 0
      ? unseen
      : allBooks.value.filter(b => !likedSet.value.has(b.id) && !skippedSet.value.has(b.id))
    return rankBooks(pool, tagWeights.value, mode.value)
  })

  // ── Actions ───────────────────────────────────────────────────────────────
  function setMode(m: AppMode) {
    mode.value = m
    persist()
    if (user.value) {
      upsertProfile(user.value.id, {
        onboardingComplete: onboardingComplete.value,
        onboardingProfile: onboardingProfile.value,
        mode: m,
        tagWeights: tagWeights.value,
        totalRatings: totalRatings.value,
      }).catch(console.error)
    }
  }

  function completeOnboarding(profile: OnboardingProfile) {
    onboardingProfile.value = profile
    onboardingComplete.value = true
    tagWeights.value = buildProfileVector(profile)
    for (const book of profile.lovedBooks) {
      if (!likedSet.value.has(book.id)) {
        likedIds.value.push(book.id)
        likedBooksList.value.push(book)
      }
    }
    persist()
    if (user.value) {
      const uid = user.value.id
      upsertProfile(uid, {
        onboardingComplete: true,
        onboardingProfile: profile,
        mode: mode.value,
        tagWeights: tagWeights.value,
        totalRatings: totalRatings.value,
      }).catch(console.error)
      for (const book of profile.lovedBooks) {
        insertLikedBook(uid, book).catch(console.error)
      }
    }
  }

  function likeBook(book: Book) {
    if (likedSet.value.has(book.id)) return
    likedIds.value.push(book.id)
    likedBooksList.value.push(book)
    tagWeights.value = incorporateLike(tagWeights.value, book)
    totalRatings.value++
    advance()
    persist()
    if (user.value) {
      const uid = user.value.id
      insertLikedBook(uid, book).catch(console.error)
      upsertProfile(uid, {
        onboardingComplete: onboardingComplete.value,
        onboardingProfile: onboardingProfile.value,
        mode: mode.value,
        tagWeights: tagWeights.value,
        totalRatings: totalRatings.value,
      }).catch(console.error)
    }
  }

  function skipBook(id: string) {
    const book = allBooks.value.find(b => b.id === id)
    const skippedAt = totalRatings.value
    skippedEntries.value = skippedEntries.value.filter(e => e.id !== id)
    skippedEntries.value.push({ id, skippedAt })
    totalRatings.value++
    if (book) tagWeights.value = incorporateSkip(tagWeights.value, book)
    advance()
    persist()
    if (user.value) {
      const uid = user.value.id
      upsertSkippedBook(uid, id, skippedAt).catch(console.error)
      upsertProfile(uid, {
        onboardingComplete: onboardingComplete.value,
        onboardingProfile: onboardingProfile.value,
        mode: mode.value,
        tagWeights: tagWeights.value,
        totalRatings: totalRatings.value,
      }).catch(console.error)
    }
  }

  function saveBook(_book: Book) {
    // rimosso: i libri salvati non esistono più
    advance()
    persist()
  }

  function passBook(id: string) {
    // "Non ne sono sicuro": avanza senza penalizzare i pesi; il libro può riapparire
    passedIds.value = [...passedIds.value, id]
    advance()
    persist()
  }

  function unlikeBook(id: string) {
    const book = likedBooksList.value.find(b => b.id === id)
    likedIds.value = likedIds.value.filter(i => i !== id)
    likedBooksList.value = likedBooksList.value.filter(b => b.id !== id)
    if (book) tagWeights.value = incorporateUnlike(tagWeights.value, book)
    persist()
    if (user.value) {
      const uid = user.value.id
      deleteLikedBook(uid, id).catch(console.error)
      upsertProfile(uid, {
        onboardingComplete: onboardingComplete.value,
        onboardingProfile: onboardingProfile.value,
        mode: mode.value,
        tagWeights: tagWeights.value,
        totalRatings: totalRatings.value,
      }).catch(console.error)
    }
  }

  function advance() {
    // Il feedBooks già ordinato: la prossima card è sempre l'indice 0
    currentIndex.value = 0
  }

  function loadBooks(books: Book[]) {
    allBooks.value = books
    currentIndex.value = 0
  }

  // ── Persistenza ───────────────────────────────────────────────────────────
  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        userId:             user.value?.id,
        onboardingComplete: onboardingComplete.value,
        onboardingProfile:  onboardingProfile.value,
        mode:               mode.value,
        tagWeights:         tagWeights.value,
        likedIds:           likedIds.value,
        skippedEntries:     skippedEntries.value,
        totalRatings:       totalRatings.value,
        likedBooksList:     likedBooksList.value,
      }))
    } catch {
      // localStorage non disponibile (es. private browsing con quota 0)
    }
  }

  return {
    // auth
    user, authReady, logout, loadFromSupabase,
    // store esistente
    onboardingComplete, onboardingProfile,
    mode, allBooks, currentIndex, tagWeights,
    likedIds, skippedEntries, totalRatings,
    likedSet, skippedSet,
    currentBook, feedBooks,
    currentBookScore, topTagWeights,
    setMode, completeOnboarding,
    likeBook, skipBook, saveBook, passBook, unlikeBook, loadBooks,
    likedBooks,
    likedBooksList,
  }
})
