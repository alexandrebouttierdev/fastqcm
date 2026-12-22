import { z } from 'zod';

/** Limites normatives (docs/JSON_SCHEMA.md § 5). Les longueurs comptent des caractères Unicode. */
export const SERIES_LIMITS = {
  /** 10 Mo. À comparer à `File.size` avant de charger un fichier en mémoire. */
  fileBytes: 10_000_000,
  title: 120,
  description: 2_000,
  categoryName: 60,
  questions: 250,
  minimumAnswers: 2,
  answers: 8,
  questionText: 2_000,
  answerText: 1_000,
  explanation: 5_000,
  timerSeconds: 86_400,
  minimumPoints: 0.01,
  points: 1_000,
  penalty: 999_999.99,
  passThreshold: 100,
} as const;

const text = (maximum: number) => z.string().min(1).max(maximum);

/**
 * Nombre de catégories qu'un fichier de taille maximale peut physiquement contenir, à raison de
 * 57 octets au moins chacune. Cette borne ne refuse aucun fichier légitime : elle évite de
 * valider un à un des millions d'éléments invalides.
 */
const MAXIMUM_CATEGORIES = Math.floor(SERIES_LIMITS.fileBytes / 57);

/** Même tolérance que le format `uuid` de JSON Schema : la version du RFC n'est pas contrôlée. */
const uuid = z.guid();

const answerSchema = z.strictObject({
  id: uuid,
  text: text(SERIES_LIMITS.answerText),
  is_correct: z.boolean(),
});

const questionSchema = z
  .strictObject({
    id: uuid,
    type: z.enum(['single_choice', 'multiple_choice', 'true_false']),
    text: text(SERIES_LIMITS.questionText),
    answers: z.array(answerSchema).min(SERIES_LIMITS.minimumAnswers).max(SERIES_LIMITS.answers),
    explanation: z.exactOptional(z.string().max(SERIES_LIMITS.explanation)),
    category_ids: z.array(uuid).max(MAXIMUM_CATEGORIES),
    is_difficult: z.boolean(),
    scoring: z.strictObject({
      points: z.number().positive(),
      penalty_per_wrong_selection: z.number().nonnegative(),
    }),
  })
  .superRefine(({ type, answers }, context) => {
    const correctCount = answers.filter((answer) => answer.is_correct).length;
    const hasValidCorrectAnswers =
      type === 'multiple_choice'
        ? correctCount >= 1 && correctCount < answers.length
        : correctCount === 1;

    if (!hasValidCorrectAnswers) {
      context.addIssue({
        code: 'custom',
        path: ['answers'],
        params: { contractCode: 'invalid_correct_answers' },
      });
    }
    if (type === 'true_false' && answers.map((answer) => answer.text).join('/') !== 'Vrai/Faux') {
      context.addIssue({
        code: 'custom',
        path: ['answers'],
        params: { contractCode: 'invalid_true_false_answers' },
      });
    }
  });

const timerSchema = z.discriminatedUnion('mode', [
  z.strictObject({ mode: z.literal('none') }),
  z.strictObject({
    mode: z.enum(['per_question', 'whole_series']),
    seconds: z.int().min(1).max(SERIES_LIMITS.timerSeconds),
  }),
]);

const seriesSchema = z.strictObject({
  title: text(SERIES_LIMITS.title),
  description: z.exactOptional(z.string().max(SERIES_LIMITS.description)),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  settings: z.strictObject({
    question_order: z.enum(['fixed', 'shuffled']),
    answer_order: z.enum(['fixed', 'shuffled']),
    timer: timerSchema,
    show_explanations: z.boolean(),
    pass_threshold: z.number().min(0).max(SERIES_LIMITS.passThreshold),
    category_selection_mode: z.enum(['free', 'configured', 'balanced']),
  }),
  categories: z
    .array(z.strictObject({ id: uuid, name: text(SERIES_LIMITS.categoryName) }))
    .max(MAXIMUM_CATEGORIES),
  questions: z.array(questionSchema).min(1).max(SERIES_LIMITS.questions),
});

/**
 * Équivalent Zod de `schemas/qcm-series.v1.schema.json`. Les règles que ce dernier ne peut pas
 * exprimer sont dans `invariants.ts`.
 */
export const seriesDocumentSchemaV1 = z.strictObject({
  schema_version: z.literal(1),
  series_id: uuid,
  exported_at: z.iso.datetime({ offset: true }),
  series: seriesSchema,
});

export type SeriesDocumentV1 = z.infer<typeof seriesDocumentSchemaV1>;
export type SeriesV1 = SeriesDocumentV1['series'];
