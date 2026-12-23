import type { LibraryDependencies } from '@fastqcm/application';
import { LocalDatabase, LocalLibraryStore, openLocalDatabase } from '@fastqcm/data/local';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { parseEnvironment } from '@/app/config/environment';
import type { AttemptServices } from '@/features/attempt';
import type { LibraryServices } from '@/features/library';
import { startAnalytics } from '@/lib/analytics';
import { createBugsnagReporter } from '@/lib/observability/bugsnag-reporter';
import { createErrorHandler, installGlobalErrorHandlers } from '@/lib/observability/error-handler';
import { disabledErrorReporter } from '@/lib/observability/error-reporter';
import { consoleSink, createLogger } from '@/lib/observability/logger';
import '@/styles/index.css';

// Racine de composition : seul endroit où les implémentations sont choisies et assemblées.
const environmentResult = parseEnvironment(import.meta.env);
if (!environmentResult.ok) {
  // Déjà contrôlé par vite.config.ts : ne peut survenir qu'avec un build altéré.
  throw environmentResult.error;
}
const environment = environmentResult.value;

const logger = createLogger({
  minimumLevel: environment.logLevel,
  sink: consoleSink,
  correlationId: crypto.randomUUID(),
});

const reporter =
  environment.bugsnagApiKey === undefined
    ? disabledErrorReporter
    : createBugsnagReporter({
        apiKey: environment.bugsnagApiKey,
        appVersion: __APP_VERSION__,
        releaseStage: environment.name,
        onUnavailable: () => {
          logger.warn('error_reporter.unavailable');
        },
      });

const handleError = createErrorHandler({
  logger,
  reporter,
  // eslint-disable-next-line no-console -- erreur brute visible en développement uniquement
  ...(import.meta.env.DEV && { inspect: console.error }),
});
installGlobalErrorHandlers(window, handleError);

// Seul l'espace sans compte existe tant que la connexion n'est pas développée.
const database = new LocalDatabase({ kind: 'guest' });
const openDatabase = async () => {
  const result = await openLocalDatabase(database);
  if (!result.ok) {
    handleError(result.error, 'application');
  }
  return result;
};

const library: LibraryDependencies = {
  store: new LocalLibraryStore(database),
  generateId: () => crypto.randomUUID(),
  now: () => new Date(),
};
const handleApplicationError = (error: unknown) => {
  handleError(error, 'application');
};
const libraryServices: LibraryServices = {
  library,
  requestPersistentStorage: async () => navigator.storage.persist(),
  onError: handleApplicationError,
};
const attemptServices: AttemptServices = {
  attempts: { ...library, random: Math.random },
  onError: handleApplicationError,
};

const container = document.getElementById('root');
if (container === null) {
  throw new Error('Root element not found');
}

createRoot(container, {
  onCaughtError: (error) => {
    handleError(error, 'react');
  },
  onUncaughtError: (error) => {
    handleError(error, 'react');
  },
}).render(
  <StrictMode>
    <App
      version={__APP_VERSION__}
      environmentName={environment.name}
      hasVisitStatistics={environment.hasVisitStatistics}
      openLocalDatabase={openDatabase}
      libraryServices={libraryServices}
      attemptServices={attemptServices}
      onError={handleApplicationError}
    />
  </StrictMode>,
);

if (environment.hasVisitStatistics) {
  startAnalytics().catch(handleApplicationError);
}

logger.info('app.started', { version: __APP_VERSION__, environment: environment.name });
