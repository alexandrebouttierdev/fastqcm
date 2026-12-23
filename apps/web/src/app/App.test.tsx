import { ok } from '@fastqcm/domain';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LibraryServices } from '@/features/library';
import type { OpenLocalDatabase } from '@/features/system-status';
import { App } from './App';

const serviceWorker = vi.hoisted(() => ({
  updateIsReady: false,
  update: vi.fn<() => Promise<void>>(),
  options: undefined as { onRegisterError?: (error: unknown) => void } | undefined,
}));

const inject = vi.hoisted(() => vi.fn());
vi.mock('@vercel/analytics', () => ({ inject }));

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: (options: typeof serviceWorker.options) => {
    serviceWorker.options = options;
    return {
      needRefresh: useState(serviceWorker.updateIsReady),
      updateServiceWorker: serviceWorker.update,
    };
  },
}));

/** La bibliothèque a ses propres tests : ici, elle n'est jamais chargée. */
const libraryServices: LibraryServices = {
  library: {
    store: { read: () => new Promise(() => undefined), write: () => new Promise(() => undefined) },
    generateId: () => 'id',
    now: () => new Date(0),
  },
  requestPersistentStorage: () => Promise.resolve(true),
  onError: vi.fn(),
};
const attemptServices = {
  attempts: { ...libraryServices.library, random: () => 0 },
  onError: vi.fn(),
};

function renderApp(
  openLocalDatabase: OpenLocalDatabase = () => Promise.resolve(ok(undefined)),
  hasVisitStatistics = false,
) {
  const onError = vi.fn();
  const onCaughtError = vi.fn();
  render(
    <App
      version="0.1.0"
      environmentName="test"
      hasVisitStatistics={hasVisitStatistics}
      openLocalDatabase={openLocalDatabase}
      libraryServices={libraryServices}
      attemptServices={attemptServices}
      onError={onError}
    />,
    { onCaughtError },
  );
  return { onError, onCaughtError };
}

describe('App', () => {
  beforeEach(() => {
    serviceWorker.updateIsReady = false;
    serviceWorker.update.mockReset().mockResolvedValue();
  });

  it('asks before measuring visits, and lets the user withdraw', async () => {
    localStorage.clear();
    renderApp(undefined, true);
    const consent = screen.getByRole('checkbox', { name: 'Autoriser les statistiques de visite' });
    expect(consent).not.toBeChecked();
    expect(inject).not.toHaveBeenCalled();

    await userEvent.click(consent);
    expect(consent).toBeChecked();
    await waitFor(() => {
      expect(inject).toHaveBeenCalledOnce();
    });

    await userEvent.click(consent);
    expect(consent).not.toBeChecked();
    expect(localStorage.getItem('fastqcm-analytics')).toBe('off');
  });

  it('renders the home screen without update prompt', async () => {
    renderApp();

    expect(await screen.findByText('Version 0.1.0 (test)')).toBeVisible();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'FastQcm' })).toBeVisible();
    expect(screen.getByRole('link', { name: /^Alexandre Bouttier/ })).toHaveAttribute(
      'href',
      'https://www.alexandrebouttier.fr',
    );
    expect(screen.getByRole('link', { name: /GitHub/ })).toHaveAttribute(
      'href',
      'https://github.com/alexandrebouttierdev/fastqcm',
    );
    expect(screen.getByRole('link', { name: /^LinkedIn/ })).toBeVisible();
    expect(screen.queryByText('Une nouvelle version est disponible.')).toBeNull();
  });

  it('applies an update only on request', async () => {
    serviceWorker.updateIsReady = true;
    renderApp();
    expect(serviceWorker.update).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Mettre à jour' }));

    expect(serviceWorker.update).toHaveBeenCalledOnce();
  });

  it('lets the user postpone an update', async () => {
    serviceWorker.updateIsReady = true;
    renderApp();

    await userEvent.click(screen.getByRole('button', { name: 'Plus tard' }));

    expect(screen.queryByText('Une nouvelle version est disponible.')).toBeNull();
    expect(serviceWorker.update).not.toHaveBeenCalled();
  });

  it('forwards service worker errors', async () => {
    serviceWorker.updateIsReady = true;
    const failure = new Error('update failed');
    serviceWorker.update.mockRejectedValue(failure);
    const { onError } = renderApp();

    serviceWorker.options?.onRegisterError?.('registration failed');
    await userEvent.click(screen.getByRole('button', { name: 'Mettre à jour' }));

    await waitFor(() => {
      expect(onError.mock.calls).toEqual([['registration failed'], [failure]]);
    });
  });

  it('replaces a crashed screen with a recovery message', () => {
    const { onCaughtError } = renderApp(() => {
      throw new Error('crash');
    });

    expect(screen.getByRole('alert')).toHaveTextContent('Une erreur est survenue');
    expect(screen.getByRole('button', { name: 'Recharger l’application' })).toBeVisible();
    expect(onCaughtError).toHaveBeenCalledOnce();
  });
});
