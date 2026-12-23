import type { SequentialAttempt } from '@fastqcm/application';
import { useLayoutEffect, useRef, useState } from 'react';
import { ActionBar } from '@/components/layout/ActionBar';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { MascotSpeech } from '@/components/ui/MascotSpeech';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SoundToggle } from '@/components/ui/SoundToggle';
import { fitsInTiles } from '../labels';
import { AnswerItem } from './AnswerItem';
import { AnswerRow, AnswerTile, type AnswerState } from './AnswerOption';
import { CorrectionPanel } from './CorrectionPanel';

export interface QuestionViewProps {
  readonly attempt: SequentialAttempt;
  readonly isBusy: boolean;
  readonly onAnswer: (answerIds: readonly string[]) => void;
  readonly onNext: () => void;
  readonly onLeave: () => void;
}

/** Modes classique et entraînement : une question à la fois, réponse définitive. */
export function QuestionView({ attempt, isBusy, onAnswer, onNext, onLeave }: QuestionViewProps) {
  const { mode, question, questionNumber, questionCount, correction } = attempt;
  const [checkedIds, setCheckedIds] = useState<readonly string[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const answeredRef = useRef<HTMLParagraphElement>(null);
  const isClassic = mode === 'classic';
  const isMultiple = question.type === 'multiple_choice';
  const isAnswered = question.selectedAnswerIds.length > 0;
  const nextLabel = questionNumber === questionCount ? 'Voir le résultat' : 'Suivante';

  // Le bouton utilisé disparaît : le clavier et le lecteur d’écran suivent la partie, sans délai.
  useLayoutEffect(() => {
    if (isAnswered) {
      // En entraînement, le panneau de correction prend lui-même le focus.
      answeredRef.current?.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [isAnswered]);

  const pick = (id: string) => {
    if (!isMultiple) {
      onAnswer([id]);
    } else {
      setCheckedIds((ids) =>
        ids.includes(id) ? ids.filter((checkedId) => checkedId !== id) : [...ids, id],
      );
    }
  };
  const heading = (
    <h1
      id="question-text"
      ref={headingRef}
      tabIndex={-1}
      className={
        isClassic
          ? 'max-w-3xl text-[32px]/tight text-balance whitespace-pre-wrap md:text-5xl/tight short:text-2xl/tight'
          : 'text-[25px]/tight text-balance whitespace-pre-wrap max-[359px]:text-[22px]'
      }
    >
      {question.text}
    </h1>
  );
  const hint = isMultiple && <p className="mt-2">Plusieurs réponses possibles</p>;
  const hasTiles = isClassic && fitsInTiles(question);

  return (
    <>
      <ScreenHeader>
        <div className="-mx-2 flex min-w-0 flex-1 items-center gap-2.5">
          <IconButton icon="close" label="Quitter la partie" disabled={isBusy} onClick={onLeave} />
          <ProgressBar
            value={questionNumber - 1}
            max={questionCount}
            tone={isClassic ? 'sun' : 'mint'}
          />
          <p className="font-display text-[19px] font-extrabold">
            <span className="sr-only">
              Question {questionNumber} sur {questionCount}
            </span>
            <span aria-hidden="true">
              {questionNumber}/{questionCount}
            </span>
          </p>
          <SoundToggle />
        </div>
      </ScreenHeader>

      {isClassic ? (
        <div className="flex min-h-44 flex-1 motion-safe:animate-drop-in flex-col items-center justify-center rounded-[30px] bg-white p-6 text-center short:min-h-16 short:py-2 text-night shadow-[0_8px_0_var(--color-cobalt-edge)]">
          {heading}
          {hint}
        </div>
      ) : (
        <MascotSpeech mood="thinking">
          {heading}
          {hint}
        </MascotSpeech>
      )}

      <ul
        aria-labelledby="question-text"
        className={
          hasTiles
            ? 'mt-1 grid grid-cols-2 gap-x-3 gap-y-5'
            : 'mt-1 flex flex-col gap-3 short:grid short:grid-cols-2'
        }
      >
        {question.answers.map(({ id, text }, index) => {
          const option = {
            index,
            text,
            isSelected: (isAnswered ? question.selectedAnswerIds : checkedIds).includes(id),
            isLocked: isAnswered || isBusy,
            onPick: () => {
              pick(id);
            },
          };
          const corrected = correction?.answers.find((answer) => answer.id === id);
          return (
            <AnswerItem key={id} index={index}>
              {hasTiles ? (
                <AnswerTile {...option} isLocked={isAnswered} />
              ) : (
                <AnswerRow {...option} isMultiple={isMultiple} {...describeCorrection(corrected)} />
              )}
            </AnswerItem>
          );
        })}
      </ul>

      {correction !== undefined ? (
        <CorrectionPanel
          correction={correction}
          nextLabel={nextLabel}
          isBusy={isBusy}
          onNext={onNext}
        />
      ) : (
        <ActionBar>
          {isAnswered && (
            <p ref={answeredRef} tabIndex={-1} className="mb-2 text-center">
              Réponse enregistrée.
            </p>
          )}
          <div className="flex flex-wrap-reverse items-center gap-x-3 gap-y-2 *:flex-1 *:whitespace-nowrap">
            <Button tone={isAnswered ? 'white' : 'link'} disabled={isBusy} onClick={onNext}>
              {isAnswered ? nextLabel : 'Passer sans répondre'}
            </Button>
            {isMultiple && !isAnswered && (
              <Button
                tone={isClassic ? 'white' : 'cobalt'}
                disabled={isBusy || checkedIds.length === 0}
                onClick={() => {
                  onAnswer(checkedIds);
                }}
              >
                Valider
              </Button>
            )}
          </div>
        </ActionBar>
      )}
    </>
  );
}

function describeCorrection(
  answer: { readonly isCorrect: boolean; readonly isSelected: boolean } | undefined,
): { readonly state?: AnswerState; readonly note?: string } {
  if (answer?.isCorrect === true) {
    return { state: 'right', note: answer.isSelected ? 'Bien vu' : 'Bonne réponse' };
  }
  return answer?.isSelected === true
    ? { state: 'wrong', note: 'Votre réponse' }
    : answer === undefined
      ? {}
      : { state: 'idle' };
}
