import { describe, expect, it, vi } from 'vitest';
import { consoleSink, createLogger, type LogEntry, type LogLevel } from './logger';

function setup(minimumLevel: LogLevel) {
  const entries: LogEntry[] = [];
  const logger = createLogger({
    minimumLevel,
    correlationId: 'run-1',
    now: () => new Date('2026-01-01T00:00:00.000Z'),
    sink: (entry) => entries.push(entry),
  });
  return { entries, logger };
}

describe('createLogger', () => {
  it('writes structured entries', () => {
    const { entries, logger } = setup('debug');

    logger.info('app.started', { version: '0.1.0' });

    expect(entries).toEqual([
      {
        timestamp: '2026-01-01T00:00:00.000Z',
        level: 'info',
        event: 'app.started',
        correlationId: 'run-1',
        context: { version: '0.1.0' },
      },
    ]);
  });

  it('drops entries below the minimum level', () => {
    const { entries, logger } = setup('warn');

    logger.debug('a');
    logger.info('b');
    logger.warn('c');
    logger.error('d');

    expect(entries.map((entry) => entry.event)).toEqual(['c', 'd']);
  });

  it('redacts sensitive keys', () => {
    const { entries, logger } = setup('debug');

    logger.warn('auth.failed', { userEmail: 'a@b.fr', accessToken: 'x', attempt: 2 });

    expect(entries[0]?.context).toEqual({
      userEmail: '[REDACTED]',
      accessToken: '[REDACTED]',
      attempt: 2,
    });
  });
});

it('sends entries to the console method of their level', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const { entries, logger } = setup('debug');
  logger.warn('something.odd');

  entries.forEach(consoleSink);

  expect(warn).toHaveBeenCalledWith('something.odd', entries[0]);
});
