import { readFileSync } from 'node:fs';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';

const seriesFile = `${import.meta.dirname}/../../../packages/json-contract/fixtures/v1/valid/complete.json`;
const rulesFile = `${import.meta.dirname}/../../../docs/regles_prompt.md`;

async function importSeries(page: Page, content = readFileSync(seriesFile, 'utf8')) {
  await page.getByRole('button', { name: 'Importer / Créer' }).click();
  await page.getByLabel('Importer une série (fichier .json)').setInputFiles({
    name: 'serie.json',
    mimeType: 'application/json',
    buffer: Buffer.from(content),
  });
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
  await expect(page.getByText('Aucune série pour le moment.')).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);

  await context.setOffline(true);
  await page.reload();

  await expect(page.getByRole('heading', { name: 'FastQcm' })).toBeVisible();
  await expect(page.getByText('Aucune série pour le moment.')).toBeVisible();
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

/**
 * Un joueur lit la question avant de répondre. Plus tôt et au même endroit, son clic est pris pour
 * la fin d'un double-clic et ignoré (ADR-0025).
 */
const readQuestion = (page: Page) => page.waitForTimeout(600);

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

test('keeps headers and actions visible while the content scrolls', async ({ page }) => {
  // Petit téléphone et textes longs : le contenu dépasse largement l'écran.
  await page.setViewportSize({ width: 360, height: 560 });
  await page.goto('./');
  const long = JSON.parse(readFileSync(seriesFile, 'utf8')) as {
    series: { questions: { text: string; explanation?: string; answers: { text: string }[] }[] };
  };
  for (const question of long.series.questions.slice(0, 2)) {
    question.text += ' Texte ajouté pour allonger la question.'.repeat(6);
    question.explanation = 'Une explication détaillée. '.repeat(40);
    for (const answer of question.answers) answer.text += ' avec une réponse longue'.repeat(5);
  }
  await importSeries(page, JSON.stringify(long));
  const button = (name: string | RegExp) => page.getByRole('button', { name });
  const expectVisible = async (name: string | RegExp) => {
    await expect(button(name)).toBeInViewport({ ratio: 1 });
  };
  const leave = async () => {
    await button('Quitter la partie').click();
    await button('Abandonner la partie').click();
    await button('Confirmer l’abandon').click();
  };

  for (const mode of [/^Classique/, /^Entraînement/]) {
    await button('Jouer Révisions générales').click();
    await button(mode).click();
    await expectVisible('Passer sans répondre');
    await readQuestion(page);
    await button(/^Turin/).click();
    await expectVisible('Suivante');
    if (mode.source.includes('Entr')) {
      await expect(page.getByRole('heading', { name: 'Pas cette fois' })).toBeInViewport();
    }
    await button('Suivante').click();
    // La question suivante s'affiche depuis le haut.
    await expect(page.getByRole('heading', { name: /gaz/ })).toBeInViewport();
    await button(/^Azote/).click();
    await expectVisible('Valider');
    // L'en-tête reste en place quand le contenu défile jusqu'en bas.
    await page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expectVisible('Quitter la partie');
    await leave();
  }

  await button('Jouer Révisions générales').click();
  await button(/^Examen/).click();
  await expectVisible('Question suivante');
  await button('Question suivante').click();
  await expect(page.getByRole('heading', { name: /gaz/ })).toBeInViewport();
  await expectVisible('Question suivante');
  await button(/^Ma copie/).click();
  await expectVisible('Rendre ma copie');
});

test('keeps the chosen theme after a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./');
  const background = () =>
    page.evaluate(() => {
      const shell = document.querySelector('main');
      return shell === null ? '' : getComputedStyle(shell).backgroundColor;
    });
  const light = await background();
  await page.getByRole('button', { name: 'Passer en mode sombre' }).click();
  const dark = await background();
  expect(dark).not.toBe(light);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Passer en mode clair' })).toBeVisible();
  expect(await background()).toBe(dark);
});

