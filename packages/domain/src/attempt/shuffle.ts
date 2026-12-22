/** Source d'aléa : un nombre de 0 inclus à 1 exclu, comme `Math.random`. */
export type Random = () => number;

/** Mélange équitable (Fisher-Yates), sans modifier la liste reçue. */
export function shuffle<TItem>(items: readonly TItem[], random: Random): TItem[] {
  const remaining = [...items];
  return items.flatMap(() => remaining.splice(Math.floor(random() * remaining.length), 1));
}
