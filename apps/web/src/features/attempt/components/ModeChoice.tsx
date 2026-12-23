import type { AttemptMode } from '@fastqcm/domain';
import { PageShell } from '@/components/layout/PageShell';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { ChoiceCard } from '@/components/ui/ChoiceCard';
import { IconButton } from '@/components/ui/IconButton';
import { MascotSpeech } from '@/components/ui/MascotSpeech';
import { useBackNavigation } from '@/hooks/useBackNavigation';
import { useScreenEntry } from '@/hooks/useScreenEntry';
import type { AttemptServices } from '../hooks/useAttempt';
import { useSeriesPresentation } from '../hooks/useSeriesPresentation';
import { countLabel, formatNumber } from '../labels';
import { AttemptAlert } from './AttemptAlert';

const modes = [
  {
    mode: 'classic',
    title: 'Classique',
    description: 'Une question à la fois, sans retour. Correction à la fin.',
    icon: 'play',
    tone: 'cobalt',
  },
  {
    mode: 'exam',
    title: 'Examen',
    description: 'Circulez, modifiez, puis rendez votre copie. Correction à la fin.',
    icon: 'copy',
    tone: 'sun',
  },
  {
    mode: 'training',
    title: 'Entraînement',
    description: 'Une question à la fois, corrigée aussitôt.',
    icon: 'check',
    tone: 'mint',
  },
] as const;

export interface ModeChoiceProps {
  readonly services: AttemptServices;
  readonly seriesId: string;
  readonly onChoose: (mode: AttemptMode) => void;
  readonly onExit: () => void;
}

export function ModeChoice({ services, seriesId, onChoose, onExit }: ModeChoiceProps) {
  const { presentation, errorText } = useSeriesPresentation(services, seriesId);
  const headingRef = useScreenEntry(presentation);
  useBackNavigation(onExit);

  return (
    <PageShell>
      <ScreenHeader>
        <div className="-ml-3">
          <IconButton icon="back" label="Retour à la bibliothèque" onClick={onExit} />
        </div>
      </ScreenHeader>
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
            {modes.map(({ mode, ...card }) => (
              <ChoiceCard
                key={mode}
                {...card}
                onClick={() => {
                  onChoose(mode);
                }}
              />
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
