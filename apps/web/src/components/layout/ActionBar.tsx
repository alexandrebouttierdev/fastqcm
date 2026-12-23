import type { ReactNode } from 'react';

const tones = {
  page: 'bg-(--shell)',
  ok: '-mt-5 bg-ok-soft',
  ko: '-mt-5 bg-ko-soft',
} as const;

export interface ActionBarProps {
  /** `ok` et `ko` prolongent le panneau de correction placé juste au-dessus. */
  readonly tone?: keyof typeof tones;
  readonly children: ReactNode;
}

/** Actions toujours visibles en bas de l'écran, même quand la page est longue. */
export function ActionBar({ tone = 'page', children }: ActionBarProps) {
  return (
    <div
      className={`sticky bottom-0 z-10 -mx-4 -mb-8 px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 ${tone === 'page' ? 'mt-auto' : ''} ${tones[tone]}`}
    >
      {children}
    </div>
  );
}
