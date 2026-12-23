import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import schema from '../../../schemas/qcm-series.v1.schema.json' with { type: 'json' };
import { readSeriesFile } from './read-series-file.ts';
import { SERIES_LIMITS } from './v1/schema.ts';

// Une règle fausse ferait produire des fichiers refusés par toutes les IA qui la suivent.
const rules = readFileSync(new URL('../../../docs/regles_prompt.md', import.meta.url), 'utf8');
const model = /```json\n(.*?)\n```/s.exec(rules)?.[1] ?? '';

/** Ligne du tableau des propriétés, sans espaces insécables ni séparateurs de milliers. */
function rowOf(property: string): string {
  const row = rules.split('\n').find((line) => line.startsWith(`| \`${property}\``)) ?? '';
  return row.replaceAll(/(?<=\d)\s(?=\d{3})/g, '');
}

describe('regles_prompt.md', () => {
  it('gives a model that is imported without error or warning', () => {
    const result = readSeriesFile({ name: 'model.json', bytes: new TextEncoder().encode(model) });

    expect(result).toMatchObject({ ok: true, value: { warnings: [] } });
    if (result.ok) {
      const types = result.value.document.series.questions.map(({ type }) => type);
      expect(types).toEqual(['single_choice', 'multiple_choice', 'true_false']);
    }
  });

  it('builds the identifiers of the model as described', () => {
    const { series_id: seriesId, series } = JSON.parse(model) as {
      series_id: string;
      series: {
        categories: { id: string }[];
        questions: { id: string; answers: { id: string }[] }[];
      };
    };
    const toId = (question: number, item: number) =>
      `${seriesId.slice(0, 8)}-${String(question).padStart(4, '0')}-4000-8000-${String(item).padStart(12, '0')}`;

    expect(rules).toContain(toId(12, 3).replace(seriesId.slice(0, 8), 'PPPPPPPP'));
    series.categories.forEach(({ id }, index) => {
      expect(id).toBe(toId(0, index + 1));
    });
    series.questions.forEach((question, index) => {
      expect(question.id).toBe(toId(index + 1, 0));
      question.answers.forEach(({ id }, position) => {
        expect(id).toBe(toId(index + 1, position + 1));
      });
    });
  });

  it('names every property and every allowed value of the schema', () => {
    const { series, settings, timer, question, answer, scoring } = schema.$defs;
    const objects = [schema, series, settings, timer, question, answer, scoring];
    const names = objects.flatMap(({ properties }) => Object.keys(properties));
    const values = [
      ...series.properties.difficulty.enum,
      ...settings.properties.question_order.enum,
      ...settings.properties.category_selection_mode.enum,
      ...timer.properties.mode.enum,
      ...question.properties.type.enum,
    ];

    expect([...names, ...values].filter((word) => !rules.includes(word))).toEqual([]);
  });

  it.each([
    ['title', [SERIES_LIMITS.title]],
    ['description', [SERIES_LIMITS.description]],
    ['timer.seconds', [SERIES_LIMITS.timerSeconds]],
    ['pass_threshold', [SERIES_LIMITS.passThreshold]],
    ['categories', [SERIES_LIMITS.categoryName]],
    ['questions', [SERIES_LIMITS.questions]],
    ['questions[].text', [SERIES_LIMITS.questionText]],
    [
      'questions[].answers',
      [SERIES_LIMITS.minimumAnswers, SERIES_LIMITS.answers, SERIES_LIMITS.answerText],
    ],
    ['questions[].explanation', [SERIES_LIMITS.explanation]],
    ['scoring.points', [SERIES_LIMITS.minimumPoints, SERIES_LIMITS.points]],
    ['scoring.penalty_per_wrong_selection', [SERIES_LIMITS.penalty]],
  ])('states the limits of %s', (property, limits) => {
    const row = rowOf(property);
    for (const limit of limits) {
      expect(row).toContain(String(limit).replace('.', ','));
    }
  });
});
