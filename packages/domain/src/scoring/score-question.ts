import { err, ok, type Result } from '../result.ts';
import { hundredthsToUnits, toHundredths } from './exact-score.ts';
import { ScoringError } from './scoring-error.ts';

export type QuestionType = 'single_choice' | 'multiple_choice' | 'true_false';

export interface ScorableAnswer {
  readonly id: string;
  readonly isCorrect: boolean;
}

/** Ce que le barème doit connaître d'une question, sans ses textes. */
export interface ScorableQuestion {
  readonly id: string;
  readonly type: QuestionType;
  readonly answers: readonly ScorableAnswer[];
  readonly points: number;
  readonly penaltyPerWrongSelection: number;
}

/**
 * - `correct` : exactement les bonnes réponses.
 * - `partially_correct` : des points, sans être exacte. Cocher toutes les réponses en fait partie,
 *   même lorsque le barème accorde alors tous les points.
 * - `incorrect` : réponse donnée, sans aucun point.
 * - `unanswered` : aucune réponse sélectionnée.
 */
export type QuestionOutcome = 'correct' | 'partially_correct' | 'incorrect' | 'unanswered';

export interface ExactQuestionScore {
  readonly outcome: QuestionOutcome;
  readonly units: number;
  readonly maximumUnits: number;
}

const MINIMUM_ANSWERS = 2;
const MAXIMUM_ANSWERS = 8;
/** Bornes du contrat, en centièmes. Elles gardent tous les calculs dans les entiers sûrs. */
const MAXIMUM_POINTS = 100_000;
const MAXIMUM_PENALTY = 99_999_999;

/** Barème normatif (docs/JSON_SCHEMA.md § 4). */
export function scoreQuestion(
  question: ScorableQuestion,
  selection: ReadonlySet<string>,
): Result<ExactQuestionScore, ScoringError> {
  const details = { questionId: question.id };
  const scale = readScale(question);
  if (scale === undefined) {
    return err(new ScoringError('scoring/invalid_question', { details }));
  }

  const selected = question.answers.filter((answer) => selection.has(answer.id));
  if (selected.length !== selection.size) {
    return err(new ScoringError('scoring/unknown_answer', { details }));
  }
  if (question.type !== 'multiple_choice' && selection.size > 1) {
    return err(new ScoringError('scoring/too_many_selections', { details }));
  }

  const maximumUnits = hundredthsToUnits(scale.points);
  if (selection.size === 0) {
    return ok({ outcome: 'unanswered', units: 0, maximumUnits });
  }

  const correctCount = question.answers.filter((answer) => answer.isCorrect).length;
  const correctSelected = selected.filter((answer) => answer.isCorrect).length;
  const wrongSelected = selected.length - correctSelected;
  const units = Math.max(
    0,
    (maximumUnits / correctCount) * correctSelected -
      hundredthsToUnits(scale.penalty) * wrongSelected,
  );

  return ok({
    outcome: toOutcome(correctSelected === correctCount && wrongSelected === 0, units),
    units,
    maximumUnits,
  });
}

function toOutcome(isExact: boolean, units: number): QuestionOutcome {
  if (isExact) {
    return 'correct';
  }
  return units > 0 ? 'partially_correct' : 'incorrect';
}

/** Barème en centièmes, ou `undefined` si la question n'est pas jouable. */
function readScale(question: ScorableQuestion): { points: number; penalty: number } | undefined {
  const points = toHundredths(question.points);
  const penalty = toHundredths(question.penaltyPerWrongSelection);
  const isPlayable =
    points !== undefined &&
    points >= 1 &&
    points <= MAXIMUM_POINTS &&
    penalty !== undefined &&
    penalty >= 0 &&
    penalty <= MAXIMUM_PENALTY &&
    hasPlayableAnswers(question);

  return isPlayable ? { points, penalty } : undefined;
}

function hasPlayableAnswers({ type, answers }: ScorableQuestion): boolean {
  const maximum = type === 'true_false' ? 2 : MAXIMUM_ANSWERS;
  if (answers.length < MINIMUM_ANSWERS || answers.length > maximum) {
    return false;
  }
  if (new Set(answers.map((answer) => answer.id)).size !== answers.length) {
    return false;
  }
  const correctCount = answers.filter((answer) => answer.isCorrect).length;
  return type === 'multiple_choice'
    ? correctCount >= 1 && correctCount < answers.length
    : correctCount === 1;
}
