import { AppError } from '@fastqcm/domain';
import { describe, expect, it, vi } from 'vitest';
import { createBugsnagReporter, type BugsnagReporterOptions } from './bugsnag-reporter';

const options: BugsnagReporterOptions = {
  apiKey: '0'.repeat(32),
  appVersion: '0.1.0',
  releaseStage: 'test',
  onUnavailable: vi.fn(),
};

interface Payload {
  events: {
    unhandled: boolean;
    exceptions: { errorClass: string; message: string }[];
    breadcrumbs: unknown[];
    metaData: Record<string, Record<string, unknown>>;
    request: Record<string, unknown>;
    user: Record<string, unknown>;
  }[];
}

/** Utilise la vraie bibliothèque et n'intercepte que l'envoi réseau. */
async function captureRequest(
  error: unknown,
  context = {},
): Promise<{ raw: string; event: Payload['events'][number] }> {
  const bodies: string[] = [];
  vi.spyOn(XMLHttpRequest.prototype, 'open').mockImplementation(() => undefined);
  vi.spyOn(XMLHttpRequest.prototype, 'setRequestHeader').mockImplementation(() => undefined);
  vi.spyOn(XMLHttpRequest.prototype, 'send').mockImplementation((body) => {
    bodies.push(body as string);
  });
  window.history.replaceState(null, '', '/page?email=a@b.fr#access_token=abc');

  createBugsnagReporter(options).report(error, context);

  await vi.waitFor(() => {
    expect(bodies).toHaveLength(1);
  });
  const raw = bodies[0] ?? '';
  const event = (JSON.parse(raw) as Payload).events[0];
  if (event === undefined) {
    throw new Error('No event sent');
  }
  return { raw, event };
}

describe('createBugsnagReporter', () => {
  it('sends an application error with its context', async () => {
    const { event } = await captureRequest(new AppError('demo/failed'), {
      source: 'application',
      attempt: 2,
      userEmail: 'a@b.fr',
    });

    expect(event.exceptions).toMatchObject([{ errorClass: 'AppError', message: 'demo/failed' }]);
    expect(event.unhandled).toBe(false);
    expect(event.metaData.application).toEqual({
      source: 'application',
      attempt: 2,
      userEmail: '[REDACTED]',
    });
  });

  it('removes causes, unsafe messages, url parameters, breadcrumbs and identity', async () => {
    const cause = new Error('private cause');
    const { raw, event } = await captureRequest(new SyntaxError('private content', { cause }), {
      source: 'window',
    });

    expect(event.exceptions).toMatchObject([{ errorClass: 'SyntaxError', message: '[REDACTED]' }]);
    expect(event.unhandled).toBe(true);
    expect(event.request).toEqual({
      url: `${window.location.origin}/page`,
      clientIp: '[REDACTED]',
    });
    expect(event.breadcrumbs).toEqual([]);
    expect(event.user).toEqual({ id: '[REDACTED]' });
    expect(raw).not.toMatch(/private|a@b\.fr|access_token/);
  });

  it('keeps the messages produced by the JavaScript engine', async () => {
    const { event } = await captureRequest(new TypeError('x is not a function'));

    expect(event.exceptions[0]?.message).toBe('x is not a function');
  });

  it('never sends a thrown value that is not an error', async () => {
    const { raw } = await captureRequest('private content');

    expect(raw).not.toContain('private content');
  });
});
