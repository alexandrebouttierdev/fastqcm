import { Button } from '@/components/ui/Button';
import { MascotSpeech } from '@/components/ui/MascotSpeech';
import { useLibrary, type LibraryServices } from '../hooks/useLibrary';
import { AiGuide } from './AiGuide';
import { ImportChoice } from './ImportChoice';
import { ImportPage } from './ImportPage';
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
  const library = useLibrary(services);
  const { overview, lastPlayed, importStep, preview, message, isBusy, showImportStep } = library;
  const isEmpty = overview?.themes.length === 0;
  const selectFile = (file: File) => void library.selectFile(file);
  const showChoice = () => {
    showImportStep('choice');
  };

  if (preview !== undefined) {
    return (
      <ImportPage
        key="preview"
        title="Vérifiez avant d’ajouter"
        backLabel="Retour à la bibliothèque"
        onBack={library.ignore}
      >
        <LibraryMessageView message={message} />
        <ImportReview
          preview={preview}
          themes={overview?.themes ?? []}
          isBusy={isBusy}
          onConfirm={(choice) => void library.confirm(choice)}
          onIgnore={library.ignore}
        />
      </ImportPage>
    );
  }
  if (importStep === 'ai') {
    return (
      <ImportPage
        key="ai"
        title="Créer un QCM avec une IA"
        backLabel="Retour au choix de l’import"
        onBack={showChoice}
      >
        <AiGuide
          message={message}
          buildRequest={library.buildRequest}
          isBusy={isBusy}
          onSelectFile={selectFile}
          onSubmitReply={(reply) => void library.submitReply(reply)}
        />
      </ImportPage>
    );
  }
  if (importStep === 'choice') {
    return (
      <ImportPage
        key="choice"
        title="Ajouter une série"
        backLabel="Retour à la bibliothèque"
        onBack={() => {
          showImportStep(undefined);
        }}
      >
        <LibraryMessageView message={message} />
        <ImportChoice
          isBusy={isBusy}
          onSelectFile={selectFile}
          onUseAi={() => {
            showImportStep('ai');
          }}
        />
      </ImportPage>
    );
  }

  return (
    <>
      <LibraryHeader isBusy={isBusy} onImport={showChoice} />
      <LibraryMessageView message={message} />
      {overview !== undefined && (
        <div
          className={
            isEmpty ? 'flex max-w-xl flex-col gap-6' : 'grid gap-6 lg:grid-cols-[2fr_3fr] lg:gap-12'
          }
        >
          <div className="flex flex-col gap-5">
            {isEmpty && (
              <>
                <MascotSpeech mood="happy">
                  <h2 className="text-xl">Aucune série pour le moment.</h2>
                  <p className="mt-1">
                    Importez un QCM, ou créez-en un avec l’IA de votre choix : je vous guide.
                  </p>
                </MascotSpeech>
                <Button tone="cobalt" isWide disabled={isBusy} onClick={showChoice}>
                  Ajouter ma première série
                </Button>
              </>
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
            onExport={(series) => void library.exportToFile(series)}
          />
        </div>
      )}
    </>
  );
}
