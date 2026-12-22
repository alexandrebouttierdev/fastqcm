import { AppError } from '../app-error.ts';

export type AttemptErrorCode =
  | 'attempt/not_found'
  | 'attempt/series_unavailable'
  | 'attempt/not_in_progress'
  | 'attempt/already_ended'
  | 'attempt/not_current_question'
  | 'attempt/unknown_question'
  | 'attempt/not_allowed_in_mode'
  | 'attempt/already_answered'
  | 'attempt/no_selection';

export class AttemptError extends AppError<AttemptErrorCode> {}
