import { describe, expect, it } from 'vitest';
import {
  changeQuestionType,
  createDraftQuestion,
  openSeriesDraft,
  saveSeriesDraft,
  setCorrectAnswer,
  type SeriesDraft,
} from './edit-series.ts';
import { confirmImport, previewImport } from './import-series.ts';
import { getLibrary } from './list-library.ts';
import { archiveItem, ensureSubtheme } from './organize-library.ts';
import { playSeries } from './play-series.ts';
import { createTestLibrary, expectOk, sampleSeries, storeFailure, toFile } from './testing.ts';

async function setUp() {
  const { store, dependencies } = createTestLibrary();
  const subtheme = await expectOk(
    ensureSubtheme(dependencies, { themeName: 'Culture', subthemeName: 'Divers' }),
  );
  const preview = await expectOk(previewImport(dependencies, toFile(sampleSeries)));
  const series = await expectOk(
    confirmImport(dependencies, preview, { action: 'add', subthemeId: subtheme.id }),
  );
  const draft = await expectOk(openSeriesDraft(dependencies, series.id));
  return { store, dependencies, series, draft };
}

const withTitle = (draft: SeriesDraft, title: string): SeriesDraft => ({
  ...draft,
  content: { ...draft.content, title },
});

let lastId = 0;
const generateId = () => `00000000-0000-4000-8000-${String(++lastId).padStart(12, '0')}`;

describe('saveSeriesDraft', () => {
  it('enregistre une nouvelle version sans toucher à celle d’une partie en cours', async () => {
    const { dependencies, series, draft, store } = await setUp();
    const attempts = { ...dependencies, random: () => 0 };
    await expectOk(playSeries(attempts, series.id, 'classic'));

    await expectOk(saveSeriesDraft(dependencies, withTitle(draft, 'Titre modifié')));

    const reopened = await expectOk(openSeriesDraft(dependencies, series.id));
    expect(reopened.content.title).toBe('Titre modifié');
    expect(reopened.baseVersionId).not.toBe(draft.baseVersionId);
    const versionIds = await expectOk(
      store.read<readonly string[]>(async (reader) => [
        ...(await reader.listUnfinishedAttempts()).map((attempt) => attempt.seriesVersionId),
        ...(await reader.listVersionsOfSeries(series.id)).map(({ id }) => id),
      ]),
    );
    expect(versionIds).toEqual([draft.baseVersionId, draft.baseVersionId, reopened.baseVersionId]);
  });

  it('range la série ailleurs sans créer de version si le contenu est inchangé', async () => {
    const { dependencies, series, draft } = await setUp();

    await expectOk(
      saveSeriesDraft(dependencies, { ...draft, themeName: 'Sciences', subthemeName: 'Chimie' }),
    );

    const moved = await expectOk(openSeriesDraft(dependencies, series.id));
    expect(moved).toEqual({ ...draft, themeName: 'Sciences', subthemeName: 'Chimie' });
  });

  it('retire les textes facultatifs vidés', async () => {
    const { dependencies, series, draft } = await setUp();
    const questions = draft.content.questions.map((question) => ({
      ...question,
      explanation: ' ',
    }));

    await expectOk(
      saveSeriesDraft(dependencies, {
        ...draft,
        content: { ...draft.content, description: '', questions },
      }),
    );

    const { content } = await expectOk(openSeriesDraft(dependencies, series.id));
    expect(content).not.toHaveProperty('description');
    expect(content.questions.some((question) => 'explanation' in question)).toBe(false);
  });

  it('refuse un contenu invalide sans rien enregistrer', async () => {
    const { dependencies, series, draft } = await setUp();
    const invalid = { ...withTitle(draft, ''), themeName: 'Jamais créé' };

    expect(await saveSeriesDraft(dependencies, invalid)).toMatchObject({
      ok: false,
      error: { code: 'series_file/invalid_content' },
    });
    expect(await expectOk(openSeriesDraft(dependencies, series.id))).toEqual(draft);
    expect((await expectOk(getLibrary(dependencies))).themes).toHaveLength(1);
  });

  it('refuse un rangement invalide avant de créer la version', async () => {
    const { dependencies, series, draft } = await setUp();
    const invalid = { ...withTitle(draft, 'Titre modifié'), themeName: ' ' };

    expect(await saveSeriesDraft(dependencies, invalid)).toMatchObject({
      ok: false,
      error: { code: 'library/invalid_name' },
    });
    expect(await expectOk(openSeriesDraft(dependencies, series.id))).toEqual(draft);
  });

  it('refuse d’écraser une modification faite dans un autre onglet', async () => {
    const { dependencies, draft } = await setUp();
    await expectOk(saveSeriesDraft(dependencies, withTitle(draft, 'Autre onglet')));

    expect(await saveSeriesDraft(dependencies, withTitle(draft, 'Trop tard'))).toMatchObject({
      ok: false,
      error: { code: 'library/outdated_draft' },
    });
  });

  it('signale une série absente et une panne du stockage', async () => {
    const { dependencies, store, series, draft } = await setUp();
    expect(await openSeriesDraft(dependencies, 'absente')).toMatchObject({
      ok: false,
      error: { code: 'library/not_found' },
    });
    await expectOk(archiveItem(dependencies, { kind: 'series', id: series.id }));

    store.failure = storeFailure;
    expect(await openSeriesDraft(dependencies, series.id)).toMatchObject({ error: storeFailure });
    expect(await saveSeriesDraft(dependencies, draft)).toMatchObject({ error: storeFailure });
  });
});

describe('questions d’une copie de travail', () => {
  const correct = (question: ReturnType<typeof createDraftQuestion>) =>
    question.answers.map((answer) => answer.is_correct);

  it('commence par une question à réponse unique', () => {
    const question = createDraftQuestion(generateId);
    expect(question).toMatchObject({ type: 'single_choice', text: '' });
    expect(correct(question)).toEqual([true, false]);
    expect(new Set([question.id, ...question.answers.map(({ id }) => id)]).size).toBe(3);
  });

  it('coche une ou plusieurs bonnes réponses selon le type', () => {
    const single = createDraftQuestion(generateId);
    const [, second] = single.answers;
    const secondId = second?.id ?? '';
    expect(correct(setCorrectAnswer(single, secondId, true))).toEqual([false, true]);

    const multiple = changeQuestionType(single, 'multiple_choice', generateId);
    expect(correct(setCorrectAnswer(multiple, secondId, true))).toEqual([true, true]);
  });

  it('ne garde qu’une bonne réponse en quittant les réponses multiples', () => {
    const question = createDraftQuestion(generateId);
    const multiple = {
      ...question,
      type: 'multiple_choice' as const,
      answers: question.answers.map((answer) => ({ ...answer, is_correct: true })),
    };
    expect(correct(changeQuestionType(multiple, 'single_choice', generateId))).toEqual([
      true,
      false,
    ]);
  });

  it('impose Vrai puis Faux, même à partir d’une question incomplète', () => {
    const question = createDraftQuestion(generateId);
    const changed = changeQuestionType({ ...question, answers: [] }, 'true_false', generateId);
    expect(changed.answers.map(({ text }) => text)).toEqual(['Vrai', 'Faux']);
    expect(correct(changed)).toEqual([true, false]);
  });
});
