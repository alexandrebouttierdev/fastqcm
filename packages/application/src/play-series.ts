import {
  abandonAttempt,
  advanceAttempt,
  answerQuestion,
  AttemptError,
  err,
  getElapsedMs,
  ok,
  pauseAttempt,
  resumeAttempt,
  scorePlayedAttempt,
  startAttempt,
  type Attempt,
  type QuestionOutcome,
  type QuestionType,
  type Random,
  type Result,
  type ScoringError,
  type SeriesContent,
  type SeriesQuestion,
} from '@fastqcm/domain';
import type {
  LibraryDependencies,
  LibraryReader,
  LibraryStoreError,
  LibraryWriter,
} from './library-store.ts';
import { summarizeSeries } from './list-library.ts';

export interface AttemptDependencies extends LibraryDependencies {
  readonly random: Random;
}

/** Question présentée. Elle ne dit pas quelles réponses sont bonnes : la correction vient à la fin. */
export interface PresentedQuestion {
  readonly id: string;
  readonly type: QuestionType;
  readonly text: string;
  readonly answers: readonly { readonly id: string; readonly text: string }[];
  /** Réponses déjà validées ; vide tant que la question est sans réponse. */
  readonly selectedAnswerIds: readonly string[];
}

export interface AttemptInProgress {
  readonly status: 'in_progress';
  readonly attemptId: string;
  readonly title: string;
  /** À partir de 1. */
  readonly questionNumber: number;
  readonly questionCount: number;
  readonly question: PresentedQuestion;
  /** La série prévoit un chronomètre, que le mode classique n'applique pas (ADR-0016). */
  readonly ignoresTimer: boolean;
}

export interface CorrectedQuestion {
  readonly id: string;
  readonly text: string;
  readonly outcome: QuestionOutcome;
  readonly score: number;
  readonly maxScore: number;
  readonly answers: readonly {
    readonly id: string;
    readonly text: string;
    readonly isCorrect: boolean;
    readonly isSelected: boolean;
  }[];
  /** Absente si la question n'en a pas ou si la série les masque. */
  readonly explanation?: string;
}

export interface AttemptResult {
  readonly status: 'completed';
  readonly attemptId: string;
  readonly title: string;
  readonly score: number;
  readonly maxScore: number;
  readonly percentage: number;
  readonly passThreshold: number;
  readonly passed: boolean;
  readonly elapsedMs: number;
  /** Dans l'ordre présenté pendant la partie. */
  readonly questions: readonly CorrectedQuestion[];
}

export type AttemptView = AttemptInProgress | AttemptResult;

type AttemptOutcome<TValue> = Promise<
  Result<TValue, AttemptError | ScoringError | LibraryStoreError>
>;

/**
 * Reprend la partie en cours de la série, ou en commence une sur sa version courante. Une série n'a
 * qu'une partie en cours : répéter l'appel n'en crée pas d'autre.
 */
export function playSeries(
  { store, generateId, now, random }: AttemptDependencies,
  seriesId: string,
): AttemptOutcome<AttemptView> {
  return store.write(async (writer) => {
    const series = await writer.getSeries(seriesId);
    const [summary] = series === undefined ? [] : await summarizeSeries(writer, [series]);
    if (series === undefined || summary === undefined || summary.isHidden) {
      return err(new AttemptError('attempt/series_unavailable'));
    }
    const unfinished = (await writer.listUnfinishedAttempts()).find(
      (attempt) => attempt.seriesId === seriesId,
    );
    const versionId = unfinished?.seriesVersionId ?? series.currentVersionId;
    const content = await getPlayedContent(writer, versionId);
    const attempt =
      unfinished === undefined
        ? ok(
            startAttempt({
              id: generateId(),
              seriesId,
              seriesVersionId: versionId,
              content,
              random,
              now: now(),
            }),
          )
        : resumeAttempt(unfinished, now());
    return save(writer, attempt, content);
  });
}

export function submitAnswer(
  dependencies: Pick<AttemptDependencies, 'store' | 'now'>,
  attemptId: string,
  input: { readonly questionId: string; readonly answerIds: readonly string[] },
): AttemptOutcome<AttemptView> {
  return updateAttempt(dependencies, attemptId, (attempt, content, now) =>
    answerQuestion(attempt, { ...input, content, now }),
  );
}

/** Passe à la suite, que la question ait une réponse ou non. Termine la partie après la dernière. */
export function leaveQuestion(
  dependencies: Pick<AttemptDependencies, 'store' | 'now'>,
  attemptId: string,
  questionId: string,
): AttemptOutcome<AttemptView> {
  return updateAttempt(dependencies, attemptId, (attempt, content, now) =>
    advanceAttempt(attempt, { questionId, content, now }),
  );
}

export function pausePlaying(
  dependencies: Pick<AttemptDependencies, 'store' | 'now'>,
  attemptId: string,
): AttemptOutcome<void> {
  return endPlaying(dependencies, attemptId, pauseAttempt);
}

