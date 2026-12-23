import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { filterEvent, isAnalyticsOn, setAnalyticsOn, startAnalytics } from './analytics';

const inject = vi.hoisted(() => vi.fn());
vi.mock('@vercel/analytics', () => ({ inject }));

beforeEach(() => {
  localStorage.clear();
  inject.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('visit statistics', () => {
  it('load nothing before an explicit agreement', async () => {
    expect(isAnalyticsOn()).toBe(false);
    await startAnalytics();
    expect(inject).not.toHaveBeenCalled();

    setAnalyticsOn(true);
    await startAnalytics();
    expect(inject).toHaveBeenCalledExactlyOnceWith({
      mode: 'production',
      beforeSend: filterEvent,
    });
  });

  it('send the page without its parameters, and nothing after a withdrawal', () => {
    const event = { type: 'pageview', url: 'https://example.test/page?name=x#part' } as const;
    expect(filterEvent(event)).toBeNull();

    setAnalyticsOn(true);
    expect(filterEvent(event)).toEqual({ type: 'pageview', url: 'https://example.test/page' });

    setAnalyticsOn(false);
    expect(filterEvent(event)).toBeNull();
  });

  it('keep the choice for the page when storage is refused', () => {
    const refuse = () => {
      throw new DOMException('refused', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);

    setAnalyticsOn(true);
    expect(isAnalyticsOn()).toBe(true);
    setAnalyticsOn(false);
    expect(isAnalyticsOn()).toBe(false);
  });
});
