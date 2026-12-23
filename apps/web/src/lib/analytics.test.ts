import { expect, it, vi } from 'vitest';
import { removeParameters, startAnalytics } from './analytics';

const inject = vi.hoisted(() => vi.fn());
vi.mock('@vercel/analytics', () => ({ inject }));

it('counts the visit without the parameters of its address', async () => {
  await startAnalytics();

  expect(inject).toHaveBeenCalledExactlyOnceWith({
    mode: 'production',
    beforeSend: removeParameters,
  });
  expect(
    removeParameters({ type: 'pageview', url: 'https://example.test/page?name=x#part' }),
  ).toEqual({ type: 'pageview', url: 'https://example.test/page' });
});
