/** PostgreSQL refuse le caractère nul ; un demi-caractère Unicode isolé n'existe pas en UTF-8. */
export function hasUnsupportedCharacter(value: string): boolean {
  return value.includes('\0') || /\p{Surrogate}/u.test(value);
}

/** Longueur en caractères Unicode, comme dans le contrat JSON et PostgreSQL. */
export function countCharacters(value: string): number {
  return Array.from(value).length;
}
