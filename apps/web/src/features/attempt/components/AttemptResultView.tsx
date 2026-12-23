import type { AttemptResult, CorrectedQuestion } from '@fastqcm/application';
import type { QuestionOutcome } from '@fastqcm/domain';
import { useEffect, useRef } from 'react';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Mascot } from '@/components/ui/Mascot';
import { useScreenEntry } from '@/hooks/useScreenEntry';
import { playSound } from '@/lib/sounds';
import { usePlayEffect } from '../effects/effects-context';
import { formatDuration, formatNumber, outcomeLabels } from '../labels';
import { AttemptAlert } from './AttemptAlert';
import { Confetti } from './Confetti';

const outcomeTones: Readonly<Record<QuestionOutcome, { className: string; icon?: IconName }>> = {
  correct: { className: 'border-ok bg-ok text-page', icon: 'check' },
  partially_correct: { className: 'border-sun-edge bg-sun text-night', icon: 'minus' },
  incorrect: { className: 'border-ko bg-ko text-page', icon: 'close' },
  unanswered: { className: 'border-muted' },
};

export interface AttemptResultViewProps {
  readonly result: AttemptResult;
  readonly errorText: string | undefined;
  readonly isBusy: boolean;
  readonly onReplay: () => void;
  readonly onExit: () => void;
}

export function AttemptResultView({
  result,
  errorText,
  isBusy,
  onReplay,
  onExit,
}: AttemptResultViewProps) {
  const { passed, percentage, score, maxScore, passThreshold, elapsedMs, questions } = result;
  const correctionRef = useRef<HTMLHeadingElement>(null);
  const headingRef = useScreenEntry();
  const play = usePlayEffect();
  useEffect(() => {
    playSound(passed ? 'win' : 'lose');
    if (passed) {
      play({ kind: 'rain' });
    }
  }, [play, passed]);

  return (
    <PageShell>
      <section className="relative -mx-4 -mt-4 flex flex-col items-center overflow-hidden rounded-b-[40px] bg-cobalt px-5 pt-10 pb-15 text-center text-white sm:mx-0 sm:mt-0 sm:rounded-[40px]">
        {passed && <Confetti />}
        <div className="relative">
          <Mascot mood={passed ? 'cheering' : 'happy'} size={176} />
        </div>
        <h1 ref={headingRef} tabIndex={-1} className="relative mt-4 text-[42px]/none">
          {passed ? 'Seuil atteint !' : 'Seuil non atteint'}
        </h1>
        <p className="relative mt-2 wrap-anywhere">
          {result.title} · il fallait {formatNumber(passThreshold)}&nbsp;%
        </p>
      </section>

      <dl className="relative -mt-14 grid grid-cols-3 gap-2.5 px-1 text-center text-night sm:px-6">
        <Statistic label="Réussite" tone="bg-sun [--edge:var(--color-sun-edge)]">
          {formatNumber(percentage)}&nbsp;%
        </Statistic>
        <Statistic label="Points" tone="bg-mint [--edge:var(--color-mint-edge)]">
          {formatNumber(score)}/{formatNumber(maxScore)}
        </Statistic>
        <Statistic label="Durée" tone="bg-sky [--edge:var(--color-sky-edge)]">
          {formatDuration(elapsedMs)}
        </Statistic>
      </dl>

      <section aria-labelledby="copy-title">
        <h2 id="copy-title" className="text-[21px]">
          Votre copie corrigée
        </h2>
        <ol className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(30px,1fr))] gap-1.5">
          {questions.map(({ id, outcome }, index) => (
            <li key={id} className="flex justify-center">
              <OutcomeMark
                outcome={outcome}
                label={`Question ${String(index + 1)}, ${outcomeLabels[outcome].toLowerCase()}`}
              />
            </li>
          ))}
        </ol>
        <p className="mt-3 text-base">{summarize(questions)}</p>
      </section>

      <Button
        tone="cobalt"
        isWide
        onClick={() => {
          correctionRef.current?.focus();
          correctionRef.current?.scrollIntoView();
        }}
      >
        Lire la correction
      </Button>
      <Button isWide disabled={isBusy} onClick={onReplay}>
        Rejouer
      </Button>
      <AttemptAlert text={errorText} />
      <Button tone="link" isWide onClick={onExit}>
        Retour à la bibliothèque
      </Button>

      <section aria-labelledby="correction-title" className="flex flex-col gap-4">
        <h2 id="correction-title" ref={correctionRef} tabIndex={-1} className="pt-4 text-2xl">
          Correction
        </h2>
        {questions.map((question, index) => (
          <Correction key={question.id} question={question} number={index + 1} />
        ))}
      </section>
      {questions.length > 1 && (
        <Button isWide onClick={onExit}>
          Terminer
        </Button>
      )}
    </PageShell>
  );
}

