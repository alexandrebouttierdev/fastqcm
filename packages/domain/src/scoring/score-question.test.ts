import { describe, expect, it } from 'vitest';
import type { QuestionType } from './score-question.ts';
import { scoreAttempt } from './score-attempt.ts';
import { buildQuestion, select } from './testing.ts';

function score(
  [type, answers, scale]: Parameters<typeof buildQuestion>,
  selection: string,
): unknown {
  const result = scoreAttempt({
    questions: [buildQuestion(type, answers, scale)],
    selections: new Map([['q', select(selection)]]),
    passThreshold: 50,
  });
  return result.ok
    ? [result.value.questions[0]?.outcome, result.value.questions[0]?.score]
    : [result.error.code, result.error.details];
}

describe('question scale', () => {
  it.each<[QuestionType, string, string, string, number]>([
    ['single_choice', '+--', 'a', 'correct', 2],
    ['single_choice', '+--', 'b', 'incorrect', 0],
    ['single_choice', '+--', '', 'unanswered', 0],
    ['true_false', '-+', 'b', 'correct', 2],
    ['true_false', '-+', 'a', 'incorrect', 0],
    ['true_false', '-+', '', 'unanswered', 0],
    ['multiple_choice', '++--', 'ab', 'correct', 2],
    ['multiple_choice', '++--', 'a', 'partially_correct', 1],
    ['multiple_choice', '++--', 'abc', 'partially_correct', 1.5],
    ['multiple_choice', '++--', 'ac', 'partially_correct', 0.5],
    ['multiple_choice', '++--', 'acd', 'incorrect', 0],
    ['multiple_choice', '++--', 'c', 'incorrect', 0],
    ['multiple_choice', '++--', '', 'unanswered', 0],
    ['multiple_choice', '+++-', 'a', 'partially_correct', 0.67],
  ])('scores %s "%s" answered "%s" as %s', (type, answers, selection, outcome, expected) => {
    const scale = { points: 2, penalty: 0.5 };

    expect(score([type, answers, scale], selection)).toEqual([outcome, expected]);
  });

  it('grants every point, but not a correct answer, when everything is ticked without penalty', () => {
    expect(score(['multiple_choice', '++--'], 'abcd')).toEqual(['partially_correct', 1]);
  });

  it('ignores the penalty when only one answer is allowed', () => {
    expect(score(['single_choice', '+-', { penalty: 5 }], 'a')).toEqual(['correct', 1]);
    expect(score(['single_choice', '+-', { penalty: 5 }], 'b')).toEqual(['incorrect', 0]);
  });

  it.each<Parameters<typeof buildQuestion>>([
    ['single_choice', '+-------', { points: 0.01 }],
    ['single_choice', '+-', { points: 1_000, penalty: 999_999.99 }],
    ['multiple_choice', '+++++++-', { points: 0.07 }],
  ])('accepts the limits of the contract: %s "%s" %o', (...question) => {
    const correct = question[0] === 'multiple_choice' ? 'abcdefg' : 'a';

    expect(score(question, correct)).toEqual(['correct', question[2]?.points]);
  });

  it.each<Parameters<typeof buildQuestion>>([
    ['single_choice', '+'],
    ['single_choice', '+--------'],
    ['single_choice', '--'],
    ['single_choice', '++'],
    ['single_choice', '++-'],
    ['true_false', '+--'],
    ['true_false', '--'],
    ['multiple_choice', '--'],
    ['multiple_choice', '++'],
    ['single_choice', '+-', { points: 0 }],
    ['single_choice', '+-', { points: 0.001 }],
    ['single_choice', '+-', { points: 1.005 }],
    ['single_choice', '+-', { points: 1_000.01 }],
    ['single_choice', '+-', { points: Number.NaN }],
    ['single_choice', '+-', { points: Number.POSITIVE_INFINITY }],
    ['single_choice', '+-', { penalty: -0.01 }],
    ['single_choice', '+-', { penalty: 0.125 }],
    ['single_choice', '+-', { penalty: 1_000_000 }],
  ])('refuses an unplayable question: %s "%s" %o', (...question) => {
    expect(score(question, '')).toEqual(['scoring/invalid_question', { questionId: 'q' }]);
  });

  it('refuses two answers sharing an id', () => {
    const question = buildQuestion('multiple_choice', '+--');
    const answers = question.answers.map((answer) => ({ ...answer, id: 'a' }));

    expect(
      scoreAttempt({
        questions: [{ ...question, answers }],
        selections: new Map(),
        passThreshold: 50,
      }),
    ).toMatchObject({ ok: false, error: { code: 'scoring/invalid_question' } });
  });

  it('refuses an answer that belongs to another question', () => {
    expect(score(['multiple_choice', '+-'], 'az')).toEqual([
      'scoring/unknown_answer',
      { questionId: 'q' },
    ]);
  });

  it.each<[QuestionType, string]>([
    ['single_choice', '+--'],
    ['true_false', '+-'],
  ])('refuses several selections for %s', (type, answers) => {
    expect(score([type, answers], 'ab')).toEqual([
      'scoring/too_many_selections',
      { questionId: 'q' },
    ]);
  });
});
