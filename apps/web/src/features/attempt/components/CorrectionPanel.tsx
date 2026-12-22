import type { CorrectedQuestion } from '@fastqcm/application';
import type { QuestionOutcome } from '@fastqcm/domain';
import { useLayoutEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Mascot, type MascotMood } from '@/components/ui/Mascot';
import { formatNumber } from '../labels';

interface Reaction {
  readonly title: string;
  readonly mood: MascotMood;
}

/** Une question sans réponse n'est corrigée qu'à la fin : elle n'atteint jamais ce panneau. */
const reactions: Readonly<Record<Exclude<QuestionOutcome, 'unanswered'>, Reaction>> = {
  correct: { title: 'Bien joué !', mood: 'cheering' },
  partially_correct: { title: 'Presque !', mood: 'happy' },
  incorrect: { title: 'Pas cette fois', mood: 'sorry' },
};

export interface CorrectionPanelProps {
  readonly correction: CorrectedQuestion;
  readonly nextLabel: string;
  readonly isBusy: boolean;
  readonly onNext: () => void;
}

/** Entraînement : réaction à la réponse qui vient d'être validée. */
export function CorrectionPanel({ correction, nextLabel, isBusy, onNext }: CorrectionPanelProps) {
  const { outcome, score, maxScore, explanation } = correction;
  const { title, mood } = reactions[outcome === 'unanswered' ? 'incorrect' : outcome];
  const isWrong = mood === 'sorry';
  const headingRef = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section
      aria-labelledby="reaction-title"
      className={`-mx-4 mt-auto -mb-8 flex flex-col gap-4 rounded-t-[32px] px-5 pt-5 pb-8 motion-safe:animate-rise sm:mx-0 sm:mb-0 sm:rounded-[32px] ${isWrong ? 'bg-ko-soft' : 'bg-ok-soft'}`}
    >
      <div className="flex items-center gap-3.5">
        <Mascot mood={mood} size={96} />
        <div className="min-w-0 flex-1">
          <h2
            id="reaction-title"
            ref={headingRef}
            tabIndex={-1}
            className={`text-[27px]/tight ${isWrong ? 'text-ko' : 'text-ok'}`}
          >
            {title}
          </h2>
          {outcome === 'partially_correct' && (
            <p className="mt-1 font-bold">
              {formatNumber(score)} / {formatNumber(maxScore)} points
            </p>
          )}
          {explanation !== undefined && (
            <p className="mt-1 wrap-anywhere whitespace-pre-wrap">{explanation}</p>
          )}
        </div>
      </div>
      <Button tone={isWrong ? 'ko' : 'ok'} isWide disabled={isBusy} onClick={onNext}>
        {nextLabel}
      </Button>
    </section>
  );
}
