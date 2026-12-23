import {
  abandonAttempt,
  advanceAttempt,
  answerQuestion,
  AttemptError,
  err,
  flagQuestion,
  goToQuestion,
  ok,
  pauseAttempt,
  resumeAttempt,
  startAttempt,
  submitExam,
  suspendClock,
  toggleAnswer,
  type Attempt,
  type AttemptMode,
  type Random,
  type Result,
  type ScoringError,
  type SeriesContent,
} from '@fastqcm/domain';
import { toView, type AttemptView } from './attempt-view.ts';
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

type AttemptOutcome<TValue> = Promise<
  Result<TValue, AttemptError | ScoringError | LibraryStoreError>
>;

export interface SeriesPresentation {
  readonly title: string;
  readonly questionCount: number;
  readonly passThreshold: number;
  /** La série prévoit un chronomètre, qu'aucun mode développé n'applique (ADR-0017). */
  readonly ignoresTimer: boolean;
}

/** Ce qu'il faut savoir de la version courante avant de choisir un mode. */
export function presentSeries(
  { store }: Pick<AttemptDependencies, 'store'>,
  seriesId: string,
): AttemptOutcome<SeriesPresentation> {
  // Une lecture seule ne peut pas renvoyer de refus : `write` le permet, sans rien écrire ici.
  return store.write(async (reader) => {
    const versionId = await findPlayableVersionId(reader, seriesId);
    if (versionId === undefined) {
      return err(new AttemptError('attempt/series_unavailable'));
    }
    const { title, questions, passThreshold, timer } = await getPlayedContent(reader, versionId);
    return ok({
      title,
      questionCount: questions.length,
      passThreshold,
      ignoresTimer: timer.mode !== 'none',
    });
  });
}

/**
 * Reprend la partie en cours de la série, quel que soit son mode, ou en commence une dans le mode
 * demandé sur la version courante. Une série n'a qu'une partie en cours : répéter l'appel n'en crée
 * pas d'autre. Sans mode, l'appel ne fait que reprendre.
 */
export function playSeries(
  dependencies: AttemptDependencies,
  seriesId: string,
  mode?: AttemptMode,
): AttemptOutcome<AttemptView> {
  return dependencies.store.write((writer) =>
    resumeOrStart(dependencies, writer, seriesId, mode === undefined ? undefined : { mode }),
  );
}

/**
 * Rejoue une partie terminée : même version et même mode, dans une nouvelle partie dont l'ordre est
 * tiré à nouveau. L'ancienne n'est pas modifiée.
 */
export function replayAttempt(
  dependencies: AttemptDependencies,
  attemptId: string,
): AttemptOutcome<AttemptView> {
  return dependencies.store.write(async (writer) => {
    const played = await writer.getAttempt(attemptId);
    return played === undefined
      ? err(new AttemptError('attempt/not_found'))
      : resumeOrStart(dependencies, writer, played.seriesId, {
          mode: played.mode,
          versionId: played.seriesVersionId,
        });
  });
}

async function resumeOrStart(
  { generateId, now, random }: AttemptDependencies,
  writer: LibraryWriter,
  seriesId: string,
  /** Version courante si aucune n'est demandée. */
  request: { readonly mode: AttemptMode; readonly versionId?: string } | undefined,
): Promise<Result<AttemptView, AttemptError | ScoringError>> {
  const currentVersionId = await findPlayableVersionId(writer, seriesId);
  if (currentVersionId === undefined) {
    return err(new AttemptError('attempt/series_unavailable'));
  }
  const unfinished = (await writer.listUnfinishedAttempts()).find(
    (attempt) => attempt.seriesId === seriesId,
  );
  if (unfinished !== undefined) {
    const content = await getPlayedContent(writer, unfinished.seriesVersionId);
    return save(writer, resumeAttempt(unfinished, now()), content);
  }
  if (request === undefined) {
    return err(new AttemptError('attempt/not_found'));
  }
  const { mode, versionId = currentVersionId } = request;
  const content = await getPlayedContent(writer, versionId);
  const attempt = startAttempt({
    id: generateId(),
    seriesId,
    seriesVersionId: versionId,
    mode,
    content,
    random,
    now: now(),
  });
  return save(writer, ok(attempt), content);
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

/** Examen : coche ou décoche une réponse. */
export function toggleExamAnswer(
  dependencies: Pick<AttemptDependencies, 'store' | 'now'>,
  attemptId: string,
  input: { readonly questionId: string; readonly answerId: string },
): AttemptOutcome<AttemptView> {
  return updateAttempt(dependencies, attemptId, (attempt, content, now) =>
    toggleAnswer(attempt, { ...input, content, now }),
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

/** Examen : ouvre une autre question. */
export function openQuestion(
  dependencies: Pick<AttemptDependencies, 'store' | 'now'>,
  attemptId: string,
  input: { readonly questionId: string; readonly targetQuestionId: string },
): AttemptOutcome<AttemptView> {
  return updateAttempt(dependencies, attemptId, (attempt, _content, now) =>
    goToQuestion(attempt, { ...input, now }),
  );
}

/** Examen : marque la question « à revoir », ou retire la marque. */
export function flagForReview(
  dependencies: Pick<AttemptDependencies, 'store' | 'now'>,
  attemptId: string,
  input: { readonly questionId: string; readonly isFlagged: boolean },
): AttemptOutcome<AttemptView> {
  return updateAttempt(dependencies, attemptId, (attempt, _content, now) =>
    flagQuestion(attempt, { ...input, now }),
  );
}

/** Examen : rend la copie et termine la partie. */
export function handInCopy(
  dependencies: Pick<AttemptDependencies, 'store' | 'now'>,
  attemptId: string,
  questionId: string,
): AttemptOutcome<AttemptView> {
  return updateAttempt(dependencies, attemptId, (attempt, content, now) =>
    submitExam(attempt, { questionId, content, now }),
  );
}

export function pausePlaying(
  dependencies: Pick<AttemptDependencies, 'store' | 'now'>,
  attemptId: string,
): AttemptOutcome<void> {
  return changeState(dependencies, attemptId, pauseAttempt);
}

/** L'application n'est plus affichée, ou l'est de nouveau : seul le temps affiché est compté. */
export function setPlayingVisible(
  dependencies: Pick<AttemptDependencies, 'store' | 'now'>,
  attemptId: string,
  isVisible: boolean,
): AttemptOutcome<void> {
  return changeState(dependencies, attemptId, isVisible ? resumeAttempt : suspendClock);
}

export function abandonPlaying(
  dependencies: Pick<AttemptDependencies, 'store' | 'now'>,
  attemptId: string,
): AttemptOutcome<void> {
  return changeState(dependencies, attemptId, abandonAttempt);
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

function changeState(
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
  return toView(attempt.value, content);
}

/** Version courante d'une série présente et visible. */
async function findPlayableVersionId(
  reader: LibraryReader,
  seriesId: string,
): Promise<string | undefined> {
  const series = await reader.getSeries(seriesId);
  const [summary] = series === undefined ? [] : await summarizeSeries(reader, [series]);
  return summary === undefined || summary.isHidden ? undefined : series?.currentVersionId;
}

/** Une version n'est effacée qu'avec ses parties : son absence est une base endommagée, pas un refus. */
async function getPlayedContent(reader: LibraryReader, versionId: string): Promise<SeriesContent> {
  const content = await reader.getContent(versionId);
  if (content === undefined) {
    throw new Error('Played version not found');
  }
  return content;
}
