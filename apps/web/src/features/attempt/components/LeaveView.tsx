import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { MascotSpeech } from '@/components/ui/MascotSpeech';
import { useBackNavigation } from '@/hooks/useBackNavigation';

export interface LeaveViewProps {
  readonly isBusy: boolean;
  readonly onContinue: () => void;
  readonly onPause: () => void;
  readonly onAbandon: () => void;
}

export function LeaveView({ isBusy, onContinue, onPause, onAbandon }: LeaveViewProps) {
  const [isAbandoning, setIsAbandoning] = useState(false);
  useBackNavigation(onContinue);

  return (
    <section aria-labelledby="leave-title" className="my-auto flex flex-col gap-6">
      <MascotSpeech mood={isAbandoning ? 'sorry' : 'thinking'}>
        <h1 id="leave-title" className="text-2xl/tight">
          {isAbandoning ? 'Abandonner cette partie ?' : 'On fait une pause ?'}
        </h1>
        <p className="mt-1">
          {isAbandoning
            ? 'Elle s’arrêtera définitivement et n’aura pas de score.'
            : 'Votre partie est enregistrée : vous la reprendrez où vous en êtes.'}
        </p>
      </MascotSpeech>
      {/* La clé redonne le focus au choix sans risque à chaque étape. */}
      <Button
        key={String(isAbandoning)}
        tone="cobalt"
        isWide
        autoFocus
        disabled={isBusy}
        onClick={onContinue}
      >
        Continuer la partie
      </Button>
      {isAbandoning ? (
        <Button tone="ko" isWide disabled={isBusy} onClick={onAbandon}>
          Confirmer l’abandon
        </Button>
      ) : (
        <>
          <Button isWide disabled={isBusy} onClick={onPause}>
            Quitter et reprendre plus tard
          </Button>
          <Button
            tone="link"
            isWide
            disabled={isBusy}
            onClick={() => {
              setIsAbandoning(true);
            }}
          >
            Abandonner la partie
          </Button>
        </>
      )}
    </section>
  );
}
