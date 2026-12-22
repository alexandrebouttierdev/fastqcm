import { useRegisterSW } from 'virtual:pwa-register/react';

export interface AppUpdate {
  readonly isAvailable: boolean;
  readonly apply: () => void;
  readonly postpone: () => void;
}

/**
 * Enregistre le service worker. Une nouvelle version est téléchargée automatiquement mais
 * n'est appliquée qu'à la demande (ADR-0006), jamais pendant une partie ou une édition.
 */
export function useAppUpdate(onError: (error: unknown) => void): AppUpdate {
  const {
    needRefresh: [isAvailable, setIsAvailable],
    updateServiceWorker,
  } = useRegisterSW({ onRegisterError: onError });

  return {
    isAvailable,
    apply: () => {
      updateServiceWorker().catch(onError);
    },
    postpone: () => {
      setIsAvailable(false);
    },
  };
}
