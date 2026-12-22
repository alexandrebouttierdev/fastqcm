import type { AttemptMode } from '@fastqcm/domain';
import { useLayoutEffect, useRef } from 'react';
import { PageShell } from '@/components/layout/PageShell';
import { Icon, type IconName } from '@/components/ui/Icon';
import { MascotSpeech } from '@/components/ui/MascotSpeech';
import type { AttemptServices } from '../hooks/useAttempt';
import { useSeriesPresentation } from '../hooks/useSeriesPresentation';
import { countLabel, formatNumber } from '../labels';
import { AttemptAlert } from './AttemptAlert';
import { IconButton } from './IconButton';

interface ModeCard {
  readonly mode: AttemptMode;
  readonly name: string;
  readonly description: string;
  readonly icon: IconName;
  readonly className: string;
}

const modes: readonly ModeCard[] = [
  {
    mode: 'classic',
    name: 'Classique',
    description: 'Une question à la fois, sans retour. Correction à la fin.',
    icon: 'play',
    className: 'bg-cobalt text-white [--edge:var(--color-cobalt-edge)]',
  },
  {
    mode: 'exam',
    name: 'Examen',
    description: 'Circulez, modifiez, puis rendez votre copie. Correction à la fin.',
    icon: 'copy',
    className: 'bg-sun text-night [--edge:var(--color-sun-edge)]',
  },
  {
    mode: 'training',
    name: 'Entraînement',
    description: 'Une question à la fois, corrigée aussitôt.',
    icon: 'check',
    className: 'bg-mint text-night [--edge:var(--color-mint-edge)]',
  },
];

export interface ModeChoiceProps {
  readonly services: AttemptServices;
  readonly seriesId: string;
  readonly onChoose: (mode: AttemptMode) => void;
  readonly onExit: () => void;
}

export function ModeChoice({ services, seriesId, onChoose, onExit }: ModeChoiceProps) {
  const { presentation, errorText } = useSeriesPresentation(services, seriesId);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    headingRef.current?.focus();
  }, [presentation]);

  return (
    <PageShell>
      <div className="-ml-3">
        <IconButton icon="back" label="Retour à la bibliothèque" onClick={onExit} />
      </div>
      <AttemptAlert text={errorText} />
      {presentation !== undefined && (
        <>
          <MascotSpeech mood="thinking">
            <p>On joue comment ?</p>
            <h1 ref={headingRef} tabIndex={-1} className="my-0.5 text-2xl/tight">
              {presentation.title}
            </h1>
            <p className="text-[15px] text-muted">
              {countLabel(presentation.questionCount, 'question')} · seuil{' '}
              {formatNumber(presentation.passThreshold)}&nbsp;%
            </p>
          </MascotSpeech>
          <div className="flex flex-col gap-5">
            {modes.map(({ mode, name, description, icon, className }) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  onChoose(mode);
                }}
                className={`relief flex min-h-36 cursor-pointer items-center gap-4 rounded-[28px] px-5 py-4 text-left focus-visible:outline-ink ${className}`}
              >
                <span className="flex size-18 shrink-0 items-center justify-center rounded-full bg-white text-night">
                  <Icon name={icon} size={40} />
                </span>
                <span>
                  <span className="block font-display text-[27px]/tight font-extrabold">
                    {name}
                  </span>{' '}
                  <span className="mt-1 block">{description}</span>
                </span>
              </button>
            ))}
          </div>
          {presentation.ignoresTimer && (
            <p className="text-[15px] text-muted">
              Le chronomètre de cette série n’est pas appliqué dans ces modes.
            </p>
          )}
        </>
      )}
    </PageShell>
  );
}
