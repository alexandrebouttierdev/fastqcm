import {
  getElapsedMs,
  ok,
  scorePlayedAttempt,
  type Attempt,
  type AttemptScore,
  type QuestionOutcome,
  type QuestionType,
  type Result,
  type ScoringError,
  type SeriesContent,
  type SeriesQuestion,
} from '@fastqcm/domain';

/** Question présentée. Elle ne dit pas quelles réponses sont bonnes : voir `correction`. */
export interface PresentedQuestion {
  readonly id: string;
  readonly type: QuestionType;
  readonly text: string;
  readonly answers: readonly { readonly id: string; readonly text: string }[];
  /** Réponses déjà enregistrées ; vide tant que la question est sans réponse. */
  readonly selectedAnswerIds: readonly string[];
}

interface ProgressBase {
  readonly status: 'in_progress';
  readonly attemptId: string;
  readonly title: string;
  /** À partir de 1. */
  readonly questionNumber: number;
  readonly questionCount: number;
  readonly question: PresentedQuestion;
}

/** Une question à la fois, sans retour. */
export interface SequentialAttempt extends ProgressBase {
  readonly mode: 'classic' | 'training';
  /** Entraînement, une fois la réponse validée. Jamais présente en classique. */
  readonly correction?: CorrectedQuestion;
}

/** Ligne de la copie d'examen. */
export interface CopyEntry {
  readonly questionId: string;
  /** Réponses dans l'ordre présenté : cochée ou non. */
  readonly selection: readonly boolean[];
  readonly isAnswered: boolean;
  readonly isFlagged: boolean;
}

export interface ExamAttempt extends ProgressBase {
  readonly mode: 'exam';
  readonly isFlagged: boolean;
  /** Toutes les questions, dans l'ordre présenté. */
  readonly copy: readonly CopyEntry[];
}

export type AttemptInProgress = SequentialAttempt | ExamAttempt;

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

/** Ce que l'écran peut montrer de la partie, selon son mode et son état. */
export function toView(
  attempt: Attempt,
  content: SeriesContent,
): Result<AttemptView, ScoringError> {
  return attempt.status === 'completed' ? toResult(attempt, content) : toProgress(attempt, content);
}

function toProgress(
  attempt: Attempt,
  content: SeriesContent,
): Result<AttemptInProgress, ScoringError> {
  const current = attempt.questions[attempt.position];
  const [presented] = present(current === undefined ? [] : [current], content);
  if (current === undefined || presented === undefined) {
    throw new Error('Presented question not found');
  }
  const { question, answers, selectedAnswerIds } = presented;
  const base: ProgressBase = {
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
  };

  if (attempt.mode === 'exam') {
    return ok({
      ...base,
      mode: attempt.mode,
      isFlagged: current.isFlagged ?? false,
      copy: attempt.questions.map(toCopyEntry),
    });
  }
  if (attempt.mode === 'classic' || selectedAnswerIds.length === 0) {
    return ok({ ...base, mode: attempt.mode });
  }
  const scored = scorePlayedAttempt(attempt, content);
  if (!scored.ok) {
    return scored;
  }
  const [correction] = correct([current], content, scored.value);
  return ok({ ...base, mode: attempt.mode, ...(correction !== undefined && { correction }) });
}

function toCopyEntry({
  questionId,
  answerIds,
  selectedAnswerIds,
  isFlagged = false,
}: Attempt['questions'][number]): CopyEntry {
  return {
    questionId,
    selection: answerIds.map((id) => selectedAnswerIds.includes(id)),
    isAnswered: selectedAnswerIds.length > 0,
    isFlagged,
  };
}

function toResult(attempt: Attempt, content: SeriesContent): Result<AttemptResult, ScoringError> {
  const scored = scorePlayedAttempt(attempt, content);
  if (!scored.ok) {
    return scored;
  }
  const { score, maxScore, percentage, passed } = scored.value;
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
    questions: correct(attempt.questions, content, scored.value),
  });
}

function correct(
  played: Attempt['questions'],
  content: SeriesContent,
  score: AttemptScore,
): CorrectedQuestion[] {
  const scores = new Map(score.questions.map((question) => [question.questionId, question]));
  return present(played, content).flatMap(({ question, answers, selectedAnswerIds }) => {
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
