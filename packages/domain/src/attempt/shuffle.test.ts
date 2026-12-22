import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { shuffle } from './shuffle.ts';
import { createSeededRandom } from './testing.ts';

describe('shuffle', () => {
  it('keeps every item exactly once and leaves the list intact', async () => {
    await fc.assert(
      fc.property(fc.uniqueArray(fc.integer(), { maxLength: 250 }), fc.integer(), (items, seed) => {
        const original = [...items];

        const shuffled = shuffle(items, createSeededRandom(seed));

        expect(shuffled.toSorted((a, b) => a - b)).toEqual(items.toSorted((a, b) => a - b));
        expect(items).toEqual(original);
        expect(shuffle(items, createSeededRandom(seed))).toEqual(shuffled);
      }),
    );
  });

  it('gives every order the same chance', () => {
    const random = createSeededRandom(1);
    const counts = new Map<string, number>();
    for (let draw = 0; draw < 6000; draw += 1) {
      const order = shuffle(['a', 'b', 'c'], random).join('');
      counts.set(order, (counts.get(order) ?? 0) + 1);
    }

    expect(counts.size).toBe(6);
    counts.forEach((count) => {
      expect(Math.abs(count - 1000)).toBeLessThan(150);
    });
  });
});
