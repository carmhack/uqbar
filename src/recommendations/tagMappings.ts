/**
 * Mapping degli assi atmosfera dell'onboarding → tag del vocabolario chiuso.
 * L'asse va da 1 a 5; il valore 3 è neutro (nessun segnale).
 * I valori < 3 rafforzano i tag "low", i valori > 3 quelli "high".
 */

export interface AxisMapping {
  key: string
  tagsLow: string[]
  tagsHigh: string[]
}

export const AXIS_MAPPINGS: AxisMapping[] = [
  {
    key: 'tone',
    tagsLow:  ['dark', 'bleak', 'unsettling', 'haunting', 'eerie', 'claustrophobic'],
    tagsHigh: ['hopeful', 'uplifting', 'warm', 'whimsical', 'playful'],
  },
  {
    key: 'energy',
    tagsLow:  ['slow', 'contemplative', 'dreamy', 'lyrical'],
    tagsHigh: ['fast', 'tense', 'suspenseful', 'intense', 'visceral'],
  },
  {
    key: 'register',
    tagsLow:  ['psychological', 'dense', 'erudite', 'stream_of_consciousness'],
    tagsHigh: ['humorous', 'sardonic', 'ironic', 'absurd', 'satire', 'absurdist'],
  },
  {
    key: 'scope',
    tagsLow:  ['first_person', 'third_person_limited', 'diary_form', 'confessional'],
    tagsHigh: ['multiple_pov', 'epic', 'third_person_omniscient'],
  },
]

/** Pesi usati dal dotProduct per ogni dimensione semantica. */
export const TAG_WEIGHTS = {
  genre:      1.0,
  mood:       0.9,
  style:      0.7,
  pacing:     0.8,
  length:     0.8,
  complexity: 0.6,
} as const

/** Pesi usati quando si costruisce il profilo dall'onboarding (libri amati). */
export const ONBOARDING_BOOK_WEIGHTS = {
  genre:      3,
  mood:       2,
  style:      1.5,
  pacing:     1.5,
  length:     1.5,
  complexity: 1,
} as const

/** Pesi usati quando si aggiorna online dopo un like. */
export const LIKE_UPDATE_WEIGHTS = {
  genre:      1.5,
  mood:       1,
  style:      0.8,
  pacing:     0.5,
  length:     0.5,
  complexity: 0.4,
} as const

/** Penalità applicata dopo uno skip (valore assoluto). */
export const SKIP_PENALTY = {
  genre: 0.3,
  mood:  0.2,
} as const
