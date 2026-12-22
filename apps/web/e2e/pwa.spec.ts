import { expect, test } from '@playwright/test';

test('stays within its own path of the shared domain', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (request) => {
    if (!new URL(request.url()).pathname.startsWith('/fastqcm/')) outside.push(request.url());
  });
  await page.goto('./');
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  const manifestUrl = await page.evaluate(
    () => document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.href ?? '',
  );
  const manifest: unknown = await (await page.request.get(manifestUrl)).json();

  expect(new URL(scope).pathname).toBe('/fastqcm/');
  expect(manifest).toMatchObject({ start_url: '/fastqcm/', scope: '/fastqcm/' });
  expect(outside).toEqual([]);
});

test('is installable', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);

  const devtools = await context.newCDPSession(page);
  const { installabilityErrors } = await devtools.send('Page.getInstallabilityErrors');
  // Le contexte isolé de Playwright équivaut à une navigation privée : seule cette erreur est admise.
  expect(installabilityErrors.map((error) => error.errorId)).toEqual(['in-incognito']);
});

test('starts and stores data offline', async ({ page, context }) => {
  await page.goto('./');
  await expect(page.getByText('En ligne')).toBeVisible();
  await expect(page.getByText('Disponible', { exact: true })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);

  await context.setOffline(true);
  await page.reload();

  await expect(page.getByRole('heading', { name: 'FastQcm' })).toBeVisible();
  await expect(page.getByText('Hors ligne')).toBeVisible();
  await expect(page.getByText('Disponible', { exact: true })).toBeVisible();
});
