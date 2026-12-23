import { describe, expect, it } from 'vitest';
import type { SeriesContent } from '../library/library.ts';
import type { Result } from '../result.ts';
import {
  abandonAttempt,
  advanceAttempt,
  answerQuestion,
  getElapsedMs,
  goToQuestion,
  flagQuestion,
  pauseAttempt,
  resumeAttempt,
  scorePlayedAttempt,
  startAttempt,
  submitExam,
  suspendClock,
  toggleAnswer,
  type Attempt,
  type AttemptMode,
} from './attempt.ts';
import { buildContent, createSeededRandom } from './testing.ts';

const at = (seconds: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, seconds));
const content = buildContent();

const start = (played: SeriesContent = content, seed = 1, mode: AttemptMode = 'classic') =>
  startAttempt({
    id: 'attempt',
    seriesId: 'series',
    seriesVersionId: 'version',
    mode,
    content: played,
    random: createSeededRandom(seed),
    now: at(0),
  });
const answer = (attempt: Attempt, questionId: string, answers: string, seconds = 0) =>
  answerQuestion(attempt, {
    questionId,
    answerIds: Array.from(answers),
    content,
    now: at(seconds),
  });
const advance = (attempt: Attempt, questionId: string, seconds = 0) =>
  advanceAttempt(attempt, { questionId, content, now: at(seconds) });

function unwrap<TValue>(result: Result<TValue, Error>): TValue {
  if (!result.ok) throw result.error;
  return result.value;
}

const failsWith = (code: string) => ({ ok: false, error: { code } });

/** Réponses par question, dans l'ordre ; une chaîne vide passe la question. */
function play(...answers: string[]): Attempt {
  return answers.reduce((attempt, selection) => {
    const questionId = attempt.questions[attempt.position]?.questionId ?? '';
    const answered = selection === '' ? attempt : unwrap(answer(attempt, questionId, selection));
    return unwrap(advance(answered, questionId));
  }, start());
}

// Des fonctions : préparées au chargement, ces parties fausseraient les tests de mutation.
const paused = () => unwrap(pauseAttempt(start(), at(1)));
const abandoned = () => unwrap(abandonAttempt(start(), at(1)));
const completed = () => play('b', 'ab', 'a');
const training = () => start(content, 1, 'training');
const exam = () => start(content, 1, 'exam');
const goTo = (attempt: Attempt, questionId: string, targetQuestionId: string, seconds = 0) =>
  goToQuestion(attempt, { questionId, targetQuestionId, now: at(seconds) });
const flag = (attempt: Attempt, questionId: string, isFlagged = true, seconds = 0) =>
  flagQuestion(attempt, { questionId, isFlagged, now: at(seconds) });
const submit = (attempt: Attempt, questionId: string, seconds = 0) =>
  submitExam(attempt, { questionId, content, now: at(seconds) });

