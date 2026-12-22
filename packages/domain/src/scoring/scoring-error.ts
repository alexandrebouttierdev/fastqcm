import { AppError } from '../app-error.ts';

export type ScoringErrorCode =
  | 'scoring/no_question'
  | 'scoring/duplicate_question'
  | 'scoring/invalid_question'
  | 'scoring/invalid_pass_threshold'
  | 'scoring/unknown_question'
  | 'scoring/unknown_answer'
  | 'scoring/too_many_selections';

/** Données incohérentes : le moteur les refuse et ne corrige jamais. */
export class ScoringError extends AppError<ScoringErrorCode> {}
