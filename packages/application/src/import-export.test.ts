import { compareSeries, readSeriesFile, type SeriesDocumentV1 } from '@fastqcm/json-contract';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  archiveItem,
  confirmImport,
  createSubtheme,
  createTheme,
  exportSeries,
  getLibrary,
  previewImport,
  previewReply,
  type ImportDecision,
  type LibraryDependencies,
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
let dependencies: LibraryDependencies;
let subthemeId: string;

beforeEach(async () => {
  ({ store, dependencies } = createTestLibrary());
  const theme = await expectOk(createTheme(dependencies, { name: 'Histoire' }));
  const subtheme = await expectOk(
    createSubtheme(dependencies, { themeId: theme.id, name: 'Antiquité' }),
  );
  subthemeId = subtheme.id;
});

const preview = (document: SeriesDocumentV1) =>
  expectOk(previewImport(dependencies, toFile(document)));
const importSeries = async (document: SeriesDocumentV1, decision?: ImportDecision) =>
  expectOk(
    confirmImport(dependencies, await preview(document), decision ?? { action: 'add', subthemeId }),
  );
const listSeries = async () =>
  (await expectOk(getLibrary(dependencies))).themes.flatMap(({ subthemes }) =>
    subthemes.flatMap(({ series }) => series),
  );
const readExport = async (seriesId: string) => {
  const bytes = await expectOk(exportSeries(dependencies, seriesId));
  const read = readSeriesFile({ name: 'export.json', bytes });
  if (!read.ok) throw read.error;
  return read.value.document;
};
const edited = (title: string): SeriesDocumentV1 => ({
  ...sampleSeries,
  series: { ...sampleSeries.series, title },
});

describe('a pasted AI reply', () => {
  const json = JSON.stringify(sampleSeries);

  it.each([
    ['the JSON alone', json],
    [
      'a code block and comments',
      `Voici votre QCM :\n\n\`\`\`json\n${json}\n\`\`\`\nBonne révision !`,
    ],
  ])('is read from %s', async (_, reply) => {
    expect(await expectOk(previewReply(dependencies, reply))).toMatchObject({
      document: sampleSeries,
      actions: ['add'],
    });
  });

  it.each([
    ['is empty', ''],
    ['has no JSON', 'Je ne peux pas répondre à cette demande.'],
    ['is cut', json.slice(0, -40)],
    ['closes before it opens', '} {'],
  ])('is refused when it %s', async (_, reply) => {
    expect(await previewReply(dependencies, reply)).toMatchObject({
      ok: false,
      error: { code: 'series_file/invalid_json' },
    });
  });
});

describe('a new series', () => {
  it('is previewed without being saved', async () => {
    expect(await preview(sampleSeries)).toMatchObject({
      document: sampleSeries,
      warnings: [],
      match: { kind: 'none', series: [] },
      actions: ['add'],
    });
    expect(await listSeries()).toEqual([]);
  });

  it('is exported exactly as it was imported', async () => {
    const series = await importSeries(sampleSeries);

    expect(await readExport(series.id)).toEqual({
      ...sampleSeries,
      exported_at: expect.any(String) as string,
    });
  });

  it('keeps references whose letter case differs', async () => {
    const mixed = {
      ...sampleSeries,
      series_id: sampleSeries.series_id.toUpperCase(),
      series: {
        ...sampleSeries.series,
        questions: sampleSeries.series.questions.map((question) => ({
          ...question,
          category_ids: question.category_ids.map((id) => id.toUpperCase()),
        })),
      },
    };

    const series = await importSeries(mixed);

    expect(compareSeries(mixed, await readExport(series.id))).toBe('exact_duplicate');
    expect((await preview(mixed)).match.kind).toBe('exact_duplicate');
  });

  it('accepts optional texts that are absent', async () => {
    const series = { ...sampleSeries.series };
    delete series.description;
    const imported = await importSeries({ ...sampleSeries, series });

    expect((await readExport(imported.id)).series).toStrictEqual(series);
  });
});

