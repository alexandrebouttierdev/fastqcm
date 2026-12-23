import type { CopyEntry, ExamAttempt } from '@fastqcm/application';
import { useState } from 'react';
import { ActionBar } from '@/components/layout/ActionBar';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { MascotSpeech } from '@/components/ui/MascotSpeech';
import { useBackNavigation } from '@/hooks/useBackNavigation';
import { useScreenEntry } from '@/hooks/useScreenEntry';
import { countLabel, toLetter } from '../labels';

/** Comme sur une feuille d'examen : les lettres sont rappelées toutes les dix questions. */
const BLOCK_SIZE = 10;

export interface CopyViewProps {
  readonly attempt: ExamAttempt;
  readonly isBusy: boolean;
  readonly onOpen: (questionId: string) => void;
  readonly onHandIn: () => void;
}

export function CopyView({ attempt, isBusy, onOpen, onHandIn }: CopyViewProps) {
  const { copy, question, questionNumber } = attempt;
  const [isConfirming, setIsConfirming] = useState(false);
  const headingRef = useScreenEntry();
  const returnToQuestion = () => {
    onOpen(question.id);
  };
  useBackNavigation(returnToQuestion);

  const answerCount = Math.max(...copy.map(({ selection }) => selection.length));
  const blocks = Array.from({ length: Math.ceil(copy.length / BLOCK_SIZE) }, (_, index) =>
    copy.slice(index * BLOCK_SIZE, (index + 1) * BLOCK_SIZE),
  );

  return (
    <>
      <ScreenHeader>
        <div className="-ml-2 flex items-center gap-1.5">
          <IconButton
            icon="back"
            label={`Revenir à la question ${String(questionNumber)}`}
            disabled={isBusy}
            onClick={returnToQuestion}
          />
          <h1 ref={headingRef} tabIndex={-1} className="text-[28px]">
            Ma copie
          </h1>
        </div>
      </ScreenHeader>

      {/* Les repères du bord gauche ont le même pas que les lignes : 44 px. */}
      <div
        className="grid gap-x-3 overflow-hidden rounded-[28px] bg-surface pr-2.5 pb-3.5 pl-6 shadow-[0_8px_0_var(--exam-edge)]"
        style={{
          gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${String(62 + 23 * answerCount)}px), 1fr))`,
          backgroundImage:
            'repeating-linear-gradient(transparent 0 17px, var(--ink) 17px 27px, transparent 27px 44px)',
          backgroundSize: '11px 100%',
          backgroundRepeat: 'no-repeat',
        }}
      >
        {blocks.map((entries, blockIndex) => (
          <div key={blockIndex}>
            <div
              aria-hidden="true"
              className="flex h-11 items-end pb-1 pl-8.5 text-sm font-bold text-muted"
            >
              {Array.from({ length: answerCount }, (_, index) => (
                <span key={index} className="w-[23px] text-center">
                  {toLetter(index)}
                </span>
              ))}
            </div>
            <ol start={blockIndex * BLOCK_SIZE + 1}>
              {entries.map((entry, index) => (
                <CopyLine
                  key={entry.questionId}
                  entry={entry}
                  number={blockIndex * BLOCK_SIZE + index + 1}
                  isCurrent={entry.questionId === question.id}
                  isBusy={isBusy}
                  onOpen={onOpen}
                />
              ))}
            </ol>
          </div>
        ))}
      </div>

      <MascotSpeech mood="thinking">
        <Summary copy={copy} />
      </MascotSpeech>
      <ActionBar>
        {isConfirming ? (
          <div className="flex flex-col gap-4">
            {/* Rappelé ici : le bilan de la copie peut se trouver hors de l'écran. */}
            <div role="alert">
              <Summary copy={copy} />
              <p>Rendre la copie termine l’examen : vous ne pourrez plus rien modifier.</p>
            </div>
            <Button
              isWide
              autoFocus
              disabled={isBusy}
              onClick={() => {
                setIsConfirming(false);
              }}
            >
              Continuer l’examen
            </Button>
            <Button tone="ink" isWide disabled={isBusy} onClick={onHandIn}>
              Confirmer et rendre ma copie
            </Button>
          </div>
        ) : (
          <Button
            tone="ink"
            isWide
            disabled={isBusy}
            onClick={() => {
              setIsConfirming(true);
            }}
          >
            Rendre ma copie
          </Button>
        )}
      </ActionBar>
    </>
  );
}

interface CopyLineProps {
  readonly entry: CopyEntry;
  readonly number: number;
  readonly isCurrent: boolean;
  readonly isBusy: boolean;
  readonly onOpen: (questionId: string) => void;
}

function CopyLine({ entry, number, isCurrent, isBusy, onOpen }: CopyLineProps) {
  const { questionId, selection, isAnswered, isFlagged } = entry;
  const label = [
    `Question ${String(number)}`,
    isAnswered ? 'répondue' : 'sans réponse',
    ...(isFlagged ? ['à revoir'] : []),
  ].join(', ');

  return (
    <li>
      <button
        type="button"
        aria-label={label}
        aria-current={isCurrent ? 'step' : undefined}
        disabled={isBusy}
        onClick={() => {
          onOpen(questionId);
        }}
        className="flex h-11 w-full cursor-pointer items-center rounded-[14px] focus-visible:-outline-offset-3 aria-[current=step]:bg-exam-current"
      >
        <span className="w-8.5 pl-1.5 text-left font-display text-[17px] font-bold">{number}</span>
        {selection.map((isSelected, index) => (
          <span key={index} className="flex w-[23px] justify-center">
            <span
              className={`size-[17px] rounded-full border-2 ${isSelected ? 'border-ink bg-ink' : 'border-muted'}`}
            />
          </span>
        ))}
        {isFlagged && (
          <span className="ml-1">
            <Icon name="flag" size={17} />
          </span>
        )}
      </button>
    </li>
  );
}

function Summary({ copy }: { readonly copy: readonly CopyEntry[] }) {
  const unanswered = copy.filter(({ isAnswered }) => !isAnswered).length;
  const flagged = copy.filter(({ isFlagged }) => isFlagged).length;
  return (
    <>
      <p>
        {unanswered === 0 ? (
          <strong>Toutes les questions ont une réponse.</strong>
        ) : (
          <>
            <strong>{countLabel(unanswered, 'question')} sans réponse</strong>, pour 0 point.
          </>
        )}
      </p>
      {flagged > 0 && (
        <p>
          <strong>{countLabel(flagged, 'question')} à revoir</strong>.
        </p>
      )}
    </>
  );
}
