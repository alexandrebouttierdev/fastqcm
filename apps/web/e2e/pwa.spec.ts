import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const seriesFile = `${import.meta.dirname}/../../../packages/json-contract/fixtures/v1/valid/complete.json`;

async function importSeries(page: Page) {
  await page.getByLabel('Importer une série (fichier .json)').setInputFiles(seriesFile);
  await page.getByLabel('Thème', { exact: true }).fill('Culture');
  await page.getByLabel('Sous-thème').fill('Divers');
  await page.getByRole('button', { name: 'Ajouter' }).click();
  await expect(page.getByText('La série est enregistrée.')).toBeVisible();
}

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

  await importSeries(page);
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

test('plays a series offline with the keyboard and survives a reload', async ({
  page,
  context,
}) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await importSeries(page);
  const press = async (name: string | RegExp) => {
    await page.getByRole('button', { name }).focus();
    await page.keyboard.press('Enter');
  };

  await press('Jouer Révisions générales');
  await press('Rome');
  await expect(page.getByText('Réponse enregistrée.')).toBeFocused();
  await page.reload();
  await press('Reprendre Révisions générales');
  await expect(page.getByRole('button', { name: 'Rome', pressed: true })).toBeDisabled();
  // Depuis la réponse enregistrée, une seule tabulation mène à la suite.
  await expect(page.getByText('Réponse enregistrée.')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');

  await expect(page.getByText('Question 2 sur 3')).toBeVisible();
  for (const answer of ['Oxygène', 'Azote']) {
    await page.getByLabel(answer).focus();
    await page.keyboard.press('Space');
  }
  await press('Valider');
  await press('Suivante');
  await press('Vrai');
  await press('Voir le résultat');

  await expect(page.getByRole('heading', { name: 'Seuil de réussite atteint' })).toBeFocused();
  await expect(page.getByText('4,5 / 4,5 points (100 %)')).toBeVisible();
});