describe('duplicates', () => {
  it('offers only a copy of an exact duplicate', async () => {
    const original = await importSeries(sampleSeries);

    const found = await preview(sampleSeries);
    expect(found).toMatchObject({
      match: { kind: 'exact_duplicate', series: [{ id: original.id, isHidden: false }] },
      actions: ['copy'],
    });
    expect(await confirmImport(dependencies, found, { action: 'replace' })).toMatchObject({
      ok: false,
      error: { code: 'library/unavailable_import_action' },
    });

    const copy = await expectOk(confirmImport(dependencies, found, { action: 'copy', subthemeId }));
    expect(copy.exchangeId).not.toBe(original.exchangeId);
    expect(compareSeries(sampleSeries, await readExport(copy.id))).toBe('potential_duplicate');
    expect(await listSeries()).toHaveLength(2);
  });

  it('replaces a series with a new version, in the same place', async () => {
    const original = await importSeries(sampleSeries);

    const found = await preview(edited('Nouveau titre'));
    expect(found).toMatchObject({
      match: { kind: 'identity_conflict', series: [{ id: original.id }] },
      actions: ['replace', 'copy'],
    });
    const replaced = await expectOk(confirmImport(dependencies, found, { action: 'replace' }));

    expect(replaced).toMatchObject({ id: original.id, subthemeId, createdAt: original.createdAt });
    expect(await listSeries()).toMatchObject([{ title: 'Nouveau titre', versionNumber: 2 }]);

    const versions = await expectOk(
      store.read<readonly unknown[]>((reader) => reader.listVersionsOfSeries(original.id)),
    );
    const oldContent = await expectOk(
      store.read<unknown>((reader) => reader.getContent(original.currentVersionId)),
    );
    expect(versions).toHaveLength(2);
    expect(oldContent).toMatchObject({ title: sampleSeries.series.title });
  });

  it('restores an archived series when it is replaced', async () => {
    const { id } = await importSeries(sampleSeries);
    await expectOk(archiveItem(dependencies, { kind: 'series', id }));

    const found = await preview(edited('Nouveau titre'));
    expect(found.match.series).toMatchObject([{ id, isHidden: true }]);
    await expectOk(confirmImport(dependencies, found, { action: 'replace' }));

    expect(await listSeries()).toMatchObject([{ id, isHidden: false }]);
  });

  it('mentions the same content under another identity, but lets it be added', async () => {
    const original = await importSeries(sampleSeries);
    const sameContent = { ...sampleSeries, series_id: crypto.randomUUID() };

    expect(await preview(sameContent)).toMatchObject({
      match: { kind: 'potential_duplicate', series: [{ id: original.id }] },
      actions: ['add'],
    });
  });

  it('does not compare with replaced versions', async () => {
    await importSeries(sampleSeries);
    await importSeries(edited('Nouveau titre'), { action: 'replace' });

    expect((await preview({ ...sampleSeries, series_id: crypto.randomUUID() })).match).toEqual({
      kind: 'none',
      series: [],
    });
  });
});

describe('refusals', () => {
  it('reports an invalid file', async () => {
    const file = { ...toFile(sampleSeries), name: 'serie.txt' };

    expect(await previewImport(dependencies, file)).toMatchObject({
      ok: false,
      error: { code: 'series_file/invalid_extension' },
    });
  });

  it('refuses a missing or archived destination', async () => {
    const found = await preview(sampleSeries);

    expect(
      await confirmImport(dependencies, found, { action: 'add', subthemeId: 'x' }),
    ).toMatchObject({ ok: false, error: { code: 'library/not_found' } });
    await expectOk(archiveItem(dependencies, { kind: 'subtheme', id: subthemeId }));
    expect(await confirmImport(dependencies, found, { action: 'add', subthemeId })).toMatchObject({
      ok: false,
      error: { code: 'library/archived_destination' },
    });
  });

  it('refuses a preview made before another import', async () => {
    const outdated = { ok: false, error: { code: 'library/outdated_import_preview' } };
    const first = await preview(sampleSeries);
    await importSeries(sampleSeries);
    const second = await preview(edited('A'));
    await importSeries(edited('B'), { action: 'replace' });

    expect(await confirmImport(dependencies, first, { action: 'add', subthemeId })).toMatchObject(
      outdated,
    );
    expect(await confirmImport(dependencies, second, { action: 'replace' })).toMatchObject(
      outdated,
    );
    expect(await listSeries()).toMatchObject([{ title: 'B', versionNumber: 2 }]);
  });

  it('refuses to export an unknown series', async () => {
    expect(await exportSeries(dependencies, 'x')).toMatchObject({
      ok: false,
      error: { code: 'library/not_found' },
    });
  });

  it('reports storage failures', async () => {
    const found = await preview(sampleSeries);
    store.failure = storeFailure;
    const failure = { ok: false, error: storeFailure };

    expect(await previewImport(dependencies, toFile(sampleSeries))).toEqual(failure);
    expect(await confirmImport(dependencies, found, { action: 'add', subthemeId })).toEqual(
      failure,
    );
    expect(await exportSeries(dependencies, 'x')).toEqual(failure);
  });
});
