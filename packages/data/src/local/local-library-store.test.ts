import 'fake-indexeddb/auto';
import {
  abandonPlaying,
  archiveItem,
  confirmImport,
  createSubtheme,
  createTheme,
  deleteArchivedSeries,
  exportSeries,
  getLibrary,
  playSeries,
  previewImport,
  submitAnswer,
  type LibraryDependencies,
} from '@fastqcm/application';
import { AppError, err, ok } from '@fastqcm/domain';
import { compareSeries, readSeriesFile, type SeriesDocumentV1 } from '@fastqcm/json-contract';
import sampleSeries from '@fastqcm/json-contract/fixtures/v1/valid/complete.json' with { type: 'json' };
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalDatabase, toLocalDatabaseName, type LocalSpace } from './local-database.ts';
import { LocalLibraryStore } from './local-library-store.ts';

const guest: LocalSpace = { kind: 'guest' };
const account: LocalSpace = { kind: 'account', userId: 'user-1' };
const document = sampleSeries as SeriesDocumentV1;
const theme = {
  id: 'theme-1',
  name: 'Histoire',
  position: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

let database: LocalDatabase;
let dependencies: LibraryDependencies;

function openLibrary(space: LocalSpace) {
  const opened = new LocalDatabase(space);
  return {
    database: opened,
    dependencies: {
      store: new LocalLibraryStore(opened),
      generateId: () => crypto.randomUUID(),
      now: () => new Date(),
    },
  };
}

async function expectOk<TValue>(
  outcome: Promise<{ ok: true; value: TValue } | { ok: false; error: Error }>,
): Promise<TValue> {
  const result = await outcome;
  if (!result.ok) throw result.error;
  return result.value;
}

async function prepareImport(target: LibraryDependencies, imported = document) {
  const { id: themeId } = await expectOk(createTheme(target, { name: 'Histoire' }));
  const subtheme = await expectOk(createSubtheme(target, { themeId, name: 'Antiquité' }));
  const bytes = new TextEncoder().encode(JSON.stringify(imported));
  const preview = await expectOk(previewImport(target, { name: 'serie.json', bytes }));
  return { preview, decision: { action: 'add', subthemeId: subtheme.id } as const };
}

async function countRows() {
  const rows = await Promise.all(database.tables.map((table) => table.count()));
  return Object.fromEntries(database.tables.map((table, index) => [table.name, rows[index]]));
}

beforeEach(() => {
  ({ database, dependencies } = openLibrary(guest));
});

afterEach(async () => {
  database.close();
  await Dexie.delete(toLocalDatabaseName(guest));
  await Dexie.delete(toLocalDatabaseName(account));
});

describe('local library', () => {
  it('keeps an imported series after the application restarts, then exports it unchanged', async () => {
    const { preview, decision } = await prepareImport(dependencies);
    const series = await expectOk(confirmImport(dependencies, preview, decision));
    database.close();

    ({ database, dependencies } = openLibrary(guest));

    const { themes } = await expectOk(getLibrary(dependencies));
    expect(themes[0]?.subthemes[0]?.series).toMatchObject([{ title: document.series.title }]);
    const bytes = await expectOk(exportSeries(dependencies, series.id));
    const exported = readSeriesFile({ name: 'export.json', bytes });
    expect(exported.ok && compareSeries(document, exported.value.document)).toBe('exact_duplicate');
  });

  it('replaces and copies an existing series', async () => {
    const { preview, decision } = await prepareImport(dependencies);
    const series = await expectOk(confirmImport(dependencies, preview, decision));
    const changed = { ...document, series: { ...document.series, title: 'Nouveau titre' } };
    const bytes = new TextEncoder().encode(JSON.stringify(changed));
    const conflict = await expectOk(previewImport(dependencies, { name: 'a.json', bytes }));

    await expectOk(confirmImport(dependencies, conflict, { ...decision, action: 'copy' }));
    await expectOk(confirmImport(dependencies, conflict, { action: 'replace' }));

    expect(await countRows()).toMatchObject({ series: 2, seriesVersions: 3, seriesContents: 3 });
    expect(await database.series.get(series.id)).toMatchObject({ exchangeId: series.exchangeId });
    const same = { ...changed, series_id: crypto.randomUUID() };
    const potential = await expectOk(
      previewImport(dependencies, {
        name: 'a.json',
        bytes: new TextEncoder().encode(JSON.stringify(same)),
      }),
    );
    expect(potential.match).toMatchObject({ kind: 'potential_duplicate' });
    expect(potential.match.series).toHaveLength(2);
  });

  it('never shows the data of one space in another', async () => {
    const other = openLibrary(account);
    const { preview, decision } = await prepareImport(dependencies);
    await expectOk(confirmImport(dependencies, preview, decision));

    expect((await expectOk(getLibrary(other.dependencies))).themes).toEqual([]);
    await other.database.delete();

    expect((await expectOk(getLibrary(dependencies))).themes).toHaveLength(1);
  });

  it('saves nothing when an import fails halfway', async () => {
    const { preview, decision } = await prepareImport(dependencies);
    const before = await countRows();
    vi.spyOn(database.series, 'put').mockImplementation(() =>
      Dexie.Promise.reject(new Dexie.QuotaExceededError()),
    );

    const result = await confirmImport(dependencies, preview, decision);

    expect(result).toMatchObject({ ok: false, error: { code: 'library_store/quota_exceeded' } });
    expect(await countRows()).toEqual(before);
  });

  it('opens a database created before the library existed', async () => {
    const previous = new Dexie(toLocalDatabaseName(guest));
    previous.version(1).stores({});
    await previous.open();
    previous.close();

    expect((await createTheme(dependencies, { name: 'Histoire' })).ok).toBe(true);
    expect(database.verno).toBe(3);
  });
});

describe('local attempts', () => {
  const importSample = async () => {
    const { preview, decision } = await prepareImport(dependencies);
    return expectOk(confirmImport(dependencies, preview, decision));
  };
  const play = async (seriesId: string) => {
    const view = await expectOk(
      playSeries({ ...dependencies, random: Math.random }, seriesId, 'classic'),
    );
    if (view.status === 'completed') throw new Error('Attempt already completed');
    return view;
  };

  it('resumes the exact attempt after a sudden closure', async () => {
    const series = await importSample();
    const { attemptId, question } = await play(series.id);
    const answerIds = question.answers.slice(0, 1).map(({ id }) => id);
    await expectOk(submitAnswer(dependencies, attemptId, { questionId: question.id, answerIds }));
    database.close();

    ({ database, dependencies } = openLibrary(guest));

    expect(await play(series.id)).toMatchObject({
      attemptId,
      question: { ...question, selectedAnswerIds: answerIds },
    });
    expect(await database.attempts.count()).toBe(1);
  });

  it('accepts a single answer when two tabs play the same attempt', async () => {
    const series = await importSample();
    const otherTab = openLibrary(guest);
    const { attemptId, question } = await play(series.id);
    const answers = question.answers.slice(0, 2).map(({ id }) => id);

    const results = await Promise.all(
      [dependencies, otherTab.dependencies].map((tab, index) =>
        submitAnswer(tab, attemptId, {
          questionId: question.id,
          answerIds: answers.slice(index, index + 1),
        }),
      ),
    );
    otherTab.database.close();

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.find((result) => !result.ok)).toMatchObject({
      error: { code: 'attempt/already_answered' },
    });
  });

  it('starts a single attempt when the same series is opened twice', async () => {
    const series = await importSample();

    const [first, second] = await Promise.all([play(series.id), play(series.id)]);

    expect(second.attemptId).toBe(first.attemptId);
    expect(await database.attempts.count()).toBe(1);
  });

  it('keeps the library of a database created before attempts existed', async () => {
    const series = await importSample();
    const rows = await countRows();
    const saved = await Promise.all(
      database.tables.map(async (table) => ({
        name: table.name,
        keys: await table.toCollection().primaryKeys(),
        values: (await table.toArray()) as unknown[],
      })),
    );
    await database.delete();
    const previous = new Dexie(toLocalDatabaseName(guest));
    previous.version(1).stores({});
    previous.version(2).stores({
      themes: 'id',
      subthemes: 'id',
      series: 'id, &exchangeId',
      seriesVersions: 'id, seriesId, fingerprint',
      seriesContents: '',
    });
    for (const { name, keys, values } of saved.filter((table) => table.name !== 'attempts')) {
      const table = previous.table(name);
      await (name === 'seriesContents' ? table.bulkAdd(values, keys) : table.bulkAdd(values));
    }
    previous.close();

    ({ database, dependencies } = openLibrary(guest));

    expect(await countRows()).toEqual(rows);
    expect(await play(series.id)).toMatchObject({ title: document.series.title });
  });
});

