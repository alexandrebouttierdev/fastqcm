import { readFileSync } from 'node:fs';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';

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

/** Une partie sans réseau, au clavier uniquement. */
async function startOffline(page: Page, context: BrowserContext, mode: RegExp) {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await importSeries(page);
  const press = async (name: string | RegExp) => {
    await page.getByRole('button', { name }).focus();
    await page.keyboard.press('Enter');
  };
  await press('Jouer Révisions générales');
  await expect(page.getByRole('heading', { name: 'Révisions générales' })).toBeFocused();
  await press(mode);
  await expect(page.getByRole('heading', { name: /capitale/ })).toBeFocused();
  return press;
}

test('plays the classic mode offline with the keyboard and survives a reload', async ({
  page,
  context,
}) => {
  const press = await startOffline(page, context, /^Classique/);
  await press('Rome');
  await expect(page.getByText('Réponse enregistrée.')).toBeFocused();
  await page.reload();
  await press('Reprendre la partie');
  await expect(page.getByRole('button', { name: 'Rome', pressed: true })).toBeDisabled();
  // Depuis la réponse enregistrée, une seule tabulation mène à la suite.
  await expect(page.getByText('Réponse enregistrée.')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');

  await expect(page.getByRole('heading', { name: /gaz/ })).toBeFocused();
  for (const answer of ['Oxygène', 'Azote']) {
    await page.getByRole('button', { name: answer }).focus();
    await page.keyboard.press('Space');
  }
  await press('Valider');
  await press('Suivante');
  await press('Vrai');
  await press('Voir le résultat');

  await expect(page.getByRole('heading', { name: 'Seuil atteint !' })).toBeFocused();
  await expect(page.getByText('4,5/4,5')).toBeVisible();
});

test('hands in an exam offline with the keyboard after a reload', async ({ page, context }) => {
  const press = await startOffline(page, context, /^Examen/);
  await press('Milan');
  await expect(page.getByRole('button', { name: 'Milan', pressed: true })).toBeFocused();
  await press('Rome');
  await expect(page.getByRole('button', { name: 'Rome', pressed: true })).toBeFocused();
  await press('Question suivante');
  await expect(page.getByRole('heading', { name: /gaz/ })).toBeFocused();
  await press('À revoir');
  await expect(page.getByRole('button', { name: 'À revoir', pressed: true })).toBeVisible();

  await page.reload();
  await press('Reprendre la partie');
  await expect(page.getByRole('button', { name: 'À revoir', pressed: true })).toBeVisible();
  await press('Ma copie : 1/3');
  await expect(page.getByRole('heading', { name: 'Ma copie' })).toBeFocused();
  await press('Question 3, sans réponse');
  await press('Vrai');
  await press('Ma copie : 2/3');
  await expect(page.getByText('1 question sans réponse')).toBeVisible();
  await press('Rendre ma copie');
  await press('Confirmer et rendre ma copie');

  await expect(page.getByRole('heading', { name: 'Seuil non atteint' })).toBeFocused();
  await expect(page.getByText('2/4,5')).toBeVisible();
});

test('corrects each training answer offline', async ({ page, context }) => {
  const press = await startOffline(page, context, /^Entraînement/);
  await press('Rome');
  await expect(page.getByRole('heading', { name: 'Bien joué !' })).toBeFocused();
  await page.reload();
  await press('Reprendre la partie');
  await expect(page.getByRole('heading', { name: 'Bien joué !' })).toBeFocused();
  await press('Suivante');
  await expect(page.getByRole('heading', { name: /gaz/ })).toBeFocused();
});

test('fits the smallest supported screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./');
  await importSeries(page);
  const expectNoOverflow = async () => {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  };
  await expectNoOverflow();
  await page.getByRole('button', { name: 'Jouer Révisions générales' }).click();
  await page.getByRole('button', { name: /^Examen/ }).click();
  await page.getByRole('heading', { name: /capitale/ }).waitFor();
  await expectNoOverflow();
  await page.getByRole('button', { name: /^Ma copie/ }).click();
  await expectNoOverflow();
});
