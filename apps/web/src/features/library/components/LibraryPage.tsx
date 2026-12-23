import type { ReactNode } from 'react';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { IconButton } from '@/components/ui/IconButton';
import { useBackNavigation } from '@/hooks/useBackNavigation';
import { useScreenEntry } from '@/hooks/useScreenEntry';

export interface LibraryPageProps {
  readonly title: string;
  readonly backLabel: string;
  readonly onBack: () => void;
  readonly children: ReactNode;
}

/** Étape de l'import : une colonne étroite, un retour et un titre qui reçoit le focus. */
export function LibraryPage({ title, backLabel, onBack, children }: LibraryPageProps) {
  const headingRef = useScreenEntry();
  useBackNavigation(onBack);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5">
      <ScreenHeader>
        <div className="-ml-3 flex items-center gap-1.5">
          <IconButton icon="back" label={backLabel} onClick={onBack} />
          <h1 ref={headingRef} tabIndex={-1} className="text-[28px]/tight">
            {title}
          </h1>
        </div>
      </ScreenHeader>
      {children}
    </div>
  );
}