describe('deleting a series forever', () => {
  /** Deux séries ; la première a deux versions et deux parties, la seconde une de chaque. */
  async function createTwoSeries() {
    const first = await prepareImport(dependencies);
    const series = await expectOk(confirmImport(dependencies, first.preview, first.decision));
    const play = async (seriesId: string) =>
      expectOk(playSeries({ ...dependencies, random: () => 0 }, seriesId, 'classic'));
    await expectOk(abandonPlaying(dependencies, (await play(series.id)).attemptId));
    const changed = { ...document, series: { ...document.series, title: 'Version 2' } };
    const bytes = new TextEncoder().encode(JSON.stringify(changed));
    const update = await expectOk(previewImport(dependencies, { name: 'serie.json', bytes }));
    await expectOk(confirmImport(dependencies, update, { action: 'replace' }));
    await play(series.id);
    const copy = await expectOk(
      previewImport(dependencies, {
        name: 'serie.json',
        bytes: new TextEncoder().encode(JSON.stringify(document)),
      }),
    );
    const other = await expectOk(
      confirmImport(dependencies, copy, { ...first.decision, action: 'copy' }),
    );
    await play(other.id);
    await expectOk(archiveItem(dependencies, { kind: 'series', id: series.id }));
    return { series, other };
  }

  it('erases its versions and attempts, and nothing else', async () => {
    const { series, other } = await createTwoSeries();
    expect(await countRows()).toMatchObject({
      series: 2,
      seriesVersions: 3,
      seriesContents: 3,
      attempts: 3,
    });

    await expectOk(deleteArchivedSeries(dependencies, series.id));

    expect(await countRows()).toEqual({
      themes: 1,
      subthemes: 1,
      series: 1,
      seriesVersions: 1,
      seriesContents: 1,
      attempts: 1,
    });
    expect(await database.series.get(other.id)).toEqual(other);
    expect(await database.seriesContents.get(other.currentVersionId)).toBeDefined();
    expect((await database.attempts.toArray())[0]?.seriesId).toBe(other.id);
  });

  it('erases nothing when one of the deletions fails', async () => {
    const { series } = await createTwoSeries();
    const before = await countRows();
    vi.spyOn(database.series, 'delete').mockImplementation(() =>
      Dexie.Promise.reject(new Dexie.UnknownError('x')),
    );

    expect(await deleteArchivedSeries(dependencies, series.id)).toMatchObject({
      ok: false,
      error: { code: 'library_store/failed' },
    });
    expect(await countRows()).toEqual(before);
  });
});

