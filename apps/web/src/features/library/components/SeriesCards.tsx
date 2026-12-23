import type { SeriesSummary, ThemeBranch } from '@fastqcm/application';
import type { Difficulty } from '@fastqcm/domain';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { difficultyLabels, unfinishedLabels } from '../labels';

const themeTones = [
  'bg-mint [--edge:var(--color-mint-edge)]',
  'bg-sun [--edge:var(--color-sun-edge)]',
  'bg-sky [--edge:var(--color-sky-edge)]',
  'bg-rose [--edge:var(--color-rose-edge)]',
] as const;

const difficultyLevels: Readonly<Record<Difficulty, number>> = { easy: 1, medium: 2, hard: 3 };

export interface SeriesActions {
  readonly onPlay: (series: SeriesSummary) => void;
  readonly onEdit: (series: SeriesSummary) => void;
  readonly onExport: (series: SeriesSummary) => void;
  readonly onTrash: (series: SeriesSummary) => void;
}

export interface SeriesCardsProps extends SeriesActions {
  readonly themes: readonly ThemeBranch[];
  readonly isBusy: boolean;
}

/** Une couleur par thème. Les thèmes et sous-thèmes sans série visible ne sont pas affichés. */
export function SeriesCards({ themes, ...cardProps }: SeriesCardsProps) {
  return themes.map(({ theme, subthemes }, index) => {
    const filled = subthemes.filter(({ series }) => series.length > 0);
    return (
      filled.length > 0 && (
        <section key={theme.id} className="flex flex-col gap-3">
          <h3 className="text-2xl/tight">{theme.name}</h3>
          {filled.map(({ subtheme, series }) => (
            <section key={subtheme.id} className="flex flex-col gap-2.5">
              <h4 className="font-bold text-muted">{subtheme.name}</h4>
              <ul className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                {series.map((item) => (
                  <SeriesCard
                    key={item.id}
                    series={item}
                    tone={themeTones[index % themeTones.length] ?? themeTones[0]}
                    {...cardProps}
                  />
                ))}
              </ul>
            </section>
          ))}
        </section>
      )
    );
  });
}

interface SeriesCardProps extends SeriesActions {
  readonly series: SeriesSummary;
  readonly tone: string;
  readonly isBusy: boolean;
}

function SeriesCard({ series, tone, isBusy, onPlay, onEdit, onExport, onTrash }: SeriesCardProps) {
  const [isTrashing, setIsTrashing] = useState(false);
  const { title, questionCount, difficulty, versionNumber, unfinishedAttempt } = series;
  const playLabel = unfinishedAttempt === undefined ? 'Jouer' : 'Reprendre';

  return (
    <li
      className={`flex flex-col gap-3 rounded-[28px] p-4 text-night shadow-[0_7px_0_var(--edge)] motion-safe:animate-pop-in ${tone}`}
    >
      <div className="flex-1">
        <p className="font-display text-[23px]/tight font-extrabold wrap-anywhere">{title}</p>
        <p className="mt-1.5">
          {questionCount} question{questionCount > 1 && 's'} ·{' '}
          <DifficultyBubbles level={difficultyLevels[difficulty]} />
          {difficultyLabels[difficulty]}
          {versionNumber > 1 && ` · version ${String(versionNumber)}`}
        </p>
        {unfinishedAttempt !== undefined && (
          <p className="font-bold">{unfinishedLabels[unfinishedAttempt.mode]}</p>
        )}
      </div>
      {isTrashing ? (
        <div className="flex flex-col gap-3.5 rounded-2xl bg-white p-3">
          <p>
            <strong>Mettre cette série à la corbeille&nbsp;?</strong> Vous pourrez la restaurer avec
            ses parties.
          </p>
          <Button
            tone="white"
            isCompact
            autoFocus
            onClick={() => {
              setIsTrashing(false);
            }}
          >
            Garder la série
          </Button>
          <Button
            tone="night"
            isCompact
            disabled={isBusy}
            onClick={() => {
              onTrash(series);
            }}
          >
            Mettre à la corbeille
          </Button>
        </div>
      ) : (
        <div className="flex items-center">
          <button
            type="button"
            disabled={isBusy}
            aria-label={`${playLabel} ${title}`}
            onClick={() => {
              onPlay(series);
            }}
            className="relief mr-auto flex min-h-13 cursor-pointer items-center gap-1.5 rounded-2xl bg-white pr-4 pl-2.5 font-display text-lg max-[359px]:pl-4 font-extrabold disabled:opacity-60"
          >
            <span className="max-[359px]:hidden">
              <Icon name="play" size={26} />
            </span>
            {playLabel}
          </button>
          <IconButton
            icon="edit"
            label={`Modifier ${title}`}
            disabled={isBusy}
            onClick={() => {
              onEdit(series);
            }}
          />
          <IconButton
            icon="export"
            label={`Exporter ${title}`}
            disabled={isBusy}
            onClick={() => {
              onExport(series);
            }}
          />
          <IconButton
            icon="trash"
            label={`Supprimer ${title}`}
            disabled={isBusy}
            onClick={() => {
              setIsTrashing(true);
            }}
          />
        </div>
      )}
    </li>
  );
}

/** Une à trois bulles pleines, comme sur une copie d'examen. Le niveau est écrit à côté. */
function DifficultyBubbles({ level }: { readonly level: number }) {
  return (
    <span aria-hidden="true" className="mr-1.5 inline-flex gap-0.5">
      {[1, 2, 3].map((bubble) => (
        <span
          key={bubble}
          className={`size-3 rounded-full border-2 border-night ${bubble <= level ? 'bg-night' : ''}`}
        />
      ))}
    </span>
  );
}
