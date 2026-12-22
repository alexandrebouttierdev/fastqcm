/** Succès d'une opération qui peut échouer de façon prévue. */
export interface Ok<TValue> {
  readonly ok: true;
  readonly value: TValue;
}

/** Échec prévu, porté par une erreur typée plutôt que par une exception. */
export interface Err<TError> {
  readonly ok: false;
  readonly error: TError;
}

export type Result<TValue, TError> = Ok<TValue> | Err<TError>;

export function ok<TValue>(value: TValue): Ok<TValue> {
  return { ok: true, value };
}

export function err<TError>(error: TError): Err<TError> {
  return { ok: false, error };
}
