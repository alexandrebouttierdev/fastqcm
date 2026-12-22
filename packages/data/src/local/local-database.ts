import { AppError, err, ok, type Result } from '@fastqcm/domain';
import Dexie, { type DexieOptions } from 'dexie';

/** Propriétaire des données locales : l'espace sans compte, ou un compte (ADR-0013). */
export type LocalSpace =
  { readonly kind: 'guest' } | { readonly kind: 'account'; readonly userId: string };

export function toLocalDatabaseName(space: LocalSpace): string {
  return space.kind === 'guest' ? 'fastqcm-guest' : `fastqcm-account-${space.userId}`;
}

export type LocalDatabaseErrorCode =
  'local_database/unsupported' | 'local_database/quota_exceeded' | 'local_database/open_failed';

/**
 * Base IndexedDB d'un seul espace (ADR-0003) : aucune requête ne peut mélanger deux espaces.
 *
 * La version 1 ne contient volontairement aucune table : les tables métier et la file
 * de synchronisation seront ajoutées par de nouvelles versions, une fois leurs contrats arrêtés.
 * Une version publiée n'est jamais modifiée.
 */
export class LocalDatabase extends Dexie {
  constructor(space: LocalSpace, options?: DexieOptions) {
    super(toLocalDatabaseName(space), options);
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
