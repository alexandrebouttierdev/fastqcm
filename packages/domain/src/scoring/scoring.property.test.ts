import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { scoreAttempt, type AttemptScoreInput } from './score-attempt.ts';
import type { ScorableQuestion } from './score-question.ts';

interface Answered {
  readonly question: ScorableQuestion;
  readonly selection: ReadonlySet<string>;
}

const hundredths = (min: number, max: number) =>
  fc.integer({ min, max }).map((value) => value / 100);
/** Petites valeurs fréquentes, pour que pénalités et points se compensent réellement. */
const points = fc.oneof(hundredths(1, 500), hundredths(1, 100_000));
const penalties = fc.oneof(fc.constant(0), hundredths(0, 300), hundredths(0, 99_999_999));

const multipleChoice = fc
  .record({
    correctCount: fc.integer({ min: 1, max: 7 }),
    wrongCount: fc.integer({ min: 1, max: 7 }),
    selected: fc.array(fc.boolean(), { minLength: 8, maxLength: 8 }),
    points,
    penalty: penalties,
  })
  .filter(({ correctCount, wrongCount }) => correctCount + wrongCount <= 8)
  .map(({ correctCount, wrongCount, selected, ...scale }) => {
    const answers = Array.from({ length: correctCount + wrongCount }, (_, index) => ({
      id: String(index),
      isCorrect: index < correctCount,
    }));
    return {
      type: 'multiple_choice' as const,
      answers,
      selection: new Set(answers.filter((_, index) => selected[index]).map(({ id }) => id)),
      ...scale,
    };
  });

const singleAnswer = fc
  .record({
    type: fc.constantFrom('single_choice', 'true_false'),
    size: fc.integer({ min: 2, max: 8 }),
    correct: fc.nat(),
    choice: fc.option(fc.nat()),
    points,
    penalty: penalties,
  })
  .map(({ type, size, correct, choice, ...scale }) => {
    const length = type === 'true_false' ? 2 : size;
    const answers = Array.from({ length }, (_, index) => ({
      id: String(index),
      isCorrect: index === correct % length,
    }));
    return {
      type,
      answers,
      selection: new Set(choice === null ? [] : [String(choice % length)]),
      ...scale,
    };
  });

const attempts: fc.Arbitrary<Answered[]> = fc
  .array(fc.oneof(multipleChoice, singleAnswer), { minLength: 1, maxLength: 20 })
  .map((entries) =>
    entries.map(({ type, answers, selection, points: value, penalty }, index) => ({
      question: {
        id: `q${String(index)}`,
        type,
        answers,
        points: value,
        penaltyPerWrongSelection: penalty,
      },
      selection,
    })),
  );

function toInput(attempt: readonly Answered[], passThreshold: number): AttemptScoreInput {
  return {
    questions: attempt.map(({ question }) => question),
    selections: new Map(attempt.map(({ question, selection }) => [question.id, selection])),
    passThreshold,
  };
}

function scoreOrThrow(attempt: readonly Answered[], passThreshold = 50) {
  const result = scoreAttempt(toInput(attempt, passThreshold));
  if (!result.ok) {
    throw result.error;
  }
  return result.value;
}

/**
 * Calcul de référence : la formule de JSON_SCHEMA.md § 4 appliquée à des fractions exactes de
 * centièmes, sans rien partager avec le moteur.
 */
function computeReference(attempt: readonly Answered[]) {
  let numerator = 0n;
  let denominator = 1n;
  let maximum = 0n;
  for (const { question, selection } of attempt) {
    const value = BigInt(Math.round(question.points * 100));
    const penalty = BigInt(Math.round(question.penaltyPerWrongSelection * 100));
    const correct = question.answers.filter((answer) => answer.isCorrect);
    const correctSelected = BigInt(correct.filter(({ id }) => selection.has(id)).length);
    const wrongSelected = BigInt(selection.size) - correctSelected;
    const count = BigInt(correct.length);
    const raw = value * correctSelected - penalty * wrongSelected * count;

    numerator = numerator * count + (raw > 0n ? raw : 0n) * denominator;
    denominator *= count;
    maximum += value;
  }
  const roundHalfUp = (top: bigint, bottom: bigint) =>
    Number((2n * top + bottom) / (2n * bottom)) / 100;

  return {
    score: roundHalfUp(numerator, denominator),
    maxScore: Number(maximum) / 100,
    percentage: roundHalfUp(numerator * 10_000n, denominator * maximum),
    passes: (threshold: number) =>
      numerator * 10_000n >= BigInt(Math.round(threshold * 100)) * maximum * denominator,
  };
}

describe('scoring properties', () => {
  it('matches an exact computation of the documented formula', async () => {
    await fc.assert(
      fc.property(attempts, hundredths(0, 10_000), (attempt, randomThreshold) => {
        const reference = computeReference(attempt);

        // Le pourcentage affiché sert aussi de seuil : c'est là que les arrondis comptent.
        for (const threshold of [randomThreshold, reference.percentage]) {
          expect(scoreOrThrow(attempt, threshold)).toMatchObject({
            score: reference.score,
            maxScore: reference.maxScore,
            percentage: reference.percentage,
            passed: reference.passes(threshold),
          });
        }
      }),
      { numRuns: 1_000 },
    );
  });

  it('keeps every score between zero and its maximum', async () => {
    await fc.assert(
      fc.property(attempts, (attempt) => {
        const { questions, ...total } = scoreOrThrow(attempt);

        for (const { score, maxScore } of [...questions, total]) {
          expect(score).toBeGreaterThanOrEqual(0);
          expect(score).toBeLessThanOrEqual(maxScore);
        }
        expect(total.percentage).toBeLessThanOrEqual(100);
      }),
    );
  });

  it('only calls correct a question answered with exactly the correct answers', async () => {
    await fc.assert(
      fc.property(attempts, (attempt) => {
        scoreOrThrow(attempt).questions.forEach(({ outcome }, index) => {
          const entry = attempt[index];
          const isExact = entry?.question.answers.every(
            ({ id, isCorrect }) => isCorrect === entry.selection.has(id),
          );

          expect(outcome === 'correct').toBe(isExact);
          expect(outcome === 'unanswered').toBe(entry?.selection.size === 0);
        });
      }),
    );
  });

  it('depends neither on the order of questions nor on the order of answers', async () => {
    await fc.assert(
      fc.property(attempts, (attempt) => {
        const reversed = attempt.toReversed().map(({ question, selection }) => ({
          question: { ...question, answers: question.answers.toReversed() },
          selection: new Set([...selection].toReversed()),
        }));
        const { questions, ...total } = scoreOrThrow(attempt);
        const { questions: reversedQuestions, ...reversedTotal } = scoreOrThrow(reversed);

        expect(reversedTotal).toEqual(total);
        expect(reversedQuestions.toReversed()).toEqual(questions);
      }),
    );
  });
});
