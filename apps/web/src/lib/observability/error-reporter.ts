import type { LogContext } from './logger';

/** Service distant de suivi des erreurs. Une implémentation ne lève jamais d'exception. */
export interface ErrorReporter {
  report(error: unknown, context: LogContext): void;
}

export const disabledErrorReporter: ErrorReporter = {
  report: () => undefined,
};
