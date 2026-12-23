import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildSeriesRequest, type SeriesRequest } from './series-request.ts';

const rules = readFileSync(new URL('../../../docs/regles_prompt.md', import.meta.url), 'utf8');
const dependencies = {
  generateId: () => 'ABCDEF12-3456-4789-8ABC-DEF123456789',
  now: () => new Date('2026-12-23T09:00:00.000Z'),
};
const request: SeriesRequest = {
  subject: '  La Révolution française,\nniveau 4e ',
  title: ' ',
  difficulty: 'hard',
  questionCount: 12,
  timer: { mode: 'none' },
};

describe('buildSeriesRequest', () => {
  it('states the request, then the complete official rules', () => {
    const text = buildSeriesRequest(dependencies, request, rules);

    expect(text).toContain('- Sujet et consignes : La Révolution française,\nniveau 4e\n');
    expect(text).toContain('- Titre : à proposer');
    expect(text).toContain('- Nombre de questions : 12\n');
    expect(text).toContain('`"difficulty": "hard"`');
    expect(text).toContain('`"timer": {"mode":"none"}`');
    expect(text.trimEnd().endsWith(rules.trimEnd())).toBe(true);
  });

  it('provides the identity that an AI would otherwise copy from the model', () => {
    const text = buildSeriesRequest(dependencies, request, rules);

    expect(text).toContain('`"series_id": "abcdef12-3456-4789-8abc-def123456789"`');
    expect(text).toContain('`"exported_at": "2026-12-23T09:00:00.000Z"`');
    expect(text).toContain('autres identifiants : `abcdef12`');
  });

  it('passes on the chosen title and timer', () => {
    const text = buildSeriesRequest(
      dependencies,
      { ...request, title: ' 1789 ', timer: { mode: 'per_question', seconds: 45 } },
      rules,
    );

    expect(text).toContain('- Titre : 1789\n');
    expect(text).toContain('`"timer": {"mode":"per_question","seconds":45}`');
  });
});
