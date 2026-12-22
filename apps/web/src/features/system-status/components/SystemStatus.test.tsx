import { AppError, err, ok } from '@fastqcm/domain';
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { OpenLocalDatabase } from '../hooks/useLocalDatabaseStatus';
import { SystemStatus } from './SystemStatus';

function renderStatus(openLocalDatabase: OpenLocalDatabase) {
  return render(
    <SystemStatus version="0.1.0" environmentName="test" openLocalDatabase={openLocalDatabase} />,
  );
}

it('shows the application information and the available storage', async () => {
  renderStatus(() => Promise.resolve(ok(undefined)));

  expect(screen.getByText('0.1.0 (test)')).toBeVisible();
  expect(screen.getByText('En ligne')).toBeVisible();
  expect(screen.getByText('Vérification…')).toBeVisible();
  expect(await screen.findByText('Disponible')).toBeVisible();
});

it('shows an unavailable storage', async () => {
  renderStatus(() => Promise.resolve(err(new AppError('local_database/open_failed'))));

  expect(await screen.findByText('Indisponible')).toBeVisible();
  expect(screen.getByRole('alert')).toHaveTextContent('ne permet pas d’enregistrer');
});

it('shows the offline state', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  renderStatus(() => Promise.resolve(ok(undefined)));

  expect(screen.getByText('Hors ligne')).toBeVisible();
  await screen.findByText('Disponible');
});
