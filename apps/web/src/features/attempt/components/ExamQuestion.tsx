import type { ExamAttempt } from '@fastqcm/application';
import { ActionBar } from '@/components/layout/ActionBar';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { useScreenEntry } from '@/hooks/useScreenEntry';
import { AnswerItem } from './AnswerItem';
import { AnswerRow } from './AnswerOption';

export interface ExamQuestionProps {
  readonly attempt: ExamAttempt;
  readonly isBusy: boolean;
  readonly onAnswer: (answerIds: readonly string[]) => void;
  readonly onOpen: (questionId: string) => void;
  readonly onFlag: (isFlagged: boolean) => void;
  readonly onShowCopy: () => void;
  readonly onLeave: () => void;
}

/**
 * Chaque choix est enregistré aussitôt et reste modifiable. Les réponses ne sont pas désactivées
 * pendant l'enregistrement : le clavier perdrait sa place à chaque choix.
 */
export function ExamQuestion({
  attempt,
  isBusy,
  onAnswer,
  onOpen,
  onFlag,
  onShowCopy,
  onLeave,
}: ExamQuestionProps) {
  const { question, questionNumber, questionCount, isFlagged, copy } = attempt;
  const headingRef = useScreenEntry();
  const isMultiple = question.type === 'multiple_choice';
  const selected = question.selectedAnswerIds;
  const previous = copy[questionNumber - 2];
  const next = copy[questionNumber];

  const pick = (id: string) => {
    if (selected.includes(id)) {
      onAnswer(selected.filter((selectedId) => selectedId !== id));
    } else {
      onAnswer(isMultiple ? [...selected, id] : [id]);
    }
  };

  return (
    <>
      <ScreenHeader>
        <div className="-ml-2 flex flex-1 items-center justify-between gap-2">
          <IconButton icon="close" label="Quitter la partie" disabled={isBusy} onClick={onLeave} />
          <p className="text-center font-display text-[19px]/tight font-extrabold">
            Question {questionNumber} sur {questionCount}
          </p>
          <button
            type="button"
            aria-pressed={isFlagged}
            onClick={() => {
              onFlag(!isFlagged);
            }}
            className="relief flex min-h-12 cursor-pointer items-center gap-1.5 rounded-2xl bg-surface px-3 font-display text-base whitespace-nowrap font-extrabold [--edge:var(--exam-edge)] aria-pressed:bg-ink aria-pressed:text-page"
          >
            <Icon name="flag" size={18} />À revoir
          </button>
        </div>
      </ScreenHeader>

      <div className="my-auto flex flex-col gap-5">
        <div className="motion-safe:animate-drop-in rounded-[28px] bg-surface px-5 py-6 text-center shadow-[0_7px_0_var(--exam-edge)]">
          <h1
            id="question-text"
            ref={headingRef}
            tabIndex={-1}
            className="text-[29px]/tight text-balance whitespace-pre-wrap"
          >
            {question.text}
          </h1>
          <p className="mt-2">
            {isMultiple
              ? 'Plusieurs réponses possibles'
              : 'Une réponse, à choisir de nouveau pour l’effacer'}
          </p>
        </div>
        <ul aria-labelledby="question-text" className="flex flex-col gap-3.5">
          {question.answers.map(({ id, text }, index) => (
            <AnswerItem key={id} index={index}>
              <AnswerRow
                index={index}
                text={text}
                isSelected={selected.includes(id)}
                isLocked={false}
                isMultiple={isMultiple}
                onPick={() => {
                  pick(id);
                }}
              />
            </AnswerItem>
          ))}
        </ul>
      </div>

      <ActionBar>
        <nav aria-label="Questions" className="flex items-center gap-3 max-[359px]:gap-2">
          <StepButton icon="back" label="Question précédente" target={previous} onOpen={onOpen} />
          <div className="flex-1">
            <Button tone="ink" isWide onClick={onShowCopy}>
              <span className="max-[359px]:hidden">
                <Icon name="copy" />
              </span>
              <span className="whitespace-nowrap">
                Ma copie : {copy.filter(({ isAnswered }) => isAnswered).length}/{questionCount}
              </span>
            </Button>
          </div>
          <StepButton icon="next" label="Question suivante" target={next} onOpen={onOpen} />
        </nav>
      </ActionBar>
    </>
  );
}

interface StepButtonProps {
  readonly icon: 'back' | 'next';
  readonly label: string;
  readonly target: ExamAttempt['copy'][number] | undefined;
  readonly onOpen: (questionId: string) => void;
}

function StepButton({ icon, label, target, onOpen }: StepButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={target === undefined}
      onClick={() => {
        if (target !== undefined) {
          onOpen(target.questionId);
        }
      }}
      className="relief flex size-13 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-surface [--edge:var(--exam-edge)] disabled:cursor-default disabled:opacity-50"
    >
      <Icon name={icon} size={26} />
    </button>
  );
}
