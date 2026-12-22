import type { SeriesDocumentV1 } from '@fastqcm/json-contract';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  abandonPlaying,
  archiveItem,
  confirmImport,
  ensureSubtheme,
  getLibrary,
  leaveQuestion,
  pausePlaying,
  playSeries,
  previewImport,
  submitAnswer,
  type AttemptDependencies,
  type AttemptInProgress,
  type AttemptView,
} from './index.ts';
import {
  createTestLibrary,
  expectOk,
  sampleSeries,
  storeFailure,
  toFile,
  type MemoryLibraryStore,
} from './testing.ts';

let store: MemoryLibraryStore;
let dependencies: AttemptDependencies;
let seriesId: string;

async function importSeries(document: SeriesDocumentV1, action: 'add' | 'replace' = 'add') {
  const preview = await expectOk(previewImport(dependencies, toFile(document)));
  const names = { themeName: 'Culture', subthemeName: 'Divers' };
  const { id: subthemeId } = await expectOk(ensureSubtheme(dependencies, names));
  return expectOk(
    confirmImport(dependencies, preview, action === 'add' ? { action, subthemeId } : { action }),
  );
}

beforeEach(async () => {
  const library = createTestLibrary();
  store = library.store;
  // Aléa fixe : les réponses sont retrouvées par leur texte, quel que soit leur ordre.
  dependencies = { ...library.dependencies, random: () => 0.99 };
  ({ id: seriesId } = await importSeries(sampleSeries));
});

const failsWith = (code: string) => ({ ok: false, error: { code } });

function inProgress(view: AttemptView): AttemptInProgress {
  if (view.status !== 'in_progress') throw new Error('Attempt already completed');
  return view;
}

const play = async () => inProgress(await expectOk(playSeries(dependencies, seriesId)));
const answer = ({ attemptId, question }: AttemptInProgress, ...texts: string[]) =>
  submitAnswer(dependencies, attemptId, {
    questionId: question.id,
    answerIds: question.answers.filter(({ text }) => texts.includes(text)).map(({ id }) => id),
  });
const leave = ({ attemptId, question }: AttemptInProgress) =>
  leaveQuestion(dependencies, attemptId, question.id);
const isUnfinished = async () => {
  const { themes } = await expectOk(getLibrary(dependencies));
  return themes[0]?.subthemes[0]?.series[0]?.hasUnfinishedAttempt;
};

describe('playing a series', () => {
  it('goes from the first question to the detailed result', async () => {
    let view = await play();
    expect(view).toMatchObject({
      title: 'Révisions générales',
      questionNumber: 1,
      questionCount: 3,
      question: { type: 'single_choice', selectedAnswerIds: [] },
      ignoresTimer: true,
    });

    const answered = inProgress(await expectOk(answer(view, 'Rome')));
    expect(answered).toMatchObject({ questionNumber: 1 });
    expect(answered.question.selectedAnswerIds).toHaveLength(1);
    view = inProgress(await expectOk(leave(view)));
    await expectOk(answer(view, 'Oxygène', 'Fer'));
    view = inProgress(await expectOk(leave(view)));
    expect(view.question.answers.map(({ text }) => text)).toEqual(['Vrai', 'Faux']);
    const result = await expectOk(leave(view));

    expect(result).toMatchObject({
      status: 'completed',
      score: 2.18,
      maxScore: 4.5,
      percentage: 48.44,
      passThreshold: 66.67,
      passed: false,
      questions: [
        {
          outcome: 'correct',
          score: 1,
          maxScore: 1,
          explanation: 'Rome est la capitale depuis 1871.',
        },
        { outcome: 'partially_correct', score: 1.18, maxScore: 2.5 },
        { outcome: 'unanswered', score: 0, maxScore: 1 },
      ],
    });
    if (result.status !== 'completed') throw new Error('Attempt not completed');
    expect(result.elapsedMs).toBeGreaterThan(0);
    expect(result.questions[1]).not.toHaveProperty('explanation');
    expect(
      Object.fromEntries(
        result.questions[1]?.answers.map((a) => [a.text, [a.isCorrect, a.isSelected]]) ?? [],
      ),
    ).toEqual({
      Oxygène: [true, true],
      Azote: [true, false],
      Fer: [false, true],
      Cuivre: [false, false],
    });
    expect(await isUnfinished()).toBe(false);
  });

  it('never reveals the right answers during the game', async () => {
    const view = await play();
    const answered = await expectOk(answer(view, 'Milan'));

    for (const shown of [view, answered]) {
      expect(JSON.stringify(shown)).not.toMatch(/correct|explanation|1871/i);
    }
  });

  it('hides explanations when the series says so', async () => {
    const { settings } = sampleSeries.series;
    await importSeries(
      {
        ...sampleSeries,
        series: {
          ...sampleSeries.series,
          settings: { ...settings, show_explanations: false, timer: { mode: 'none' } },
        },
      },
      'replace',
    );

    let view: AttemptView = await play();
    expect(view.ignoresTimer).toBe(false);
    while (view.status === 'in_progress') {
      view = await expectOk(leave(view));
    }

    expect(JSON.stringify(view)).not.toContain('explanation');
  });
});

