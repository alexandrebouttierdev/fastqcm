import {
  archiveItem,
  buildSeriesRequest,
  confirmImport,
  deleteArchivedSeries,
  ensureSubtheme,
  exportSeries,
  getLibrary,
  openSeriesDraft,
  previewImport,
  previewReply,
  restoreItem,
  saveSeriesDraft,
  type ImportDecision,
  type ImportPreview,
  type LibraryDependencies,
  type LibraryOverview,
  type SeriesDraft,
  type SeriesRequest,
  type SeriesSummary,
  type UnfinishedAttempt,
} from '@fastqcm/application';
import type { AppError, Result } from '@fastqcm/domain';
import { SERIES_LIMITS, SeriesFileError, type ContractIssue } from '@fastqcm/json-contract';
import { useCallback, useEffect, useState } from 'react';
import { downloadFile } from '@/lib/download-file';
import { promptRules } from '@/lib/prompt-rules';
import { describeEditError, describeError, describeReplyError, toFileName } from '../labels';

export interface LibraryServices {
  readonly library: LibraryDependencies;
  /** Demande au navigateur de ne pas supprimer les données de lui-même. */
  readonly requestPersistentStorage: () => Promise<boolean>;
  readonly onError: (error: unknown) => void;
}

export interface LibraryMessage {
  readonly kind: 'success' | 'error';
  readonly text: string;
  readonly issues: readonly ContractIssue[];
}

/** Saisie du guide « Créer avec une IA ». */
export interface AiForm {
  readonly request: SeriesRequest;
  readonly reply: string;
}

const emptyAiForm: AiForm = {
  request: {
    subject: '',
    title: '',
    difficulty: 'medium',
    questionCount: 10,
    timer: { mode: 'none' },
  },
  reply: '',
};

/** Écran d'import affiché avant l'aperçu. */
export type ImportStep = 'choice' | 'ai';

export type ImportChoice =
  | { readonly action: 'replace' }
  | {
      readonly action: 'add' | 'copy';
      readonly themeName: string;
      readonly subthemeName: string;
    };

