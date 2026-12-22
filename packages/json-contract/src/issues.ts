/** Anomalies bloquantes. Les textes affichés sont choisis par l'interface à partir du code. */
export type ContractIssueCode =
  | 'missing_property'
  | 'unknown_property'
  | 'invalid_type'
  | 'invalid_format'
  | 'invalid_value'
  | 'too_small'
  | 'too_large'
  | 'too_many_decimals'
  | 'invalid_correct_answers'
  | 'invalid_true_false_answers'
  | 'not_utc'
  | 'duplicate_id'
  | 'duplicate_category_name'
  | 'duplicate_category_reference'
  | 'unknown_category'
  | 'blank_text'
  | 'unsupported_character';

/** Signalements non bloquants, qui ne modifient jamais les données. */
export type ContractWarningCode = 'ineffective_penalty' | 'unused_category';

export type ContractPath = readonly (string | number)[];

/**
 * Anomalie localisée. Elle ne cite aucune valeur du document, mais `path` peut contenir le nom
 * d'une propriété inconnue : il est destiné à l'affichage, pas aux journaux.
 */
export interface ContractIssue<TCode extends string = ContractIssueCode> {
  readonly code: TCode;
  readonly path: ContractPath;
}

export type ContractWarning = ContractIssue<ContractWarningCode>;
