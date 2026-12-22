import * as fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';
import {
  buildInvalidDocument,
  invalidCases,
  isAcceptedByJsonSchema,
  loadValidDocument,
  validDocuments,
} from '../testing.ts';
import { seriesDocumentSchemaV1 } from './schema.ts';
import { validateSeriesDocumentV1 } from './validate.ts';

describe('validateSeriesDocumentV1', () => {
  it.each(['minimal', 'complete'] as const)('accepts the %s fixture unchanged', (name) => {
    const document = loadValidDocument(name);

    expect(isAcceptedByJsonSchema(document)).toBe(true);
    expect(validateSeriesDocumentV1(document)).toEqual({ ok: true, value: document });
  });

  it.each(invalidCases)('rejects: $name', (invalidCase) => {
    const document = buildInvalidDocument(invalidCase);

    expect(isAcceptedByJsonSchema(document)).toBe(invalidCase.acceptedByJsonSchema);
    expect(validateSeriesDocumentV1(document)).toEqual({ ok: false, error: invalidCase.issues });
  });

  it('rejects isolated surrogates, which UTF-8 cannot represent', () => {
    const document = loadValidDocument('complete');
    document.series.title = 'a\uD800';

    expect(validateSeriesDocumentV1(document)).toEqual({
      ok: false,
      error: [{ code: 'unsupported_character', path: ['series', 'title'] }],
    });
  });

  it('reports a document whose issues exhaust the call stack', () => {
    vi.spyOn(seriesDocumentSchemaV1, 'safeParse').mockImplementation(() => {
      throw new RangeError('Maximum call stack size exceeded');
    });

    expect(validateSeriesDocumentV1(loadValidDocument('minimal'))).toEqual({
      ok: false,
      error: [{ code: 'too_large', path: [] }],
    });
  });

  it('never hides an unexpected failure', () => {
    const failure = new TypeError('unexpected');
    vi.spyOn(seriesDocumentSchemaV1, 'safeParse').mockImplementation(() => {
      throw failure;
    });

    expect(() => validateSeriesDocumentV1(loadValidDocument('minimal'))).toThrow(failure);
  });

  it('counts Unicode characters, not UTF-16 units', () => {
    const document = loadValidDocument('complete');
    document.series.title = '😀'.repeat(120);
    expect(validateSeriesDocumentV1(document).ok).toBe(true);

    document.series.title = '😀'.repeat(121);
    expect(validateSeriesDocumentV1(document).ok).toBe(false);
  });

  it.each([null, undefined, 1, 'texte', []])('rejects %o as a document', (value) => {
    expect(validateSeriesDocumentV1(value).ok).toBe(false);
  });

  it('accepts amounts with two decimals across the whole range', () => {
    const document = loadValidDocument('minimal');
    const rejected: number[] = [];

    for (let cents = 1; cents <= 100_000; cents += 37) {
      const points = cents / 100;
      document.series.questions.forEach((question) => (question.scoring.points = points));
      if (!validateSeriesDocumentV1(document).ok) {
        rejected.push(points);
      }
    }

    expect(rejected).toEqual([]);
  });

  it('accepts any valid document, like the JSON Schema', async () => {
    await fc.assert(
      fc.property(validDocuments, (document) => {
        expect(isAcceptedByJsonSchema(document)).toBe(true);
        expect(validateSeriesDocumentV1(document)).toEqual({ ok: true, value: document });
      }),
    );
  });

  it('never accepts a document rejected by the JSON Schema', async () => {
    const replacements = fc.oneof(fc.jsonValue(), fc.constantFrom(0, 1, 2, 'none', 'Vrai', true));

    await fc.assert(
      fc.property(validDocuments, fc.nat(), replacements, (document, seed, replacement) => {
        const corrupted = replaceOneValue(document, seed, replacement);
        fc.pre(!isAcceptedByJsonSchema(corrupted));

        const result = validateSeriesDocumentV1(corrupted);

        expect(result.ok).toBe(false);
        expect(result.ok ? [] : result.error).not.toHaveLength(0);
      }),
      { numRuns: 300 },
    );
  });
});

/** Remplace une valeur choisie n'importe où dans le document. */
function replaceOneValue(document: unknown, seed: number, replacement: unknown): unknown {
  const copy: unknown = structuredClone(document);
  const slots: [Record<string, unknown>, string][] = [];
  const visit = (value: unknown) => {
    if (typeof value === 'object' && value !== null) {
      for (const [key, child] of Object.entries(value)) {
        slots.push([value as Record<string, unknown>, key]);
        visit(child);
      }
    }
  };
  visit(copy);
  const slot = slots[seed % slots.length];
  if (slot !== undefined) {
    slot[0][slot[1]] = replacement;
  }
  return copy;
}
