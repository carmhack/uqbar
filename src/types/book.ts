export interface Book {
  id: string
  title: string
  author: string
  year: number
  original_language: string
  author_nationality: string
  historical_period: string
  genres: string[]
  themes: string[]
  mood: string[]
  style: string[]
  pacing: 'slow' | 'moderate' | 'fast' | 'medium'
  length: 'short' | 'medium' | 'long'
  narrative_perspective: string
  setting_type: string
  target_audience: string
  complexity: 'accessible' | 'moderate' | 'challenging'
  series: 'standalone' | 'series'
}

export interface OnboardingProfile {
  lovedBooks: Book[]
  moodAxes: Record<string, number>  // valori 1–5, default 3 = neutro
  pacing: string
  length: string
  complexity: string
  defaultMode: 'comfort' | 'discovery'
}

export type AppMode = 'comfort' | 'discovery'
