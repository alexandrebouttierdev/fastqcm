import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { compareSeries, fingerprintSeries } from './compare-series.ts';
import { copySeries } from './copy-series.ts';
import { readSeriesFile } from './read-series-file.ts';
import { loadValidDocument, validDocuments } from './testing.ts';
import type { SeriesDocumentV1 } from './v1/schema.ts';
import { writeSeriesFile } from './write-series-file.ts';

const generateId = () => crypto.randomUUID();
const original = loadValidDocument('complete');
const edited = (edit: (document: SeriesDocumentV1) => void): SeriesDocumentV1 => {
  const copy = structuredClone(original);
  edit(copy);
  return copy;
};

function listIds({ series_id, series }: SeriesDocumentV1): string[] {
  return [
    series_id,
    ...series.categories.map((category) => category.id),
    ...series.questions.flatMap((question) => [
      question.id,
      ...question.answers.map(({ id }) => id),
    ]),
  ];
}

describe('compareSeries', () => {
  it('ignores the export date, letter case of ids and Unicode composition', () => {
    const same = edited((document) => {
      document.exported_at = '2030-01-01T00:00:00Z';
      document.series_id = document.series_id.toUpperCase();
      document.series.title = document.series.title.normalize('NFD');
    });

    expect(compareSeries(original, same)).toBe('exact_duplicate');
  });

  it.each<[string, (document: SeriesDocumentV1) => void]>([
    ['a text', ({ series }) => (series.title += ' ')],
    ['a missing description', ({ series }) => delete series.description],
    ['an explanation', ({ series }) => delete series.questions[0]?.explanation],
    [
      'a category name',
      ({ series }) => {
        series.categories.forEach((c) => (c.name += '!'));
      },
    ],
    [
      'the difficulty label',
      ({ series }) => {
        series.questions.forEach((q) => (q.is_difficult = true));
      },
    ],
    ['a setting', ({ series }) => (series.settings.pass_threshold = 50)],
    ['the timer', ({ series }) => (series.settings.timer = { mode: 'none' })],
    ['the question order', ({ series }) => series.questions.reverse()],
    ['the category order', ({ series }) => series.categories.reverse()],
    [
      'an answer id',
      ({ series }) => series.questions[0]?.answers.forEach((a) => (a.id = generateId())),
    ],
    [
      'the scoring',
      ({ series }) => {
        series.questions.forEach((q) => (q.scoring.points = 3));
      },
    ],
  ])('reports a conflict when %s differs', (_, edit) => {
    expect(compareSeries(original, edited(edit))).toBe('identity_conflict');
  });

  it('separates series that share neither identity nor content', () => {
    expect(compareSeries(original, loadValidDocument('minimal'))).toBe('different');
  });

  it('notices a question moved to another category under another identity', () => {
    const copy = copySeries(original, generateId);
    copy.series.questions[0]?.category_ids.splice(0, 1, copy.series.categories[1]?.id ?? '');

    expect(compareSeries(original, copy)).toBe('different');
  });
});

describe('fingerprintSeries', () => {
  it('is stable, because it is stored', async () => {
    expect(await fingerprintSeries(original)).toBe(
      '380e8c1a92e8c2b3555f5e342bd608673d6080104aa98c6b4f05abb94e84f2c6',
    );
  });

  it('is shared by copies only', async () => {
    const other = edited(({ series }) => (series.title += '!'));

    expect(await fingerprintSeries(copySeries(original, generateId))).toBe(
      await fingerprintSeries(original),
    );
    expect(await fingerprintSeries(other)).not.toBe(await fingerprintSeries(original));
  });
});

describe('copySeries', () => {
  it('renews every id, keeps the content and leaves the original untouched', async () => {
    await fc.assert(
      fc.property(validDocuments, (document) => {
        const before = structuredClone(document);
        const copy = copySeries(document, generateId);

        expect(document).toEqual(before);
        expect(new Set([...listIds(document), ...listIds(copy)]).size).toBe(
          listIds(document).length * 2,
        );
        expect(compareSeries(document, copy)).toBe('potential_duplicate');
      }),
    );
  });

  it('repairs references whose letter case differs', () => {
    const mixed = edited(({ series }) => {
      series.questions.forEach((question) => {
        question.category_ids = question.category_ids.map((id) => id.toUpperCase());
      });
    });

    const copy = copySeries(mixed, generateId);

    expect(copy.series.questions[0]?.category_ids).toEqual([copy.series.categories[0]?.id]);
  });
});

describe('writeSeriesFile', () => {
  it('round-trips any valid series', async () => {
    await fc.assert(
      fc.property(validDocuments, (document) => {
        const written = writeSeriesFile({
          seriesId: document.series_id,
          series: document.series,
          exportedAt: new Date(document.exported_at),
        });
        expect(written.ok).toBe(true);

        const read = written.ok && readSeriesFile({ name: 'a.json', bytes: written.value });

        expect(read).toMatchObject({ ok: true, value: { document } });
      }),
    );
  });

  it('refuses a series that is not playable', () => {
    const { series } = edited((document) => (document.series.questions = []));

    expect(
      writeSeriesFile({ seriesId: original.series_id, series, exportedAt: new Date(0) }),
    ).toMatchObject({ ok: false, error: { code: 'series_file/invalid_content' } });
  });

  it('refuses a series that would exceed the import size', () => {
    const { series } = edited((document) => {
      const [question] = document.series.questions;
      if (question === undefined) return;
      document.series.questions = Array.from({ length: 250 }, () => ({
        ...question,
        id: generateId(),
        text: '😀'.repeat(2_000),
        explanation: '😀'.repeat(5_000),
        answers: Array.from({ length: 8 }, (_, index) => ({
          id: generateId(),
          text: '😀'.repeat(1_000),
          is_correct: index === 0,
        })),
      }));
    });

    expect(
      writeSeriesFile({ seriesId: original.series_id, series, exportedAt: new Date(0) }),
    ).toMatchObject({ ok: false, error: { code: 'series_file/too_large' } });
  });
});
