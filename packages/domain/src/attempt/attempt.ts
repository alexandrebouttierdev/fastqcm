import type { SeriesContent, SeriesQuestion } from '../library/library.ts';
import { err, ok, type Result } from '../result.ts';
import { scoreAttempt, type AttemptScore } from '../scoring/score-attempt.ts';
import { scoreQuestion } from '../scoring/score-question.ts';
import { ScoringError } from '../scoring/scoring-error.ts';
import { AttemptError } from './attempt-error.ts';
import { shuffle, type Random } from './shuffle.ts';

/**
 * - `classic` et `training` : une question à la fois, sans retour ; réponses définitives.
 * - `exam` : navigation libre et réponses modifiables jusqu'à la remise de la copie.
 *
 * Classique et entraînement ne diffèrent que par le moment de la correction (ADR-0016, ADR-0017).
 */
export type AttemptMode = 'classic' | 'exam' | 'training';
export type AttemptStatus = 'in_progress' | 'paused' | 'completed' | 'abandoned';

export interface AttemptQuestion {
  readonly questionId: string;
  /** Réponses dans l'ordre présenté. */
  readonly answerIds: readonly string[];
  /** Réponses enregistrées, définitives sauf en examen. Vide : question sans réponse. */
  readonly selectedAnswerIds: readonly string[];
  readonly timeSpentMs: number;
  /** Marquage « à revoir », propre à l'examen. */
  readonly isFlagged?: boolean;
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
  /** Début de la mesure en cours. Absent si la partie n'est pas `in_progress` ou plus affichée. */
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
  readonly mode: AttemptMode;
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

/**
 * Enregistre la réponse à la question présentée, sans la quitter. Elle est définitive, sauf en
 * examen, où elle remplace la précédente et où une sélection vide l'efface.
 */
export function answerQuestion(
  attempt: Attempt,
  { questionId, answerIds, content, now }: AnswerInput,
): Result<Attempt, AttemptError | ScoringError> {
  const current = readCurrentQuestion(attempt, questionId);
  if (!current.ok) {
    return current;
  }
  if (attempt.mode !== 'exam') {
    if (current.value.selectedAnswerIds.length > 0) {
      return err(new AttemptError('attempt/already_answered'));
    }
    if (answerIds.length === 0) {
      return err(new AttemptError('attempt/no_selection'));
    }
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

export interface ToggleInput {
  readonly questionId: string;
  readonly answerId: string;
  readonly content: SeriesContent;
  readonly now: Date;
}

/**
 * Examen : coche ou décoche une réponse à partir de la sélection enregistrée. Hors réponses
 * multiples, la réponse cochée remplace la précédente.
 */
export function toggleAnswer(
  attempt: Attempt,
  { questionId, answerId, content, now }: ToggleInput,
): Result<Attempt, AttemptError | ScoringError> {
  const current = readExamQuestion(attempt, questionId);
  if (!current.ok) {
    return current;
  }
  const { selectedAnswerIds } = current.value;
  const isMultiple =
    content.questions.find(({ id }) => id === questionId)?.type === 'multiple_choice';
  const kept = isMultiple ? selectedAnswerIds : [];
  const answerIds = selectedAnswerIds.includes(answerId)
    ? kept.filter((id) => id !== answerId)
    : [...kept, answerId];
  return answerQuestion(attempt, { questionId, answerIds, content, now });
}

export interface AdvanceInput {
  readonly questionId: string;
  readonly content: SeriesContent;
  readonly now: Date;
}

/**
 * Quitte définitivement la question présentée, répondue ou non. Après la dernière, la partie est
 * terminée et son score enregistré. Refusé en examen, où seule la remise termine la partie.
 */
export function advanceAttempt(
  attempt: Attempt,
  { questionId, content, now }: AdvanceInput,
): Result<Attempt, AttemptError | ScoringError> {
  const current = readCurrentQuestion(attempt, questionId);
  if (!current.ok) {
    return current;
  }
  if (attempt.mode === 'exam') {
    return err(new AttemptError('attempt/not_allowed_in_mode'));
  }
  const timed = measureTime(attempt, now);
  return timed.position < timed.questions.length - 1
    ? ok({ ...timed, position: timed.position + 1 })
    : completeAttempt(timed, content);
}

export interface GoToInput {
  readonly questionId: string;
  readonly targetQuestionId: string;
  readonly now: Date;
}

/** Examen : présente une autre question, dans n'importe quel ordre. */
export function goToQuestion(
  attempt: Attempt,
  { questionId, targetQuestionId, now }: GoToInput,
): Result<Attempt, AttemptError> {
  const current = readExamQuestion(attempt, questionId);
  if (!current.ok) {
    return current;
  }
  const position = attempt.questions.findIndex((entry) => entry.questionId === targetQuestionId);
  return position === -1
    ? err(new AttemptError('attempt/unknown_question'))
    : ok({ ...measureTime(attempt, now), position });
}

export interface FlagInput {
  readonly questionId: string;
  readonly isFlagged: boolean;
  readonly now: Date;
}

/** Examen : marque la question présentée « à revoir », ou retire la marque. */
export function flagQuestion(
  attempt: Attempt,
  { questionId, isFlagged, now }: FlagInput,
): Result<Attempt, AttemptError> {
  const current = readExamQuestion(attempt, questionId);
  if (!current.ok) {
    return current;
  }
  const timed = measureTime(attempt, now);
  return ok({
    ...timed,
    questions: replaceCurrent(timed, (entry) => ({ ...entry, isFlagged })),
  });
}

/** Examen : rend la copie, complète ou non. Les questions sans réponse valent 0 point. */
export function submitExam(
  attempt: Attempt,
  { questionId, content, now }: AdvanceInput,
): Result<Attempt, AttemptError | ScoringError> {
  const current = readExamQuestion(attempt, questionId);
  return current.ok ? completeAttempt(measureTime(attempt, now), content) : current;
}

export function pauseAttempt(attempt: Attempt, now: Date): Result<Attempt, AttemptError> {
  return attempt.status === 'in_progress'
    ? ok({ ...stopClock(measureTime(attempt, now)), status: 'paused' })
    : err(new AttemptError('attempt/not_in_progress'));
}

/**
 * Arrête la mesure du temps sans mettre la partie en pause : l'application n'est plus affichée.
 * `resumeAttempt` la relance.
 */
export function suspendClock(attempt: Attempt, now: Date): Result<Attempt, AttemptError> {
  return attempt.status === 'in_progress'
    ? ok(stopClock(measureTime(attempt, now)))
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

/** Durée de jeu, sans les pauses ni le temps où l'application n'était pas affichée. */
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

function readExamQuestion(
  attempt: Attempt,
  questionId: string,
): Result<AttemptQuestion, AttemptError> {
  const current = readCurrentQuestion(attempt, questionId);
  return current.ok && attempt.mode !== 'exam'
    ? err(new AttemptError('attempt/not_allowed_in_mode'))
    : current;
}

function completeAttempt(timed: Attempt, content: SeriesContent): Result<Attempt, ScoringError> {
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
