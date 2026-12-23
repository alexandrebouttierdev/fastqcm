import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setDevicePreferences } from '@/testing/device-preferences';
import { usePlayEffect } from './effects-context';
import { createEffectsGame } from './effects-game';
import { EffectsLayer } from './EffectsLayer';

// Phaser a besoin d'un vrai canevas : son rendu est vérifié dans le navigateur (e2e).
vi.mock('./effects-game', () => ({ createEffectsGame: vi.fn() }));

const game = { play: vi.fn(), destroy: vi.fn() };

function PlayButton() {
  const play = usePlayEffect();
  return (
    <button
      type="button"
      onClick={() => {
        play({ kind: 'celebrate' });
      }}
    >
      Fêter
    </button>
  );
}

function renderLayer() {
  const onError = vi.fn();
  const view = render(
    <EffectsLayer onError={onError}>
      <PlayButton />
    </EffectsLayer>,
  );
  return { ...view, onError };
}

const celebrate = () => userEvent.click(screen.getByRole('button', { name: 'Fêter' }));

afterEach(() => {
  vi.clearAllMocks();
});

describe('EffectsLayer', () => {
  it('joue les effets puis libère Phaser en quittant la partie', async () => {
    setDevicePreferences();
    vi.mocked(createEffectsGame).mockResolvedValue(game);
    const { unmount, onError } = renderLayer();

    await celebrate();
    await waitFor(() => {
      expect(game.play).toHaveBeenCalledWith({ kind: 'celebrate' });
    });
    unmount();
    await waitFor(() => {
      expect(game.destroy).toHaveBeenCalledOnce();
    });
    expect(onError).not.toHaveBeenCalled();
  });

  it('ne charge rien quand l’appareil demande moins d’animations', async () => {
    renderLayer();
    await celebrate();
    expect(createEffectsGame).not.toHaveBeenCalled();
  });

  it('laisse la partie continuer si les effets ne démarrent pas', async () => {
    setDevicePreferences();
    const failure = new Error('canevas indisponible');
    vi.mocked(createEffectsGame).mockRejectedValue(failure);
    const { onError } = renderLayer();

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(failure);
    });
    await celebrate();
    expect(screen.getByRole('button', { name: 'Fêter' })).toBeVisible();
  });
});
