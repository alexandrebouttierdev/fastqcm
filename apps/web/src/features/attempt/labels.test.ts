import { expect, it } from 'vitest';
import { formatDuration } from './labels';

it.each([
  [0, '0 s'],
  [59_499, '59 s'],
  [59_500, '1 min 0 s'],
  [605_000, '10 min 5 s'],
])('formats %i ms', (milliseconds, expected) => {
  expect(formatDuration(milliseconds)).toBe(expected);
});
