/**
 * Les scores sont calculés en entiers : en flottants, une réussite à exactement 90 % peut valoir
 * 89,99999999999999 % et manquer le seuil.
 *
 * L'unité est le centième de point divisé par 420, plus petit multiple commun de 1 à 7. Une
 * question a au plus 7 bonnes réponses à choix multiple : chaque fraction de points est entière.
 */
const UNITS_PER_HUNDREDTH = 420;

/** Convertit une valeur en centièmes, ou `undefined` si elle a plus de deux décimales. */
export function toHundredths(value: number): number | undefined {
  const hundredths = Math.round(value * 100);
  return hundredths / 100 === value ? hundredths : undefined;
}

export function hundredthsToUnits(hundredths: number): number {
  return hundredths * UNITS_PER_HUNDREDTH;
}

/** Points arrondis à deux décimales, pour l'affichage et l'enregistrement uniquement. */
export function unitsToPoints(units: number): number {
  return Math.round(units / UNITS_PER_HUNDREDTH) / 100;
}

/** Pourcentage arrondi à deux décimales, pour l'affichage uniquement. */
export function toPercentage(units: number, maximumUnits: number): number {
  return Math.round((units * 10_000) / maximumUnits) / 100;
}

/** Compare le pourcentage non arrondi au seuil, sans aucune division. */
export function reachesThreshold(
  units: number,
  maximumUnits: number,
  thresholdHundredths: number,
): boolean {
  return units * 10_000 >= thresholdHundredths * maximumUnits;
}
