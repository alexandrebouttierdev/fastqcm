import { describe, expect, it } from 'vitest';
import { AppError } from '../app-error.ts';
import { scoreAttempt } from './score-attempt.ts';
import { ScoringError } from './scoring-error.ts';
import { buildQuestion, select } from './testing.ts';

const single = (id: string, points = 1) => buildQuestion('single_choice', '+-', { id, points });

describe('scoreAttempt', () => {
  it('details each question in order and totals them', () => {
    const result = scoreAttempt({
      questions: [
        single('q1', 2),
        buildQuestion('multiple_choice', '++-', { id: 'q2' }),
        single('q3'),
      ],
      selections: new Map([
        ['q2', select('a')],
        ['q1', select('a')],
        ['q3', select('b')],
      ]),
      passThreshold: 62.5,
    });

    expect(result).toEqual({
      ok: true,
      value: {
        questions: [
          { questionId: 'q1', outcome: 'correct', score: 2, maxScore: 2 },
          { questionId: 'q2', outcome: 'partially_correct', score: 0.5, maxScore: 1 },
          { questionId: 'q3', outcome: 'incorrect', score: 0, maxScore: 1 },
        ],
        score: 2.5,
        maxScore: 4,
        percentage: 62.5,
        passed: true,
      },
    });
  });

  it('counts questions never reached in the maximum score', () => {
    const result = scoreAttempt({
      questions: ['q1', 'q2', 'q3', 'q4'].map((id) => single(id)),
      selections: new Map([['q1', select('a')]]),
      passThreshold: 50,
    });

    expect(result).toMatchObject({
      ok: true,
      value: { score: 1, maxScore: 4, percentage: 25, passed: false },
    });
  });

  it('rounds the total, not each question', () => {
    const result = scoreAttempt({
      questions: ['q1', 'q2', 'q3'].map((id) => buildQuestion('multiple_choice', '+++-', { id })),
      selections: new Map(['q1', 'q2', 'q3'].map((id) => [id, select('a')])),
      passThreshold: 33.33,
    });

    expect(result).toMatchObject({
      ok: true,
      value: {
        questions: [{ score: 0.33 }, { score: 0.33 }, { score: 0.33 }],
        score: 1,
        percentage: 33.33,
        passed: true,
      },
    });
  });

  it('rounds half a hundredth up', () => {
    const result = scoreAttempt({
      questions: [buildQuestion('multiple_choice', '++-', { points: 0.01 })],
      selections: new Map([['q', select('a')]]),
      passThreshold: 50,
    });

    expect(result).toMatchObject({
      ok: true,
      value: { score: 0.01, percentage: 50, passed: true },
    });
  });

  it('passes at exactly the threshold, where floating point would fail', () => {
    // (0,35 / 7 + 2,65) / 3 vaut 90 %, mais 89,99999999999999 en flottants.
    const result = scoreAttempt({
      questions: [
        buildQuestion('multiple_choice', '+++++++-', { id: 'q1', points: 0.35 }),
        single('q2', 2.65),
      ],
      selections: new Map([
        ['q1', select('a')],
        ['q2', select('a')],
      ]),
      passThreshold: 90,
    });

    expect((0.35 / 7 + 2.65) / 3).toBeLessThan(0.9);
    expect(result).toMatchObject({ ok: true, value: { percentage: 90, passed: true } });
  });

  it('compares the unrounded percentage with the threshold', () => {
    const result = scoreAttempt({
      questions: [single('q1', 14.02), single('q2', 6.01)],
      selections: new Map([['q1', select('a')]]),
      passThreshold: 70,
    });

    expect(result).toMatchObject({
      ok: true,
      value: { score: 14.02, maxScore: 20.03, percentage: 70, passed: false },
    });
  });

  it('stays exact with the largest attempt of the contract', () => {
    const questions = Array.from({ length: 250 }, (_, index) => single(`q${String(index)}`, 1_000));

    const result = scoreAttempt({
      questions,
      selections: new Map(questions.map(({ id }) => [id, select('a')])),
      passThreshold: 100,
    });

    expect(result).toMatchObject({
      ok: true,
      value: { score: 250_000, maxScore: 250_000, percentage: 100, passed: true },
    });
  });

  it.each([
    [0, true],
    [100, false],
  ])('accepts a threshold of %i', (passThreshold, passed) => {
    expect(
      scoreAttempt({ questions: [single('q')], selections: new Map(), passThreshold }),
    ).toMatchObject({ ok: true, value: { score: 0, percentage: 0, passed } });
  });

  it.each([-0.01, 100.01, 50.001, Number.NaN])('refuses a threshold of %d', (passThreshold) => {
    expect(
      scoreAttempt({ questions: [single('q')], selections: new Map(), passThreshold }),
    ).toMatchObject({ ok: false, error: { code: 'scoring/invalid_pass_threshold' } });
  });

  it.each([
    ['scoring/no_question', [], ''],
    ['scoring/duplicate_question', [single('q1'), single('q1')], 'q1'],
    ['scoring/unknown_question', [single('q1')], 'q2'],
    ['scoring/unknown_answer', [single('q1'), single('q2')], 'q2'],
  ])('refuses inconsistent data with %s', (code, questions, answered) => {
    const result = scoreAttempt({
      questions,
      selections: new Map(answered === '' ? [] : [[answered, select('z')]]),
      passThreshold: 50,
    });

    expect(result).toMatchObject({ ok: false, error: { code } });
    expect(!result.ok && result.error).toBeInstanceOf(ScoringError);
    expect(!result.ok && result.error).toBeInstanceOf(AppError);
  });
});
