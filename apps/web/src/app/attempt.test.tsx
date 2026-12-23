import 'fake-indexeddb/auto';
import {
  confirmImport,
  ensureSubtheme,
  leaveQuestion,
  playSeries,
  previewImport,
} from '@fastqcm/application';
import { LocalDatabase, LocalLibraryStore } from '@fastqcm/data/local';
import { AppError, err } from '@fastqcm/domain';
import sampleSeries from '@fastqcm/json-contract/fixtures/v1/valid/complete.json' with { type: 'json' };
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AttemptServices } from '@/features/attempt';
import { App } from './App';

const playSound = vi.hoisted(() => vi.fn());
vi.mock('@/lib/sounds', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  playSound,
}));
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [true, vi.fn()],
    updateServiceWorker: () => Promise.resolve(),
  }),
}));

const updateText = 'Une nouvelle version est disponible.';
const title = sampleSeries.series.title;
let database: LocalDatabase;
let services: AttemptServices;
let seriesId: string;

beforeEach(async () => {
  playSound.mockClear();
  database = new LocalDatabase({ kind: 'guest' });
  services = {
    attempts: {
      store: new LocalLibraryStore(database),
      generateId: () => crypto.randomUUID(),
      now: () => new Date(),
      random: Math.random,
    },
    onError: vi.fn(),
  };
  const { attempts } = services;
  const bytes = new TextEncoder().encode(JSON.stringify(sampleSeries));
  const preview = await previewImport(attempts, { name: 'serie.json', bytes });
  const subtheme = await ensureSubtheme(attempts, { themeName: 'Culture', subthemeName: 'Divers' });
  if (!preview.ok || !subtheme.ok) throw new Error('Import failed');
  const decision = { action: 'add', subthemeId: subtheme.value.id } as const;
  const series = await confirmImport(attempts, preview.value, decision);
  if (!series.ok) throw series.error;
  seriesId = series.value.id;
});

afterEach(async () => {
  await database.delete();
});

function renderApp() {
  render(
    <StrictMode>
      <App
        version="test"
        environmentName="test"
        openLocalDatabase={() => Promise.resolve({ ok: true, value: undefined })}
        libraryServices={{
          library: services.attempts,
          requestPersistentStorage: () => Promise.resolve(true),
          onError: services.onError,
        }}
        attemptServices={services}
        onError={services.onError}
      />
    </StrictMode>,
  );
}

/** Le son part juste après l'affichage de l'écran : il faut l'attendre. */
const expectSound = (name: string) =>
  waitFor(() => {
    expect(playSound).toHaveBeenLastCalledWith(name);
  });

type ModeName = 'Classique' | 'Examen' | 'Entraînement';