test('draws effects during a game, then clears them, unless motion is reduced', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');
  await importSeries(page);
  const start = async () => {
    await page.getByRole('button', { name: 'Jouer Révisions générales' }).click();
    await page.getByRole('button', { name: /^Entraînement/ }).click();
    await readQuestion(page);
  };
  const leave = async () => {
    await page.getByRole('button', { name: 'Quitter la partie' }).click();
    await page.getByRole('button', { name: 'Abandonner la partie' }).click();
    await page.getByRole('button', { name: 'Confirmer l’abandon' }).click();
  };
  const canvas = page.locator('canvas');
  // Le calque est transparent là où rien n'est dessiné.
  const paintedPixels = () =>
    canvas.evaluate(
      (element: HTMLCanvasElement) =>
        new Promise<number>((resolve) => {
          requestAnimationFrame(() => {
            const copy = new OffscreenCanvas(element.width, element.height);
            const context = copy.getContext('2d');
            context?.drawImage(element, 0, 0);
            const data = context?.getImageData(0, 0, copy.width, copy.height).data ?? [];
            let count = 0;
            for (let index = 3; index < data.length; index += 4) if (data[index] !== 0) count++;
            resolve(count);
          });
        }),
    );

  await expect(canvas).toHaveCount(0);
  await start();
  await expect(canvas).toBeAttached();
  await page.getByRole('button', { name: /^Rome/ }).click();
  await expect.poll(paintedPixels, { intervals: [50] }).toBeGreaterThan(0);
  await expect.poll(paintedPixels, { timeout: 10_000 }).toBe(0);
  await leave();
  await expect(canvas).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await start();
  await page.getByRole('button', { name: /^Rome/ }).click();
  await expect(page.getByRole('heading', { name: 'Bien joué' })).toBeVisible();
  await expect(canvas).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('edits, bins and restores a series offline', async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await importSeries(page);
  const button = (name: string | RegExp) => page.getByRole('button', { name });
  const expectNoOverflow = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  };
  await expectNoOverflow();

  await button('Modifier Révisions générales').click();
  await page.getByLabel('Titre').fill('Révisions du soir');
  await button(/^1\. Quelle est/).click();
  await page.getByLabel('Réponse 1', { exact: true }).fill('Une réponse');
  await expect(button('Enregistrer')).toBeInViewport({ ratio: 1 });
  await expectNoOverflow();
  await button('Enregistrer').click();
  await expect(page.getByText('La série est enregistrée.')).toBeInViewport();
  await page.reload();
  await expect(page.getByText(/version 2/)).toBeVisible();

  await button('Supprimer Révisions du soir').click();
  await expectNoOverflow();
  await button('Mettre à la corbeille').click();
  await expect(page.getByText('« Révisions du soir » est dans la corbeille.')).toBeInViewport();
  await page.reload();
  await page.getByText('Corbeille (1)').click();
  await button('Restaurer Révisions du soir').click();
  await expect(button('Jouer Révisions du soir')).toBeVisible();

  await button('Supprimer Révisions du soir').click();
  await button('Mettre à la corbeille').click();
  await page.getByText('Corbeille (1)').click();
  await button('Supprimer définitivement Révisions du soir').click();
  await expectNoOverflow();
  await page.getByRole('button', { name: 'Supprimer définitivement', exact: true }).click();
  await expect(page.getByText(/est supprimée définitivement/)).toBeInViewport();
  await page.reload();
  await expect(page.getByText('Aucune série pour le moment.')).toBeVisible();
  await expect(page.getByText(/^Corbeille/)).toHaveCount(0);
});

test('creates a series with an external AI, offline except for the AI', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Importer / Créer' }).click();
  await page.getByRole('button', { name: /^Créer avec une IA/ }).click();
  await page.getByLabel('Sujet et niveau').fill('Le système solaire');
  await page.getByRole('button', { name: 'Copier la demande' }).click();
  await expect(page.getByText(/^Copié/)).toBeVisible();

  // Joue le rôle de l'IA : le modèle des règles, avec l'identité donnée par la demande.
  const request = await page.evaluate(() => navigator.clipboard.readText());
  const seriesId = /"series_id": "([^"]+)"/.exec(request)?.[1] ?? '';
  const model = /```json\n(.*?)\n```/s.exec(request)?.[1] ?? '';
  const modelId = /"series_id": "([^"]+)"/.exec(model)?.[1] ?? '';
  expect(seriesId).not.toBe(modelId);
  const reply = model
    .replaceAll(modelId, seriesId)
    .replaceAll(modelId.slice(0, 8), seriesId.slice(0, 8));
  await page.getByLabel('Pas de fichier ?').fill(`Voici :\n\`\`\`json\n${reply}\n\`\`\``);
  await page.getByRole('button', { name: 'Vérifier la réponse' }).click();
  await page.getByLabel('Thème', { exact: true }).fill('Sciences');
  await page.getByLabel('Sous-thème').fill('Astronomie');
  await page.getByRole('button', { name: 'Ajouter' }).click();

  await page.getByRole('button', { name: 'Jouer Le système solaire' }).click();
  await page.getByRole('button', { name: /^Entraînement/ }).click();
  await readQuestion(page);
  await page.getByRole('button', { name: 'Jupiter' }).click();
  await expect(page.getByRole('heading', { name: 'Bien joué !' })).toBeVisible();
});

