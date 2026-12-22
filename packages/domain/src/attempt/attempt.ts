import type { SeriesContent, SeriesQuestion } from '../library/library.ts';
import { err, ok, type Result } from '../result.ts';
import { scoreAttempt, type AttemptScore } from '../scoring/score-attempt.ts';
import { scoreQuestion } from '../scoring/score-question.ts';
import { ScoringError } from '../scoring/scoring-error.ts';
import { AttemptError } from './attempt-error.ts';
import { shuffle, type Random } from './shuffle.ts';

/** Seul mode développé. Les règles de ce fichier sont les siennes (ADR-0016). */
export type AttemptMode = 'classic';
export type AttemptStatus = 'in_progress' | 'paused' | 'completed' | 'abandoned';

export interface AttemptQuestion {
  readonly questionId: string;
  /** Réponses dans l'ordre présenté. */
  readonly answerIds: readonly string[];
  /** Réponses validées, définitives. Vide : question sans réponse. */
  readonly selectedAnswerIds: readonly string[];
  readonly timeSpentMs: number;
}

/** Partie jouée sur une version immuable. Les dates sont en ISO 8601 UTC. */
export interface Attempt {
  readonly id: string;
  readonly seriesId: string;
  readonly seriesVersionId: string;
  readonly mode: AttemptMode;
  readonly status: AttemptStatus;
  /** Questions dans l'ordre présenté. */
  readonly questions: readonly AttemptQuestion[];
  /** Index de la question présentée. */
  readonly position: number;
  /** Début de la mesure en cours, présent uniquement si la partie est `in_progress`. */
  readonly clockStartedAt?: string;
  readonly startedAt: string;
  readonly updatedAt: string;
  readonly completedAt?: string;
  /** Présents uniquement si la partie est `completed`. */
  readonly score?: number;
  readonly maxScore?: number;
}

export interface AttemptStart {
  readonly id: string;
  readonly seriesId: string;
  readonly seriesVersionId: string;
  readonly content: SeriesContent;
  readonly random: Random;
  readonly now: Date;
}

/** Fixe l'ordre de toute la partie : il est enregistré, jamais recalculé. */
export function startAttempt({ content, random, now, ...identity }: AttemptStart): Attempt {
  const questions =
    content.questionOrder === 'shuffled' ? shuffle(content.questions, random) : content.questions;
  const date = now.toISOString();

  return {
    ...identity,
    mode: 'classic',
    status: 'in_progress',
    questions: questions.map((question) => ({
      questionId: question.id,
      answerIds: orderAnswers(question, content, random).map(({ id }) => id),
      selectedAnswerIds: [],
      timeSpentMs: 0,
    })),
    position: 0,
    clockStartedAt: date,
    startedAt: date,
    updatedAt: date,
  };
}

export interface AnswerInput {
  /** Question vue par le joueur : protège d'une partie avancée dans un autre onglet. */
  readonly questionId: string;
  readonly answerIds: readonly string[];
  readonly content: SeriesContent;
  readonly now: Date;
}

/** Valide définitivement la réponse à la question présentée, sans passer à la suivante. */
export function answerQuestion(
  attempt: Attempt,
  { questionId, answerIds, content, now }: AnswerInput,
): Result<Attempt, AttemptError | ScoringError> {
  const current = readCurrentQuestion(attempt, questionId);
  if (!current.ok) {
    return current;
  }
  if (current.value.selectedAnswerIds.length > 0) {
    return err(new AttemptError('attempt/already_answered'));
  }
  if (answerIds.length === 0) {
    return err(new AttemptError('attempt/no_selection'));
  }
  const question = content.questions.find(({ id }) => id === questionId);
  if (question === undefined) {
    return err(new ScoringError('scoring/unknown_question', { details: { questionId } }));
  }
  const selection = new Set(answerIds);
  const scored = scoreQuestion(question, selection);
  if (!scored.ok) {
    return scored;
  }

  const timed = measureTime(attempt, now);
  return ok({
    ...timed,
    questions: replaceCurrent(timed, (entry) => ({
      ...entry,
      selectedAnswerIds: entry.answerIds.filter((id) => selection.has(id)),
    })),
  });
}

export interface AdvanceInput {
  readonly questionId: string;
  readonly content: SeriesContent;
  readonly now: Date;
}

/**
 * Quitte définitivement la question présentée, répondue ou non. Après la dernière, la partie est
 * terminée et son score enregistré.
 */
