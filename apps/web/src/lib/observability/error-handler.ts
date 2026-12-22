import { AppError } from '@fastqcm/domain';
import type { ErrorReporter } from './error-reporter';
import type { LogContext, Logger } from './logger';

export type ErrorSource = 'window' | 'promise' | 'react' | 'application';
export type ErrorHandler = (error: unknown, source: ErrorSource) => void;

export interface ErrorHandlerOptions {
  readonly logger: Logger;
  readonly reporter: ErrorReporter;
  /** Affichage de l'erreur brute, réservé au développement local. */
  readonly inspect?: (error: unknown) => void;
}

/** Point de passage unique des erreurs inattendues : journalisation puis suivi distant. */
export function createErrorHandler({
  logger,
  reporter,
  inspect,
}: ErrorHandlerOptions): ErrorHandler {
  return (error, source) => {
    const context = describeError(error, source);
    logger.error('error.unexpected', context);
    reporter.report(error, context);
    inspect?.(error);
  };
}

export function installGlobalErrorHandlers(target: Window, handleError: ErrorHandler): () => void {
  const onError = (event: ErrorEvent) => {
    handleError((event.error as unknown) ?? new Error('Script error'), 'window');
  };
  const onRejection = (event: PromiseRejectionEvent) => {
    handleError(event.reason, 'promise');
  };

  target.addEventListener('error', onError);
  target.addEventListener('unhandledrejection', onRejection);
  return () => {
    target.removeEventListener('error', onError);
    target.removeEventListener('unhandledrejection', onRejection);
  };
}

/** Le message n'est pas repris : il peut contenir du contenu utilisateur. */
function describeError(error: unknown, source: ErrorSource): LogContext {
  if (error instanceof AppError) {
    return { ...error.details, source, errorName: error.name, errorCode: String(error.code) };
  }
  return { source, errorName: error instanceof Error ? error.name : typeof error };
}
