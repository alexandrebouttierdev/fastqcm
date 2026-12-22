import type { ScorableAnswer, ScorableQuestion } from '../scoring/score-question.ts';

/** Champs communs aux thèmes, sous-thèmes et séries. Les dates sont en ISO 8601 UTC. */
interface LibraryItem {
  readonly id: string;
  /** Renseignée si l'élément lui-même est archivé, indépendamment de ses parents. */
  readonly archivedAt?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface Theme extends LibraryItem {
  readonly name: string;
  readonly description?: string;
  readonly position: number;
}

export interface Subtheme extends Theme {
  readonly themeId: string;
}

export interface Series extends LibraryItem {
  /** Identité portée par les fichiers JSON (ADR-0010), en minuscules. */
  readonly exchangeId: string;
  readonly subthemeId: string;
  readonly currentVersionId: string;
}

export type Difficulty = 'easy' | 'medium' | 'hard';

/** Version immuable. Elle est remplacée lorsqu'elle n'est plus la version courante de sa série. */
export interface SeriesVersion {
  readonly id: string;
  readonly seriesId: string;
  readonly versionNumber: number;
  readonly title: string;
  readonly difficulty: Difficulty;
  readonly questionCount: number;
  /** Empreinte du contenu hors identifiants, pour retrouver les doublons potentiels. */
  readonly fingerprint: string;
  readonly createdAt: string;
}

export interface SeriesAnswer extends ScorableAnswer {
  readonly exchangeId: string;
  readonly text: string;
}

export interface SeriesQuestion extends ScorableQuestion {
  readonly exchangeId: string;
  readonly text: string;
  readonly explanation?: string;
  readonly categoryIds: readonly string[];
  readonly isDifficult: boolean;
  readonly answers: readonly SeriesAnswer[];
}

export interface SeriesCategory {
  readonly id: string;
  readonly exchangeId: string;
  readonly name: string;
}

export type SeriesTimer =
  | { readonly mode: 'none' }
  | { readonly mode: 'per_question' | 'whole_series'; readonly seconds: number };

/** Contenu complet d'une version, lu et écrit d'un seul bloc. */
export interface SeriesContent {
  readonly title: string;
  readonly description?: string;
  readonly difficulty: Difficulty;
  readonly questionOrder: 'fixed' | 'shuffled';
  readonly answerOrder: 'fixed' | 'shuffled';
  readonly timer: SeriesTimer;
  readonly showExplanations: boolean;
  readonly passThreshold: number;
  readonly categorySelectionMode: 'free' | 'configured' | 'balanced';
  readonly categories: readonly SeriesCategory[];
  readonly questions: readonly SeriesQuestion[];
}
