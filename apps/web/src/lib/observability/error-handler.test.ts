import { AppError } from '@fastqcm/domain';
import { describe, expect, it, vi } from 'vitest';
import { createErrorHandler, installGlobalErrorHandlers } from './error-handler';
import { disabledErrorReporter } from './error-reporter';
import { createLogger, type LogEntry } from './logger';

function setup() {
  const entries: LogEntry[] = [];
  const logger = createLogger({
    minimumLevel: 'debug',
    correlationId: 'run-1',
    sink: (entry) => entries.push(entry),
  });
  const reporter = { report: vi.fn() };
  return { entries, logger, reporter };
}

describe('createErrorHandler', () => {
  it('logs and reports an application error with its safe details', () => {
    const { entries, logger, reporter } = setup();
    const error = new AppError('demo/failed', { details: { attempt: 2 } });

    createErrorHandler({ logger, reporter })(error, 'application');

    const context = {
      attempt: 2,
      source: 'application',
      errorName: 'AppError',
      errorCode: 'demo/failed',
    };
    expect(entries).toMatchObject([{ level: 'error', event: 'error.unexpected', context }]);
    expect(reporter.report).toHaveBeenCalledWith(error, context);
  });

  it('never logs the message of an unknown error', () => {
    const { entries, logger } = setup();
    const handleError = createErrorHandler({ logger, reporter: disabledErrorReporter });

    handleError(new SyntaxError('private content'), 'react');
    handleError('private content', 'promise');

    expect(entries.map((entry) => entry.context)).toEqual([
      { source: 'react', errorName: 'SyntaxError' },
      { source: 'promise', errorName: 'string' },
    ]);
  });

  it('exposes the raw error only through the inspect option', () => {
    const { logger, reporter } = setup();
    const inspect = vi.fn();
    const error = new Error('raw');

    createErrorHandler({ logger, reporter, inspect })(error, 'react');

    expect(inspect).toHaveBeenCalledWith(error);
  });
});

describe('installGlobalErrorHandlers', () => {
  it('forwards uncaught errors and rejections until uninstalled', () => {
    const handleError = vi.fn();
    const uninstall = installGlobalErrorHandlers(window, handleError);
    const error = new Error('uncaught');
    const rejection = Object.assign(new Event('unhandledrejection'), { reason: 'rejected' });

    window.dispatchEvent(new ErrorEvent('error', { error }));
    window.dispatchEvent(new ErrorEvent('error'));
    window.dispatchEvent(rejection);
    uninstall();
    window.dispatchEvent(rejection);

    expect(handleError.mock.calls).toEqual([
      [error, 'window'],
      [new Error('Script error'), 'window'],
      ['rejected', 'promise'],
    ]);
  });
});
