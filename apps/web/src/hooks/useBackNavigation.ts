import { useEffect, useEffectEvent } from 'react';
import { registerBackHandler } from '@/lib/back-navigation';

/** Tant que l'écran est affiché, le bouton Retour du navigateur ou du téléphone appelle `onBack`. */
export function useBackNavigation(onBack: () => void) {
  const handleBack = useEffectEvent(onBack);
  useEffect(
    () =>
      registerBackHandler(() => {
        handleBack();
      }),
    [],
  );
}
