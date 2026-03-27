import { supabase } from '@/lib/supabase'
import type { Book, OnboardingProfile, AppMode } from '@/types/book'
import type { TagWeights } from '@/composables/useRecommendations'

export interface RemoteProfile {
  onboardingComplete: boolean
  onboardingProfile: Partial<OnboardingProfile>
  mode: AppMode
  tagWeights: TagWeights
  totalRatings: number
  likedIds: string[]
  likedBooksList: Book[]
  skippedEntries: Array<{ id: string; skippedAt: number }>
}

/** Carica il profilo completo dell'utente da Supabase. Restituisce null se non esiste ancora. */
export async function fetchProfile(userId: string): Promise<RemoteProfile | null> {
  const [profileRes, likedRes, skippedRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('user_id', userId).single(),
    supabase.from('liked_books').select('book_id, book_data').eq('user_id', userId),
    supabase.from('skipped_books').select('book_id, skipped_at').eq('user_id', userId),
  ])

  // PGRST116 = "no rows returned" → utente nuovo, nessun profilo ancora
  if (profileRes.error) {
    if (profileRes.error.code !== 'PGRST116') {
      console.error('[useProfile] fetchProfile error:', profileRes.error)
    }
    return null
  }

  const p = profileRes.data
  const liked = likedRes.data ?? []
  const skipped = skippedRes.data ?? []

  return {
    onboardingComplete: p.onboarding_complete,
    onboardingProfile: (p.onboarding_profile ?? {}) as Partial<OnboardingProfile>,
    mode: (p.mode ?? 'comfort') as AppMode,
    tagWeights: (p.tag_weights ?? {}) as TagWeights,
    totalRatings: p.total_ratings ?? 0,
    likedIds: liked.map((r) => r.book_id as string),
    likedBooksList: liked.map((r) => r.book_data as Book),
    skippedEntries: skipped.map((r) => ({
      id: r.book_id as string,
      skippedAt: r.skipped_at as number,
    })),
  }
}

/** Crea o aggiorna la riga profilo dell'utente. */
export async function upsertProfile(userId: string, data: {
  onboardingComplete: boolean
  onboardingProfile: Partial<OnboardingProfile>
  mode: AppMode
  tagWeights: TagWeights
  totalRatings: number
}): Promise<void> {
  const { error } = await supabase.from('profiles').upsert({
    user_id: userId,
    onboarding_complete: data.onboardingComplete,
    onboarding_profile: data.onboardingProfile,
    mode: data.mode,
    tag_weights: data.tagWeights,
    total_ratings: data.totalRatings,
  })
  if (error) console.error('[useProfile] upsertProfile error:', error)
}

/** Aggiunge un libro ai piaciuti dell'utente. */
export async function insertLikedBook(userId: string, book: Book): Promise<void> {
  const { error } = await supabase.from('liked_books').upsert({
    user_id: userId,
    book_id: book.id,
    book_data: book,
  })
  if (error) console.error('[useProfile] insertLikedBook error:', error)
}

/** Rimuove un libro dai piaciuti dell'utente. */
export async function deleteLikedBook(userId: string, bookId: string): Promise<void> {
  const { error } = await supabase
    .from('liked_books')
    .delete()
    .eq('user_id', userId)
    .eq('book_id', bookId)
  if (error) console.error('[useProfile] deleteLikedBook error:', error)
}

/** Inserisce o aggiorna uno skip (con il contatore di valutazioni al momento dello skip). */
export async function upsertSkippedBook(userId: string, bookId: string, skippedAt: number): Promise<void> {
  const { error } = await supabase.from('skipped_books').upsert({
    user_id: userId,
    book_id: bookId,
    skipped_at: skippedAt,
  })
  if (error) console.error('[useProfile] upsertSkippedBook error:', error)
}
