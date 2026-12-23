import { useLayoutEffect, useRef } from 'react';

/**
 * Un nouvel écran s'affiche depuis le haut et son titre reçoit le focus, pour le clavier et les
 * lecteurs d'écran. `screenKey` change quand l'écran change sans être recréé.
 */
export function useScreenEntry(screenKey?: unknown) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [screenKey]);
  return headingRef;
}
