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
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AttemptServices } from '@/features/attempt';
import { App } from './App';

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

async function openAttempt(action = 'Jouer') {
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
  await userEvent.click(await screen.findByRole('button', { name: `${action} ${title}` }));
  await screen.findByText(/^Question \d sur 3$/);
}

const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));

describe('AttemptPanel', () => {
  it('plays a series up to its corrected result', async () => {
    await openAttempt();
    expect(screen.getByText('Question 1 sur 3')).toBeVisible();
    expect(screen.getByText(/chronomètre de cette série n’est pas appliqué/)).toBeVisible();
    expect(screen.queryByText(updateText)).toBeNull();
    expect(await database.attempts.count()).toBe(1);

    await click('Milan');
    const confirmation = await screen.findByText('Réponse enregistrée.');
    expect(confirmation).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Milan', pressed: true })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Rome', pressed: false })).toBeDisabled();
    expect(screen.queryByText(/bonne réponse/i)).toBeNull();
    await click('Suivante');

    expect(await screen.findByText('Question 2 sur 3')).toBeVisible();
    expect(screen.getByRole('heading', { level: 2 })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Valider' })).toBeDisabled();
    await userEvent.click(screen.getByLabelText('Fer'));
    await userEvent.click(screen.getByLabelText('Azote'));
    await userEvent.click(screen.getByLabelText('Oxygène'));
    await userEvent.click(screen.getByLabelText('Fer'));
    await click('Valider');
    await screen.findByText('Réponse enregistrée.');
    expect(screen.getByLabelText('Azote')).toBeChecked();
    expect(screen.getByLabelText('Fer')).not.toBeChecked();
    expect(screen.getByLabelText('Fer')).toBeDisabled();
    await click('Suivante');

    await screen.findByText('Question 3 sur 3');
    await click('Passer sans répondre');

    expect(await screen.findByText('Seuil de réussite non atteint')).toBeVisible();
    expect(screen.getByText('2,5 / 4,5 points (55,56 %)')).toBeVisible();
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

    await click('Quitter et reprendre plus tard');
    await userEvent.click(await screen.findByRole('button', { name: `Reprendre ${title}` }));

    expect(await screen.findByText('Question 2 sur 3')).toBeVisible();
    expect(await database.attempts.count()).toBe(1);
  });

  it('abandons only after a confirmation', async () => {
    await openAttempt();
    await click('Abandonner');
    expect(screen.getByRole('button', { name: 'Continuer la partie' })).toHaveFocus();
    await click('Continuer la partie');
    expect(screen.getByText('Question 1 sur 3')).toBeVisible();

    await click('Abandonner');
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
    await click('Quitter et reprendre plus tard');
    await userEvent.click(await screen.findByRole('button', { name: `Reprendre ${title}` }));
    expect(await screen.findByText('Question 2 sur 3')).toBeVisible();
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
    const failure = new Error('defect');
    vi.spyOn(services.attempts.store, 'write').mockRejectedValue(failure);
    render(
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
      />,
    );
    await userEvent.click(await screen.findByRole('button', { name: `Jouer ${title}` }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Une erreur est survenue');
    });
    expect(services.onError).toHaveBeenCalledWith(failure);
    await click('Retour à la bibliothèque');
    expect(await screen.findByRole('button', { name: `Jouer ${title}` })).toBeVisible();
  });
});
