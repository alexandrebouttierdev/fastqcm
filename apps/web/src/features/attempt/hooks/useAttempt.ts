import {
  abandonPlaying,
  flagForReview,
  handInCopy,
  leaveQuestion,
  openQuestion,
  pausePlaying,
  playSeries,
  replayAttempt,
  setPlayingVisible,
  submitAnswer,
  toggleExamAnswer,
  type AttemptDependencies,
  type AttemptView,
} from '@fastqcm/application';
import type { AppError, AttemptMode, Result } from '@fastqcm/domain';
import { useCallback, useEffect, useRef, useState } from 'react';
import { describeError } from '../labels';

export interface AttemptServices {
  readonly attempts: AttemptDependencies;
  readonly onError: (error: unknown) => void;
}

type AttemptUpdate = Promise<Result<AttemptView, AppError>>;

/**
 * Ouvre la partie de la série, puis enregistre chaque action avant de l'afficher. Sans mode, elle ne
 * fait que reprendre une partie existante.
 */
export function useAttempt(
  { attempts, onError }: AttemptServices,
  seriesId: string,
  mode: AttemptMode | undefined,
  onExit: () => void,
) {
  const [view, setView] = useState<AttemptView>();
  const [errorText, setErrorText] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);
  const isRunning = useRef(false);
  /** Dernière partie enregistrée, connue avant son affichage. */
  const savedView = useRef<AttemptView>(undefined);
  const examActions = useRef(Promise.resolve());

  const show = useCallback((saved: AttemptView) => {
    savedView.current = saved;
    setView(saved);
  }, []);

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
    playSeries(attempts, seriesId, mode).then(
      (result) => {
        if (!isCurrent) {
          return;
        }
        if (result.ok) {
          show(result.value);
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
  }, [attempts, seriesId, mode, show, showError]);

  const run = async <TValue>(
    operation: () => Promise<Result<TValue, AppError>>,
    onSuccess: (value: TValue) => void,
  ) => {
    // Une action à la fois : la suivante partirait d'une question déjà changée.
    if (isRunning.current) {
      return;
    }
    isRunning.current = true;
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
      isRunning.current = false;
      setIsBusy(false);
    }
  };

  const current = view?.status === 'in_progress' ? view : undefined;
  const attemptId = current?.attemptId;

  useEffect(() => {
    if (attemptId === undefined) {
      return;
    }
    const followVisibility = () => {
      setPlayingVisible(attempts, attemptId, !document.hidden).then((result) => {
        if (!result.ok) {
          showError(result.error);
        }
      }, showError);
    };
    document.addEventListener('visibilitychange', followVisibility);
    return () => {
      document.removeEventListener('visibilitychange', followVisibility);
    };
  }, [attempts, attemptId, showError]);

  /**
   * Examen : les réponses restent actives pendant l'enregistrement, les actions rapides attendent
   * donc leur tour. Celle qui vise une question déjà quittée n'a plus d'objet.
   */
  const runInTurn = (operation: (attemptId: string, questionId: string) => AttemptUpdate) => {
    const questionId = current?.question.id;
    examActions.current = examActions.current.then(async () => {
      const saved = savedView.current;
      if (saved?.status === 'in_progress' && saved.question.id === questionId) {
        await run(() => operation(saved.attemptId, questionId), show);
      }
    });
    return examActions.current;
  };

  return {
    view,
    errorText,
    isBusy,
    answer: async (answerIds: readonly string[]) => {
      if (current !== undefined) {
        const input = { questionId: current.question.id, answerIds };
        await run(() => submitAnswer(attempts, current.attemptId, input), show);
      }
    },
    leaveCurrentQuestion: async () => {
      if (current !== undefined) {
        await run(() => leaveQuestion(attempts, current.attemptId, current.question.id), show);
      }
    },
    toggleAnswer: (answerId: string) =>
      runInTurn((id, questionId) => toggleExamAnswer(attempts, id, { questionId, answerId })),
    openQuestion: (targetQuestionId: string) =>
      runInTurn((id, questionId) => openQuestion(attempts, id, { questionId, targetQuestionId })),
    flag: (isFlagged: boolean) =>
      runInTurn((id, questionId) => flagForReview(attempts, id, { questionId, isFlagged })),
    handIn: () => runInTurn((id, questionId) => handInCopy(attempts, id, questionId)),
    replay: async () => {
      if (view?.status === 'completed') {
        await run(() => replayAttempt(attempts, view.attemptId), show);
      }
    },
    abandon: async () => {
      await examActions.current;
      if (current !== undefined) {
        await run(() => abandonPlaying(attempts, current.attemptId), onExit);
      }
    },
    /** Quitte toujours l'écran : sans pause enregistrée, la partie reste en cours et se reprend. */
    quit: async () => {
      await examActions.current;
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
