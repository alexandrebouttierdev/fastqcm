import { AppError } from '@fastqcm/domain';
import type { BrowserConfig, Event as BugsnagEvent } from '@bugsnag/js';
import type { ErrorReporter } from './error-reporter';
import { SENSITIVE_KEYS } from './logger';

export interface BugsnagReporterOptions {
  readonly apiKey: string;
  readonly appVersion: string;
  readonly releaseStage: string;
  readonly onUnavailable: () => void;
}

/** Erreurs dont le message est produit par le moteur JavaScript, sans donnée de l'application. */
const ENGINE_ERRORS = [TypeError, ReferenceError, RangeError];

/** Charge Bugsnag à la demande ; les erreurs survenues entre-temps sont envoyées ensuite. */
export function createBugsnagReporter(options: BugsnagReporterOptions): ErrorReporter {
  const client = import('@bugsnag/js').then(({ default: bugsnag }) =>
    bugsnag.createClient(createBugsnagConfig(options)),
  );
  client.catch(options.onUnavailable);

  return {
    report: (error, context) => {
      client
        .then((activeClient) => {
          activeClient.notify(
            error instanceof Error ? error : new Error('Non-error thrown'),
            (event) => {
              event.unhandled = context.source !== 'application';
              event.addMetadata('application', { ...context });
            },
          );
        })
        // L'indisponibilité est déjà signalée une fois par onUnavailable.
        .catch(() => undefined);
    },
  };
}

/** Ni session, ni fil d'Ariane, ni identifiant persistant : seules les erreurs sont suivies. */
export function createBugsnagConfig(options: BugsnagReporterOptions): BrowserConfig {
  return {
    apiKey: options.apiKey,
    appVersion: options.appVersion,
    releaseStage: options.releaseStage,
    autoDetectErrors: false,
    autoTrackSessions: false,
    collectUserIp: false,
    enabledBreadcrumbTypes: [],
    generateAnonymousId: false,
    logger: null,
    redactedKeys: [SENSITIVE_KEYS],
    onError: sanitizeEvent,
  };
}

/** Retire tout ce qui pourrait contenir du contenu de QCM ou une donnée personnelle. */
export function sanitizeEvent(event: BugsnagEvent): void {
  const original: unknown = event.originalError;

  // Les causes chaînées peuvent citer une donnée importée ou une réponse serveur.
  event.errors = event.errors.slice(0, 1);
  if (!hasSafeMessage(original)) {
    event.errors.forEach((error) => {
      error.errorMessage = '[REDACTED]';
    });
  }

  event.breadcrumbs = [];
  event.setUser();
  const url = event.request.url;
  event.request = url === undefined ? {} : { url: url.replace(/[?#].*$/, '') };
}

function hasSafeMessage(error: unknown): boolean {
  return error instanceof AppError || ENGINE_ERRORS.some((errorType) => error instanceof errorType);
}
