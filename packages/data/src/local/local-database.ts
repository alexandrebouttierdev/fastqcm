import { AppError, err, ok, type Result } from '@fastqcm/domain';
import Dexie, { type DexieOptions } from 'dexie';

export const LOCAL_DATABASE_NAME = 'fastqcm';

export type LocalDatabaseErrorCode =
  'local_database/unsupported' | 'local_database/quota_exceeded' | 'local_database/open_failed';

/**
 * Base IndexedDB de l'application (ADR-0003).
 *
 * La version 1 ne contient volontairement aucune table : les tables métier et la file
 * de synchronisation seront ajoutées par de nouvelles versions, une fois leurs contrats arrêtés.
 * Une version publiée n'est jamais modifiée.
 */
export class LocalDatabase extends Dexie {
  constructor(name: string = LOCAL_DATABASE_NAME, options?: DexieOptions) {
    super(name, options);
    this.version(1).stores({});
  }
}

export async function openLocalDatabase(
  database: LocalDatabase,
): Promise<Result<void, AppError<LocalDatabaseErrorCode>>> {
  try {
    await database.open();
    return ok(undefined);
  } catch (cause) {
    return err(new AppError(toErrorCode(cause), { cause }));
  }
}

function toErrorCode(cause: unknown): LocalDatabaseErrorCode {
  const name = cause instanceof Error ? cause.name : undefined;
  switch (name) {
    case Dexie.errnames.MissingAPI:
      return 'local_database/unsupported';
    case Dexie.errnames.QuotaExceeded:
      return 'local_database/quota_exceeded';
    default:
      return 'local_database/open_failed';
  }
}
