import { AppError, err, ok } from '@fastqcm/domain';
import { act, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { OpenLocalDatabase } from '../hooks/useLocalDatabaseStatus';
import { SystemStatus } from './SystemStatus';

function renderStatus(openLocalDatabase: OpenLocalDatabase, environmentName = 'production') {
  return render(
    <SystemStatus
      version="0.1.0"
      environmentName={environmentName}
      openLocalDatabase={openLocalDatabase}
    />,
  );
}

it('shows only the version when everything works', async () => {
  const opened = Promise.resolve(ok(undefined));
  const { container } = renderStatus(() => opened);
  await act(() => opened);

  expect(container).toHaveTextContent(/^Version 0\.1\.0$/);
});

it('names the environment outside production', () => {
  renderStatus(() => new Promise(() => undefined), 'test');

  expect(screen.getByText('Version 0.1.0 (test)')).toBeVisible();
});

it('warns when nothing can be saved', async () => {
  renderStatus(() => Promise.resolve(err(new AppError('local_database/open_failed'))));

  expect(await screen.findByRole('alert')).toHaveTextContent('ne permet pas d’enregistrer');
});
