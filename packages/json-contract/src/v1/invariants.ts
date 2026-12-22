import type { ContractIssue, ContractIssueCode, ContractPath, ContractWarning } from '../issues.ts';
import { SERIES_LIMITS, type SeriesDocumentV1 } from './schema.ts';

/** Règles bloquantes que le JSON Schema ne vérifie pas (docs/JSON_SCHEMA.md § 6). */
export function findInvariantIssues(document: SeriesDocumentV1): ContractIssue[] {
  return [
    ...findDateIssues(document),
    ...findTextIssues(document),
    ...findNumberIssues(document),
    ...findIdentityIssues(document),
    ...findCategoryIssues(document),
  ];
}

export function findWarnings({ series }: SeriesDocumentV1): ContractWarning[] {
  const usedCategories = new Set(
    series.questions.flatMap((question) => question.category_ids.map(normalizeId)),
  );

  return [
    ...series.categories.flatMap((category, index): ContractWarning[] =>
      usedCategories.has(normalizeId(category.id))
        ? []
        : [{ code: 'unused_category', path: ['series', 'categories', index] }],
    ),
    // Le score d'une question n'étant jamais négatif, seul le choix multiple applique la pénalité.
    ...series.questions.flatMap((question, index): ContractWarning[] =>
      question.type !== 'multiple_choice' && question.scoring.penalty_per_wrong_selection > 0
        ? [
            {
              code: 'ineffective_penalty',
              path: ['series', 'questions', index, 'scoring', 'penalty_per_wrong_selection'],
            },
          ]
        : [],
    ),
  ];
}

/** La casse d'un UUID n'est pas significative. */
export function normalizeId(id: string): string {
  return id.toLowerCase();
}

function findDateIssues(document: SeriesDocumentV1): ContractIssue[] {
  return document.exported_at.endsWith('Z') ? [] : [{ code: 'not_utc', path: ['exported_at'] }];
}

function findTextIssues({ series }: SeriesDocumentV1): ContractIssue[] {
  const required: [ContractPath, string][] = [
    [['series', 'title'], series.title],
    ...series.categories.map((category, index): [ContractPath, string] => [
      ['series', 'categories', index, 'name'],
      category.name,
    ]),
    ...series.questions.flatMap((question, index): [ContractPath, string][] => [
      [['series', 'questions', index, 'text'], question.text],
      ...question.answers.map((answer, answerIndex): [ContractPath, string] => [
        ['series', 'questions', index, 'answers', answerIndex, 'text'],
        answer.text,
      ]),
    ]),
  ];
  const optional: [ContractPath, string][] = [
    [['series', 'description'], series.description ?? ''],
    ...series.questions.map((question, index): [ContractPath, string] => [
      ['series', 'questions', index, 'explanation'],
      question.explanation ?? '',
    ]),
  ];

  return [
    ...required
      .filter(([, value]) => value.trim() === '')
      .map(([path]): ContractIssue => ({ code: 'blank_text', path })),
    ...[...required, ...optional]
      .filter(([, value]) => hasUnsupportedCharacter(value))
      .map(([path]): ContractIssue => ({ code: 'unsupported_character', path })),
  ];
}

/** PostgreSQL refuse le caractère nul ; un demi-caractère Unicode isolé n'existe pas en UTF-8. */
function hasUnsupportedCharacter(value: string): boolean {
  return value.includes('\0') || /\p{Surrogate}/u.test(value);
}

function findNumberIssues({ series }: SeriesDocumentV1): ContractIssue[] {
  const { minimumPoints, points, penalty, passThreshold } = SERIES_LIMITS;
  const values: [ContractPath, number, number, number][] = [
    [['series', 'settings', 'pass_threshold'], series.settings.pass_threshold, 0, passThreshold],
    ...series.questions.flatMap(({ scoring }, index): [ContractPath, number, number, number][] => {
      const path = ['series', 'questions', index, 'scoring'];
      return [
        [[...path, 'points'], scoring.points, minimumPoints, points],
        [[...path, 'penalty_per_wrong_selection'], scoring.penalty_per_wrong_selection, 0, penalty],
      ];
    }),
  ];

  return values.flatMap(([path, value, minimum, maximum]) => {
    const code = findNumberIssue(value, minimum, maximum);
    return code === undefined ? [] : [{ code, path }];
  });
}

function findNumberIssue(
  value: number,
  minimum: number,
  maximum: number,
): ContractIssueCode | undefined {
  if (value < minimum) {
    return 'too_small';
  }
  if (value > maximum) {
    return 'too_large';
  }
  // Un modulo ou `multipleOf` refuserait à tort des valeurs comme 0,07.
  return Number(value.toFixed(2)) === value ? undefined : 'too_many_decimals';
}

function findIdentityIssues({ series }: SeriesDocumentV1): ContractIssue[] {
  const identities: [ContractPath, string][] = [
    ...series.categories.map((category, index): [ContractPath, string] => [
      ['series', 'categories', index, 'id'],
      category.id,
    ]),
    ...series.questions.flatMap((question, index): [ContractPath, string][] => [
      [['series', 'questions', index, 'id'], question.id],
      ...question.answers.map((answer, answerIndex): [ContractPath, string] => [
        ['series', 'questions', index, 'answers', answerIndex, 'id'],
        answer.id,
      ]),
    ]),
  ];
  return findDuplicates(identities, normalizeId, 'duplicate_id');
}

function findCategoryIssues({ series }: SeriesDocumentV1): ContractIssue[] {
  const known = new Set(series.categories.map((category) => normalizeId(category.id)));
  const names = series.categories.map((category, index): [ContractPath, string] => [
    ['series', 'categories', index, 'name'],
    category.name,
  ]);

  return [
    ...findDuplicates(names, (name) => name.normalize('NFC'), 'duplicate_category_name'),
    ...series.questions.flatMap((question, index) => {
      const references = question.category_ids.map((id, position): [ContractPath, string] => [
        ['series', 'questions', index, 'category_ids', position],
        id,
      ]);
      return [
        ...findDuplicates(references, normalizeId, 'duplicate_category_reference'),
        ...references
          .filter(([, id]) => !known.has(normalizeId(id)))
          .map(([path]): ContractIssue => ({ code: 'unknown_category', path })),
      ];
    }),
  ];
}

/** Signale chaque occurrence qui répète une valeur précédente. */
function findDuplicates(
  entries: readonly [ContractPath, string][],
  normalize: (value: string) => string,
  code: ContractIssueCode,
): ContractIssue[] {
  const seen = new Set<string>();
  return entries.flatMap(([path, value]) => {
    const key = normalize(value);
    if (seen.has(key)) {
      return [{ code, path }];
    }
    seen.add(key);
    return [];
  });
}
