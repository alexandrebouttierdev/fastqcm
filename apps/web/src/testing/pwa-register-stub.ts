/** Remplace le module virtuel de vite-plugin-pwa, absent hors d'un build Vite. */
export function useRegisterSW(): never {
  throw new Error('Mock virtual:pwa-register/react in this test');
}
