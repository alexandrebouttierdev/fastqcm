import { describe, expect, it } from 'vitest';
import {
  describeCorrection,
  describeError,
  describePath,
  describeReplyError,
  toFileName,
} from './labels';

describe('describePath', () => {
  it.each([
    [['series', 'title'], 'titre'],
    [['series', 'questions', 2, 'answers', 0, 'text'], 'question 3 › réponse 1 › texte'],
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

it('explains reading errors of a reply without mentioning a file', () => {
  for (const code of ['too_large', 'invalid_json', 'missing_version']) {
    expect(describeReplyError(`series_file/${code}`)).not.toMatch(/fichier/i);
  }
  expect(describeReplyError('library/not_found')).toBe(describeError('library/not_found'));
});

describe('describeCorrection', () => {
  it('locates each error with the path known by the AI', () => {
    const text = describeCorrection([
      { code: 'blank_text', path: ['series', 'questions', 2, 'text'] },
      { code: 'invalid_type', path: [] },
    ]);

    expect(text).toContain('\n- series.questions.2.text : texte vide\n- document : type de valeur');
  });

  it('limits a long list', () => {
    const issues = Array.from({ length: 53 }, () => ({ code: 'blank_text', path: ['x'] }) as const);

    expect(describeCorrection(issues)).toMatch(/- x : texte vide\n- et 3 autres erreurs/);
  });
});
