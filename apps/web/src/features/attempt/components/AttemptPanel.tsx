import type { AttemptMode } from '@fastqcm/domain';
import { useState } from 'react';
import { EffectsLayer } from '../effects/EffectsLayer';
import type { AttemptServices } from '../hooks/useAttempt';
import { AttemptScreen } from './AttemptScreen';
import { ModeChoice } from './ModeChoice';

export interface AttemptPanelProps {
  readonly services: AttemptServices;
  readonly seriesId: string;
  readonly isResuming: boolean;
  readonly onExit: () => void;
}

/** Le mode se choisit à chaque nouvelle partie ; une partie reprise garde le sien (ADR-0017). */
export function AttemptPanel({ services, seriesId, isResuming, onExit }: AttemptPanelProps) {
  const [mode, setMode] = useState<AttemptMode>();

  return (
    <EffectsLayer onError={services.onError}>
      {isResuming || mode !== undefined ? (
        <AttemptScreen services={services} seriesId={seriesId} mode={mode} onExit={onExit} />
      ) : (
        <ModeChoice services={services} seriesId={seriesId} onChoose={setMode} onExit={onExit} />
      )}
    </EffectsLayer>
  );
}
