import { scoreAttempt } from '@fastqcm/domain';
import * as fc from 'fast-check';
import { expect, it } from 'vitest';
import { validDocuments } from './testing.ts';

it('only accepts series that the scoring engine can score', async () => {
  await fc.assert(
    fc.property(validDocuments, ({ series }) => {
      const result = scoreAttempt({
        questions: series.questions.map((question) => ({
          id: question.id,
          type: question.type,
          points: question.scoring.points,
          penaltyPerWrongSelection: question.scoring.penalty_per_wrong_selection,
          answers: question.answers.map((answer) => ({
            id: answer.id,
            isCorrect: answer.is_correct,
          })),
        })),
        selections: new Map(
          series.questions.map((question) => [
            question.id,
            new Set(question.answers.filter((answer) => answer.is_correct).map(({ id }) => id)),
          ]),
        ),
        passThreshold: series.settings.pass_threshold,
      });

      expect(result).toMatchObject({ ok: true, value: { percentage: 100, passed: true } });
    }),
  );
});
