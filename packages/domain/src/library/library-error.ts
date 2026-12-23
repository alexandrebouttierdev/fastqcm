import { AppError } from '../app-error.ts';

export type LibraryErrorCode =
  | 'library/invalid_name'
  | 'library/invalid_description'
  | 'library/name_taken'
  | 'library/not_found'
  | 'library/archived_destination'
  | 'library/not_archived'
  | 'library/unavailable_import_action'
  | 'library/outdated_import_preview'
  | 'library/outdated_draft';

export class LibraryError extends AppError<LibraryErrorCode> {}
