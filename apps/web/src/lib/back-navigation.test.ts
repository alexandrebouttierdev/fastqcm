import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installBackNavigation, registerBackHandler } from './back-navigation';

let uninstall: () => void;
const isOnScreen = () => history.state !== null;
const expectScreenEntry = (expected: boolean) =>
  vi.waitFor(() => {
    expect(isOnScreen()).toBe(expected);
  });
/** Laisse le temps à une navigation indésirable de se produire. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

beforeEach(() => {
  uninstall = installBackNavigation();
});
afterEach(async () => {
  await expectScreenEntry(false);
  await settle();
  uninstall();
});

it('gives the back button to the latest screen, then to the previous one', async () => {
  const calls: string[] = [];
  const closeFirst = registerBackHandler(() => calls.push('first'));
  const closeSecond = registerBackHandler(() => {
    calls.push('second');
    closeSecond();
  });
  await expectScreenEntry(true);

  history.back();
  await vi.waitFor(() => {
    expect(calls).toEqual(['second']);
  });
  await expectScreenEntry(true);
  history.back();
  await vi.waitFor(() => {
    expect(calls).toEqual(['second', 'first']);
  });
  // L'écran est resté ouvert : Retour doit encore lui revenir.
  await expectScreenEntry(true);
  closeFirst();
});

it('leaves no entry behind when a screen is closed from the page', async () => {
  const handler = vi.fn();
  const length = history.length;
  const close = registerBackHandler(handler);
  await expectScreenEntry(true);
  close();
  await expectScreenEntry(false);
  await settle();

  expect(handler).not.toHaveBeenCalled();
  expect(history.length).toBeLessThanOrEqual(length + 1);
});

it('removes the entry left by a reloaded page', async () => {
  history.pushState({ fastqcm: 'screen' }, '');
  uninstall();
  uninstall = installBackNavigation();
  await expectScreenEntry(false);
});
