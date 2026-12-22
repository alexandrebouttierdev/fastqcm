import {
  AppError,
  err,
  ok,
  type Attempt,
  type Result,
  type Series,
  type SeriesContent,
  type SeriesVersion,
  type Subtheme,
  type Theme,
} from '@fastqcm/domain';
import Dexie, { type DexieOptions, type Table } from 'dexie';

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
 * Seuls les champs indexés sont déclarés. Le contenu d'une version est séparé de sa description,
 * pour lister la bibliothèque sans lire toutes les questions (ADR-0014).
 * Une version publiée du schéma n'est jamais modifiée : tout changement en ajoute une.
 */
export class LocalDatabase extends Dexie {
  declare readonly themes: Table<Theme, string>;
  declare readonly subthemes: Table<Subtheme, string>;
  declare readonly series: Table<Series, string>;
  declare readonly seriesVersions: Table<SeriesVersion, string>;
  /** Clé : identifiant de la version. */
  declare readonly seriesContents: Table<SeriesContent, string>;
  declare readonly attempts: Table<Attempt, string>;

  constructor(space: LocalSpace, options?: DexieOptions) {
    super(toLocalDatabaseName(space), options);
    this.version(1).stores({});
    this.version(2).stores({
      themes: 'id',
      subthemes: 'id',
      series: 'id, &exchangeId',
      seriesVersions: 'id, seriesId, fingerprint',
      seriesContents: '',
    });
    this.version(3).stores({ attempts: 'id, status' });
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