describe('transactions', () => {
  it('cancels every write when the work is refused', async () => {
    const refusal = err('refused');

    const result = await dependencies.store.write(async (writer) => {
      await writer.putTheme(theme);
      return refusal;
    });

    expect(result).toBe(refusal);
    expect(await database.themes.count()).toBe(0);
  });

  it('runs concurrent creations one after the other', async () => {
    const results = await Promise.all([
      createTheme(dependencies, { name: 'Histoire' }),
      createTheme(dependencies, { name: 'histoire' }),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await database.themes.count()).toBe(1);
  });

  it.each([
    [new Dexie.QuotaExceededError(), 'library_store/quota_exceeded'],
    [new Dexie.AbortError('x', new Dexie.QuotaExceededError()), 'library_store/quota_exceeded'],
    [new Dexie.AbortError('x'), 'library_store/failed'],
    [new Dexie.UnknownError('x'), 'library_store/failed'],
  ])('maps %s to %s', async (cause, code) => {
    vi.spyOn(database.themes, 'toArray').mockImplementation(() => Dexie.Promise.reject(cause));

    const result = await dependencies.store.read((reader) => reader.listThemes());

    expect(result).toMatchObject({ ok: false, error: { code } });
    expect(!result.ok && result.error).toBeInstanceOf(AppError);
  });

  it('never hides a programming error', async () => {
    const defect = new TypeError('defect');

    await expect(dependencies.store.read(() => Promise.reject(defect))).rejects.toBe(defect);
    await expect(
      dependencies.store.write(async (writer) => {
        await writer.putTheme(theme);
        throw defect;
      }),
    ).rejects.toBe(defect);
    expect(await database.themes.count()).toBe(0);
  });

  it('refuses to overwrite a version', async () => {
    const { preview, decision } = await prepareImport(dependencies);
    await expectOk(confirmImport(dependencies, preview, decision));
    const [version] = await database.seriesVersions.toArray();
    const content = await database.seriesContents.get(version?.id ?? '');
    if (version === undefined || content === undefined) throw new Error('Missing version');

    const result = await dependencies.store.write(async (writer) => {
      await writer.addVersion({ ...version, title: 'x' }, content);
      return ok(undefined);
    });

    expect(result).toMatchObject({ ok: false, error: { code: 'library_store/failed' } });
    expect(await database.seriesVersions.get(version.id)).toEqual(version);
  });
});
