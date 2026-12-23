import type { SeriesSummary, UnfinishedAttempt } from '@fastqcm/application';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Mascot, type MascotMood } from '@/components/ui/Mascot';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { unfinishedLabels } from '../labels';

export type StartedSeries = SeriesSummary & { readonly unfinishedAttempt: UnfinishedAttempt };

/** Les petites bulles passeraient derrière le texte sur un téléphone : elles y sont masquées. */
const bubbles = [
  'top-5 left-[46%] size-5 bg-rose max-sm:hidden',
  'top-16 right-6 size-8 bg-sun max-sm:hidden',
  'right-[34%] bottom-6 size-4 bg-mint max-sm:hidden',
  '-bottom-5 left-[8%] size-14 bg-cobalt-edge',
  '-top-6 -right-5 size-24 bg-cobalt-edge',
] as const;

export interface LibraryHeroProps {
  readonly series: readonly SeriesSummary[];
  /** Série de la partie en cours la plus récente. */
  readonly lastPlayed: StartedSeries | undefined;
  readonly isBusy: boolean;
  readonly onResume: (series: StartedSeries) => void;
  readonly onImport: () => void;
}

/** Accueil par la mascotte : une seule action, la plus utile du moment. */
export function LibraryHero({ series, lastPlayed, isBusy, onResume, onImport }: LibraryHeroProps) {
  if (series.length === 0) {
    return (
      <Banner mood="cheering" title="Bienvenue ! Moi, c’est Bulle.">
        <p>Donnez-moi un QCM, ou créez-en un avec l’IA de votre choix : je vous guide.</p>
        <Button tone="sun" disabled={isBusy} onClick={onImport}>
          Ajouter ma première série
        </Button>
      </Banner>
    );
  }
  if (lastPlayed === undefined) {
    const questionCount = series.reduce((total, item) => total + item.questionCount, 0);
    return (
      <Banner mood="happy" title="On joue ?">
        <p>
          {questionCount} question{questionCount > 1 && 's'} vous attend{questionCount > 1 && 'ent'}
          . Choisissez une série.
        </p>
      </Banner>
    );
  }
  const { mode, doneCount, questionCount } = lastPlayed.unfinishedAttempt;
  return (
    <Banner mood="happy" title="On reprend ?">
      <p className="wrap-anywhere">
        <strong>{lastPlayed.title}</strong>
        <br />
        {unfinishedLabels[mode]}
      </p>
      <div className="flex w-full max-w-sm items-center gap-2.5">
        <ProgressBar value={doneCount} max={questionCount} tone="sun" />
        <span className="font-display font-bold">
          {doneCount}/{questionCount}
        </span>
      </div>
      <Button
        tone="sun"
        disabled={isBusy}
        onClick={() => {
          onResume(lastPlayed);
        }}
      >
        Reprendre la partie
      </Button>
    </Banner>
  );
}

interface BannerProps {
  readonly mood: MascotMood;
  readonly title: string;
  readonly children: ReactNode;
}

function Banner({ mood, title, children }: BannerProps) {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative flex items-center gap-3 overflow-hidden rounded-[32px] bg-cobalt p-5 text-white shadow-[inset_0_-8px_0_var(--color-cobalt-edge)] max-[359px]:flex-col max-[359px]:items-start sm:gap-8 sm:px-10 sm:py-8"
    >
      {bubbles.map((position, index) => (
        <span
          key={position}
          aria-hidden="true"
          style={{ animationDelay: `${String(index * 120)}ms` }}
          className={`absolute rounded-full motion-safe:animate-pop-in ${position}`}
        />
      ))}
      <div className="relative w-24 shrink-0 sm:w-44">
        <Mascot mood={mood} size={176} />
      </div>
      <div className="relative flex min-w-0 flex-1 flex-col items-start gap-3 pb-2">
        <h2 id="hero-title" className="text-[28px]/tight sm:text-[42px]/none">
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}
