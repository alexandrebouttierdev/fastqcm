import { expect, it, vi } from 'vitest';
import { createCloudClient } from './cloud-client.ts';

it('creates a client without contacting the server', async () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch');

  const client = createCloudClient({
    url: 'http://127.0.0.1:54321',
    publishableKey: 'sb_publishable_test',
  });

  const { data } = await client.auth.getSession();
  expect(data.session).toBeNull();
  await client.auth.stopAutoRefresh();
  expect(fetchSpy).not.toHaveBeenCalled();
});