describe('resuming', () => {
  it.each([
    ['a pause', true],
    ['a sudden closure', false],
  ])('restores the same attempt after %s', async (_, isPaused) => {
    const first = await play();
    const second = inProgress(await expectOk(leave(first)));
    const answered = inProgress(await expectOk(answer(second, 'Azote')));
    if (isPaused) {
      await expectOk(pausePlaying(dependencies, first.attemptId));
    }
    expect(await isUnfinished()).toBe(true);

    expect(await play()).toEqual(answered);
  });

  it('continues on the version it was started with', async () => {
    const { attemptId } = await play();
    const series = { ...sampleSeries.series, title: 'Nouvelle version' };
    await importSeries({ ...sampleSeries, series }, 'replace');

    expect(await play()).toMatchObject({ attemptId, title: 'Révisions générales' });
    await expectOk(abandonPlaying(dependencies, attemptId));
    expect(await play()).toMatchObject({ title: 'Nouvelle version', questionNumber: 1 });
  });

  it('starts again after an abandoned attempt', async () => {
    const { attemptId } = await play();
    await expectOk(pausePlaying(dependencies, attemptId));

    await expectOk(abandonPlaying(dependencies, attemptId));

    expect(await isUnfinished()).toBe(false);
    expect((await play()).attemptId).not.toBe(attemptId);
  });
});

describe('refusals', () => {
  it('refuses a missing or archived series', async () => {
    expect(await playSeries(dependencies, 'unknown')).toMatchObject(
      failsWith('attempt/series_unavailable'),
    );
    await expectOk(archiveItem(dependencies, { kind: 'series', id: seriesId }));
    expect(await playSeries(dependencies, seriesId)).toMatchObject(
      failsWith('attempt/series_unavailable'),
    );
  });

  it('refuses an unknown attempt', async () => {
    const refusal = failsWith('attempt/not_found');

    expect(await leaveQuestion(dependencies, 'unknown', 'q')).toMatchObject(refusal);
    expect(await pausePlaying(dependencies, 'unknown')).toMatchObject(refusal);
  });

  it('changes nothing when the engine refuses', async () => {
    const view = await play();
    await expectOk(answer(view, 'Rome'));

    expect(await answer(view, 'Milan')).toMatchObject(failsWith('attempt/already_answered'));
    expect(
      await submitAnswer(dependencies, view.attemptId, { questionId: 'x', answerIds: [] }),
    ).toMatchObject(failsWith('attempt/not_current_question'));
    await expectOk(pausePlaying(dependencies, view.attemptId));
    expect(await pausePlaying(dependencies, view.attemptId)).toMatchObject(
      failsWith('attempt/not_in_progress'),
    );

    const [selected] = (await play()).question.selectedAnswerIds;
    expect(view.question.answers.find(({ id }) => id === selected)?.text).toBe('Rome');
  });

  it('reports a storage failure', async () => {
    store.failure = storeFailure;

    expect(await playSeries(dependencies, seriesId)).toEqual({ ok: false, error: storeFailure });
  });

  it('does not hide a damaged database', async () => {
    const { attemptId } = await play();
    await store.write(async (writer) => {
      const attempt = await writer.getAttempt(attemptId);
      if (attempt !== undefined) await writer.putAttempt({ ...attempt, seriesVersionId: 'lost' });
      return { ok: true, value: undefined };
    });

    await expect(playSeries(dependencies, seriesId)).rejects.toThrow('Played version not found');
  });
});
