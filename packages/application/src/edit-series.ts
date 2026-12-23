import { err, LibraryError, ok, type Result } from '@fastqcm/domain';
import { writeSeriesFile, type SeriesFileError, type SeriesV1 } from '@fastqcm/json-contract';
import { confirmImport, previewImport } from './import-series.ts';
import type { LibraryDependencies, LibraryStoreError } from './library-store.ts';
import { ensureSubtheme, moveSeries } from './organize-library.ts';
import { toSeriesV1 } from './series-content.ts';

export type DraftQuestion = SeriesV1['questions'][number];

/** Copie de travail d'une série : rien n'est enregistré avant `saveSeriesDraft`. */
export interface SeriesDraft {
  readonly seriesId: string;
  readonly exchangeId: string;
  /** Version ouverte, pour refuser d'écraser une modification faite ailleurs. */
  readonly baseVersionId: string;
  readonly themeName: string;
  readonly subthemeName: string;
  readonly content: SeriesV1;
}

export async function openSeriesDraft(
  { store }: Pick<LibraryDependencies, 'store'>,
  seriesId: string,
): Promise<Result<SeriesDraft, LibraryError | LibraryStoreError>> {
  const found = await store.read(async (reader) => {
    const series = await reader.getSeries(seriesId);
    const content = series && (await reader.getContent(series.currentVersionId));
    const subtheme = series && (await reader.getSubtheme(series.subthemeId));
    const theme = subtheme && (await reader.getTheme(subtheme.themeId));
    return (
      content &&
      theme && {
        seriesId,
        exchangeId: series.exchangeId,
        baseVersionId: series.currentVersionId,
        themeName: theme.name,
        subthemeName: subtheme.name,
        content: toSeriesV1(content),
      }
    );
  });
  if (!found.ok) {
    return found;
  }
  return found.value === undefined ? err(new LibraryError('library/not_found')) : ok(found.value);
}

/**
 * Enregistre la copie de travail dans une nouvelle version, contrôlée par les mêmes règles qu'un
 * import. L'ancienne version reste liée aux parties qui l'utilisent. Un contenu inchangé ne crée
 * pas de version.
 */
export async function saveSeriesDraft(
  dependencies: LibraryDependencies,
  draft: SeriesDraft,
): Promise<Result<void, LibraryError | LibraryStoreError | SeriesFileError>> {
  const file = writeSeriesFile({
    seriesId: draft.exchangeId,
    series: withoutEmptyTexts(draft.content),
    exportedAt: dependencies.now(),
  });
  if (!file.ok) {
    return file;
  }
  const preview = await previewImport(dependencies, { name: 'draft.json', bytes: file.value });
  if (!preview.ok) {
    return preview;
  }
  if (preview.value.currentVersionId !== draft.baseVersionId) {
    return err(new LibraryError('library/outdated_draft'));
  }
  // Avant la nouvelle version : un rangement refusé ne laisse pas une modification à moitié faite.
  const subtheme = await ensureSubtheme(dependencies, draft);
  if (!subtheme.ok) {
    return subtheme;
  }
  if (preview.value.match.kind !== 'exact_duplicate') {
    const saved = await confirmImport(dependencies, preview.value, { action: 'replace' });
    if (!saved.ok) {
      return saved;
    }
  }
  const moved = await moveSeries(dependencies, {
    id: draft.seriesId,
    subthemeId: subtheme.value.id,
  });
  return moved.ok ? ok(undefined) : moved;
}

/** Question vide à compléter : réponse unique, deux réponses, un point. */
export function createDraftQuestion(generateId: () => string): DraftQuestion {
  return {
    id: generateId(),
    type: 'single_choice',
    text: '',
    answers: [
      { id: generateId(), text: '', is_correct: true },
      { id: generateId(), text: '', is_correct: false },
    ],
    category_ids: [],
    is_difficult: false,
    scoring: { points: 1, penalty_per_wrong_selection: 0 },
  };
}

/** Garde ce qui reste valable : une seule bonne réponse, et « Vrai » puis « Faux » si besoin. */
export function changeQuestionType(
  question: DraftQuestion,
  type: DraftQuestion['type'],
  generateId: () => string,
): DraftQuestion {
  if (type === 'multiple_choice') {
    return { ...question, type };
  }
  const answers =
    type === 'true_false'
      ? ['Vrai', 'Faux'].map((text, index) => ({
          id: question.answers[index]?.id ?? generateId(),
          text,
          is_correct: question.answers[index]?.is_correct ?? false,
        }))
      : question.answers;
  const correct = answers.find((answer) => answer.is_correct) ?? answers[0];
  return {
    ...question,
    type,
    answers: answers.map((answer) => ({ ...answer, is_correct: answer === correct })),
  };
}

/** Coche une bonne réponse ; hors réponses multiples, elle remplace la précédente. */
export function setCorrectAnswer(
  question: DraftQuestion,
  answerId: string,
  isCorrect: boolean,
): DraftQuestion {
  return {
    ...question,
    answers: question.answers.map((answer) => {
      if (answer.id === answerId) {
        return { ...answer, is_correct: isCorrect };
      }
      return question.type === 'multiple_choice' ? answer : { ...answer, is_correct: false };
    }),
  };
}

/** Un texte facultatif vidé à l'écran est absent du contrat. */
function withoutEmptyTexts({ description, questions, ...series }: SeriesV1): SeriesV1 {
  return {
    ...series,
    ...(description !== undefined && description.trim() !== '' && { description }),
    questions: questions.map(({ explanation, ...question }) => ({
      ...question,
      ...(explanation !== undefined && explanation.trim() !== '' && { explanation }),
    })),
  };
}
