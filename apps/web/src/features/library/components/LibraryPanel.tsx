import type { ChangeEvent } from 'react';
import { useLibrary, type LibraryServices } from '../hooks/useLibrary';
import { ImportReview } from './ImportReview';
import { LibraryMessageView } from './LibraryMessageView';
import { SeriesList } from './SeriesList';

export interface LibraryPanelProps {
  readonly services: LibraryServices;
  readonly onPlay: (seriesId: string) => void;
}

/** Écran d'essai temporaire : il sera remplacé après validation des maquettes. */
export function LibraryPanel({ services, onPlay }: LibraryPanelProps) {
  const { overview, preview, message, isBusy, selectFile, confirm, ignore, exportToFile } =
    useLibrary(services);

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Permet de choisir de nouveau le même fichier après l'avoir corrigé.
    event.target.value = '';
    if (file !== undefined) {
      void selectFile(file);
    }
  };

  return (
    <section aria-labelledby="library-title" className="mt-10">
      <h2 id="library-title" className="text-xl font-bold">
        Ma bibliothèque
      </h2>
      <p className="mt-3 border-l-4 border-amber-500 pl-3">
        Vos séries sont enregistrées uniquement dans ce navigateur. Elles disparaissent si vous
        effacez ses données ou utilisez la navigation privée, et toute personne qui l’utilise peut
        les lire. Exportez celles que vous voulez conserver.
      </p>

      <label className="mt-6 block">
        <span className="font-semibold">Importer une série (fichier .json)</span>
        <input
          type="file"
          accept=".json,application/json"
          disabled={isBusy}
          onChange={handleFile}
          className="mt-2 block w-full file:mr-3 file:min-h-11 file:rounded file:border file:border-solid file:border-slate-400 file:px-4 hover:file:bg-slate-100"
        />
      </label>

      <LibraryMessageView message={message} />

      {preview !== undefined && (
        <ImportReview
          preview={preview}
          themes={overview?.themes ?? []}
          isBusy={isBusy}
          onConfirm={(choice) => void confirm(choice)}
          onIgnore={ignore}
        />
      )}

      {overview !== undefined && (
        <SeriesList
          themes={overview.themes}
          isBusy={isBusy}
          onPlay={({ id }) => {
            onPlay(id);
          }}
          onExport={(series) => void exportToFile(series)}
        />
      )}
    </section>
  );
}
