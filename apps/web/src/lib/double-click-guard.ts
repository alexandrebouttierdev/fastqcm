const DOUBLE_CLICK_MS = 500;
const DOUBLE_CLICK_DISTANCE = 30;

/**
 * Le premier clic d'un double-clic peut remplacer son bouton par un autre, au même endroit : le
 * second clic validerait alors une action que personne n'a lue. Il est ignoré, sauf sur un bouton
 * `data-repeatable`, prévu pour être pressé plusieurs fois de suite.
 */
export function installDoubleClickGuard(target: Window): () => void {
  let last: { element: Element; time: number; x: number; y: number } | undefined;

  const handleClick = (event: MouseEvent) => {
    const { clientX: x, clientY: y, timeStamp: time } = event;
    // Clavier et lecteurs d'écran : ces clics n'ont pas de position.
    if (x === 0 && y === 0) {
      return;
    }
    const element = event.target instanceof Element ? event.target.closest('button, a') : null;
    if (
      last !== undefined &&
      element !== null &&
      time - last.time < DOUBLE_CLICK_MS &&
      Math.hypot(x - last.x, y - last.y) < DOUBLE_CLICK_DISTANCE &&
      isGone(last.element) &&
      !element.matches('[data-repeatable]')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    last = element === null ? undefined : { element, time, x, y };
  };

  target.addEventListener('click', handleClick, true);
  return () => {
    target.removeEventListener('click', handleClick, true);
  };
}

function isGone(element: Element): boolean {
  return !element.isConnected || element.closest('[hidden]') !== null;
}
