import { err, ok, type Result } from '../result.ts';
import { reachesThreshold, toHundredths, toPercentage, unitsToPoints } from './exact-score.ts';
import { scoreQuestion, type QuestionOutcome, type ScorableQuestion } from './score-question.ts';
import { ScoringError } from './scoring-error.ts';

export interface AttemptScoreInput {
  /** Toutes les questions retenues pour la tentative, y compris celles jamais atteintes. */
  readonly questions: readonly ScorableQuestion[];
  /** Réponses choisies par question. Une question absente est sans réponse. */
  readonly selections: ReadonlyMap<string, ReadonlySet<string>>;
  /** Pourcentage de 0 à 100. */
  readonly passThreshold: number;
}

export interface QuestionScore {
  readonly questionId: string;
  readonly outcome: QuestionOutcome;
  /** Arrondi : la somme de ces valeurs peut différer du score de la tentative. */
  readonly score: number;
  readonly maxScore: number;
}

export interface AttemptScore {
  readonly questions: readonly QuestionScore[];
  readonly score: number;
  readonly maxScore: number;
  readonly percentage: number;
  /** Seule source de la réussite : `percentage` est arrondi et peut afficher le seuil sans l'atteindre. */
  readonly passed: boolean;
}

export function scoreAttempt({
  questions,
  selections,
  passThreshold,
}: AttemptScoreInput): Result<AttemptScore, ScoringError> {
  const threshold = toHundredths(passThreshold);
  if (threshold === undefined || threshold < 0 || threshold > 10_000) {
    return err(new ScoringError('scoring/invalid_pass_threshold'));
  }
  if (questions.length === 0) {
    return err(new ScoringError('scoring/no_question'));
  }
  const questionIds = new Set(questions.map((question) => question.id));
  if (questionIds.size !== questions.length) {
    return err(new ScoringError('scoring/duplicate_question'));
  }
  if ([...selections.keys()].some((questionId) => !questionIds.has(questionId))) {
    return err(new ScoringError('scoring/unknown_question'));
  }

  const questionScores: QuestionScore[] = [];
  let units = 0;
  let maximumUnits = 0;
  for (const question of questions) {
    const scored = scoreQuestion(question, selections.get(question.id) ?? new Set());
    if (!scored.ok) {
      return scored;
    }
    units += scored.value.units;
    maximumUnits += scored.value.maximumUnits;
    questionScores.push({
      questionId: question.id,
      outcome: scored.value.outcome,
      score: unitsToPoints(scored.value.units),
      maxScore: unitsToPoints(scored.value.maximumUnits),
    });
  }

  return ok({
    questions: questionScores,
    score: unitsToPoints(units),
    maxScore: unitsToPoints(maximumUnits),
    percentage: toPercentage(units, maximumUnits),
    passed: reachesThreshold(units, maximumUnits, threshold),
  });
}
