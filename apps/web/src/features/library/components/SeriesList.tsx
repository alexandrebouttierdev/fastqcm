import type { SeriesSummary, ThemeBranch } from '@fastqcm/application';
import { Button } from '@/components/ui/Button';
import { difficultyLabels } from '../labels';

export interface SeriesListProps {
  readonly themes: readonly ThemeBranch[];
  readonly isBusy: boolean;
  readonly onPlay: (series: SeriesSummary) => void;
  readonly onExport: (series: SeriesSummary) => void;
}

export function SeriesList({ themes, isBusy, onPlay, onExport }: SeriesListProps) {
  if (themes.length === 0) {
    return <p className="mt-6">Aucune série pour le moment.</p>;
  }
  return themes.map(({ theme, subthemes }) => (
    <section key={theme.id} className="mt-6">
      <h3 className="text-lg font-bold wrap-anywhere">{theme.name}</h3>
      {subthemes.map(({ subtheme, series }) => (
        <section key={subtheme.id} className="mt-3 pl-4">
          <h4 className="font-semibold wrap-anywhere">{subtheme.name}</h4>
          <ul>
            {series.map((item) => (
              <li key={item.id} className="mt-2 flex items-center justify-between gap-4">
                <span className="wrap-anywhere">
                  {item.title}
                  <small className="block">
                    {item.questionCount} question{item.questionCount > 1 && 's'} ·{' '}
                    {difficultyLabels[item.difficulty]} · version {item.versionNumber}
                  </small>
                </span>
                <span className="flex flex-wrap justify-end gap-2">
                  <Button
                    disabled={isBusy}
                    aria-label={`${item.hasUnfinishedAttempt ? 'Reprendre' : 'Jouer'} ${item.title}`}
                    onClick={() => {
                      onPlay(item);
                    }}
                  >
                    {item.hasUnfinishedAttempt ? 'Reprendre' : 'Jouer'}
                  </Button>
                  <Button
                    disabled={isBusy}
                    aria-label={`Exporter ${item.title}`}
                    onClick={() => {
                      onExport(item);
                    }}
                  >
                    Exporter
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  ));
}
