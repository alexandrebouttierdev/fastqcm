import type {
  Attempt,
  AttemptMode,
  Difficulty,
  Result,
  Series,
  SeriesVersion,
  Subtheme,
  Theme,
} from '@fastqcm/domain';
import type { LibraryDependencies, LibraryReader, LibraryStoreError } from './library-store.ts';

/** Partie en cours ou en pause. */
export interface UnfinishedAttempt {
  readonly mode: AttemptMode;
  /** Questions répondues en examen ; dans les autres modes, questions quittées ou validées. */
  readonly doneCount: number;
  readonly questionCount: number;
  readonly updatedAt: string;
}

export interface SeriesSummary {
  readonly id: string;
  readonly subthemeId: string;
  readonly title: string;
  readonly difficulty: Difficulty;
  readonly questionCount: number;
  readonly versionNumber: number;
  readonly updatedAt: string;
  /** Vrai si la série, son sous-thème ou son thème est archivé. */
  readonly isHidden: boolean;
  readonly unfinishedAttempt?: UnfinishedAttempt;
}

export interface SubthemeBranch {
  readonly subtheme: Subtheme;
  readonly series: readonly SeriesSummary[];
}

export interface ThemeBranch {
  readonly theme: Theme;
  readonly subthemes: readonly SubthemeBranch[];
}

/** Éléments archivés eux-mêmes ; ceux qu'un parent archivé masque n'y figurent pas. */
export interface ArchivedItems {
  readonly themes: readonly Theme[];
  readonly subthemes: readonly Subtheme[];
  readonly series: readonly SeriesSummary[];
}

export interface LibraryOverview {
  readonly themes: readonly ThemeBranch[];
  readonly archived: ArchivedItems;
}

/** Thèmes et sous-thèmes suivent leur position, les séries leur titre. */
export function getLibrary({
  store,
}: Pick<LibraryDependencies, 'store'>): Promise<Result<LibraryOverview, LibraryStoreError>> {
  return store.read(async (reader) => {
    const themes = (await reader.listThemes()).toSorted(byPosition);
    const subthemes = (await reader.listSubthemes()).toSorted(byPosition);
    const allSeries = await reader.listSeries();
    const summaries = await summarizeSeries(reader, allSeries);
    const archivedSeriesIds = new Set(allSeries.filter(isArchived).map(({ id }) => id));

    return {
      themes: themes
        .filter((theme) => !isArchived(theme))
        .map((theme) => ({
          theme,
          subthemes: subthemes
            .filter((subtheme) => subtheme.themeId === theme.id && !isArchived(subtheme))
            .map((subtheme) => ({
              subtheme,
              series: summaries.filter(
                (series) => series.subthemeId === subtheme.id && !series.isHidden,
              ),
            })),
        })),
      archived: {
        themes: themes.filter(isArchived),
        subthemes: subthemes.filter(isArchived),
        series: summaries.filter(({ id }) => archivedSeriesIds.has(id)),
      },
    };
  });
}

/** À appeler dans une transaction de lecture. Le résultat est trié par titre. */
export async function summarizeSeries(
  reader: LibraryReader,
  allSeries: readonly Series[],
): Promise<SeriesSummary[]> {
  const versions = await reader.getVersions(allSeries.map((series) => series.currentVersionId));
  const subthemes = await reader.listSubthemes();
  const themes = await reader.listThemes();
  const attempts = await reader.listUnfinishedAttempts();
  const attemptsBySeriesId = new Map(attempts.map((attempt) => [attempt.seriesId, attempt]));
  const versionsById = new Map(versions.map((version) => [version.id, version]));
  const openThemeIds = new Set(themes.filter((theme) => !isArchived(theme)).map(({ id }) => id));
  const openSubthemeIds = new Set(
    subthemes
      .filter((subtheme) => !isArchived(subtheme) && openThemeIds.has(subtheme.themeId))
      .map(({ id }) => id),
  );

  return allSeries
    .flatMap((series) => {
      const version = versionsById.get(series.currentVersionId);
      const attempt = attemptsBySeriesId.get(series.id);
      return version === undefined
        ? []
        : [
            {
              ...toSummary(series, version),
              isHidden: isArchived(series) || !openSubthemeIds.has(series.subthemeId),
              ...(attempt !== undefined && { unfinishedAttempt: toUnfinishedAttempt(attempt) }),
            },
          ];
    })
    .toSorted((left, right) => left.title.localeCompare(right.title, 'fr'));
}

function toSummary(series: Series, version: SeriesVersion) {
  return {
    id: series.id,
    subthemeId: series.subthemeId,
    title: version.title,
    difficulty: version.difficulty,
    questionCount: version.questionCount,
    versionNumber: version.versionNumber,
    updatedAt: series.updatedAt,
  };
}

function toUnfinishedAttempt({ mode, questions, position, updatedAt }: Attempt): UnfinishedAttempt {
  const isAnswered = (question: Attempt['questions'][number] | undefined) =>
    question !== undefined && question.selectedAnswerIds.length > 0;
  return {
    mode,
    doneCount:
      mode === 'exam'
        ? questions.filter(isAnswered).length
        : position + (isAnswered(questions[position]) ? 1 : 0),
    questionCount: questions.length,
    updatedAt,
  };
}

function isArchived(item: { readonly archivedAt?: string }): boolean {
  return item.archivedAt !== undefined;
}

function byPosition(left: Theme, right: Theme): number {
  return left.position - right.position;
}