test('describes itself to search engines and shared links', async ({ page }) => {
  await page.goto('./');
  const content = (selector: string) => page.locator(selector).getAttribute('content');
  const site = 'https://fastqcm.vercel.app/';

  await expect(page).toHaveTitle(/^FastQcm : /);
  expect((await content('meta[name="description"]'))?.length).toBeLessThanOrEqual(160);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', site);
  expect(await content('meta[property="og:url"]')).toBe(site);
  const structured = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(structured ?? '')).toMatchObject({ '@type': 'WebApplication', url: site });

  const image = await content('meta[property="og:image"]');
  expect(image).toBe(`${site}og-image.png`);
  const response = await page.request.get('./og-image.png');
  expect(response.headers()['content-type']).toBe('image/png');
  const bytes = await response.body();
  // Largeur et hauteur d'un PNG : deux entiers après la signature et l'en-tête.
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
  // Au-delà, certaines messageries n'affichent pas l'aperçu.
  expect(bytes.length).toBeLessThan(300_000);
  expect(await (await page.request.get('./sw.js')).text()).not.toContain('og-image');
});

test('publishes the official rules for external AIs', async ({ page }) => {
  const response = await page.request.get('./regles_prompt.md');

  expect(response.ok()).toBe(true);
  expect(await response.text()).toBe(readFileSync(rulesFile, 'utf8'));
});

test('ignores the second click of a double click once the screen has changed', async ({ page }) => {
  await page.goto('./');
  await importSeries(page);
  const button = (name: string | RegExp) => page.getByRole('button', { name });
  const clickTwice = async (name: string | RegExp) => {
    const box = await button(name).boundingBox();
    if (box === null) throw new Error('Missing button');
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.click(x, y);
    // Assez pour que l'écran change, assez peu pour rester un double-clic.
    await page.waitForTimeout(200);
    await page.mouse.click(x, y);
  };
  // Remonter de deux écrans d'un geste reste possible.
  await button('Importer / Créer').click();
  await button(/^Créer avec une IA/).click();
  await clickTwice(/^Retour/);
  await expect(button('Importer / Créer')).toBeVisible();
  await clickTwice('Jouer Révisions générales');
  await readQuestion(page);
  await button(/^Classique/).click();
  await readQuestion(page);
  await button(/^Milan/).click();
  await expect(page.getByText('Réponse enregistrée.')).toBeVisible();
  await clickTwice('Suivante');
  await page.waitForTimeout(300);
  await expect(page.getByRole('heading', { name: /gaz/ })).toBeVisible();
  await button('Quitter la partie').click();
  await button('Abandonner la partie').click();
  await button('Confirmer l’abandon').click();

  await button('Jouer Révisions générales').click();
  await button(/^Examen/).click();
  await clickTwice('Question suivante');
  await expect(page.getByText('Question 3 sur 3')).toBeVisible();
  await button(/^Ma copie/).click();
  // « Rendre ma copie » prend sa place : un clic immédiat serait lui aussi ignoré.
  await readQuestion(page);
  await clickTwice('Rendre ma copie');
  await expect(button('Confirmer et rendre ma copie')).toBeVisible();
});

test('follows the back button from screen to screen, even after a reload', async ({ page }) => {
  await page.goto('./');
  await importSeries(page);
  const button = (name: string | RegExp) => page.getByRole('button', { name });
  const hasScreenEntry = (expected: boolean) =>
    expect.poll(() => page.evaluate(() => history.state !== null)).toBe(expected);
  await button('Jouer Révisions générales').click();
  await button(/^Classique/).click();
  // Pendant l'ouverture de la partie, Retour ramène directement à la bibliothèque.
  await expect(page.getByRole('heading', { name: /capitale/ })).toBeVisible();
  await hasScreenEntry(true);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'On fait une pause ?' })).toBeVisible();
  await button('Continuer la partie').click();
  await button(/^Rome/).click();
  await expect(page.getByText('Réponse enregistrée.')).toBeVisible();

  await page.reload();
  await expect(page.getByText('1/3')).toBeVisible();
  await hasScreenEntry(false);
  await button('Reprendre la partie').click();
  await expect(page.getByRole('heading', { name: /capitale/ })).toBeVisible();
  await hasScreenEntry(true);
  await page.goBack();
  await button('Quitter et reprendre plus tard').click();
  await expect(button('Reprendre la partie')).toBeVisible();
  await hasScreenEntry(false);
});

test('shows a question with its answers on a phone held sideways', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await page.goto('./');
  await importSeries(page);
  await page.getByRole('button', { name: 'Jouer Révisions générales' }).click();
  await page.getByRole('button', { name: /^Classique/ }).click();
  for (const name of ['Rome', 'Milan', 'Turin', 'Passer sans répondre']) {
    await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
  }
  await expect(page.getByRole('heading', { name: /capitale/ })).toBeInViewport({ ratio: 1 });
});
