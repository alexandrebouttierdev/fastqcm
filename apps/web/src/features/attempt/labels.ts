import type { CorrectedQuestion, PresentedQuestion } from '@fastqcm/application';

export const outcomeLabels: Readonly<Record<CorrectedQuestion['outcome'], string>> = {
  correct: 'Correcte',
  partially_correct: 'Partielle',
  incorrect: 'Incorrecte',
  unanswered: 'Sans réponse',
};

const changedElsewhere =
  'Cette partie a changé dans un autre onglet. Revenez à la bibliothèque pour la reprendre.';

const errorLabels: Readonly<Record<string, string>> = {
  'attempt/series_unavailable': 'Cette série n’est plus disponible.',
  'attempt/not_found': changedElsewhere,
  'attempt/not_in_progress': changedElsewhere,
  'attempt/already_ended': changedElsewhere,
  'attempt/not_current_question': changedElsewhere,
  'attempt/already_answered': changedElsewhere,
  'library_store/quota_exceeded':
    'Le stockage du navigateur est plein. Votre dernière action n’a pas été enregistrée.',
};

export function describeError(code: string): string {
  return (
    errorLabels[code] ?? 'Une erreur est survenue. Votre dernière action n’a pas été enregistrée.'
  );
}

const numberFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function formatDuration(milliseconds: number): string {
  const seconds = Math.round(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  return minutes === 0
    ? `${String(seconds)} s`
    : `${String(minutes)} min ${String(seconds % 60)} s`;
}

export function toLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

const TILE_COUNT = 4;
const TILE_TEXT_LENGTH = 40;

/** Les grandes tuiles sont réservées aux réponses courtes ; les autres se lisent mieux en liste. */
export function fitsInTiles({ answers }: Pick<PresentedQuestion, 'answers'>): boolean {
  return (
    answers.length <= TILE_COUNT && answers.every(({ text }) => text.length <= TILE_TEXT_LENGTH)
  );
}

export function countLabel(count: number, singular: string, plural = `${singular}s`): string {
  return `${String(count)} ${count > 1 ? plural : singular}`;
}
