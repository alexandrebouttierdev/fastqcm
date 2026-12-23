import type { ReactNode } from 'react';

/**
 * En-tête fixe : seul le contenu défile dessous. Sur un écran très bas (téléphone couché, fort
 * agrandissement), il défile avec la page pour laisser de la place à la lecture.
 */
export function ScreenHeader({ children }: { readonly children: ReactNode }) {
  return (
    <header className="top-0 z-10 -mx-4 -mt-4 flex items-center gap-2 bg-(--shell) px-4 pt-4 pb-2 sm:-mx-6 sm:px-6 [@media(min-height:24rem)]:sticky">
      {children}
    </header>
  );
}
