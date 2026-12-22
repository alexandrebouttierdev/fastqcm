import { AppError } from '@fastqcm/domain';
import type { ContractIssue } from './issues.ts';

export type SeriesFileErrorCode =
  | 'series_file/invalid_extension'
  | 'series_file/too_large'
  | 'series_file/invalid_encoding'
  | 'series_file/invalid_json'
  | 'series_file/missing_version'
  | 'series_file/unsupported_version'
  | 'series_file/invalid_content';

/**
 * Refus d'un fichier de série. Seul le nombre d'anomalies est journalisable ; leur liste,
 * destinée à l'utilisateur, n'est renseignée que pour `series_file/invalid_content`.
 */
export class SeriesFileError extends AppError<SeriesFileErrorCode> {
  readonly issues: readonly ContractIssue[];

  constructor(code: SeriesFileErrorCode, issues: readonly ContractIssue[] = []) {
    super(code, { details: { issueCount: issues.length } });
    this.issues = issues;
  }
}
