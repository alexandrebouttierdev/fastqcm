import { AppError } from '../app-error.ts';

export type AttemptErrorCode =
  | 'attempt/not_found'
  | 'attempt/series_unavailable'
  | 'attempt/not_in_progress'
  | 'attempt/already_ended'
  | 'attempt/not_current_question'
  | 'attempt/already_answered'
  | 'attempt/no_selection';

export class AttemptError extends AppError<AttemptErrorCode> {}
