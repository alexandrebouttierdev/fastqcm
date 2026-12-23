import { createContext, use } from 'react';
import type { Effect } from './effects-game';

export const EffectsContext = createContext<(effect: Effect) => void>(() => undefined);

/** Lance un effet visuel. Sans effet si l'appareil demande moins d'animations. */
export function usePlayEffect() {
  return use(EffectsContext);
}
