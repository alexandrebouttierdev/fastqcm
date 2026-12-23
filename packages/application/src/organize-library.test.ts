import { describe, expect, it } from 'vitest';
import {
  archiveItem,
  confirmImport,
  createSubtheme,
  createTheme,
  deleteArchivedSeries,
  ensureSubtheme,
  getLibrary,
  moveSeries,
  moveSubtheme,
  previewImport,
  restoreItem,
  updateSubtheme,
  updateTheme,
} from './index.ts';
import { createTestLibrary, expectOk, sampleSeries, storeFailure, toFile } from './testing.ts';

const failsWith = (code: string) => ({ ok: false, error: { code } });

/** Histoire › Antiquité (avec une série) et Moyen Âge ; Sciences, vide. */
async function createFilledLibrary() {
  const { store, dependencies } = createTestLibrary();
  const history = await expectOk(createTheme(dependencies, { name: 'Histoire' }));
  const science = await expectOk(createTheme(dependencies, { name: 'Sciences' }));
  const antiquity = await expectOk(
    createSubtheme(dependencies, { themeId: history.id, name: 'Antiquité' }),
  );
  const middleAges = await expectOk(
    createSubtheme(dependencies, { themeId: history.id, name: 'Moyen Âge' }),
  );
  const preview = await expectOk(previewImport(dependencies, toFile(sampleSeries)));
  const series = await expectOk(
    confirmImport(dependencies, preview, { action: 'add', subthemeId: antiquity.id }),
  );
  return { store, dependencies, history, science, antiquity, middleAges, series };
}

