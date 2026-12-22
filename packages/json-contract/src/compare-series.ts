import { normalizeId } from './v1/invariants.ts';
import type { SeriesDocumentV1 } from './v1/schema.ts';

/**
 * - `exact_duplicate` : même identité, même contenu.
 * - `identity_conflict` : même identité, contenu différent.
 * - `potential_duplicate` : autre identité, contenu identique hors identifiants.
 */
export type SeriesComparison =
  'exact_duplicate' | 'identity_conflict' | 'potential_duplicate' | 'different';

/** Comparaison canonique (docs/JSON_SCHEMA.md § 7) : signale, sans jamais décider. */
export function compareSeries(left: SeriesDocumentV1, right: SeriesDocumentV1): SeriesComparison {
  if (normalizeId(left.series_id) === normalizeId(right.series_id)) {
    return canonicalize(left, normalizeId) === canonicalize(right, normalizeId)
      ? 'exact_duplicate'
      : 'identity_conflict';
  }
  return canonicalize(left, createAnonymizer()) === canonicalize(right, createAnonymizer())
    ? 'potential_duplicate'
    : 'different';
}

/**
 * Empreinte du contenu hors identifiants : deux séries de même empreinte sont des doublons
 * potentiels. Elle est enregistrée ; changer la forme canonique impose de la recalculer.
 */
export async function fingerprintSeries(document: SeriesDocumentV1): Promise<string> {
  const content = new TextEncoder().encode(canonicalize(document, createAnonymizer()));
  const digest = await crypto.subtle.digest('SHA-256', content);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Remplace chaque identifiant par son ordre d'apparition, ce qui préserve les références. */
function createAnonymizer(): (id: string) => string {
  const positions = new Map<string, string>();
  return (id) => {
    const key = normalizeId(id);
    const position = positions.get(key) ?? String(positions.size);
    positions.set(key, position);
    return position;
  };
}

/** Ignore `exported_at`, l'ordre des propriétés et la forme de composition Unicode. */
function canonicalize({ series }: SeriesDocumentV1, toId: (id: string) => string): string {
  const { settings } = series;
  const nfc = (text: string | undefined) => text?.normalize('NFC') ?? null;

  return JSON.stringify([
    nfc(series.title),
    nfc(series.description),
    series.difficulty,
    settings.question_order,
    settings.answer_order,
    settings.timer.mode,
    settings.timer.mode === 'none' ? null : settings.timer.seconds,
    settings.show_explanations,
    settings.pass_threshold,
    settings.category_selection_mode,
    series.categories.map((category) => [toId(category.id), nfc(category.name)]),
    series.questions.map((question) => [
      toId(question.id),
      question.type,
      nfc(question.text),
      question.answers.map((answer) => [toId(answer.id), nfc(answer.text), answer.is_correct]),
      nfc(question.explanation),
      question.category_ids.map(toId),
      question.is_difficult,
      question.scoring.points,
      question.scoring.penalty_per_wrong_selection,
    ]),
  ]);
}
