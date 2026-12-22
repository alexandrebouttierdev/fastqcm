import type { ChangeEvent } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Logo } from '@/components/ui/Logo';

export interface LibraryHeaderProps {
  readonly isBusy: boolean;
  readonly onSelectFile: (file: File) => void;
}

export function LibraryHeader({ isBusy, onSelectFile }: LibraryHeaderProps) {
  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Permet de choisir de nouveau le même fichier après l'avoir corrigé.
    event.target.value = '';
    if (file !== undefined) {
      onSelectFile(file);
    }
  };

  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <Logo />
        <h1 className="text-[26px]">FastQcm</h1>
      </div>
      <label className="relief relative flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl border-2 border-line bg-surface px-4 font-display font-extrabold [--edge:var(--line)] has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-disabled:opacity-60">
        <Icon name="import" size={20} />
        Importer
        <input
          type="file"
          accept=".json,application/json"
          aria-label="Importer une série (fichier .json)"
          disabled={isBusy}
          onChange={handleFile}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
    </header>
  );
}
