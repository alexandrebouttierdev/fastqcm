import type { ReactNode } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { useScreenEntry } from '@/hooks/useScreenEntry';

export interface ImportPageProps {
  readonly title: string;
  readonly backLabel: string;
  readonly onBack: () => void;
  readonly children: ReactNode;
}

/** Étape de l'import : une colonne étroite, un retour et un titre qui reçoit le focus. */
export function ImportPage({ title, backLabel, onBack, children }: ImportPageProps) {
  const headingRef = useScreenEntry();

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5">
      <header className="-ml-3 flex items-center gap-1.5">
        <IconButton icon="back" label={backLabel} onClick={onBack} />
        <h1 ref={headingRef} tabIndex={-1} className="text-[28px]/tight">
          {title}
        </h1>
      </header>
      {children}
    </div>
  );
}
