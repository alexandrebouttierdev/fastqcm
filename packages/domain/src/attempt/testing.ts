import type { SeriesContent, SeriesQuestion } from '../library/library.ts';
import { buildQuestion } from '../scoring/testing.ts';

/** Une question de chaque type, notée 1 point ; ids de réponses `a`, `b`, `c`… */
export function buildContent(overrides: Partial<SeriesContent> = {}): SeriesContent {
  return {
    title: 'Série',
    difficulty: 'easy',
    questionOrder: 'fixed',
    answerOrder: 'fixed',
    timer: { mode: 'none' },
    showExplanations: true,
    passThreshold: 50,
    categorySelectionMode: 'free',
    categories: [],
    questions: [
      toSeriesQuestion('single', 'single_choice', '-+--'),
      toSeriesQuestion('multiple', 'multiple_choice', '++--'),
      toSeriesQuestion('boolean', 'true_false', '+-'),
    ],
    ...overrides,
  };
}

function toSeriesQuestion(
  id: string,
  type: SeriesQuestion['type'],
  answers: string,
): SeriesQuestion {
  const question = buildQuestion(type, answers, { id });
  return {
    ...question,
    exchangeId: id,
    text: id,
    categoryIds: [],
    isDifficult: false,
    answers: question.answers.map((answer) => ({
      ...answer,
      exchangeId: answer.id,
      text: answer.id,
    })),
  };
}

/** Aléa reproductible (mulberry32). */
export function createSeededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}
