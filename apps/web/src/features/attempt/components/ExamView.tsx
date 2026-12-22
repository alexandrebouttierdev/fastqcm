import type { ExamAttempt } from '@fastqcm/application';
import { useState } from 'react';
import { CopyView } from './CopyView';
import { ExamQuestion, type ExamQuestionProps } from './ExamQuestion';

export interface ExamViewProps extends Omit<ExamQuestionProps, 'onOpen' | 'onShowCopy'> {
  readonly attempt: ExamAttempt;
  readonly onOpen: (questionId: string) => Promise<void>;
  readonly onHandIn: () => void;
}

/** Mode examen : une question, ou la copie entière pour circuler et la rendre. */
export function ExamView({ onOpen, onHandIn, ...props }: ExamViewProps) {
  const [isCopyOpen, setIsCopyOpen] = useState(false);
  const { attempt, isBusy } = props;

  return isCopyOpen ? (
    <CopyView
      attempt={attempt}
      isBusy={isBusy}
      onOpen={(questionId) => {
        void onOpen(questionId).then(() => {
          setIsCopyOpen(false);
        });
      }}
      onHandIn={onHandIn}
    />
  ) : (
    <ExamQuestion
      key={attempt.question.id}
      {...props}
      onOpen={(questionId) => void onOpen(questionId)}
      onShowCopy={() => {
        setIsCopyOpen(true);
      }}
    />
  );
}
