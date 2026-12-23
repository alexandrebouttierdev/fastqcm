import type { LibraryStore, LibraryStoreError, LibraryWriter } from '@fastqcm/application';
import { AppError, err, ok, type AttemptStatus, type Result } from '@fastqcm/domain';
import Dexie from 'dexie';
import type { LocalDatabase } from './local-database.ts';

const UNFINISHED_STATUSES: readonly AttemptStatus[] = ['in_progress', 'paused'];

/** Bibliothèque et parties enregistrées dans la base locale d'un espace. */
export class LocalLibraryStore implements LibraryStore {
  private readonly database: LocalDatabase;
  private readonly writer: LibraryWriter;

  constructor(database: LocalDatabase) {
    this.database = database;
    this.writer = createWriter(database);
  }

  read: LibraryStore['read'] = async (work) => {
    try {
      return ok(await this.runTransaction('r', () => work(this.writer)));
    } catch (cause) {
      return err(toStoreError(cause));
    }
  };

  write: LibraryStore['write'] = async <TValue, TError>(
    work: (writer: LibraryWriter) => Promise<Result<TValue, TError>>,
  ): Promise<Result<TValue, TError | LibraryStoreError>> => {
    let refusal: Result<TValue, TError> | undefined;
    try {
      return await this.runTransaction('rw', async () => {
        const result = await work(this.writer);
        if (!result.ok) {
          refusal = result;
          // Dexie n'annule une transaction que sur une exception.
          throw new Error('Library transaction refused');
        }
        return result;
      });
    } catch (cause) {
      return refusal ?? err(toStoreError(cause));
    }
  };

  private runTransaction<TValue>(
    mode: 'r' | 'rw',
    work: () => Promise<TValue>,
  ): PromiseLike<TValue> {
    return this.database.transaction(mode, this.database.tables, work);
  }
}

function createWriter(database: LocalDatabase): LibraryWriter {
  const { themes, subthemes, series, seriesVersions, seriesContents, attempts } = database;
  return {
    listThemes: async () => themes.toArray(),
    getTheme: async (id) => themes.get(id),
    listSubthemes: async () => subthemes.toArray(),
    getSubtheme: async (id) => subthemes.get(id),
    listSeries: async () => series.toArray(),
    getSeries: async (id) => series.get(id),
    findSeriesByExchangeId: async (exchangeId) => series.get({ exchangeId }),
    getVersions: async (ids) =>
      (await seriesVersions.bulkGet([...ids])).filter((version) => version !== undefined),
    listVersionsOfSeries: async (seriesId) => seriesVersions.where({ seriesId }).toArray(),
    findVersionsByFingerprint: async (fingerprint) =>
      seriesVersions.where({ fingerprint }).toArray(),
    getContent: async (versionId) => seriesContents.get(versionId),
    getAttempt: async (id) => attempts.get(id),
    listUnfinishedAttempts: async () =>
      attempts.where('status').anyOf(UNFINISHED_STATUSES).toArray(),
    putTheme: async (theme) => {
      await themes.put(theme);
    },
    putSubtheme: async (subtheme) => {
      await subthemes.put(subtheme);
    },
    putSeries: async (item) => {
      await series.put(item);
    },
    addVersion: async (version, content) => {
      await seriesVersions.add(version);
      await seriesContents.add(content, version.id);
    },
    putAttempt: async (attempt) => {
      await attempts.put(attempt);
    },
    deleteSeries: async (id) => {
      const versionIds = await seriesVersions.where({ seriesId: id }).primaryKeys();
      await seriesContents.bulkDelete(versionIds);
      await seriesVersions.bulkDelete(versionIds);
      // Sans index : cette action est rare, et en ajouter un imposerait une migration.
      await attempts.filter(({ seriesId }) => seriesId === id).delete();
      await series.delete(id);
    },
  };
}

/** Une erreur étrangère à la base est un défaut du programme : elle n'est pas masquée. */
function toStoreError(cause: unknown): LibraryStoreError {
  if (!(cause instanceof Dexie.DexieError)) {
    throw cause;
  }
  // Certains navigateurs signalent le quota comme cause de l'annulation de la transaction.
  const inner: unknown = cause.inner;
  const isQuotaExceeded = [cause, inner].some(
    (error) => error instanceof Error && error.name === Dexie.errnames.QuotaExceeded,
  );
  return new AppError(isQuotaExceeded ? 'library_store/quota_exceeded' : 'library_store/failed', {
    cause,
  });
}
