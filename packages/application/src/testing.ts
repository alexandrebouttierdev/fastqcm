import {
  AppError,
  err,
  ok,
  type Attempt,
  type Series,
  type SeriesContent,
  type SeriesVersion,
  type Subtheme,
  type Theme,
} from '@fastqcm/domain';
import type { SeriesDocumentV1 } from '@fastqcm/json-contract';
import completeSeries from '@fastqcm/json-contract/fixtures/v1/valid/complete.json' with { type: 'json' };
import type {
  LibraryDependencies,
  LibraryStore,
  LibraryStoreError,
  LibraryWriter,
} from './library-store.ts';

export const sampleSeries = completeSeries as SeriesDocumentV1;

export function toFile(document: SeriesDocumentV1) {
  return { name: 'serie.json', bytes: new TextEncoder().encode(JSON.stringify(document)) };
}

const createTables = () => ({
  themes: new Map<string, Theme>(),
  subthemes: new Map<string, Subtheme>(),
  series: new Map<string, Series>(),
  versions: new Map<string, SeriesVersion>(),
  contents: new Map<string, SeriesContent>(),
  attempts: new Map<string, Attempt>(),
});

/** Stockage en mémoire : une transaction travaille sur une copie, gardée seulement si elle réussit. */
export class MemoryLibraryStore implements LibraryStore {
  failure: LibraryStoreError | undefined;
  private tables = createTables();

  async read<TValue>(work: Parameters<LibraryStore['read']>[0]) {
    return this.failure === undefined
      ? ok((await work(toWriter(structuredClone(this.tables)))) as TValue)
      : err(this.failure);
  }

  async write<TValue, TError>(work: Parameters<LibraryStore['write']>[0]) {
    if (this.failure !== undefined) {
      return err(this.failure);
    }
    const draft = structuredClone(this.tables);
    const result = await work(toWriter(draft));
    if (result.ok) {
      this.tables = draft;
      return ok(result.value as TValue);
    }
    return err(result.error as TError);
  }
}

function toWriter(tables: ReturnType<typeof createTables>): LibraryWriter {
  const all = <TItem>(table: Map<string, TItem>) => Promise.resolve([...table.values()]);
  const put = <TItem extends { id: string }>(table: Map<string, TItem>, item: TItem) => {
    table.set(item.id, item);
    return Promise.resolve();
  };
  return {
    listThemes: () => all(tables.themes),
    getTheme: (id) => Promise.resolve(tables.themes.get(id)),
    listSubthemes: () => all(tables.subthemes),
    getSubtheme: (id) => Promise.resolve(tables.subthemes.get(id)),
    listSeries: () => all(tables.series),
    getSeries: (id) => Promise.resolve(tables.series.get(id)),
    findSeriesByExchangeId: async (exchangeId) =>
      (await all(tables.series)).find((series) => series.exchangeId === exchangeId),
    getVersions: async (ids) => (await all(tables.versions)).filter(({ id }) => ids.includes(id)),
    listVersionsOfSeries: async (seriesId) =>
      (await all(tables.versions)).filter((version) => version.seriesId === seriesId),
    findVersionsByFingerprint: async (fingerprint) =>
      (await all(tables.versions)).filter((version) => version.fingerprint === fingerprint),
    getContent: (id) => Promise.resolve(tables.contents.get(id)),
    getAttempt: (id) => Promise.resolve(tables.attempts.get(id)),
    listUnfinishedAttempts: async () =>
      (await all(tables.attempts)).filter(({ status }) =>
        ['in_progress', 'paused'].includes(status),
      ),
    putTheme: (theme) => put(tables.themes, theme),
    putSubtheme: (subtheme) => put(tables.subthemes, subtheme),
    putSeries: (series) => put(tables.series, series),
    addVersion: (version, content) => {
      tables.contents.set(version.id, content);
      return put(tables.versions, version);
    },
    putAttempt: (attempt) => put(tables.attempts, attempt),
    deleteSeries: (id) => {
      for (const version of [...tables.versions.values()].filter(
        ({ seriesId }) => seriesId === id,
      )) {
        tables.versions.delete(version.id);
        tables.contents.delete(version.id);
      }
      for (const attempt of [...tables.attempts.values()].filter(
        ({ seriesId }) => seriesId === id,
      )) {
        tables.attempts.delete(attempt.id);
      }
      tables.series.delete(id);
      return Promise.resolve();
    },
  };
}

/** Bibliothèque vide dont chaque lecture de l'horloge avance d'une seconde. */
export function createTestLibrary() {
  const store = new MemoryLibraryStore();
  let seconds = 0;
  const dependencies: LibraryDependencies = {
    store,
    generateId: () => crypto.randomUUID(),
    now: () => new Date(Date.UTC(2026, 0, 1, 0, 0, seconds++)),
  };
  return { store, dependencies };
}

export const storeFailure: LibraryStoreError = new AppError('library_store/failed');

/** Valeur d'un succès attendu ; une erreur fait échouer le test en la montrant. */
export async function expectOk<TValue>(
  outcome: Promise<{ ok: true; value: TValue } | { ok: false; error: Error }>,
): Promise<TValue> {
  const result = await outcome;
  if (!result.ok) {
    throw result.error;
  }
  return result.value;
}
