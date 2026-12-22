import { readFileSync } from 'node:fs';
import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import * as fc from 'fast-check';
import type { ContractIssue } from './issues.ts';
import type { SeriesDocumentV1 } from './v1/schema.ts';

export interface InvalidCase {
  readonly name: string;
  readonly acceptedByJsonSchema: boolean;
  readonly remove?: readonly (string | number)[];
  readonly set?: readonly { path: readonly (string | number)[]; value: unknown }[];
  readonly issues: readonly ContractIssue[];
}

function readJson(relativePath: string): unknown {
  return JSON.parse(readFileSync(new URL(relativePath, import.meta.url), 'utf8'));
}

export function loadValidDocument(name: 'minimal' | 'complete'): SeriesDocumentV1 {
  return readJson(`../fixtures/v1/valid/${name}.json`) as SeriesDocumentV1;
}

export const invalidCases = (
  readJson('../fixtures/v1/invalid-cases.json') as { cases: InvalidCase[] }
).cases;

const ajv = new Ajv2020({ strict: false });
addFormats(ajv);
const validateWithSchema = ajv.compile(
  readJson('../../../schemas/qcm-series.v1.schema.json') as object,
);

/** Verdict du JSON Schema officiel. */
export function isAcceptedByJsonSchema(value: unknown): boolean {
  return validateWithSchema(value);
}

export function buildInvalidDocument({ remove, set = [] }: InvalidCase): unknown {
  const document: unknown = structuredClone(loadValidDocument('complete'));
  if (remove !== undefined) {
    const [parent, key] = locate(document, remove);
    Reflect.deleteProperty(parent, key);
  }
  for (const { path, value } of set) {
    const [parent, key] = locate(document, path);
    parent[key] = value;
  }
  return document;
}

function locate(
  root: unknown,
  path: readonly (string | number)[],
): [Record<string | number, unknown>, string | number] {
  const parent = path
    .slice(0, -1)
    .reduce((value, segment) => (value as Record<string | number, unknown>)[segment], root);
  return [parent as Record<string | number, unknown>, path.at(-1) ?? ''];
}

export function toFile(value: unknown, name = 'serie.json') {
  return { name, bytes: new TextEncoder().encode(JSON.stringify(value)) };
}

const text = (maxLength: number) =>
  fc
    .string({ unit: 'binary', minLength: 1, maxLength })
    .filter(
      (value) =>
        value.trim() !== '' && !value.includes('\0') && Array.from(value).length <= maxLength,
    );
const amount = (minimum: number, maximum: number) =>
  fc.integer({ min: minimum * 100, max: maximum * 100 }).map((cents) => cents / 100);
const optionalText = fc.option(text(60), { nil: undefined });

const answers = fc.oneof(
  fc.record({
    type: fc.constant('single_choice' as const),
    texts: fc.array(text(20), { minLength: 2, maxLength: 8 }),
    seed: fc.nat(),
  }),
  fc.record({
    type: fc.constant('multiple_choice' as const),
    texts: fc.array(text(20), { minLength: 2, maxLength: 8 }),
    seed: fc.nat(),
  }),
  fc.record({
    type: fc.constant('true_false' as const),
    texts: fc.constant(['Vrai', 'Faux']),
    seed: fc.nat(),
  }),
);

/** Séries valides quelconques, avec des textes Unicode arbitraires. */
export const validDocuments: fc.Arbitrary<SeriesDocumentV1> = fc
  .record({
    seriesId: fc.uuid(),
    exportedAt: fc.date({
      noInvalidDate: true,
      min: new Date('2000-01-01'),
      max: new Date('2100-01-01'),
    }),
    title: text(120),
    description: optionalText,
    difficulty: fc.constantFrom('easy', 'medium', 'hard'),
    questionOrder: fc.constantFrom('fixed', 'shuffled'),
    answerOrder: fc.constantFrom('fixed', 'shuffled'),
    timer: fc.oneof(
      fc.constant({ mode: 'none' as const }),
      fc.record({
        mode: fc.constantFrom('per_question', 'whole_series'),
        seconds: fc.integer({ min: 1, max: 86_400 }),
      }),
    ),
    showExplanations: fc.boolean(),
    passThreshold: amount(0, 100),
    selectionMode: fc.constantFrom('free', 'configured', 'balanced'),
    categories: fc.uniqueArray(fc.record({ id: fc.uuid(), name: text(60) }), {
      maxLength: 4,
      selector: (category) => category.name.normalize('NFC'),
    }),
    questions: fc.array(
      fc.record({
        id: fc.uuid(),
        answers,
        answerIds: fc.array(fc.uuid(), { minLength: 8, maxLength: 8 }),
        text: text(80),
        explanation: optionalText,
        categoryMask: fc.nat(15),
        isDifficult: fc.boolean(),
        points: amount(0.01, 1_000),
        penalty: amount(0, 999_999.99),
      }),
      { minLength: 1, maxLength: 5 },
    ),
  })
  .filter(({ categories, questions }) => {
    const ids = [
      ...categories.map((category) => category.id),
      ...questions.flatMap((question) => [question.id, ...question.answerIds]),
    ];
    return new Set(ids).size === ids.length;
  })
  .map((data): SeriesDocumentV1 => ({
    schema_version: 1,
    series_id: data.seriesId,
    exported_at: data.exportedAt.toISOString(),
    series: {
      title: data.title,
      ...(data.description !== undefined && { description: data.description }),
      difficulty: data.difficulty,
      settings: {
        question_order: data.questionOrder,
        answer_order: data.answerOrder,
        timer: data.timer,
        show_explanations: data.showExplanations,
        pass_threshold: data.passThreshold,
        category_selection_mode: data.selectionMode,
      },
      categories: data.categories,
      questions: data.questions.map((question) => {
        const { type, texts, seed } = question.answers;
        const correct = seed % texts.length;
        return {
          id: question.id,
          type,
          text: question.text,
          answers: texts.map((answerText, index) => ({
            id: question.answerIds[index] ?? '',
            text: answerText,
            is_correct: type === 'multiple_choice' ? index !== correct : index === correct,
          })),
          ...(question.explanation !== undefined && { explanation: question.explanation }),
          category_ids: data.categories
            .filter((_, index) => (question.categoryMask & (1 << index)) !== 0)
            .map((category) => category.id),
          is_difficult: question.isDifficult,
          scoring: { points: question.points, penalty_per_wrong_selection: question.penalty },
        };
      }),
    },
  }))
  // fast-check crée des objets sans prototype, contrairement à JSON.parse.
  .map((document) => structuredClone(document));
