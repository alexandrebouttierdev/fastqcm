import { expect, it } from 'vitest';
import { countLabel, fitsInTiles, formatDuration, toLetter } from './labels';

it.each([
  [0, '0 s'],
  [59_499, '59 s'],
  [59_500, '1 min 0 s'],
  [605_000, '10 min 5 s'],
])('formats %i ms', (milliseconds, expected) => {
  expect(formatDuration(milliseconds)).toBe(expected);
});

it('names the answers with letters', () => {
  expect([0, 7].map(toLetter)).toEqual(['A', 'H']);
});

it.each([
  [0, '0 question'],
  [1, '1 question'],
  [2, '2 questions'],
])('counts %i', (count, expected) => {
  expect(countLabel(count, 'question')).toBe(expected);
});

it.each([
  ['four short answers', 4, 40, true],
  ['five answers', 5, 1, false],
  ['a long answer', 2, 41, false],
])('chooses the layout for %s', (_, count, length, expected) => {
  const answers = Array.from({ length: count }, (_item, index) => ({
    id: String(index),
    text: 'x'.repeat(length),
  }));
  expect(fitsInTiles({ answers })).toBe(expected);
});
