import { err, ok, type Result } from '@fastqcm/domain';
import type { ContractWarning } from './issues.ts';
import { SeriesFileError } from './series-file-error.ts';
import { findWarnings } from './v1/invariants.ts';
import { SERIES_LIMITS, type SeriesDocumentV1 } from './v1/schema.ts';
import { validateSeriesDocumentV1 } from './v1/validate.ts';

export interface SeriesFile {
  readonly name: string;
  readonly bytes: Uint8Array;
}

export interface SeriesFileContent {
  readonly document: SeriesDocumentV1;
  readonly warnings: readonly ContractWarning[];
}

/**
 * Étapes 1 à 7 de l'import (docs/JSON_SCHEMA.md § 6). Aucune donnée n'est corrigée.
 *
 * Seule la version 1 existe : la migration sera ajoutée avec la version 2.
 */
export function readSeriesFile(file: SeriesFile): Result<SeriesFileContent, SeriesFileError> {
  if (!file.name.toLowerCase().endsWith('.json')) {
    return err(new SeriesFileError('series_file/invalid_extension'));
  }
  if (file.bytes.byteLength > SERIES_LIMITS.fileBytes) {
    return err(new SeriesFileError('series_file/too_large'));
  }

  const text = decodeUtf8(file.bytes);
  if (text === undefined) {
    return err(new SeriesFileError('series_file/invalid_encoding'));
  }
  const parsed = parseJson(text);
  if (!parsed.ok) {
    return parsed;
  }

  const version = readVersion(parsed.value);
  if (version === undefined) {
    return err(new SeriesFileError('series_file/missing_version'));
  }
  if (version !== 1) {
    return err(new SeriesFileError('series_file/unsupported_version'));
  }

  const validated = validateSeriesDocumentV1(parsed.value);
  return validated.ok
    ? ok({ document: validated.value, warnings: findWarnings(validated.value) })
    : err(new SeriesFileError('series_file/invalid_content', validated.error));
}

function decodeUtf8(bytes: Uint8Array): string | undefined {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

/** L'erreur d'origine n'est pas conservée : son message cite le contenu du fichier. */
function parseJson(text: string): Result<unknown, SeriesFileError> {
  try {
    return ok(JSON.parse(text) as unknown);
  } catch {
    return err(new SeriesFileError('series_file/invalid_json'));
  }
}

function readVersion(value: unknown): number | undefined {
  if (typeof value !== 'object' || value === null || !('schema_version' in value)) {
    return undefined;
  }
  return Number.isInteger(value.schema_version) ? (value.schema_version as number) : undefined;
}