/** « 15 correctes, 3 incorrectes » : seuls les cas présents sont cités. */
function summarize(questions: readonly CorrectedQuestion[]): string {
  const outcomes = ['correct', 'partially_correct', 'incorrect', 'unanswered'] as const;
  return outcomes
    .flatMap((outcome) => {
      const count = questions.filter((question) => question.outcome === outcome).length;
      const label = outcomeLabels[outcome].toLowerCase();
      const plural = outcome === 'unanswered' ? label : `${label}s`;
      return count === 0 ? [] : `${String(count)} ${count > 1 ? plural : label}`;
    })
    .join(', ');
}

interface StatisticProps {
  readonly label: string;
  readonly tone: string;
  readonly children: React.ReactNode;
}

function Statistic({ label, tone, children }: StatisticProps) {
  return (
    <div
      className={`rounded-[22px] px-1.5 py-3 motion-safe:animate-pop-in shadow-[0_6px_0_var(--edge)] ${tone}`}
    >
      <dt className="text-[15px]">{label}</dt>
      <dd className="font-display text-[21px]/tight font-extrabold sm:text-2xl/tight">
        {children}
      </dd>
    </div>
  );
}

function OutcomeMark({
  outcome,
  label,
}: {
  readonly outcome: QuestionOutcome;
  readonly label?: string;
}) {
  const { className, icon } = outcomeTones[outcome];
  return (
    <span
      {...(label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
      className={`flex size-7.5 shrink-0 items-center justify-center rounded-full border-2 ${className}`}
    >
      {icon !== undefined && <Icon name={icon} size={17} />}
    </span>
  );
}

interface CorrectionProps {
  readonly question: CorrectedQuestion;
  readonly number: number;
}

function Correction({ question, number }: CorrectionProps) {
  const titleId = `correction-${String(number)}`;
  const { outcome, score, maxScore, answers, explanation } = question;
  return (
    <article
      aria-labelledby={titleId}
      className="rounded-3xl border-2 border-b-[6px] border-line bg-surface p-4"
    >
      <div className="flex gap-3">
        <OutcomeMark outcome={outcome} />
        <div className="min-w-0">
          <h3 id={titleId} className="text-lg/tight whitespace-pre-wrap">
            {number}. {question.text}
          </h3>
          <p className="mt-1 text-[15px] text-muted">
            {outcomeLabels[outcome]} · {formatNumber(score)} / {formatNumber(maxScore)}
          </p>
        </div>
      </div>
      <ul className="mt-3 flex flex-col gap-1.5">
        {answers.map(({ id, text, isCorrect, isSelected }) => (
          <li
            key={id}
            className={`flex flex-wrap items-baseline justify-between gap-x-3 rounded-xl px-3 py-2 ${toAnswerTone(isCorrect, isSelected)}`}
          >
            <span className="min-w-0 wrap-anywhere whitespace-pre-wrap">{text}</span>
            <strong className="text-[15px]">
              {[
                ...(isCorrect ? ['Bonne réponse'] : []),
                ...(isSelected ? ['Votre réponse'] : []),
              ].join(' · ')}
            </strong>
          </li>
        ))}
      </ul>
      {explanation !== undefined && (
        <p className="mt-3 wrap-anywhere whitespace-pre-wrap">{explanation}</p>
      )}
    </article>
  );
}

function toAnswerTone(isCorrect: boolean, isSelected: boolean): string {
  if (isCorrect) {
    return 'bg-ok-soft';
  }
  return isSelected ? 'bg-ko-soft' : '';
}
