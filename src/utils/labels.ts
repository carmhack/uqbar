/**
 * Dizionari di traduzione per i valori del dataset libri.
 * Usati da DiscoveryView, ProfileView e OnboardingView.
 */

export const PERIOD_LABELS: Record<string, string> = {
  ancient: 'Antico',
  medieval: 'Medievale',
  renaissance: 'Rinascimento',
  early_modern: 'Prima età moderna',
  '19th_century': '\'800',
  early_20th_century: 'Inizio \'900',
  mid_20th_century: 'Metà \'900',
  late_20th_century: 'Fine \'900',
  contemporary: 'Contemporaneo',
}

export const NAT_LABELS: Record<string, string> = {
  italian: 'Italiano', american: 'Americano', british: 'Britannico',
  french: 'Francese', german: 'Tedesco', russian: 'Russo', spanish: 'Spagnolo',
  austrian: 'Austriaco', portuguese: 'Portoghese', irish: 'Irlandese',
  scandinavian: 'Scandinavo', dutch: 'Olandese', belgian: 'Belga',
  latin_american: 'Latinoamericano', japanese: 'Giapponese',
  greek: 'Greco', turkish: 'Turco', swedish: 'Svedese', norwegian: 'Norvegese',
  polish: 'Polacco', czech: 'Ceco', hungarian: 'Ungherese', swiss: 'Svizzero',
  african: 'Africano', arabic: 'Arabo', indian: 'Indiano', chinese: 'Cinese',
  korean: 'Coreano', canadian: 'Canadese', australian: 'Australiano',
  eastern_european: 'Est europeo', middle_eastern: 'Medio Oriente',
}

export const GENRE_LABELS: Record<string, string> = {
  literary_fiction: 'Narrativa',
  historical_fiction: 'Storico',
  fantasy: 'Fantasy',
  science_fiction: 'Fantascienza',
  horror: 'Horror',
  thriller: 'Thriller',
  mystery: 'Giallo',
  crime: 'Noir',
  noir: 'Noir',
  romance: 'Romance',
  contemporary_fiction: 'Contemporanea',
  magical_realism: 'Realismo magico',
  graphic_novel: 'Graphic novel',
  essay: 'Saggio',
  biography: 'Biografia',
  autobiography: 'Autobiografia',
  memoir: 'Memoir',
  travel: 'Viaggio',
  philosophy: 'Filosofia',
  poetry: 'Poesia',
  drama: 'Dramma',
  short_stories: 'Racconti',
  adventure: 'Avventura',
  dystopia: 'Distopia',
  utopia: 'Utopia',
  satire: 'Satira',
  western: 'Western',
  young_adult: 'Young adult',
  children: 'Ragazzi',
  self_help: 'Crescita personale',
  psychology: 'Psicologia',
  sociology: 'Sociologia',
  political: 'Politico',
  war: 'Guerra',
  spy: 'Spionaggio',
  gothic: 'Gotico',
  surrealism: 'Surrealismo',
  absurdist: 'Assurdo',
  nature_writing: 'Natura',
  classic: 'Classico',
  coming_of_age: 'Crescita',
  postmodern: 'Postmoderno',
}

export const MOOD_LABELS: Record<string, string> = {
  melancholic: 'malinconico', dark: 'oscuro', atmospheric: 'atmosferico',
  tense: 'teso', suspenseful: 'suspense', hopeful: 'speranzoso',
  nostalgic: 'nostalgico', humorous: 'umoristico', whimsical: 'bizzarro',
  lyrical: 'lirico', dreamy: 'onirico', unsettling: 'inquietante',
  uplifting: 'edificante', bittersweet: 'agrodolce', contemplative: 'riflessivo',
  intense: 'intenso', playful: 'giocoso', romantic: 'romantico',
  bleak: 'cupo', mysterious: 'misterioso', eerie: 'sinistro',
  sardonic: 'sardonico', warm: 'caldo', claustrophobic: 'claustrofobico',
  epic: 'epico', absurd: 'assurdo', haunting: 'ossessivo', visceral: 'viscerale',
}

export const PACING_LABELS: Record<string, string> = {
  slow: 'Lento', medium: 'Bilanciato', moderate: 'Bilanciato', fast: 'Rapido',
}

export const LENGTH_LABELS: Record<string, string> = {
  short: 'Breve', medium: 'Medio', long: 'Lungo',
}

export const COMPLEXITY_LABELS: Record<string, string> = {
  accessible: 'Scorrevole', moderate: 'Denso', challenging: 'Esigente',
}

export const STYLE_LABELS: Record<string, string> = {
  minimalist: 'Minimalista',
  maximalist: 'Massimalista',
  dense: 'Denso',
  accessible: 'Accessibile',
  experimental: 'Sperimentale',
  stream_of_consciousness: 'Flusso di coscienza',
  fragmented: 'Frammentato',
  non_linear: 'Non lineare',
  linear: 'Lineare',
  descriptive: 'Descrittivo',
  dialogue_driven: 'Dialogico',
  poetic: 'Poetico',
  dry: 'Asciutto',
  ironic: 'Ironico',
  psychological: 'Psicologico',
  immersive: 'Immersivo',
  sparse: 'Scarno',
  erudite: 'Erudito',
  colloquial: 'Colloquiale',
  unreliable_narrator: 'Narratore inaffidabile',
  epistolary: 'Epistolare',
  visceral: 'Viscerale',
  diary_form: 'Forma diaristica',
  lyrical: 'Lirico',
  confessional: 'Confessionale',
}

export const MODE_LABELS: Record<string, string> = {
  comfort: 'Comfort', discovery: 'Scoperta',
}

export const CONTINENT_LABELS: Record<string, string> = {
  europe:   'Europa',
  americas: 'Americhe',
  asia:     'Asia e Pacifico',
  africa:   'Africa e Medio Oriente',
}

/** Mappa nazionalità → continente */
export const NAT_TO_CONTINENT: Record<string, string> = {
  italian: 'europe', british: 'europe', french: 'europe', german: 'europe',
  russian: 'europe', spanish: 'europe', austrian: 'europe', portuguese: 'europe',
  irish: 'europe', scandinavian: 'europe', dutch: 'europe', belgian: 'europe',
  greek: 'europe', turkish: 'europe', polish: 'europe', czech: 'europe',
  hungarian: 'europe', swiss: 'europe', eastern_european: 'europe',
  american: 'americas', latin_american: 'americas', canadian: 'americas',
  japanese: 'asia', chinese: 'asia', indian: 'asia', korean: 'asia',
  australian: 'asia',
  african: 'africa', arabic: 'africa', middle_eastern: 'africa',
}

/** Fallback: converte snake_case in leggibile se non in dizionario */
export function labelOrFallback(map: Record<string, string>, key: string): string {
  return map[key] ?? key.replace(/_/g, ' ')
}