async function openAttempt(mode: ModeName = 'Classique') {
  renderApp();
  await userEvent.click(await screen.findByRole('button', { name: `Jouer ${title}` }));
  await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^${mode}`) }));
  await screen.findByText('Question 1 sur 3');
}

const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));
const isPressed = (name: string) =>
  waitFor(() => {
    expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
  });
const isNotPressed = (name: string) =>
  waitFor(() => {
    expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false');
  });

async function quit() {
  await click('Quitter la partie');
  expect(screen.getByRole('button', { name: 'Continuer la partie' })).toHaveFocus();
  await click('Quitter et reprendre plus tard');
}

describe('choosing a mode', () => {
  it('presents the series, then starts nothing until a mode is chosen', async () => {
    renderApp();
    await userEvent.click(await screen.findByRole('button', { name: `Jouer ${title}` }));

    expect(await screen.findByRole('heading', { name: title })).toHaveFocus();
    expect(screen.getByText(/^3 questions · seuil/)).toHaveTextContent('66,67');
    expect(screen.getByText(/chronomètre de cette série n’est pas appliqué/)).toBeVisible();
    expect(screen.queryByText(updateText)).toBeNull();

    await click('Retour à la bibliothèque');
    expect(await screen.findByRole('button', { name: `Jouer ${title}` })).toBeVisible();
    expect(await database.attempts.count()).toBe(0);
  });

  it('explains why a series cannot be opened', async () => {
    const failure = new AppError('library_store/failed');
    renderApp();
    const play = await screen.findByRole('button', { name: `Jouer ${title}` });
    vi.spyOn(services.attempts.store, 'write').mockResolvedValue(err(failure));
    await userEvent.click(play);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Une erreur est survenue');
    });
    expect(services.onError).toHaveBeenCalledWith(failure);
    expect(screen.queryByRole('button', { name: /^Classique/ })).toBeNull();
  });
});

describe('classic mode', () => {
  it('plays a series up to its corrected result', async () => {
    await openAttempt();
    expect(screen.queryByText(updateText)).toBeNull();
    expect(await database.attempts.count()).toBe(1);

    await click('Milan');
    expect(await screen.findByText('Réponse enregistrée.')).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Milan', pressed: true })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Rome', pressed: false })).toBeDisabled();
    expect(screen.queryByText(/bonne réponse/i)).toBeNull();
    await click('Suivante');

    expect(await screen.findByText('Question 2 sur 3')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Valider' })).toBeDisabled();
    for (const name of ['Fer', 'Azote', 'Oxygène', 'Fer']) {
      await click(name);
    }
    await click('Valider');
    await screen.findByText('Réponse enregistrée.');
    expect(screen.getByRole('button', { name: 'Azote', pressed: true })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Fer', pressed: false })).toBeDisabled();
    await click('Suivante');

    await screen.findByText('Question 3 sur 3');
    await click('Passer sans répondre');

    expect(await screen.findByRole('heading', { name: 'Seuil non atteint' })).toHaveFocus();
    // Aucun son pendant la partie : il révélerait la correction.
    // StrictMode, en développement, exécute deux fois chaque effet.
    await expectSound('lose');
    expect(new Set(playSound.mock.calls.flat())).toEqual(new Set(['lose']));
    expect(screen.getByText('Points').parentElement).toHaveTextContent('2,5/4,5');
    expect(screen.getByText('Réussite').parentElement).toHaveTextContent('55,56');
    expect(screen.getByText('1 correcte, 1 incorrecte, 1 sans réponse')).toBeVisible();
    expect(screen.getByRole('img', { name: 'Question 1, incorrecte' })).toBeVisible();
    const [first, second, third] = screen.getAllByRole('article');
    if (!first || !second || !third) throw new Error('Missing correction');
    expect(first).toHaveTextContent('Incorrecte');
    expect(within(first).getByText('Rome').closest('li')).toHaveTextContent('Bonne réponse');
    expect(within(first).getByText('Milan').closest('li')).toHaveTextContent('Votre réponse');
    expect(first).toHaveTextContent('Rome est la capitale depuis 1871.');
    expect(second).toHaveTextContent('Correcte');
    expect(third).toHaveTextContent('Sans réponse');

    await click('Retour à la bibliothèque');
    expect(await screen.findByRole('button', { name: `Jouer ${title}` })).toBeVisible();
    expect(screen.getByText(updateText)).toBeVisible();
  });

  it('pauses when quitting, then resumes at the same question', async () => {
    await openAttempt();
    await click('Rome');
    await screen.findByText('Réponse enregistrée.');
    await click('Suivante');
    await screen.findByText('Question 2 sur 3');

    await quit();
    expect(await screen.findAllByText('Partie classique en cours')).toHaveLength(2);
    expect(screen.getByText('1/3')).toBeVisible();
    await click('Reprendre la partie');

    expect(await screen.findByText('Question 2 sur 3')).toBeInTheDocument();
    expect(await database.attempts.count()).toBe(1);
  });

  it('keeps unsaved choices when the player decides to stay', async () => {
    await openAttempt();
    await click('Passer sans répondre');
    await screen.findByText('Question 2 sur 3');
    await click('Azote');

    await click('Quitter la partie');
    expect(screen.queryByRole('button', { name: 'Azote' })).toBeNull();
    await click('Continuer la partie');

    expect(screen.getByRole('button', { name: 'Azote', pressed: true })).toBeVisible();
  });

  it('abandons only after a confirmation', async () => {
    await openAttempt();
    await click('Quitter la partie');
    await click('Abandonner la partie');
    expect(screen.getByRole('button', { name: 'Continuer la partie' })).toHaveFocus();
    await click('Continuer la partie');
    expect(screen.getByRole('button', { name: 'Rome' })).toBeEnabled();

    await click('Quitter la partie');
    await click('Abandonner la partie');
    await click('Confirmer l’abandon');

    expect(await screen.findByRole('button', { name: `Jouer ${title}` })).toBeVisible();
    expect(await database.attempts.toArray()).toMatchObject([{ status: 'abandoned' }]);
  });

  it('explains that the attempt changed in another tab', async () => {
    await openAttempt();
    const { attempts } = services;
    const other = await playSeries(attempts, seriesId);
    if (!other.ok || other.value.status === 'completed') throw new Error('Missing attempt');
    await leaveQuestion(attempts, other.value.attemptId, other.value.question.id);

    await click('Rome');

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('a changé dans un autre onglet');
    });
    expect(services.onError).not.toHaveBeenCalled();
    await quit();
    await userEvent.click(await screen.findByRole('button', { name: `Reprendre ${title}` }));
    expect(await screen.findByText('Question 2 sur 3')).toBeInTheDocument();
  });

  it('keeps the question when an answer cannot be saved', async () => {
    await openAttempt();
    const failure = new AppError('library_store/quota_exceeded');
    vi.spyOn(services.attempts.store, 'write').mockResolvedValueOnce(err(failure));

    await click('Rome');

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Le stockage du navigateur est plein.');
    });
    expect(services.onError).toHaveBeenCalledWith(failure);
    await click('Rome');
    expect(await screen.findByText('Réponse enregistrée.')).toBeVisible();
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  });

  it('can always return to the library when the attempt does not open', async () => {
    renderApp();
    await userEvent.click(await screen.findByRole('button', { name: `Jouer ${title}` }));
    const mode = await screen.findByRole('button', { name: /^Classique/ });
    const failure = new Error('defect');
    vi.spyOn(services.attempts.store, 'write').mockRejectedValue(failure);
    await userEvent.click(mode);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Une erreur est survenue');
    });
    expect(services.onError).toHaveBeenCalledWith(failure);
    await click('Retour à la bibliothèque');
    expect(await screen.findByRole('button', { name: `Jouer ${title}` })).toBeVisible();
  });
});

describe('back button and visibility', () => {
  const goBack = () => {
    act(() => {
      history.back();
    });
  };

  it('goes back one screen at a time instead of leaving the site', async () => {
    renderApp();
    await userEvent.click(await screen.findByRole('button', { name: `Jouer ${title}` }));
    await screen.findByRole('button', { name: /^Classique/ });
    await waitFor(() => {
      expect(history.state).not.toBeNull();
    });
    goBack();
    expect(await screen.findByRole('button', { name: `Jouer ${title}` })).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: `Jouer ${title}` }));
    await userEvent.click(await screen.findByRole('button', { name: /^Examen/ }));
    await screen.findByText('Question 1 sur 3');
    await click('Ma copie : 0/3');
    await waitFor(() => {
      expect(history.state).not.toBeNull();
    });
    goBack();
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Ma copie' })).toBeNull();
    });
    await waitFor(() => {
      expect(history.state).not.toBeNull();
    });
    goBack();
    expect(await screen.findByRole('button', { name: 'Continuer la partie' })).toBeVisible();
    await click('Quitter et reprendre plus tard');
    expect(await screen.findByRole('button', { name: 'Reprendre la partie' })).toBeVisible();
  });

  it('stops the clock while the application is hidden', async () => {
    const hidden = vi.spyOn(document, 'hidden', 'get');
    const show = async (isVisible: boolean) => {
      hidden.mockReturnValue(!isVisible);
      document.dispatchEvent(new Event('visibilitychange'));
      await waitFor(async () => {
        const [attempt] = await database.attempts.toArray();
        expect(attempt?.clockStartedAt !== undefined).toBe(isVisible);
      });
    };
    await openAttempt();
    await show(false);
    await show(true);
    expect(await database.attempts.toArray()).toMatchObject([{ status: 'in_progress' }]);

    const failure = new AppError('library_store/failed');
    vi.spyOn(services.attempts.store, 'write').mockResolvedValue(err(failure));
    document.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() => {
      expect(services.onError).toHaveBeenCalledWith(failure);
    });
    hidden.mockRestore();
  });
});

describe('training mode', () => {
  it('corrects each answer at once', async () => {
    await openAttempt('Entraînement');
    expect(screen.queryByText(/bonne réponse/i)).toBeNull();

    await click('Milan');
    expect(await screen.findByRole('heading', { name: 'Pas cette fois' })).toHaveFocus();
    await expectSound('wrong');
    expect(screen.getByText('Rome est la capitale depuis 1871.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Rome Bonne réponse' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Milan Votre réponse' })).toBeDisabled();
    await click('Suivante');

    await screen.findByText('Question 2 sur 3');
    await click('Azote');
    await click('Valider');
    expect(await screen.findByRole('heading', { name: 'Presque !' })).toBeVisible();
    await expectSound('partial');
    expect(screen.getByText('1,25 / 2,5 points')).toBeVisible();
    await click('Suivante');

    await screen.findByText('Question 3 sur 3');
    await click('Vrai');
    expect(await screen.findByRole('heading', { name: 'Bien joué !' })).toBeVisible();
    await expectSound('right');
    await click('Voir le résultat');
    expect(await screen.findByRole('heading', { name: 'Correction' })).toBeVisible();
  });
});

describe('exam mode', () => {
  it('lets the player move, change and clear answers, then hand in the copy', async () => {
    await openAttempt('Examen');
    expect(screen.getByRole('button', { name: 'Question précédente' })).toBeDisabled();
    await click('Milan');
    await isPressed('Milan');
    await click('Rome');
    await isPressed('Rome');
    await isNotPressed('Milan');
    expect(screen.getByRole('button', { name: 'Ma copie : 1/3' })).toBeVisible();

    await click('Question suivante');
    await screen.findByText('Question 2 sur 3');
    await click('Azote');
    await isPressed('Azote');
    await click('Oxygène');
    await isPressed('Oxygène');
    await click('Azote');
    await isNotPressed('Azote');
    await click('À revoir');
    await isPressed('À revoir');

    await click('Ma copie : 2/3');
    expect(screen.getByRole('heading', { name: 'Ma copie' })).toHaveFocus();
    expect(screen.getByText('1 question sans réponse')).toBeVisible();
    expect(screen.getByText('1 question à revoir')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Question 2, répondue, à revoir' })).toHaveAttribute(
      'aria-current',
      'step',
    );
    await click('Question 3, sans réponse');
    await screen.findByText('Question 3 sur 3');
    expect(screen.getByRole('button', { name: 'Question suivante' })).toBeDisabled();
    await click('Vrai');
    await isPressed('Vrai');

    await click('Ma copie : 3/3');
    await click('Rendre ma copie');
    const summary = 'Toutes les questions ont une réponse.';
    expect(screen.getAllByText(summary)).toHaveLength(2);
    expect(screen.getByText(/^Rendre la copie termine l’examen/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Continuer l’examen' })).toHaveFocus();
    expect(await database.attempts.toArray()).toMatchObject([{ status: 'in_progress' }]);
    await click('Continuer l’examen');
    await click('Rendre ma copie');
    await click('Confirmer et rendre ma copie');

    expect(await screen.findByRole('heading', { name: 'Seuil atteint !' })).toBeVisible();
    await expectSound('win');
    expect(screen.getByText('2 correctes, 1 partielle')).toBeVisible();
    await click('Lire la correction');
    expect(screen.getByRole('heading', { name: 'Correction' })).toHaveFocus();
  });

  it('loses no answer when the player is quick', async () => {
    await openAttempt('Examen');
    await click('Question suivante');
    await screen.findByText('Question 2 sur 3');
    const quickly = ['Oxygène', 'Azote', 'Fer', 'Fer', 'Question suivante', 'Question suivante'];
    // Dans le même instant : aucun de ces clics n'attend l'enregistrement du précédent.
    for (const element of quickly.map((name) => screen.getByRole('button', { name }))) {
      fireEvent.click(element);
    }

    await screen.findByText('Question 3 sur 3');
    expect(screen.getByRole('button', { name: 'Ma copie : 1/3' })).toBeVisible();
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    const [attempt] = await database.attempts.toArray();
    expect(attempt?.questions[1]?.selectedAnswerIds).toHaveLength(2);

    await click('Ma copie : 1/3');
    await click('Rendre ma copie');
    await click('Confirmer et rendre ma copie');
    await screen.findByRole('heading', { name: 'Seuil non atteint' });
    await click('Rejouer');
    expect(await screen.findByText('Question 1 sur 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ma copie : 0/3' })).toBeVisible();
    expect(await database.attempts.count()).toBe(2);
  });

  it('resumes the copy after a pause', async () => {
    await openAttempt('Examen');
    await click('Rome');
    await isPressed('Rome');
    await click('Ma copie : 1/3');
    await click('Revenir à la question 1');
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Ma copie' })).toBeNull();
    });

    await quit();
    expect(await screen.findAllByText('Examen en cours')).toHaveLength(2);
    await click('Reprendre la partie');

    expect(await screen.findByRole('button', { name: 'Rome', pressed: true })).toBeEnabled();
  });
});
