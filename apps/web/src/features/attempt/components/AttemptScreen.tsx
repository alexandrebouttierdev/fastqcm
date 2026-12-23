import type { AttemptView } from '@fastqcm/application';
import type { AttemptMode } from '@fastqcm/domain';
import { useState } from 'react';
import { PageShell, type PageShellProps } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { useBackNavigation } from '@/hooks/useBackNavigation';
import { useAttempt, type AttemptServices } from '../hooks/useAttempt';
import { AttemptAlert } from './AttemptAlert';
import { AttemptResultView } from './AttemptResultView';
import { ExamView } from './ExamView';
import { LeaveView } from './LeaveView';
import { QuestionView } from './QuestionView';

export interface AttemptScreenProps {
  readonly services: AttemptServices;
  readonly seriesId: string;
  /** Absent pour reprendre une partie. */
  readonly mode: AttemptMode | undefined;
  readonly onExit: () => void;
}

export function AttemptScreen({ services, seriesId, mode, onExit }: AttemptScreenProps) {
  const attempt = useAttempt(services, seriesId, mode, onExit);
  const { view, errorText, isBusy } = attempt;
  const [isLeaving, setIsLeaving] = useState(false);
  const askToLeave = () => {
    setIsLeaving(true);
  };
  // Retour ne quitte une partie en cours qu'après la même question que la croix.
  useBackNavigation(view?.status === 'in_progress' ? askToLeave : onExit);

  if (view === undefined) {
    return (
      <PageShell>
        <AttemptAlert text={errorText} />
        {errorText === undefined && <h1 className="my-auto text-2xl">Ouverture de la partie…</h1>}
        <Button onClick={onExit}>Retour à la bibliothèque</Button>
      </PageShell>
    );
  }
  if (view.status === 'completed') {
    return (
      <AttemptResultView
        result={view}
        errorText={errorText}
        isBusy={isBusy}
        onReplay={() => void attempt.replay()}
        onExit={onExit}
      />
    );
  }

  return (
    <PageShell {...toShell(view, isLeaving)}>
      <AttemptAlert text={errorText} />
      {isLeaving && (
        <LeaveView
          isBusy={isBusy}
          onContinue={() => {
            setIsLeaving(false);
          }}
          onPause={() => void attempt.quit()}
          onAbandon={() => void attempt.abandon()}
        />
      )}
      {/* Masquée et non retirée : des cases cochées, pas encore validées, sont ainsi conservées. */}
      <div hidden={isLeaving} className="flex flex-1 flex-col gap-5">
        {view.mode === 'exam' ? (
          <ExamView
            attempt={view}
            isBusy={isBusy}
            onToggle={(answerId) => void attempt.toggleAnswer(answerId)}
            onOpen={attempt.openQuestion}
            onFlag={(isFlagged) => void attempt.flag(isFlagged)}
            onHandIn={() => void attempt.handIn()}
            onLeave={askToLeave}
          />
        ) : (
          <QuestionView
            key={view.question.id}
            attempt={view}
            isBusy={isBusy}
            onAnswer={(answerIds) => void attempt.answer(answerIds)}
            onNext={() => void attempt.leaveCurrentQuestion()}
            onLeave={askToLeave}
          />
        )}
      </div>
    </PageShell>
  );
}

function toShell(
  { mode }: Extract<AttemptView, { status: 'in_progress' }>,
  isLeaving: boolean,
): Pick<PageShellProps, 'tone' | 'width'> {
  if (isLeaving || mode === 'training') {
    return {};
  }
  return mode === 'exam' ? { tone: 'exam' } : { tone: 'cobalt', width: 'medium' };
}
