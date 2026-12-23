import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setDevicePreferences } from '@/testing/device-preferences';
import { ThemeToggle } from './ThemeToggle';

const root = document.documentElement;

afterEach(() => {
  vi.restoreAllMocks();
  delete root.dataset.theme;
  localStorage.clear();
});

describe('ThemeToggle', () => {
  it('suit l’appareil, puis garde le choix de l’utilisateur', async () => {
    render(<ThemeToggle />);
    expect(root.dataset.theme).toBeUndefined();

    await userEvent.click(screen.getByRole('button', { name: 'Passer en mode sombre' }));
    expect(root.dataset.theme).toBe('dark');
    expect(localStorage.getItem('fastqcm-theme')).toBe('dark');

    await userEvent.click(screen.getByRole('button', { name: 'Passer en mode clair' }));
    expect(root.dataset.theme).toBe('light');
    expect(localStorage.getItem('fastqcm-theme')).toBe('light');
  });

  it('part du thème sombre de l’appareil', () => {
    setDevicePreferences('(prefers-color-scheme: dark)');
    render(<ThemeToggle />);
    expect(screen.getByRole('button', { name: 'Passer en mode clair' })).toBeVisible();
  });

  it('change de thème même si le navigateur refuse le stockage', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('refusé', 'SecurityError');
    });
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole('button', { name: 'Passer en mode sombre' }));
    expect(root.dataset.theme).toBe('dark');
  });
});
