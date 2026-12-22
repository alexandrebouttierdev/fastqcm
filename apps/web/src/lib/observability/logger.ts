export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/** Valeurs simples uniquement, pour empêcher la journalisation de contenus complets. */
export type LogContext = Readonly<Record<string, string | number | boolean | undefined>>;

export interface LogEntry {
  readonly timestamp: string;
  readonly level: LogLevel;
  /** Nom stable de l'évènement, par exemple `local_database.opened`. */
  readonly event: string;
  /** Identifiant aléatoire du lancement, sans lien avec le compte. */
  readonly correlationId: string;
  readonly context: LogContext;
}

export type LogSink = (entry: LogEntry) => void;
export type Logger = Readonly<Record<LogLevel, (event: string, context?: LogContext) => void>>;

export interface LoggerOptions {
  readonly minimumLevel: LogLevel;
  readonly sink: LogSink;
  readonly correlationId: string;
  readonly now?: () => Date;
}

const severities: Readonly<Record<LogLevel, number>> = { debug: 0, info: 1, warn: 2, error: 3 };

/** Filet de sécurité : les clés sensibles listées dans docs/SECURITY.md § 8. */
export const SENSITIVE_KEYS =
  /password|passphrase|token|secret|authorization|cookie|session|e-?mail|content|payload|api_?key/i;

export function redact(context: LogContext): LogContext {
  return Object.fromEntries(
    Object.entries(context).map(([key, value]) => [
      key,
      SENSITIVE_KEYS.test(key) ? '[REDACTED]' : value,
    ]),
  );
}

export function createLogger(options: LoggerOptions): Logger {
  const { minimumLevel, sink, correlationId, now = () => new Date() } = options;

  const log =
    (level: LogLevel) =>
    (event: string, context: LogContext = {}) => {
      if (severities[level] < severities[minimumLevel]) {
        return;
      }
      sink({
        timestamp: now().toISOString(),
        level,
        event,
        correlationId,
        context: redact(context),
      });
    };

  return { debug: log('debug'), info: log('info'), warn: log('warn'), error: log('error') };
}

export const consoleSink: LogSink = (entry) => {
  // eslint-disable-next-line no-console -- seul point de sortie vers la console
  console[entry.level](entry.event, entry);
};
