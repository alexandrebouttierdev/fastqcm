import type { SeriesSummary, ThemeBranch } from '@fastqcm/application';
import { Icon } from '@/components/ui/Icon';
import { difficultyLabels, unfinishedLabels } from '../labels';

const themeTones = [
  'bg-mint [--edge:var(--color-mint-edge)]',
  'bg-sun [--edge:var(--color-sun-edge)]',
  'bg-sky [--edge:var(--color-sky-edge)]',
  'bg-rose [--edge:var(--color-rose-edge)]',
] as const;

export interface SeriesListProps {
  readonly themes: readonly ThemeBranch[];
  readonly isBusy: boolean;
  readonly onPlay: (series: SeriesSummary) => void;
  readonly onExport: (series: SeriesSummary) => void;
}

export function SeriesList({ themes, isBusy, onPlay, onExport }: SeriesListProps) {
  return (
    <div className="flex min-w-0 flex-col gap-7">
      {themes.map(({ theme, subthemes }, index) => {
        const tone = themeTones[index % themeTones.length] ?? themeTones[0];
        return (
          <section key={theme.id} className="flex flex-col gap-4">
            <h2
              className={`rounded-[22px] px-5 py-3 text-[23px]/tight text-night shadow-[0_6px_0_var(--edge)] ${tone}`}
            >
              {theme.name}
            </h2>
            {subthemes.map(({ subtheme, series }) => (
              <section key={subtheme.id} className="flex flex-col gap-2.5">
                <h3 className="px-1 text-lg text-muted">{subtheme.name}</h3>
                <ul className="flex flex-col gap-2.5">
                  {series.map((item) => (
                    <SeriesRow
                      key={item.id}
                      series={item}
                      tone={tone}
                      isBusy={isBusy}
                      onPlay={() => {
                        onPlay(item);
                      }}
                      onExport={() => {
                        onExport(item);
                      }}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </section>
        );
      })}
    </div>
  );
}

interface SeriesRowProps {
  readonly series: SeriesSummary;
  readonly tone: string;
  readonly isBusy: boolean;
  readonly onPlay: () => void;
  readonly onExport: () => void;
}

function SeriesRow({ series, tone, isBusy, onPlay, onExport }: SeriesRowProps) {
  const { title, questionCount, difficulty, versionNumber, unfinishedAttempt } = series;
  return (
    <li className="flex items-center gap-1.5 rounded-3xl border-2 border-b-[6px] border-line bg-surface py-3 pr-3.5 pl-4">
      <div className="min-w-0 flex-1">
        <p className="font-display text-xl/tight font-extrabold wrap-anywhere">{title}</p>
        <p className="mt-1 text-[15px] text-muted">
          {questionCount} question{questionCount > 1 && 's'} · {difficultyLabels[difficulty]}
          {versionNumber > 1 && ` · version ${String(versionNumber)}`}
        </p>
        {unfinishedAttempt !== undefined && (
          <p className="text-[15px] font-bold">{unfinishedLabels[unfinishedAttempt.mode]}</p>
        )}
      </div>
      <button
        type="button"
        disabled={isBusy}
        aria-label={`Exporter ${title}`}
        title="Exporter"
        onClick={onExport}
        className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted disabled:opacity-60"
      >
        <Icon name="export" size={20} />
      </button>
      <button
        type="button"
        disabled={isBusy}
        aria-label={`${unfinishedAttempt === undefined ? 'Jouer' : 'Reprendre'} ${title}`}
        onClick={onPlay}
        className={`relief mb-1.5 flex size-13 shrink-0 cursor-pointer items-center justify-center rounded-full text-night focus-visible:outline-ink disabled:opacity-60 ${tone}`}
      >
        <Icon name="play" size={26} />
      </button>
    </li>
  );
}
