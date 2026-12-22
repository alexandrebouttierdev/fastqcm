import { describe, expect, it } from 'vitest';
import { isSameName, parseItemDetails } from './item-details.ts';

describe('parseItemDetails', () => {
  it('trims the texts', () => {
    expect(parseItemDetails({ name: '  Histoire ', description: ' De France ' })).toEqual({
      ok: true,
      value: { name: 'Histoire', description: 'De France' },
    });
  });

  it.each([{ name: 'Histoire' }, { name: 'Histoire', description: '  ' }])(
    'omits an empty description: %o',
    (input) => {
      expect(parseItemDetails(input)).toStrictEqual({ ok: true, value: { name: 'Histoire' } });
    },
  );

  it('counts Unicode characters up to the limits', () => {
    const input = { name: '😀'.repeat(100), description: '😀'.repeat(500) };

    expect(parseItemDetails(input)).toEqual({ ok: true, value: input });
  });

  it.each([
    ['library/invalid_name', { name: '' }],
    ['library/invalid_name', { name: ' \u00a0 ' }],
    ['library/invalid_name', { name: 'a'.repeat(101) }],
    ['library/invalid_name', { name: 'a\0b' }],
    ['library/invalid_name', { name: 'a\uD800' }],
    ['library/invalid_description', { name: 'a', description: 'a'.repeat(501) }],
    ['library/invalid_description', { name: 'a', description: 'a\0b' }],
  ])('refuses with %s', (code, input) => {
    expect(parseItemDetails(input)).toMatchObject({ ok: false, error: { code } });
  });
});

describe('isSameName', () => {
  it.each([
    ['Géographie', 'GÉOGRAPHIE', true],
    ['Géographie', 'Ge\u0301ographie', true],
    ['Géographie', 'Geographie', false],
    ['Histoire', 'Histoire 2', false],
  ])('compares "%s" and "%s": %s', (left, right, expected) => {
    expect(isSameName(left, right)).toBe(expected);
  });
});
