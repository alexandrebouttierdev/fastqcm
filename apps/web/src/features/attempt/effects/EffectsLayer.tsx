import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { EffectsContext } from './effects-context';
import type { Effect, EffectsGame } from './effects-game';

/** Au-delà, un effet demandé pendant le chargement ne correspondrait plus à ce qui est affiché. */
const LATEST_START_MS = 1500;

export interface EffectsLayerProps {
  readonly onError: (error: unknown) => void;
  readonly children: ReactNode;
}

/** Calque décoratif au-dessus de la partie. Phaser n'est chargé qu'ici, jamais à l'accueil. */
export function EffectsLayer({ onError, children }: EffectsLayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef<Promise<EffectsGame | undefined>>(undefined);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null || !allowsMotion()) {
      return;
    }
    let isCurrent = true;
    const loading = import('./effects-game')
      .then(({ createEffectsGame }) => (isCurrent ? createEffectsGame(container) : undefined))
      .catch((error: unknown) => {
        // La partie continue sans effets.
        onError(error);
        return undefined;
      });
    loadingRef.current = loading;
    return () => {
      isCurrent = false;
      loadingRef.current = undefined;
      void loading.then((game) => {
        game?.destroy();
      });
    };
  }, [onError]);

  const play = useCallback((effect: Effect) => {
    const requestedAt = performance.now();
    // Relu à chaque effet : le réglage de l'appareil peut changer pendant la partie.
    if (allowsMotion()) {
      void loadingRef.current?.then((game) => {
        if (performance.now() - requestedAt < LATEST_START_MS) {
          game?.play(effect);
        }
      });
    }
  }, []);

  return (
    <EffectsContext value={play}>
      {children}
      <div
        ref={containerRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
      />
    </EffectsContext>
  );
}

function allowsMotion(): boolean {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