describe('starting', () => {
  it('presents every question of the version, in its own order', () => {
    expect(start()).toEqual({
      id: 'attempt',
      seriesId: 'series',
      seriesVersionId: 'version',
      mode: 'classic',
      status: 'in_progress',
      questions: [
        ['single', 'abcd'],
        ['multiple', 'abcd'],
        ['boolean', 'ab'],
      ].map(([questionId, answerIds]) => ({
        questionId,
        answerIds: Array.from(answerIds ?? ''),
        selectedAnswerIds: [],
        timeSpentMs: 0,
      })),
      position: 0,
      clockStartedAt: '2026-01-01T00:00:00.000Z',
      startedAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('shuffles questions only when the series asks for it', () => {
    const shuffled = buildContent({ questionOrder: 'shuffled' });
    const orders = Array.from({ length: 50 }, (_, seed) => start(shuffled, seed).questions);

    expect(new Set(orders.map((order) => order.map((q) => q.questionId).join())).size).toBe(6);
    orders.flat().forEach(({ answerIds }) => {
      expect(answerIds).toEqual(answerIds.toSorted());
    });
  });

  it('shuffles answers but always presents true before false', () => {
    const shuffled = buildContent({ answerOrder: 'shuffled' });
    const orders = Array.from({ length: 50 }, (_, seed) => start(shuffled, seed).questions);

    orders.forEach((questions) => {
      expect(questions.map((q) => q.questionId)).toEqual(['single', 'multiple', 'boolean']);
      expect(questions[2]?.answerIds).toEqual(['a', 'b']);
      expect(questions[0]?.answerIds.toSorted()).toEqual(['a', 'b', 'c', 'd']);
    });
    expect(new Set(orders.map(([first]) => first?.answerIds.join())).size).toBeGreaterThan(10);
  });
});

describe('answering', () => {
  it('validates the current question without leaving it', () => {
    const attempt = unwrap(answer(start(), 'single', 'c', 5));

    expect(attempt).toMatchObject({ status: 'in_progress', position: 0 });
    expect(attempt.questions.map((q) => q.selectedAnswerIds)).toEqual([['c'], [], []]);
  });

  it('keeps multiple answers in the presented order, once each', () => {
    const attempt = unwrap(answer(play('b'), 'multiple', 'dbd'));

    expect(attempt.questions[1]?.selectedAnswerIds).toEqual(['b', 'd']);
  });

  it.each([
    [
      'an answer already validated',
      () => unwrap(answer(start(), 'single', 'c')),
      'single',
      'b',
      'attempt/already_answered',
    ],
    ['another question', start, 'multiple', 'a', 'attempt/not_current_question'],
    ['no answer', start, 'single', '', 'attempt/no_selection'],
    ['an answer of another question', start, 'single', 'z', 'scoring/unknown_answer'],
    ['two answers to a single choice', start, 'single', 'ab', 'scoring/too_many_selections'],
    ['a paused attempt', paused, 'single', 'b', 'attempt/not_in_progress'],
    ['an abandoned attempt', abandoned, 'single', 'b', 'attempt/not_in_progress'],
    ['a completed attempt', completed, 'boolean', 'a', 'attempt/not_in_progress'],
  ])('refuses %s', (_, getAttempt, questionId, answers, code) => {
    expect(answer(getAttempt(), questionId, answers)).toMatchObject(failsWith(code));
  });

  it('refuses a question missing from the played version', () => {
    const result = answerQuestion(start(), {
      questionId: 'single',
      answerIds: ['a'],
      content: { ...content, questions: [] },
      now: at(0),
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'scoring/unknown_question', details: { questionId: 'single' } },
    });
  });
});

describe('advancing', () => {
  it('leaves an unanswered question for good', () => {
    const attempt = unwrap(advance(start(), 'single'));

    expect(attempt).toMatchObject({ status: 'in_progress', position: 1 });
    expect(attempt).not.toHaveProperty('completedAt');
    expect(answer(attempt, 'single', 'b')).toMatchObject(failsWith('attempt/not_current_question'));
  });

  it('refuses to leave the same question twice', () => {
    expect(advance(unwrap(advance(start(), 'single')), 'single')).toMatchObject(
      failsWith('attempt/not_current_question'),
    );
    expect(advance(paused(), 'single')).toMatchObject(failsWith('attempt/not_in_progress'));
  });

  it('completes the attempt with its score after the last question', () => {
    const attempt = unwrap(advance(play('b', 'a'), 'boolean', 9));

    expect(attempt).toMatchObject({
      status: 'completed',
      completedAt: '2026-01-01T00:00:09.000Z',
      score: 1.5,
      maxScore: 3,
    });
    expect(attempt).not.toHaveProperty('clockStartedAt');
    expect(unwrap(scorePlayedAttempt(attempt, content))).toMatchObject({
      percentage: 50,
      passed: true,
      questions: [
        { outcome: 'correct' },
        { outcome: 'partially_correct' },
        { outcome: 'unanswered' },
      ],
    });
  });

  it('does not complete an attempt that cannot be scored', () => {
    const result = advanceAttempt(play('b', 'ab'), {
      questionId: 'boolean',
      content: { ...content, passThreshold: 101 },
      now: at(0),
    });

    expect(result).toMatchObject(failsWith('scoring/invalid_pass_threshold'));
  });
});

describe('pausing and resuming', () => {
  it('counts the time spent on each question, without the pauses', () => {
    let attempt = unwrap(answer(start(), 'single', 'b', 3));
    attempt = unwrap(advance(attempt, 'single', 5));
    attempt = unwrap(pauseAttempt(attempt, at(9)));
    expect(attempt).toMatchObject({ status: 'paused', updatedAt: '2026-01-01T00:00:09.000Z' });
    expect(attempt).not.toHaveProperty('clockStartedAt');

    attempt = unwrap(resumeAttempt(attempt, at(100)));
    expect(attempt).toMatchObject({
      status: 'in_progress',
      position: 1,
      clockStartedAt: '2026-01-01T00:01:40.000Z',
      updatedAt: '2026-01-01T00:01:40.000Z',
    });
    attempt = unwrap(advance(attempt, 'multiple', 101));

    expect(attempt.questions.map((q) => q.timeSpentMs)).toEqual([5000, 5000, 0]);
    expect(getElapsedMs(attempt)).toBe(10_000);
  });

  it('ignores the time after a sudden closure', () => {
    const answered = unwrap(answer(start(), 'single', 'b', 3));

    const attempt = unwrap(advance(unwrap(resumeAttempt(answered, at(500))), 'single', 501));

    expect(getElapsedMs(attempt)).toBe(4000);
    expect(attempt.questions[0]?.selectedAnswerIds).toEqual(['b']);
  });

  it('never counts a negative time', () => {
    const attempt = unwrap(resumeAttempt(paused(), at(50)));

    expect(getElapsedMs(unwrap(pauseAttempt(attempt, at(20))))).toBe(1000);
  });

  it('refuses to pause or resume in the wrong state', () => {
    expect(pauseAttempt(paused(), at(2))).toMatchObject(failsWith('attempt/not_in_progress'));
    expect(pauseAttempt(completed(), at(2))).toMatchObject(failsWith('attempt/not_in_progress'));
    expect(resumeAttempt(completed(), at(2))).toMatchObject(failsWith('attempt/already_ended'));
    expect(resumeAttempt(abandoned(), at(2))).toMatchObject(failsWith('attempt/already_ended'));
  });
});

describe('hiding the application', () => {
  it('stops counting the time until the attempt is resumed', () => {
    const hidden = unwrap(suspendClock(start(), at(5)));
    expect(hidden).toMatchObject({ status: 'in_progress', updatedAt: at(5).toISOString() });
    expect(hidden.clockStartedAt).toBeUndefined();

    const shown = unwrap(resumeAttempt(hidden, at(100)));
    const id = shown.questions[0]?.questionId ?? '';
    expect(getElapsedMs(unwrap(advance(shown, id, 103)))).toBe(8000);
  });

  it('refuses an attempt that is not in progress', () => {
    expect(suspendClock(paused(), at(2))).toMatchObject(failsWith('attempt/not_in_progress'));
  });
});

describe('abandoning', () => {
  it('ends the attempt without a score', () => {
    expect(abandoned()).toMatchObject({
      status: 'abandoned',
      updatedAt: '2026-01-01T00:00:01.000Z',
    });
    expect(getElapsedMs(abandoned())).toBe(1000);
    for (const property of ['score', 'maxScore', 'completedAt', 'clockStartedAt']) {
      expect(abandoned()).not.toHaveProperty(property);
    }
  });

  it('accepts a paused attempt without counting the pause', () => {
    const attempt = unwrap(abandonAttempt(paused(), at(60)));

    expect(attempt).toMatchObject({ status: 'abandoned', updatedAt: '2026-01-01T00:01:00.000Z' });
    expect(getElapsedMs(attempt)).toBe(1000);
  });

  it('refuses an attempt already ended', () => {
    expect(abandonAttempt(completed(), at(2))).toMatchObject(failsWith('attempt/already_ended'));
    expect(abandonAttempt(abandoned(), at(2))).toMatchObject(failsWith('attempt/already_ended'));
  });
});

describe('training', () => {
  it('follows the rules of the classic mode', () => {
    const answered = unwrap(answer(training(), 'single', 'c'));

    expect(answered.mode).toBe('training');
    expect(answer(answered, 'single', 'b')).toMatchObject(failsWith('attempt/already_answered'));
    expect(answer(training(), 'single', '')).toMatchObject(failsWith('attempt/no_selection'));
    expect(unwrap(advance(answered, 'single'))).toMatchObject({ position: 1 });
  });
});

describe('exam', () => {
  it('replaces or clears an answer until the end', () => {
    let attempt = unwrap(answer(exam(), 'single', 'c'));
    attempt = unwrap(answer(attempt, 'single', 'b'));
    expect(attempt.questions[0]?.selectedAnswerIds).toEqual(['b']);

    attempt = unwrap(answer(attempt, 'single', ''));
    expect(attempt.questions[0]?.selectedAnswerIds).toEqual([]);
  });

  it('toggles answers from the saved selection', () => {
    const toggle = (attempt: Attempt, questionId: string, answerId: string) =>
      toggleAnswer(attempt, { questionId, answerId, content, now: at(0) });
    const select = (attempt: Attempt, questionId: string, answers: string) =>
      Array.from(answers).reduce(
        (changed, answerId) => unwrap(toggle(changed, questionId, answerId)),
        attempt,
      ).questions[attempt.position]?.selectedAnswerIds;

    expect(select(exam(), 'single', 'ab')).toEqual(['b']);
    expect(select(exam(), 'single', 'aa')).toEqual([]);
    const multiple = unwrap(goTo(exam(), 'single', 'multiple'));
    expect(select(multiple, 'multiple', 'ba')).toEqual(['a', 'b']);
    expect(select(multiple, 'multiple', 'bab')).toEqual(['a']);
    expect(toggle(exam(), 'multiple', 'a')).toMatchObject(
      failsWith('attempt/not_current_question'),
    );
    expect(toggle(start(), 'single', 'a')).toMatchObject(failsWith('attempt/not_allowed_in_mode'));
  });

  it('still refuses an impossible answer', () => {
    expect(answer(exam(), 'single', 'ab')).toMatchObject(failsWith('scoring/too_many_selections'));
    expect(answer(exam(), 'boolean', 'a')).toMatchObject(failsWith('attempt/not_current_question'));
  });

  it('moves freely and adds up the time spent on a question', () => {
    let attempt = unwrap(goTo(exam(), 'single', 'boolean', 2));
    expect(attempt).toMatchObject({ position: 2, status: 'in_progress' });
    attempt = unwrap(answer(attempt, 'boolean', 'a', 5));
    attempt = unwrap(goTo(attempt, 'boolean', 'single', 6));
    attempt = unwrap(goTo(attempt, 'single', 'boolean', 10));

    expect(attempt.questions.map((q) => q.timeSpentMs)).toEqual([6000, 0, 4000]);
    expect(attempt.questions[2]?.selectedAnswerIds).toEqual(['a']);
  });

  it('refuses a question missing from the attempt', () => {
    expect(goTo(exam(), 'single', 'lost')).toMatchObject(failsWith('attempt/unknown_question'));
  });

  it('flags and unflags only the current question', () => {
    const flagged = unwrap(flag(exam(), 'single', true, 3));
    expect(flagged.questions.map((q) => q.isFlagged)).toEqual([true, undefined, undefined]);
    expect(getElapsedMs(flagged)).toBe(3000);

    expect(unwrap(flag(flagged, 'single', false)).questions[0]?.isFlagged).toBe(false);
  });

  it('ends only when the copy is handed in, even incomplete', () => {
    let attempt = unwrap(goTo(exam(), 'single', 'boolean'));
    attempt = unwrap(answer(attempt, 'boolean', 'a'));
    expect(advance(attempt, 'boolean')).toMatchObject(failsWith('attempt/not_allowed_in_mode'));

    attempt = unwrap(submit(attempt, 'boolean', 7));

    expect(attempt).toMatchObject({
      status: 'completed',
      completedAt: '2026-01-01T00:00:07.000Z',
      score: 1,
      maxScore: 3,
    });
    expect(attempt).not.toHaveProperty('clockStartedAt');
    expect(getElapsedMs(attempt)).toBe(7000);
    for (const change of [
      submit(attempt, 'boolean'),
      answer(attempt, 'boolean', 'b'),
      goTo(attempt, 'boolean', 'single'),
      flag(attempt, 'boolean'),
    ]) {
      expect(change).toMatchObject(failsWith('attempt/not_in_progress'));
    }
  });

  it('is not completed when it cannot be scored', () => {
    const invalid = { ...content, passThreshold: 101 };

    expect(
      submitExam(exam(), { questionId: 'single', content: invalid, now: at(0) }),
    ).toMatchObject(failsWith('scoring/invalid_pass_threshold'));
  });

  it.each([
    ['classic', () => start()],
    ['training', training],
  ])('keeps its own actions out of the %s mode', (_, getAttempt) => {
    for (const change of [
      goTo(getAttempt(), 'single', 'boolean'),
      flag(getAttempt(), 'single'),
      submit(getAttempt(), 'single'),
    ]) {
      expect(change).toMatchObject(failsWith('attempt/not_allowed_in_mode'));
    }
  });
});
