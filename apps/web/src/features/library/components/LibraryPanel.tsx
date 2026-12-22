import { MascotSpeech } from '@/components/ui/MascotSpeech';
import { useLibrary, type LibraryServices } from '../hooks/useLibrary';
import { ImportReview } from './ImportReview';
import { LibraryHeader } from './LibraryHeader';
import { LibraryMessageView } from './LibraryMessageView';
import { ResumeCard } from './ResumeCard';
import { SeriesList } from './SeriesList';
import { StorageNotice } from './StorageNotice';

export interface PlayRequest {
  readonly seriesId: string;
  /** Vrai si une partie attend : le mode est alors déjà choisi. */
  readonly isResuming: boolean;
}

export interface LibraryPanelProps {
  readonly services: LibraryServices;
  readonly onPlay: (request: PlayRequest) => void;
}

/** Accueil : reprendre une partie, choisir une série ou en importer une. */
export function LibraryPanel({ services, onPlay }: LibraryPanelProps) {
  const {
    overview,
    lastPlayed,
    preview,
    message,
    isBusy,
    selectFile,
    confirm,
    ignore,
    exportToFile,
  } = useLibrary(services);
  const isEmpty = overview?.themes.length === 0;

  return (
    <>
      <LibraryHeader isBusy={isBusy} onSelectFile={(file) => void selectFile(file)} />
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
        <div
          className={
            isEmpty ? 'flex flex-col gap-6' : 'grid gap-6 lg:grid-cols-[2fr_3fr] lg:gap-12'
          }
        >
          <div className="flex flex-col gap-5">
            {isEmpty && preview === undefined && (
              <MascotSpeech mood="happy">
                <h2 className="text-xl">Aucune série pour le moment.</h2>
                <p className="mt-1">Importez un fichier .json pour commencer à jouer.</p>
              </MascotSpeech>
            )}
            {lastPlayed !== undefined && (
              <ResumeCard
                title={lastPlayed.title}
                attempt={lastPlayed.unfinishedAttempt}
                isBusy={isBusy}
                onResume={() => {
                  onPlay({ seriesId: lastPlayed.id, isResuming: true });
                }}
              />
            )}
            <StorageNotice />
          </div>
          <SeriesList
            themes={overview.themes}
            isBusy={isBusy}
            onPlay={({ id, unfinishedAttempt }) => {
              onPlay({ seriesId: id, isResuming: unfinishedAttempt !== undefined });
            }}
            onExport={(series) => void exportToFile(series)}
          />
        </div>
      )}
    </>
  );
}
