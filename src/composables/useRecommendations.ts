/**
 * useRecommendations - thin composable wrapper.
 *
 * Per cambiare algoritmo: sostituire o estendere RecommendationEngine,
 * senza toccare questo file né lo store.
 */

import type { Book, OnboardingProfile, AppMode } from '@/types/book'
import { contentBasedEngine } from '@/recommendations/ContentBasedEngine'
import type { TagWeights } from '@/recommendations/ContentBasedEngine'

export type { TagWeights }

export function buildProfileVector(profile: OnboardingProfile) {
  return contentBasedEngine.buildProfile(profile)
}

export function incorporateLike(w: TagWeights, book: Book) {
  return contentBasedEngine.incorporateLike(w, book)
}

export function incorporateUnlike(w: TagWeights, book: Book) {
  return contentBasedEngine.incorporateUnlike(w, book)
}

export function incorporateSkip(w: TagWeights, book: Book) {
  return contentBasedEngine.incorporateSkip(w, book)
}

export function scoreBook(w: TagWeights, book: Book) {
  return contentBasedEngine.score(w, book)
}

export function rankBooks(books: Book[], w: TagWeights, mode: AppMode) {
  return contentBasedEngine.rank(books, w, mode)
}

