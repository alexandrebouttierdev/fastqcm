import { describe, expect, it } from 'vitest';
import { AppError } from './app-error.ts';

describe('AppError', () => {
  it('uses its code as message so that no content leaks through it', () => {
    const error = new AppError('demo/failed', { cause: new Error('private content') });

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('AppError');
    expect(error.message).toBe('demo/failed');
    expect(error.details).toEqual({});
  });

  it('keeps the cause and the safe details', () => {
    const cause = new Error('origin');
    const error = new AppError('demo/failed', { cause, details: { attempt: 2 } });

    expect(error.cause).toBe(cause);
    expect(error.details).toEqual({ attempt: 2 });
  });

  it('does not define a cause when none is given', () => {
    expect('cause' in new AppError('demo/failed')).toBe(false);
  });
});
