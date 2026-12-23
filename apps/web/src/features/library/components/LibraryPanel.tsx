import { useEffect, useLayoutEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { useLibrary, type LibraryServices } from '../hooks/useLibrary';
import { AiGuide } from './AiGuide';
import { ImportChoice } from './ImportChoice';
import { LibraryPage } from './LibraryPage';
import { ImportReview } from './ImportReview';
import { LibraryHeader } from './LibraryHeader';
import { LibraryMessageView } from './LibraryMessageView';
import { LibraryHero } from './LibraryHero';
import { SeriesCards } from './SeriesCards';
import { SeriesEditor } from './SeriesEditor';
import { StorageNotice } from './StorageNotice';
import { TrashList } from './TrashList';

export interface PlayRequest {
  readonly seriesId: string;
  /** Vrai si une partie attend : le mode est alors déjà choisi. */
  readonly isResuming: boolean;
}

export interface LibraryPanelProps {
  readonly services: LibraryServices;
  readonly onPlay: (request: PlayRequest) => void;
  /** Une mise à jour de l'application ne doit pas interrompre une modification (ADR-0006). */
  readonly onEditingChange: (isEditing: boolean) => void;
}

/** Accueil : reprendre une partie, choisir, modifier, supprimer ou importer une série. */
export function LibraryPanel({ services, onPlay, onEditingChange }: LibraryPanelProps) {
  const library = useLibrary(services);
  const {
    overview,
    visibleSeries,
    lastPlayed,
    importStep,
    preview,
    message,
    isBusy,
    showImportStep,
  } = library;
  const listTitleRef = useRef<HTMLHeadingElement>(null);
  const isEditing = library.draft !== undefined;
  const isHome = !isEditing && preview === undefined && importStep === undefined;
  const wasHomeRef = useRef(true);

  /** L'élément utilisé a disparu : le focus et l'écran reviennent en haut, près du message. */
  const showTop = () => {
    window.scrollTo(0, 0);
    listTitleRef.current?.focus({ preventScroll: true });
  };
  useLayoutEffect(() => {
    if (isHome && !wasHomeRef.current) {
      showTop();
    }
    wasHomeRef.current = isHome;
  }, [isHome]);
  useEffect(() => {
    onEditingChange(isEditing);
  }, [isEditing, onEditingChange]);
  const selectFile = (file: File) => void library.selectFile(file);
  const showChoice = () => {
    showImportStep('choice');
  };

  if (library.draft !== undefined) {
    return (
      <SeriesEditor
        key={library.draft.baseVersionId}
        initialDraft={library.draft}
        themes={overview?.themes ?? []}
        message={message}
        isBusy={isBusy}
        generateId={services.library.generateId}
        onSave={(draft) => void library.saveDraft(draft)}
        onClose={library.closeDraft}
      />
    );
  }
  if (preview !== undefined) {
    return (
      <LibraryPage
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
      </LibraryPage>
    );
  }
  if (importStep === 'ai') {
    return (
      <LibraryPage
        key="ai"
        title="Créer un QCM avec une IA"
        backLabel="Retour au choix de l’import"
        onBack={showChoice}
      >
        <AiGuide
          message={message}
          form={library.aiForm}
          onChangeForm={library.setAiForm}
          buildRequest={library.buildRequest}
          isBusy={isBusy}
          onSelectFile={selectFile}
          onSubmitReply={(reply) => void library.submitReply(reply)}
        />
      </LibraryPage>
    );
  }
  if (importStep === 'choice') {
    return (
      <LibraryPage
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
      </LibraryPage>
    );
  }

  return (
    <>
      <LibraryHeader />
      <LibraryMessageView message={message} />
      {overview !== undefined && (
        <>
          <LibraryHero
            series={visibleSeries}
            lastPlayed={lastPlayed}
            isBusy={isBusy}
            onResume={({ id }) => {
              onPlay({ seriesId: id, isResuming: true });
            }}
            onImport={showChoice}
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <h2 ref={listTitleRef} tabIndex={-1} className="text-[26px]/tight">
              Mes séries
            </h2>
            <Button tone="cobalt" isCompact disabled={isBusy} onClick={showChoice}>
              <span className="max-[359px]:hidden">
                <Icon name="import" size={20} />
              </span>
              <span className="whitespace-nowrap">Importer / Créer</span>
            </Button>
          </div>
          {visibleSeries.length === 0 && <p>Aucune série pour le moment.</p>}
          <SeriesCards
            themes={overview.themes}
            isBusy={isBusy}
            onPlay={({ id, unfinishedAttempt }) => {
              onPlay({ seriesId: id, isResuming: unfinishedAttempt !== undefined });
            }}
            onEdit={(series) => void library.edit(series)}
            onExport={(series) => void library.exportToFile(series)}
            onTrash={(series) => void library.moveToTrash(series).then(showTop)}
          />
          <TrashList
            series={overview.archived.series}
            isBusy={isBusy}
            onRestore={(series) => void library.restore(series).then(showTop)}
            onDelete={(series) => void library.deleteForever(series).then(showTop)}
          />
          <StorageNotice />
        </>
      )}
    </>
  );
}
