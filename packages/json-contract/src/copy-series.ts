import { normalizeId } from './v1/invariants.ts';
import type { SeriesDocumentV1 } from './v1/schema.ts';

/** Import comme copie : nouveaux identifiants partout, références reconstruites. */
export function copySeries(document: SeriesDocumentV1, generateId: () => string): SeriesDocumentV1 {
  const newIds = new Map<string, string>();
  const toNewId = (id: string) => {
    const key = normalizeId(id);
    const newId = newIds.get(key) ?? generateId();
    newIds.set(key, newId);
    return newId;
  };

  return {
    ...document,
    series_id: generateId(),
    series: {
      ...document.series,
      categories: document.series.categories.map((category) => ({
        ...category,
        id: toNewId(category.id),
      })),
      questions: document.series.questions.map((question) => ({
        ...question,
        id: toNewId(question.id),
        answers: question.answers.map((answer) => ({ ...answer, id: toNewId(answer.id) })),
        category_ids: question.category_ids.map(toNewId),
      })),
    },
  };
}