export function advanceAttempt(
  attempt: Attempt,
  { questionId, content, now }: AdvanceInput,
): Result<Attempt, AttemptError | ScoringError> {
  const current = readCurrentQuestion(attempt, questionId);
  if (!current.ok) {
    return current;
  }
  const timed = measureTime(attempt, now);
  if (timed.position < timed.questions.length - 1) {
    return ok({ ...timed, position: timed.position + 1 });
  }
  const scored = scorePlayedAttempt(timed, content);
  if (!scored.ok) {
    return scored;
  }
  return ok({
    ...stopClock(timed),
    status: 'completed',
    completedAt: timed.updatedAt,
    score: scored.value.score,
    maxScore: scored.value.maxScore,
  });
}

export function pauseAttempt(attempt: Attempt, now: Date): Result<Attempt, AttemptError> {
  return attempt.status === 'in_progress'
    ? ok({ ...stopClock(measureTime(attempt, now)), status: 'paused' })
    : err(new AttemptError('attempt/not_in_progress'));
}

/**
 * Reprend une partie en pause, ou fermée brutalement. Dans ce second cas, le temps écoulé depuis la
 * dernière action enregistrée n'est pas compté : rien ne dit que la partie était encore affichée.
 */
export function resumeAttempt(attempt: Attempt, now: Date): Result<Attempt, AttemptError> {
  if (isEnded(attempt)) {
    return err(new AttemptError('attempt/already_ended'));
  }
  const date = now.toISOString();
  return ok({ ...attempt, status: 'in_progress', clockStartedAt: date, updatedAt: date });
}

/** Abandon définitif, sans score. */
export function abandonAttempt(attempt: Attempt, now: Date): Result<Attempt, AttemptError> {
  return isEnded(attempt)
    ? err(new AttemptError('attempt/already_ended'))
    : ok({ ...stopClock(measureTime(attempt, now)), status: 'abandoned' });
}

/** Score détaillé, recalculé depuis les réponses et la version jouée (ADR-0012). */
export function scorePlayedAttempt(
  { questions }: Pick<Attempt, 'questions'>,
  content: SeriesContent,
): Result<AttemptScore, ScoringError> {
  return scoreAttempt({
    questions: content.questions,
    selections: new Map(
      questions.map(({ questionId, selectedAnswerIds }) => [
        questionId,
        new Set(selectedAnswerIds),
      ]),
    ),
    passThreshold: content.passThreshold,
  });
}

/** Durée de jeu, pauses exclues. */
export function getElapsedMs({ questions }: Pick<Attempt, 'questions'>): number {
  return questions.reduce((total, { timeSpentMs }) => total + timeSpentMs, 0);
}

/** « Vrai » est toujours présenté avant « Faux ». */
function orderAnswers(
  { type, answers }: SeriesQuestion,
  { answerOrder }: SeriesContent,
  random: Random,
) {
  return answerOrder === 'shuffled' && type !== 'true_false' ? shuffle(answers, random) : answers;
}

function readCurrentQuestion(
  { status, questions, position }: Attempt,
  questionId: string,
): Result<AttemptQuestion, AttemptError> {
  if (status !== 'in_progress') {
    return err(new AttemptError('attempt/not_in_progress'));
  }
  const current = questions[position];
  return current?.questionId === questionId
    ? ok(current)
    : err(new AttemptError('attempt/not_current_question'));
}

function isEnded({ status }: Attempt): boolean {
  return status === 'completed' || status === 'abandoned';
}

/** Ajoute à la question présentée le temps écoulé, puis relance la mesure. */
function measureTime(attempt: Attempt, now: Date): Attempt {
  const date = now.toISOString();
  if (attempt.clockStartedAt === undefined) {
    return { ...attempt, updatedAt: date };
  }
  // L'horloge de l'appareil peut reculer.
  const elapsedMs = Math.max(0, now.getTime() - Date.parse(attempt.clockStartedAt));
  return {
    ...attempt,
    questions: replaceCurrent(attempt, (entry) => ({
      ...entry,
      timeSpentMs: entry.timeSpentMs + elapsedMs,
    })),
    clockStartedAt: date,
    updatedAt: date,
  };
}

function stopClock(attempt: Attempt): Attempt {
  const stopped: { -readonly [Key in keyof Attempt]: Attempt[Key] } = { ...attempt };
  delete stopped.clockStartedAt;
  return stopped;
}

function replaceCurrent(
  { questions, position }: Attempt,
  replace: (entry: AttemptQuestion) => AttemptQuestion,
): AttemptQuestion[] {
  return questions.map((entry, index) => (index === position ? replace(entry) : entry));
}
