import { presentSeries, type SeriesPresentation } from '@fastqcm/application';
import { useEffect, useState } from 'react';
import { describeError } from '../labels';
import type { AttemptServices } from './useAttempt';

/** Charge ce qu'il faut savoir de la série avant de choisir un mode. */
export function useSeriesPresentation({ attempts, onError }: AttemptServices, seriesId: string) {
  const [presentation, setPresentation] = useState<SeriesPresentation>();
  const [errorText, setErrorText] = useState<string>();

  useEffect(() => {
    let isCurrent = true;
    const fail = (error: unknown, code: string) => {
      if (isCurrent) {
        if (!code.startsWith('attempt/')) {
          onError(error);
        }
        setErrorText(describeError(code));
      }
    };
    presentSeries(attempts, seriesId).then(
      (result) => {
        if (!result.ok) {
          fail(result.error, result.error.code);
        } else if (isCurrent) {
          setPresentation(result.value);
        }
      },
      (error: unknown) => {
        fail(error, 'unexpected');
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [attempts, onError, seriesId]);

  return { presentation, errorText };
}
