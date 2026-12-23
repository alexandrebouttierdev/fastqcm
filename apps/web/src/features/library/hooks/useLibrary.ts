import {
  buildSeriesRequest,
  confirmImport,
  ensureSubtheme,
  exportSeries,
  getLibrary,
  previewImport,
  previewReply,
  type ImportDecision,
  type ImportPreview,
  type LibraryDependencies,
  type LibraryOverview,
  type SeriesRequest,
  type SeriesSummary,
  type UnfinishedAttempt,
} from '@fastqcm/application';
import type { AppError, Result } from '@fastqcm/domain';
import { SERIES_LIMITS, SeriesFileError, type ContractIssue } from '@fastqcm/json-contract';
import { useCallback, useEffect, useState } from 'react';
import { downloadFile } from '@/lib/download-file';
import { promptRules } from '@/lib/prompt-rules';
import { describeError, describeReplyError, toFileName } from '../labels';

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
  const [preview, setPreview] = useState<ImportPreview>();
  const [message, setMessage] = useState<LibraryMessage>();
  const [isBusy, setIsBusy] = useState(false);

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
      // Relue avant d'annoncer le succès : le message et la liste changent ensemble.
      const updatedOverview = await getLibrary(library);
      setPreview(undefined);
      setMessage({ kind: 'success', text: 'La série est enregistrée.', issues: [] });
      applyOverview(updatedOverview);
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

  return {
    overview,
    lastPlayed: overview === undefined ? undefined : findLastPlayed(overview),
    importStep,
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
    ignore: () => {
      setMessage(undefined);
      setPreview(undefined);
    },
  };
}

type StartedSeries = SeriesSummary & { readonly unfinishedAttempt: UnfinishedAttempt };

/** Série de la partie en cours la plus récente. Les dates ISO 8601 UTC se comparent comme du texte. */
function findLastPlayed({ themes }: LibraryOverview): StartedSeries | undefined {
  return themes
    .flatMap(({ subthemes }) => subthemes.flatMap(({ series }) => series))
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
