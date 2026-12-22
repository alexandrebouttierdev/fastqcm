import { describe, expect, expectTypeOf, it } from 'vitest';
import { err, ok, type Result } from './result.ts';

function parsePositive(value: number): Result<number, 'not_positive'> {
  return value > 0 ? ok(value) : err('not_positive');
}

describe('Result', () => {
  it('carries the value of a success', () => {
    expect(parsePositive(3)).toEqual({ ok: true, value: 3 });
  });

  it('carries the typed error of a failure', () => {
    expect(parsePositive(-1)).toEqual({ ok: false, error: 'not_positive' });
  });

  it('narrows on the discriminant', () => {
    const result = parsePositive(3);
    if (result.ok) {
      expectTypeOf(result.value).toEqualTypeOf<number>();
    } else {
      expectTypeOf(result.error).toEqualTypeOf<'not_positive'>();
    }
  });
});
