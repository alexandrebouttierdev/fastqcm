import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useAttempt, type AttemptServices } from '../hooks/useAttempt';
import { AttemptResultView } from './AttemptResultView';
import { QuestionView } from './QuestionView';

export interface AttemptPanelProps {
  readonly services: AttemptServices;
  readonly seriesId: string;
  readonly onExit: () => void;
}

/** Écran d'essai temporaire : il sera remplacé après validation des maquettes. */
export function AttemptPanel({ services, seriesId, onExit }: AttemptPanelProps) {
  const { view, errorText, isBusy, answer, leaveCurrentQuestion, abandon, quit } = useAttempt(
    services,
    seriesId,
    onExit,
  );
  const [isConfirming, setIsConfirming] = useState(false);

  return (
    <section aria-labelledby="attempt-title">
      <h1 id="attempt-title" className="text-xl font-bold wrap-anywhere">
        {view?.title ?? 'Ouverture de la partie…'}
      </h1>

      {view?.status === 'in_progress' && (
        <>
          {view.ignoresTimer && (
            <p className="mt-2">
              Le chronomètre de cette série n’est pas appliqué en mode classique.
            </p>
          )}
          <QuestionView
            key={view.question.id}
            attempt={view}
            isBusy={isBusy}
            onAnswer={(answerIds) => void answer(answerIds)}
            onLeave={() => void leaveCurrentQuestion()}
          />
        </>
      )}
      {view?.status === 'completed' && <AttemptResultView result={view} />}

      <div role="alert" className="mt-4 font-semibold">
        {errorText}
      </div>

      <div className="mt-8 flex flex-wrap gap-3 border-t border-slate-300 pt-4">
        {view?.status === 'in_progress' && !isConfirming && (
          <>
            <Button disabled={isBusy} onClick={() => void quit()}>
              Quitter et reprendre plus tard
            </Button>
            <Button
              disabled={isBusy}
              onClick={() => {
                setIsConfirming(true);
              }}
            >
              Abandonner
            </Button>
          </>
        )}
        {view?.status === 'in_progress' && isConfirming && (
          <div role="group" aria-labelledby="abandon-title">
            <p id="abandon-title">Abandonner cette partie ? Elle n’aura pas de score.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Button
                autoFocus
                disabled={isBusy}
                onClick={() => {
                  setIsConfirming(false);
                }}
              >
                Continuer la partie
              </Button>
              <Button disabled={isBusy} onClick={() => void abandon()}>
                Confirmer l’abandon
              </Button>
            </div>
          </div>
        )}
        {view?.status !== 'in_progress' && (
          <Button onClick={onExit}>Retour à la bibliothèque</Button>
        )}
      </div>
    </section>
  );
}
