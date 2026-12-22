import type { ReactNode } from 'react';

const tones = {
  page: 'bg-page text-ink',
  cobalt: 'bg-cobalt text-white',
  exam: 'bg-exam text-ink',
} as const;

const widths = { narrow: 'max-w-xl', medium: 'max-w-5xl', wide: 'max-w-6xl' } as const;

export interface PageShellProps {
  readonly tone?: keyof typeof tones;
  readonly width?: keyof typeof widths;
  readonly children: ReactNode;
}

/** Page pleine hauteur : la couleur du mode remplit l'écran, le contenu reste centré. */
export function PageShell({ tone = 'page', width = 'narrow', children }: PageShellProps) {
  return (
    <main className={`min-h-dvh ${tones[tone]}`}>
      <div
        className={`mx-auto flex min-h-dvh flex-col gap-5 px-4 pt-4 pb-8 sm:px-6 ${widths[width]}`}
      >
        {children}
      </div>
    </main>
  );
}
