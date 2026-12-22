import { expect, test } from '@playwright/test';

test('is installable', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);

  const devtools = await context.newCDPSession(page);
  const { installabilityErrors } = await devtools.send('Page.getInstallabilityErrors');
  // Le contexte isolé de Playwright équivaut à une navigation privée : seule cette erreur est admise.
  expect(installabilityErrors.map((error) => error.errorId)).toEqual(['in-incognito']);
});

test('starts and stores data offline', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByText('En ligne')).toBeVisible();
  await expect(page.getByText('Disponible', { exact: true })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);

  await context.setOffline(true);
  await page.reload();

  await expect(page.getByRole('heading', { name: 'FastQcm' })).toBeVisible();
  await expect(page.getByText('Hors ligne')).toBeVisible();
  await expect(page.getByText('Disponible', { exact: true })).toBeVisible();
});
