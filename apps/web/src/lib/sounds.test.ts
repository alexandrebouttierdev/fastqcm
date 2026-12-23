import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const param = () => ({
  setValueAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn(),
});
const start = vi.fn();
const stop = vi.fn();

class FakeAudioContext {
  readonly currentTime = 0;
  readonly destination = {};
  resume = () => Promise.reject(new Error('geste requis'));
  createOscillator = () => ({
    type: 'sine',
    frequency: param(),
    connect: (n: unknown) => n,
    start,
    stop,
  });
  createGain = () => ({ gain: param(), connect: vi.fn() });
}

/** Le choix et le contexte audio sont gardés par le module : chaque test repart de zéro. */
const load = () => import('./sounds');

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal('AudioContext', FakeAudioContext);
  localStorage.clear();
  start.mockClear();
  stop.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('playSound', () => {
  it('joue chaque son en moins de deux secondes', async () => {
    const { playSound } = await load();
    for (const name of ['right', 'partial', 'wrong', 'win', 'lose'] as const) {
      start.mockClear();
      stop.mockClear();
      playSound(name);
      expect(start).toHaveBeenCalled();
      expect(Math.max(...stop.mock.calls.map(([time]) => Number(time)))).toBeLessThan(2);
    }
  });

  it('se tait quand les sons sont coupés, y compris au prochain chargement', async () => {
    const sounds = await load();
    expect(sounds.isSoundOn()).toBe(true);
    sounds.setSoundOn(false);
    sounds.playSound('win');
    vi.resetModules();
    const reloaded = await load();
    expect(reloaded.isSoundOn()).toBe(false);
    reloaded.playSound('win');
    expect(start).not.toHaveBeenCalled();
  });

  it('ne gêne pas la partie sans audio ni stockage', async () => {
    vi.stubGlobal('localStorage', undefined);
    const sounds = await load();
    expect(sounds.isSoundOn()).toBe(true);
    sounds.setSoundOn(true);
    Reflect.deleteProperty(window, 'AudioContext');
    sounds.playSound('right');
    expect(start).not.toHaveBeenCalled();
  });
});
