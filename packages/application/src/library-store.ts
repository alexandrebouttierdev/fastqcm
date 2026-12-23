import type {
  AppError,
  Attempt,
  Result,
  Series,
  SeriesContent,
  SeriesVersion,
  Subtheme,
  Theme,
} from '@fastqcm/domain';

export type LibraryStoreErrorCode = 'library_store/quota_exceeded' | 'library_store/failed';
export type LibraryStoreError = AppError<LibraryStoreErrorCode>;

export interface LibraryReader {
  listThemes(): Promise<readonly Theme[]>;
  getTheme(id: string): Promise<Theme | undefined>;
  listSubthemes(): Promise<readonly Subtheme[]>;
  getSubtheme(id: string): Promise<Subtheme | undefined>;
  listSeries(): Promise<readonly Series[]>;
  getSeries(id: string): Promise<Series | undefined>;
  findSeriesByExchangeId(exchangeId: string): Promise<Series | undefined>;
  /** Versions sans leur contenu, dans un ordre quelconque. */
  getVersions(ids: readonly string[]): Promise<readonly SeriesVersion[]>;
  listVersionsOfSeries(seriesId: string): Promise<readonly SeriesVersion[]>;
  findVersionsByFingerprint(fingerprint: string): Promise<readonly SeriesVersion[]>;
  getContent(versionId: string): Promise<SeriesContent | undefined>;
  getAttempt(id: string): Promise<Attempt | undefined>;
  /** Parties en cours ou en pause. */
  listUnfinishedAttempts(): Promise<readonly Attempt[]>;
}

export interface LibraryWriter extends LibraryReader {
  putTheme(theme: Theme): Promise<void>;
  putSubtheme(subtheme: Subtheme): Promise<void>;
  putSeries(series: Series): Promise<void>;
  /** Une version est immuable : l'ajouter deux fois est une erreur. */
  addVersion(version: SeriesVersion, content: SeriesContent): Promise<void>;
  putAttempt(attempt: Attempt): Promise<void>;
  /** Efface la série, toutes ses versions et toutes ses parties. Irréversible. */
  deleteSeries(id: string): Promise<void>;
}

/**
 * Bibliothèque et parties d'un seul espace. Chaque appel est une transaction, dans laquelle `work` n'attend
 * que des opérations de la base : toute autre attente la terminerait prématurément.
 */
export interface LibraryStore {
  read<TValue>(
    work: (reader: LibraryReader) => Promise<TValue>,
  ): Promise<Result<TValue, LibraryStoreError>>;
  /** Une erreur renvoyée ou levée par `work` annule toutes ses écritures. */
  write<TValue, TError>(
    work: (writer: LibraryWriter) => Promise<Result<TValue, TError>>,
  ): Promise<Result<TValue, TError | LibraryStoreError>>;
}

export interface LibraryDependencies {
  readonly store: LibraryStore;
  readonly generateId: () => string;
  readonly now: () => Date;
}
