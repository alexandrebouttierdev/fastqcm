/** Détails techniques journalisables : jamais de contenu utilisateur ni de secret. */
export type ErrorDetails = Readonly<Record<string, string | number | boolean>>;

export interface AppErrorOptions {
  readonly details?: ErrorDetails;
  /** Erreur d'origine, réservée au débogage local : elle n'est ni journalisée ni transmise. */
  readonly cause?: unknown;
}

/**
 * Erreur applicative identifiée par un code stable, préfixé par son domaine
 * (exemple : `local_database/quota_exceeded`).
 *
 * Le message reprend le code : les textes affichés sont choisis par l'interface.
 */
export class AppError<TCode extends string = string> extends Error {
  override readonly name = 'AppError';
  readonly code: TCode;
  readonly details: ErrorDetails;

  constructor(code: TCode, options: AppErrorOptions = {}) {
    super(code, 'cause' in options ? { cause: options.cause } : undefined);
    this.code = code;
    this.details = options.details ?? {};
  }
}
