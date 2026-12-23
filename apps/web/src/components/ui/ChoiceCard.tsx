import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

const tones = {
  cobalt: 'bg-cobalt text-white [--edge:var(--color-cobalt-edge)]',
  sun: 'bg-sun text-night [--edge:var(--color-sun-edge)]',
  mint: 'bg-mint text-night [--edge:var(--color-mint-edge)]',
  sky: 'bg-sky text-night [--edge:var(--color-sky-edge)]',
} as const;

export interface ChoiceCardProps {
  readonly tone: keyof typeof tones;
  readonly icon: IconName;
  readonly title: string;
  readonly description: string;
  /** Bouton, sauf si `children` fournit un champ de fichier qui recouvre la carte. */
  readonly onClick?: () => void;
  readonly children?: ReactNode;
}

/** Grande carte de couleur, pour un choix qui engage la suite. */
export function ChoiceCard({ tone, icon, title, description, onClick, children }: ChoiceCardProps) {
  const className = `relief relative flex min-h-36 motion-safe:animate-pop-in w-full cursor-pointer items-center gap-4 rounded-[28px] px-5 py-4 text-left outline-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-3 focus-visible:outline-ink ${tones[tone]}`;
  const content = (
    <>
      <span className="flex size-18 shrink-0 items-center justify-center rounded-full bg-white text-night max-[359px]:size-14">
        <Icon name={icon} size={40} />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-[27px]/tight font-extrabold">{title}</span>{' '}
        <span className="mt-1 block">{description}</span>
      </span>
    </>
  );

  return children === undefined ? (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  ) : (
    <label className={className}>
      {content}
      {children}
    </label>
  );
}
