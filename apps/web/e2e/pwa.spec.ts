import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const seriesFile = `${import.meta.dirname}/../../../packages/json-contract/fixtures/v1/valid/complete.json`;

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

test('imports a series, keeps it offline and exports it unchanged', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);

  await page.getByLabel('Importer une série (fichier .json)').setInputFiles(seriesFile);
  await page.getByLabel('Thème', { exact: true }).fill('Culture');
  await page.getByLabel('Sous-thème').fill('Divers');
  await page.getByRole('button', { name: 'Ajouter' }).click();
  await expect(page.getByText('La série est enregistrée.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Culture' })).toBeVisible();

  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter Révisions générales' }).click();
  const download = await downloading;

  const original = JSON.parse(readFileSync(seriesFile, 'utf8')) as object;
  const exported = JSON.parse(readFileSync(await download.path(), 'utf8')) as object;
  expect(download.suggestedFilename()).toBe('révisions-générales.json');
  expect(exported).toEqual({ ...original, exported_at: expect.any(String) as unknown });
});
