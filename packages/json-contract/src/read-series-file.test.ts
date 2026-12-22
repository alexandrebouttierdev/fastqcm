import { AppError } from '@fastqcm/domain';
import { describe, expect, it } from 'vitest';
import { readSeriesFile } from './read-series-file.ts';
import { loadValidDocument, toFile } from './testing.ts';
import { SERIES_LIMITS } from './v1/schema.ts';

const document = loadValidDocument('complete');
const bytesOf = (text: string) => new TextEncoder().encode(text);

describe('readSeriesFile', () => {
  it('reads a valid file without warning', () => {
    expect(readSeriesFile(toFile(document, 'Ma série.JSON'))).toEqual({
      ok: true,
      value: { document, warnings: [] },
    });
  });

  it('accepts a leading byte order mark', () => {
    const bytes = bytesOf(`\uFEFF${JSON.stringify(document)}`);

    expect(readSeriesFile({ name: 'serie.json', bytes }).ok).toBe(true);
  });

  it('accepts a file of exactly 10 MB', () => {
    const bytes = bytesOf(JSON.stringify(document));
    const padded = new Uint8Array(SERIES_LIMITS.fileBytes).fill(0x20);
    padded.set(bytes);

    expect(readSeriesFile({ name: 'serie.json', bytes: padded }).ok).toBe(true);
  });

  it.each([
    ['invalid_extension', toFile(document, 'serie.txt')],
    ['too_large', { name: 'a.json', bytes: new Uint8Array(SERIES_LIMITS.fileBytes + 1) }],
    ['invalid_encoding', { name: 'a.json', bytes: new Uint8Array([0x22, 0xe9, 0x22]) }],
    ['invalid_json', { name: 'a.json', bytes: bytesOf('{"private content"') }],
    ['invalid_json', { name: 'a.json', bytes: new Uint8Array() }],
    ['missing_version', toFile([])],
    ['missing_version', toFile(null)],
    ['missing_version', toFile({ schema_version: '1' })],
    ['unsupported_version', toFile({ ...document, schema_version: 2 })],
    ['unsupported_version', toFile({ ...document, schema_version: 0 })],
  ])('refuses with %s', (code, file) => {
    const result = readSeriesFile(file);

    expect(result).toMatchObject({ ok: false, error: { code: `series_file/${code}`, issues: [] } });
  });

  it('lists the issues but only exposes their number to the logs', () => {
    const result = readSeriesFile(toFile({ ...document, 'private content': 1 }));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBeInstanceOf(AppError);
      expect(result.error.code).toBe('series_file/invalid_content');
      expect(result.error.issues).toEqual([
        { code: 'unknown_property', path: ['private content'] },
      ]);
      expect(result.error.details).toEqual({ issueCount: 1 });
    }
  });

  it.each([
    ['too many categories to exist', 'categories', 4_000_000, ['series', 'categories']],
    [
      'too many references to exist',
      'category_ids',
      4_000_000,
      ['series', 'questions', 0, 'category_ids'],
    ],
    ['more issues than the call stack allows', 'category_ids', 170_000, []],
  ])('survives a hostile file with %s', (_, target, length, path) => {
    const hostile = structuredClone(document);
    const elements = Array.from({ length }, () => 1) as never[];
    if (target === 'categories') {
      hostile.series.categories = elements;
    } else {
      hostile.series.questions.forEach((question) => (question.category_ids = elements));
      hostile.series.questions.splice(1);
    }

    const result = readSeriesFile(toFile(hostile));

    expect(result).toMatchObject({ ok: false, error: { issues: [{ code: 'too_large', path }] } });
  });

  it('warns about ineffective penalties and unused categories', () => {
    const suspicious = structuredClone(document);
    for (const question of suspicious.series.questions) {
      question.scoring.penalty_per_wrong_selection = 1;
      question.category_ids = [];
    }

    const result = readSeriesFile(toFile(suspicious));

    expect(result).toMatchObject({
      ok: true,
      value: {
        document: suspicious,
        warnings: [
          { code: 'unused_category', path: ['series', 'categories', 0] },
          { code: 'unused_category', path: ['series', 'categories', 1] },
          {
            code: 'ineffective_penalty',
            path: ['series', 'questions', 0, 'scoring', 'penalty_per_wrong_selection'],
          },
          {
            code: 'ineffective_penalty',
            path: ['series', 'questions', 2, 'scoring', 'penalty_per_wrong_selection'],
          },
        ],
      },
    });
  });
});