describe('creating', () => {
  it('appends themes and subthemes in order', async () => {
    const { dependencies, history, antiquity } = await createFilledLibrary();

    const { themes } = await expectOk(getLibrary(dependencies));

    expect(history).toEqual({
      id: history.id,
      name: 'Histoire',
      position: 0,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    expect(antiquity).toMatchObject({ themeId: history.id, position: 0 });
    expect(
      themes.map(({ theme, subthemes }) => [
        theme.name,
        subthemes.map(({ subtheme }) => subtheme.name),
      ]),
    ).toEqual([
      ['Histoire', ['Antiquité', 'Moyen Âge']],
      ['Sciences', []],
    ]);
  });

  it('refuses invalid details and a name already used by a sibling', async () => {
    const { dependencies, history, science } = await createFilledLibrary();

    expect(await createTheme(dependencies, { name: ' ' })).toMatchObject(
      failsWith('library/invalid_name'),
    );
    expect(await createTheme(dependencies, { name: ' HISTOIRE ' })).toMatchObject(
      failsWith('library/name_taken'),
    );
    expect(await createSubtheme(dependencies, { themeId: history.id, name: '' })).toMatchObject(
      failsWith('library/invalid_name'),
    );
    expect(
      await createSubtheme(dependencies, { themeId: history.id, name: 'antiquité' }),
    ).toMatchObject(failsWith('library/name_taken'));
    expect(
      (await createSubtheme(dependencies, { themeId: science.id, name: 'Antiquité' })).ok,
    ).toBe(true);
  });

  it('refuses a missing or archived theme', async () => {
    const { dependencies, science } = await createFilledLibrary();
    await expectOk(archiveItem(dependencies, { kind: 'theme', id: science.id }));

    expect(
      await createSubtheme(dependencies, { themeId: science.id, name: 'Physique' }),
    ).toMatchObject(failsWith('library/archived_destination'));
    expect(await createSubtheme(dependencies, { themeId: 'x', name: 'Physique' })).toMatchObject(
      failsWith('library/not_found'),
    );
  });
});

describe('ensuring a subtheme', () => {
  it('reuses existing names and creates only what is missing', async () => {
    const { dependencies, history, antiquity } = await createFilledLibrary();
    const ensure = (themeName: string, subthemeName: string) =>
      expectOk(ensureSubtheme(dependencies, { themeName, subthemeName }));

    expect(await ensure(' histoire ', 'ANTIQUITÉ')).toEqual(antiquity);
    expect(await ensure('Histoire', 'Renaissance')).toMatchObject({
      themeId: history.id,
      position: 2,
    });
    const created = await ensure('Langues', 'Anglais');
    expect(await ensure('Langues', 'Anglais')).toEqual(created);

    const { themes } = await expectOk(getLibrary(dependencies));
    expect(themes.map(({ theme, subthemes }) => [theme.name, subthemes.length])).toEqual([
      ['Histoire', 3],
      ['Sciences', 0],
      ['Langues', 1],
    ]);
  });

  it('refuses invalid names and archived destinations', async () => {
    const { dependencies, science, antiquity } = await createFilledLibrary();
    await expectOk(archiveItem(dependencies, { kind: 'theme', id: science.id }));
    await expectOk(archiveItem(dependencies, { kind: 'subtheme', id: antiquity.id }));

    for (const [themeName, subthemeName, code] of [
      ['', 'A', 'library/invalid_name'],
      ['A', ' ', 'library/invalid_name'],
      ['Sciences', 'Physique', 'library/archived_destination'],
      ['Histoire', 'Antiquité', 'library/archived_destination'],
    ] as const) {
      expect(await ensureSubtheme(dependencies, { themeName, subthemeName })).toMatchObject(
        failsWith(code),
      );
    }
    expect((await expectOk(getLibrary(dependencies))).themes).toHaveLength(1);
  });
});

describe('updating', () => {
  it('replaces the name and the description', async () => {
    const { dependencies, history, antiquity } = await createFilledLibrary();

    await expectOk(
      updateTheme(dependencies, { id: history.id, name: 'HISTOIRE', description: 'Du monde' }),
    );
    const theme = await expectOk(updateTheme(dependencies, { id: history.id, name: 'Histoires' }));
    const subtheme = await expectOk(
      updateSubtheme(dependencies, { id: antiquity.id, name: 'Rome', description: 'Antique' }),
    );

    expect(theme).toStrictEqual({ ...history, name: 'Histoires', updatedAt: theme.updatedAt });
    expect(theme.updatedAt > history.updatedAt).toBe(true);
    expect(subtheme).toMatchObject({ name: 'Rome', description: 'Antique', themeId: history.id });
  });

  it('refuses invalid details, a missing item and a taken name', async () => {
    const { dependencies, history, antiquity } = await createFilledLibrary();

    for (const [update, id, taken] of [
      [updateTheme, history.id, 'sciences'],
      [updateSubtheme, antiquity.id, 'moyen âge'],
    ] as const) {
      expect(await update(dependencies, { id, name: '' })).toMatchObject(
        failsWith('library/invalid_name'),
      );
      expect(await update(dependencies, { id: 'x', name: 'Libre' })).toMatchObject(
        failsWith('library/not_found'),
      );
      expect(await update(dependencies, { id, name: taken })).toMatchObject(
        failsWith('library/name_taken'),
      );
    }
  });
});

describe('moving', () => {
  it('moves a subtheme with its series to the end of another theme', async () => {
    const { dependencies, science, antiquity, series } = await createFilledLibrary();
    await expectOk(createSubtheme(dependencies, { themeId: science.id, name: 'Physique' }));

    const moved = await expectOk(
      moveSubtheme(dependencies, { id: antiquity.id, themeId: science.id }),
    );

    const { themes } = await expectOk(getLibrary(dependencies));
    expect(moved.position).toBe(1);
    expect(themes[1]?.subthemes[1]?.series.map(({ id }) => id)).toEqual([series.id]);
  });

  it('moves a series', async () => {
    const { dependencies, middleAges, series } = await createFilledLibrary();

    await expectOk(moveSeries(dependencies, { id: series.id, subthemeId: middleAges.id }));

    const { themes } = await expectOk(getLibrary(dependencies));
    expect(themes[0]?.subthemes.map((branch) => branch.series.length)).toEqual([0, 1]);
  });

  it('changes nothing when the destination is the current one', async () => {
    const { dependencies, history, antiquity, series } = await createFilledLibrary();

    expect(
      await expectOk(moveSubtheme(dependencies, { id: antiquity.id, themeId: history.id })),
    ).toEqual(antiquity);
    expect(
      await expectOk(moveSeries(dependencies, { id: series.id, subthemeId: antiquity.id })),
    ).toEqual(series);
  });

  it('refuses a missing item, a missing or archived destination and a taken name', async () => {
    const { dependencies, history, science, antiquity, middleAges, series } =
      await createFilledLibrary();
    const homonym = await expectOk(
      createSubtheme(dependencies, { themeId: science.id, name: 'ANTIQUITÉ' }),
    );

    expect(await moveSubtheme(dependencies, { id: homonym.id, themeId: history.id })).toMatchObject(
      failsWith('library/name_taken'),
    );
    expect(await moveSubtheme(dependencies, { id: 'x', themeId: history.id })).toMatchObject(
      failsWith('library/not_found'),
    );
    expect(await moveSubtheme(dependencies, { id: antiquity.id, themeId: 'x' })).toMatchObject(
      failsWith('library/not_found'),
    );
    expect(await moveSeries(dependencies, { id: 'x', subthemeId: middleAges.id })).toMatchObject(
      failsWith('library/not_found'),
    );
    expect(await moveSeries(dependencies, { id: series.id, subthemeId: 'x' })).toMatchObject(
      failsWith('library/not_found'),
    );

    await expectOk(archiveItem(dependencies, { kind: 'subtheme', id: middleAges.id }));
    await expectOk(archiveItem(dependencies, { kind: 'theme', id: science.id }));
    for (const subthemeId of [middleAges.id, homonym.id]) {
      expect(await moveSeries(dependencies, { id: series.id, subthemeId })).toMatchObject(
        failsWith('library/archived_destination'),
      );
    }
  });
});

describe('archiving', () => {
  it('hides a theme with its content, then restores everything unchanged', async () => {
    const { dependencies, history, middleAges } = await createFilledLibrary();
    await expectOk(archiveItem(dependencies, { kind: 'subtheme', id: middleAges.id }));
    const before = await expectOk(getLibrary(dependencies));

    await expectOk(archiveItem(dependencies, { kind: 'theme', id: history.id }));

    const hidden = await expectOk(getLibrary(dependencies));
    expect(hidden.themes.map(({ theme }) => theme.name)).toEqual(['Sciences']);
    expect(hidden.archived.themes.map(({ name }) => name)).toEqual(['Histoire']);
    expect(hidden.archived.subthemes.map(({ name }) => name)).toEqual(['Moyen Âge']);
    expect(hidden.archived.series).toEqual([]);

    await expectOk(restoreItem(dependencies, { kind: 'theme', id: history.id }));

    const after = await expectOk(getLibrary(dependencies));
    expect(after.themes[0]?.theme).not.toHaveProperty('archivedAt');
    expect(after.themes[0]?.subthemes).toEqual(before.themes[0]?.subthemes);
    expect(after.archived).toEqual(before.archived);
  });

  it('hides and restores a series', async () => {
    const { dependencies, series } = await createFilledLibrary();

    await expectOk(archiveItem(dependencies, { kind: 'series', id: series.id }));
    const hidden = await expectOk(getLibrary(dependencies));
    await expectOk(restoreItem(dependencies, { kind: 'series', id: series.id }));
    const restored = await expectOk(getLibrary(dependencies));

    expect(hidden.themes[0]?.subthemes[0]?.series).toEqual([]);
    expect(hidden.archived.series).toMatchObject([{ id: series.id, isHidden: true }]);
    expect(restored.themes[0]?.subthemes[0]?.series).toMatchObject([
      { id: series.id, isHidden: false, title: sampleSeries.series.title, versionNumber: 1 },
    ]);
  });

  it('keeps the first archive date', async () => {
    const { dependencies, history } = await createFilledLibrary();
    const reference = { kind: 'theme', id: history.id } as const;

    await expectOk(archiveItem(dependencies, reference));
    const first = await expectOk(getLibrary(dependencies));
    await expectOk(archiveItem(dependencies, reference));

    expect(await expectOk(getLibrary(dependencies))).toEqual(first);
  });

  it('keeps the name of an archived theme reserved', async () => {
    const { dependencies, science } = await createFilledLibrary();
    await expectOk(archiveItem(dependencies, { kind: 'theme', id: science.id }));

    expect(await createTheme(dependencies, { name: 'Sciences' })).toMatchObject(
      failsWith('library/name_taken'),
    );
  });

  it.each(['theme', 'subtheme', 'series'] as const)('refuses a missing %s', async (kind) => {
    const { dependencies } = createTestLibrary();

    expect(await archiveItem(dependencies, { kind, id: 'x' })).toMatchObject(
      failsWith('library/not_found'),
    );
  });
});

it('reports a storage failure', async () => {
  const { store, dependencies } = createTestLibrary();
  store.failure = storeFailure;

  expect(await createTheme(dependencies, { name: 'Histoire' })).toEqual({
    ok: false,
    error: storeFailure,
  });
  expect(await getLibrary(dependencies)).toEqual({ ok: false, error: storeFailure });
});

describe('deleting forever', () => {
  it('erases an archived series, which can then be imported as new', async () => {
    const { dependencies, series } = await createFilledLibrary();
    await expectOk(archiveItem(dependencies, { kind: 'series', id: series.id }));

    await expectOk(deleteArchivedSeries(dependencies, series.id));

    expect((await expectOk(getLibrary(dependencies))).archived.series).toEqual([]);
    const preview = await expectOk(previewImport(dependencies, toFile(sampleSeries)));
    expect(preview.match.kind).toBe('none');
  });

  it('refuses a series that is missing or out of the bin', async () => {
    const { dependencies, series } = await createFilledLibrary();

    expect(await deleteArchivedSeries(dependencies, 'x')).toMatchObject(
      failsWith('library/not_found'),
    );
    expect(await deleteArchivedSeries(dependencies, series.id)).toMatchObject(
      failsWith('library/not_archived'),
    );
    const { themes } = await expectOk(getLibrary(dependencies));
    expect(themes[0]?.subthemes[0]?.series).toHaveLength(1);
  });
});
