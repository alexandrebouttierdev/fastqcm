export { AppError, type AppErrorOptions, type ErrorDetails } from './app-error.ts';
export { err, ok, type Err, type Ok, type Result } from './result.ts';
export {
  scoreAttempt,
  type AttemptScore,
  type AttemptScoreInput,
  type QuestionScore,
} from './scoring/score-attempt.ts';
export type {
  QuestionOutcome,
  QuestionType,
  ScorableAnswer,
  ScorableQuestion,
} from './scoring/score-question.ts';
export { ScoringError, type ScoringErrorCode } from './scoring/scoring-error.ts';
export {
  LIBRARY_LIMITS,
  isSameName,
  parseItemDetails,
  type ItemDetails,
} from './library/item-details.ts';
export { LibraryError, type LibraryErrorCode } from './library/library-error.ts';
export type {
  Difficulty,
  Series,
  SeriesAnswer,
  SeriesCategory,
  SeriesContent,
  SeriesQuestion,
  SeriesTimer,
  SeriesVersion,
  Subtheme,
  Theme,
} from './library/library.ts';
export { hasUnsupportedCharacter } from './text.ts';
export {
  abandonAttempt,
  advanceAttempt,
  answerQuestion,
  getElapsedMs,
  goToQuestion,
  flagQuestion,
  pauseAttempt,
  resumeAttempt,
  scorePlayedAttempt,
  startAttempt,
  submitExam,
  suspendClock,
  toggleAnswer,
  type Attempt,
  type AttemptMode,
  type AttemptQuestion,
  type AttemptStatus,
} from './attempt/attempt.ts';
export { AttemptError, type AttemptErrorCode } from './attempt/attempt-error.ts';
export type { Random } from './attempt/shuffle.ts';
