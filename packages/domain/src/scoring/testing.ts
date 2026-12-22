import type { QuestionType, ScorableQuestion } from './score-question.ts';

/** Construit une question : `+` pour une bonne réponse, `-` pour une mauvaise ; ids `a`, `b`, `c`… */
export function buildQuestion(
  type: QuestionType,
  answers: string,
  { id = 'q', points = 1, penalty = 0 } = {},
): ScorableQuestion {
  return {
    id,
    type,
    points,
    penaltyPerWrongSelection: penalty,
    answers: Array.from(answers, (mark, index) => ({
      id: String.fromCharCode(97 + index),
      isCorrect: mark === '+',
    })),
  };
}

export function select(answerIds: string): ReadonlySet<string> {
  return new Set(Array.from(answerIds));
}