export function useLibrary({ library, requestPersistentStorage, onError }: LibraryServices) {
  const [overview, setOverview] = useState<LibraryOverview>();
  const [importStep, setImportStep] = useState<ImportStep>();
  /** Gardée ici : quitter le guide, ou une réponse refusée, ne l'efface pas. */
  const [aiForm, setAiForm] = useState(emptyAiForm);
  const [draft, setDraft] = useState<SeriesDraft>();
  const [preview, setPreview] = useState<ImportPreview>();
  const [message, setMessage] = useState<LibraryMessage>();
  const [isBusy, setIsBusy] = useState(false);
  const visibleSeries =
    overview?.themes.flatMap(({ subthemes }) => subthemes.flatMap(({ series }) => series)) ?? [];

  const showError = useCallback(
    (error: AppError, describe = describeError) => {
      // Un refus attendu s'affiche ; une panne du stockage est aussi journalisée.
      if (error.code.startsWith('library_store/')) {
        onError(error);
      }
      const issues = error instanceof SeriesFileError ? error.issues : [];
      setMessage({ kind: 'error', text: describe(error.code), issues });
    },
    [onError],
  );

  const applyOverview = useCallback(
    (result: Result<LibraryOverview, AppError>) => {
      if (result.ok) {
        setOverview(result.value);
      } else {
        showError(result.error);
      }
    },
    [showError],
  );

  useEffect(() => {
    let isCurrent = true;
    void getLibrary(library).then((result) => {
      if (isCurrent) {
        applyOverview(result);
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [library, applyOverview]);

  /** Une seule opération à la fois ; un défaut inattendu ne bloque pas l'écran. */
  const run = async (operation: () => Promise<void>) => {
    setIsBusy(true);
    setMessage(undefined);
    try {
      await operation();
    } catch (error) {
      onError(error);
      setMessage({ kind: 'error', text: describeError('unexpected'), issues: [] });
    } finally {
      setIsBusy(false);
    }
  };

  /** Relit la bibliothèque avant d'annoncer le succès : le message et la liste changent ensemble. */
  const showSuccess = async (text: string, closeScreen?: () => void) => {
    const updatedOverview = await getLibrary(library);
    closeScreen?.();
    setMessage({ kind: 'success', text, issues: [] });
    applyOverview(updatedOverview);
  };

  const showPreview = (result: Result<ImportPreview, AppError>, describe = describeError) => {
    if (result.ok) {
      setPreview(result.value);
      // L'aperçu confirmé ou ignoré ramène à la bibliothèque.
      setImportStep(undefined);
    } else {
      showError(result.error, describe);
    }
  };

  const selectFile = (file: File) =>
    run(async () => {
      // Contrôlé avant la lecture, pour ne pas charger un fichier énorme en mémoire.
      if (file.size > SERIES_LIMITS.fileBytes) {
        showError(new SeriesFileError('series_file/too_large'));
        return;
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      showPreview(await previewImport(library, { name: file.name, bytes }));
    });

  const submitReply = (reply: string) =>
    run(async () => {
      showPreview(await previewReply(library, reply), describeReplyError);
    });

  const confirm = (choice: ImportChoice) =>
    run(async () => {
      if (preview === undefined) {
        return;
      }
      const decision = await toDecision(library, choice);
      const result = decision.ok ? await confirmImport(library, preview, decision.value) : decision;
      if (!result.ok) {
        showError(result.error);
        return;
      }
      await showSuccess('La série est enregistrée.', () => {
        setPreview(undefined);
        setAiForm(emptyAiForm);
      });
      // Sans attendre : certains navigateurs interrogent l'utilisateur.
      requestPersistentStorage().catch(onError);
    });

  const exportToFile = ({ id, title }: SeriesSummary) =>
    run(async () => {
      const result = await exportSeries(library, id);
      if (result.ok) {
        downloadFile(toFileName(title), 'application/json', result.value);
      } else {
        showError(result.error);
      }
    });

  const edit = ({ id }: SeriesSummary) =>
    run(async () => {
      const result = await openSeriesDraft(library, id);
      if (result.ok) {
        setDraft(result.value);
      } else {
        showError(result.error);
      }
    });

  const saveDraft = (changed: SeriesDraft) =>
    run(async () => {
      const result = await saveSeriesDraft(library, changed);
      if (result.ok) {
        await showSuccess('La série est enregistrée.', () => {
          setDraft(undefined);
        });
      } else {
        showError(result.error, describeEditError);
      }
    });

  const moveToTrash = ({ id, title }: SeriesSummary) =>
    run(async () => {
      const result = await archiveItem(library, { kind: 'series', id });
      if (result.ok) {
        await showSuccess(`« ${title} » est dans la corbeille.`);
      } else {
        showError(result.error);
      }
    });

  const restore = ({ id, title }: SeriesSummary) =>
    run(async () => {
      const result = await restoreItem(library, { kind: 'series', id });
      if (result.ok) {
        await showSuccess(`« ${title} » est de retour dans la bibliothèque.`);
      } else {
        showError(result.error);
      }
    });

  const deleteForever = ({ id, title }: SeriesSummary) =>
    run(async () => {
      const result = await deleteArchivedSeries(library, id);
      if (result.ok) {
        await showSuccess(`« ${title} » est supprimée définitivement.`);
      } else {
        showError(result.error);
      }
    });

  return {
    overview,
    visibleSeries,
    lastPlayed: findLastPlayed(visibleSeries),
    draft,
    importStep,
    aiForm,
    setAiForm,
    preview,
    message,
    isBusy,
    showImportStep: (step: ImportStep | undefined) => {
      setMessage(undefined);
      setImportStep(step);
    },
    buildRequest: (request: SeriesRequest) => buildSeriesRequest(library, request, promptRules),
    selectFile,
    submitReply,
    confirm,
    exportToFile,
    edit,
    saveDraft,
    closeDraft: () => {
      setMessage(undefined);
      setDraft(undefined);
    },
    moveToTrash,
    restore,
    deleteForever,
    ignore: () => {
      setMessage(undefined);
      setPreview(undefined);
    },
  };
}

type StartedSeries = SeriesSummary & { readonly unfinishedAttempt: UnfinishedAttempt };

/** Série de la partie en cours la plus récente. Les dates ISO 8601 UTC se comparent comme du texte. */
function findLastPlayed(allSeries: readonly SeriesSummary[]): StartedSeries | undefined {
  return allSeries
    .filter((series): series is StartedSeries => series.unfinishedAttempt !== undefined)
    .reduce<StartedSeries | undefined>(
      (last, series) =>
        last !== undefined && last.unfinishedAttempt.updatedAt >= series.unfinishedAttempt.updatedAt
          ? last
          : series,
      undefined,
    );
}

async function toDecision(
  library: LibraryDependencies,
  choice: ImportChoice,
): Promise<Result<ImportDecision, AppError>> {
  if (choice.action === 'replace') {
    return { ok: true, value: choice };
  }
  const subtheme = await ensureSubtheme(library, choice);
  return subtheme.ok
    ? { ok: true, value: { action: choice.action, subthemeId: subtheme.value.id } }
    : subtheme;
}
