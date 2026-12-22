import {
  abandonPlaying,
  leaveQuestion,
  pausePlaying,
  playSeries,
  submitAnswer,
  type AttemptDependencies,
  type AttemptView,
} from '@fastqcm/application';
import type { AppError, Result } from '@fastqcm/domain';
import { useCallback, useEffect, useState } from 'react';
import { describeError } from '../labels';

export interface AttemptServices {
  readonly attempts: AttemptDependencies;
  readonly onError: (error: unknown) => void;
}

/** Ouvre la partie de la série, puis enregistre chaque action avant de l'afficher. */
export function useAttempt(
  { attempts, onError }: AttemptServices,
  seriesId: string,
  onExit: () => void,
) {
  const [view, setView] = useState<AttemptView>();
  const [errorText, setErrorText] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);

  const showError = useCallback(
    (error: unknown) => {
      const code = isAppError(error) ? error.code : 'unexpected';
      // Un refus du moteur s'affiche ; une panne est aussi journalisée.
      if (!code.startsWith('attempt/')) {
        onError(error);
      }
      setErrorText(describeError(code));
    },
    [onError],
  );

  useEffect(() => {
    let isCurrent = true;
    // Répéter cet appel reprend la même partie : il ne peut pas en créer deux.
    playSeries(attempts, seriesId).then(
      (result) => {
        if (!isCurrent) {
          return;
        }
        if (result.ok) {
          setView(result.value);
        } else {
          showError(result.error);
        }
      },
      (error: unknown) => {
        if (isCurrent) {
          showError(error);
        }
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [attempts, seriesId, showError]);

  const run = async <TValue>(
    operation: () => Promise<Result<TValue, AppError>>,
    onSuccess: (value: TValue) => void,
  ) => {
    setIsBusy(true);
    setErrorText(undefined);
    try {
      const result = await operation();
      if (result.ok) {
        onSuccess(result.value);
      } else {
        showError(result.error);
      }
    } catch (error) {
      showError(error);
    } finally {
      setIsBusy(false);
    }
  };

  const current = view?.status === 'in_progress' ? view : undefined;

  return {
    view,
    errorText,
    isBusy,
    answer: async (answerIds: readonly string[]) => {
      if (current !== undefined) {
        const input = { questionId: current.question.id, answerIds };
        await run(() => submitAnswer(attempts, current.attemptId, input), setView);
      }
    },
    leaveCurrentQuestion: async () => {
      if (current !== undefined) {
        await run(() => leaveQuestion(attempts, current.attemptId, current.question.id), setView);
      }
    },
    abandon: async () => {
      if (current !== undefined) {
        await run(() => abandonPlaying(attempts, current.attemptId), onExit);
      }
    },
    /** Quitte toujours l'écran : sans pause enregistrée, la partie reste en cours et se reprend. */
    quit: async () => {
      if (current !== undefined) {
        await run(
          () => pausePlaying(attempts, current.attemptId),
          () => undefined,
        );
      }
      onExit();
    },
  };
}

function isAppError(error: unknown): error is AppError {
  return error instanceof Error && 'code' in error && typeof error.code === 'string';
}
