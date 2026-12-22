import { err, ok, type Result } from '../result.ts';
import { countCharacters, hasUnsupportedCharacter } from '../text.ts';
import { LibraryError } from './library-error.ts';

export const LIBRARY_LIMITS = { name: 100, description: 500 } as const;

/** Nom et description d'un thème ou d'un sous-thème. */
export interface ItemDetails {
  readonly name: string;
  readonly description?: string;
}

/** Valide une saisie. Les espaces aux extrémités sont retirés ; une description vide est absente. */
export function parseItemDetails(input: ItemDetails): Result<ItemDetails, LibraryError> {
  const name = input.name.trim();
  if (name === '' || !fits(name, LIBRARY_LIMITS.name)) {
    return err(new LibraryError('library/invalid_name'));
  }
  const description = input.description?.trim() ?? '';
  if (!fits(description, LIBRARY_LIMITS.description)) {
    return err(new LibraryError('library/invalid_description'));
  }
  return ok(description === '' ? { name } : { name, description });
}

/** Ignore les majuscules et la forme de composition Unicode, mais pas les accents. */
export function isSameName(left: string, right: string): boolean {
  return toNameKey(left) === toNameKey(right);
}

function toNameKey(name: string): string {
  return name.normalize('NFC').toLowerCase();
}

function fits(value: string, maximum: number): boolean {
  return countCharacters(value) <= maximum && !hasUnsupportedCharacter(value);
}
