import { fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installDoubleClickGuard } from './double-click-guard';

const onSecond = vi.fn();
let uninstall: () => void;
let first: HTMLButtonElement;
let second: HTMLButtonElement;

beforeEach(() => {
  uninstall = installDoubleClickGuard(window);
  first = document.createElement('button');
  second = document.createElement('button');
  second.addEventListener('click', onSecond);
  first.addEventListener('click', () => {
    first.replaceWith(second);
  });
  document.body.replaceChildren(first);
});
afterEach(() => {
  uninstall();
  onSecond.mockClear();
  document.body.replaceChildren();
});

/** `fireEvent` ne permet pas de choisir l'heure d'un événement. */
function clickAt(element: Element, time: number, x = 100) {
  const event = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: 9,
  });
  Object.defineProperty(event, 'timeStamp', { value: time });
  fireEvent(element, event);
}

it('ignores the second click when its button has been replaced', () => {
  clickAt(first, 0);
  clickAt(second, 250);
  clickAt(second, 450);
  expect(onSecond).not.toHaveBeenCalled();

  clickAt(second, 600);
  expect(onSecond).toHaveBeenCalledOnce();
});

it('accepts a quick click elsewhere, on the same button or on a repeatable one', () => {
  clickAt(first, 0);
  clickAt(second, 100, 200);
  clickAt(second, 200, 200);
  expect(onSecond).toHaveBeenCalledTimes(2);

  second.replaceWith(first);
  second.dataset.repeatable = '';
  clickAt(first, 1000);
  clickAt(second, 1100);
  expect(onSecond).toHaveBeenCalledTimes(3);
});

it('never blocks the keyboard', () => {
  first.click();
  second.click();
  expect(onSecond).toHaveBeenCalledOnce();
});