export function abandonPlaying(
  dependencies: Pick<AttemptDependencies, 'store' | 'now'>,
  attemptId: string,
): AttemptOutcome<void> {
  return endPlaying(dependencies, attemptId, abandonAttempt);
}

function updateAttempt(
  { store, now }: Pick<AttemptDependencies, 'store' | 'now'>,
  attemptId: string,
  change: (
    attempt: Attempt,
    content: SeriesContent,
    now: Date,
  ) => Result<Attempt, AttemptError | ScoringError>,
): AttemptOutcome<AttemptView> {
  return store.write(async (writer) => {
    const attempt = await writer.getAttempt(attemptId);
    if (attempt === undefined) {
      return err(new AttemptError('attempt/not_found'));
    }
    const content = await getPlayedContent(writer, attempt.seriesVersionId);
    return save(writer, change(attempt, content, now()), content);
  });
}

function endPlaying(
  { store, now }: Pick<AttemptDependencies, 'store' | 'now'>,
  attemptId: string,
  change: (attempt: Attempt, now: Date) => Result<Attempt, AttemptError>,
): AttemptOutcome<void> {
  return store.write(async (writer) => {
    const attempt = await writer.getAttempt(attemptId);
    if (attempt === undefined) {
      return err(new AttemptError('attempt/not_found'));
    }
    const changed = change(attempt, now());
    if (!changed.ok) {
      return changed;
    }
    await writer.putAttempt(changed.value);
    return ok(undefined);
  });
}

async function save(
  writer: LibraryWriter,
  attempt: Result<Attempt, AttemptError | ScoringError>,
  content: SeriesContent,
): Promise<Result<AttemptView, AttemptError | ScoringError>> {
  if (!attempt.ok) {
    return attempt;
  }
  await writer.putAttempt(attempt.value);
  return attempt.value.status === 'completed'
    ? toResult(attempt.value, content)
    : ok(toProgress(attempt.value, content));
}

/** Une version n'est jamais supprimée : son absence est une base endommagée, pas un refus. */
async function getPlayedContent(reader: LibraryReader, versionId: string): Promise<SeriesContent> {
  const content = await reader.getContent(versionId);
  if (content === undefined) {
    throw new Error('Played version not found');
  }
  return content;
}

function toProgress(attempt: Attempt, content: SeriesContent): AttemptInProgress {
  const [presented] = present(attempt.questions.slice(attempt.position), content);
  if (presented === undefined) {
    throw new Error('Presented question not found');
  }
  const { question, answers, selectedAnswerIds } = presented;
  return {
    status: 'in_progress',
    attemptId: attempt.id,
    title: content.title,
    questionNumber: attempt.position + 1,
    questionCount: attempt.questions.length,
    question: {
      id: question.id,
      type: question.type,
      text: question.text,
      answers: answers.map(({ id, text }) => ({ id, text })),
      selectedAnswerIds,
    },
    ignoresTimer: content.timer.mode !== 'none',
  };
}

function toResult(attempt: Attempt, content: SeriesContent): Result<AttemptResult, ScoringError> {
  const scored = scorePlayedAttempt(attempt, content);
  if (!scored.ok) {
    return scored;
  }
  const { score, maxScore, percentage, passed, questions } = scored.value;
  const scores = new Map(questions.map((question) => [question.questionId, question]));

  return ok({
    status: 'completed',
    attemptId: attempt.id,
    title: content.title,
    score,
    maxScore,
    percentage,
    passThreshold: content.passThreshold,
    passed,
    elapsedMs: getElapsedMs(attempt),
    questions: present(attempt.questions, content).flatMap(
      ({ question, answers, selectedAnswerIds }) => {
        const questionScore = scores.get(question.id);
        return questionScore === undefined
          ? []
          : {
              id: question.id,
              text: question.text,
              outcome: questionScore.outcome,
              score: questionScore.score,
              maxScore: questionScore.maxScore,
              answers: answers.map(({ id, text, isCorrect }) => ({
                id,
                text,
                isCorrect,
                isSelected: selectedAnswerIds.includes(id),
              })),
              ...(content.showExplanations &&
                question.explanation !== undefined && { explanation: question.explanation }),
            };
      },
    ),
  });
}

/** Associe l'ordre enregistré aux textes de la version jouée. */
function present(played: Attempt['questions'], content: SeriesContent) {
  const questions = new Map(content.questions.map((question) => [question.id, question]));
  return played.flatMap(({ questionId, answerIds, selectedAnswerIds }) => {
    const question = questions.get(questionId);
    return question === undefined
      ? []
      : { question, answers: orderAnswers(question, answerIds), selectedAnswerIds };
  });
}

function orderAnswers({ answers }: SeriesQuestion, answerIds: readonly string[]) {
  return answers.toSorted(
    (left, right) => answerIds.indexOf(left.id) - answerIds.indexOf(right.id),
  );
}
