import type { UnfinishedAttempt } from '@fastqcm/application';
import { Button } from '@/components/ui/Button';
import { MascotSpeech } from '@/components/ui/MascotSpeech';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { unfinishedLabels } from '../labels';

export interface ResumeCardProps {
  readonly title: string;
  readonly attempt: UnfinishedAttempt;
  readonly isBusy: boolean;
  readonly onResume: () => void;
}

export function ResumeCard({ title, attempt, isBusy, onResume }: ResumeCardProps) {
  const { mode, doneCount, questionCount } = attempt;
  return (
    <section aria-labelledby="resume-title" className="flex flex-col gap-4">
      <MascotSpeech mood="happy">
        <p>On reprend ? {unfinishedLabels[mode]}</p>
        <h2 id="resume-title" className="mt-0.5 text-[22px]/tight">
          {title}
        </h2>
        <div className="mt-2.5 flex items-center gap-2.5">
          <ProgressBar value={doneCount} max={questionCount} tone="mint" />
          <span className="font-display font-bold">
            {doneCount}/{questionCount}
          </span>
        </div>
      </MascotSpeech>
      <Button tone="cobalt" isWide disabled={isBusy} onClick={onResume}>
        Reprendre la partie
      </Button>
    </section>
  );
}
