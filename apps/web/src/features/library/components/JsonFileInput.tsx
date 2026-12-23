import type { ChangeEvent } from 'react';

export interface JsonFileInputProps {
  readonly isBusy: boolean;
  readonly onSelectFile: (file: File) => void;
}

/** Recouvre l'étiquette qui le contient : toute la surface ouvre le choix du fichier. */
export function JsonFileInput({ isBusy, onSelectFile }: JsonFileInputProps) {
  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Permet de choisir de nouveau le même fichier après l'avoir corrigé.
    event.target.value = '';
    if (file !== undefined) {
      onSelectFile(file);
    }
  };

  return (
    <input
      type="file"
      accept=".json,application/json"
      aria-label="Importer une série (fichier .json)"
      disabled={isBusy}
      onChange={handleFile}
      className="absolute inset-0 cursor-pointer opacity-0"
    />
  );
}
