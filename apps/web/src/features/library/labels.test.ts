import { describe, expect, it } from 'vitest';
import { describeError, describePath, toFileName } from './labels';

describe('describePath', () => {
  it.each([
    [['series', 'title'], 'title'],
    [['series', 'questions', 2, 'answers', 0, 'text'], 'question 3 › réponse 1 › text'],
    [['series', 'questions', 0, 'category_ids', 1], 'question 1 › category_ids 2'],
    [['series', 'questions'], 'questions'],
    [['series', 'categories', 1], 'catégorie 2'],
  ])('describes %o', (path, expected) => {
    expect(describePath(path)).toBe(expected);
  });
});

describe('toFileName', () => {
  it.each([
    ['Révisions générales !', 'révisions-générales.json'],
    ['../../etc/passwd', 'etc-passwd.json'],
    ['???', 'serie.json'],
  ])('converts "%s"', (title, expected) => {
    expect(toFileName(title)).toBe(expected);
  });
});

it('has a message for an unknown error', () => {
  expect(describeError('unknown')).toContain('Une erreur est survenue');
});
