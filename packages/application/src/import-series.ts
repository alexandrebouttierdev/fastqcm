import {
  err,
  LibraryError,
  ok,
  type Result,
  type Series,
  type SeriesVersion,
} from '@fastqcm/domain';
import {
  compareSeries,
  copySeries,
  fingerprintSeries,
  readSeriesFile,
  type ContractWarning,
  type SeriesDocumentV1,
  type SeriesFile,
  type SeriesFileError,
} from '@fastqcm/json-contract';
import type {
  LibraryDependencies,
  LibraryReader,
  LibraryStoreError,
  LibraryWriter,
} from './library-store.ts';
import { summarizeSeries, type SeriesSummary } from './list-library.ts';
import { findOpenSubtheme, withoutArchive } from './organize-library.ts';
import { toSeriesContent, toSeriesV1 } from './series-content.ts';

/** Ignorer le fichier revient à ne rien confirmer. */
export type ImportAction = 'add' | 'replace' | 'copy';

export interface ImportMatch {
  readonly kind: 'none' | 'exact_duplicate' | 'identity_conflict' | 'potential_duplicate';
  /** Séries concernées ; une seule pour un doublon exact ou un conflit d'identité. */
  readonly series: readonly SeriesSummary[];
}

export interface ImportPreview {
  readonly document: SeriesDocumentV1;
  readonly fingerprint: string;
  readonly warnings: readonly ContractWarning[];
  readonly match: ImportMatch;
  readonly actions: readonly ImportAction[];
  /** Version que « Remplacer » succéderait, pour détecter une bibliothèque modifiée depuis. */
  readonly currentVersionId?: string;
}

export type ImportDecision =
  { readonly action: 'add' | 'copy'; readonly subthemeId: string } | { readonly action: 'replace' };

const ACTIONS: Readonly<Record<ImportMatch['kind'], readonly ImportAction[]>> = {
  none: ['add'],
  exact_duplicate: ['copy'],
  identity_conflict: ['replace', 'copy'],
  potential_duplicate: ['add'],
};

/** Lit un fichier et cherche les doublons, sans rien enregistrer. */
export async function previewImport(
  { store }: Pick<LibraryDependencies, 'store'>,
  file: SeriesFile,
): Promise<Result<ImportPreview, SeriesFileError | LibraryStoreError>> {
  const read = readSeriesFile(file);
  if (!read.ok) {
    return read;
  }
  const { document, warnings } = read.value;
  const fingerprint = await fingerprintSeries(document);

  const found = await store.read(async (reader) => {
    const existing = await reader.findSeriesByExchangeId(document.series_id.toLowerCase());
    return existing === undefined
      ? { match: await findPotentialDuplicates(reader, fingerprint) }
      : {
          match: await compareWithExisting(reader, document, existing),
          currentVersionId: existing.currentVersionId,
        };
  });
  return found.ok
    ? ok({
        document,
        fingerprint,
        warnings,
        ...found.value,
        actions: ACTIONS[found.value.match.kind],
      })
    : found;
}

/**
 * Lit la réponse collée d'une IA. Le texte qui entoure le JSON est ignoré ; le JSON lui-même n'est
 * jamais corrigé (ADR-0018).
 */
export function previewReply(dependencies: Pick<LibraryDependencies, 'store'>, reply: string) {
  const json = reply.slice(Math.max(reply.indexOf('{'), 0), reply.lastIndexOf('}') + 1);
  return previewImport(dependencies, {
    name: 'reply.json',
    bytes: new TextEncoder().encode(json),
  });
}

/** Enregistre un import confirmé par l'utilisateur, ce qui rend la série jouable (ADR-0014). */
export async function confirmImport(
  { store, generateId, now }: LibraryDependencies,
  preview: ImportPreview,
  decision: ImportDecision,
): Promise<Result<Series, LibraryError | LibraryStoreError>> {
  if (!preview.actions.includes(decision.action)) {
    return err(new LibraryError('library/unavailable_import_action'));
  }
  const document =
    decision.action === 'copy' ? copySeries(preview.document, generateId) : preview.document;
  const content = toSeriesContent(document.series, generateId);
  const exchangeId = document.series_id.toLowerCase();
  const date = now().toISOString();

  return store.write(async (writer) => {
    const existing = await writer.findSeriesByExchangeId(exchangeId);
    const target = await (decision.action === 'replace'
      ? replaceTarget(writer, existing, preview.currentVersionId)
      : newTarget(writer, existing, decision.subthemeId));
    if (!target.ok) {
      return target;
    }
    const version: SeriesVersion = {
      id: generateId(),
      seriesId: target.value.series.id,
      versionNumber: target.value.versionNumber,
      title: content.title,
      difficulty: content.difficulty,
      questionCount: content.questions.length,
      fingerprint: preview.fingerprint,
      createdAt: date,
    };
    const series: Series = {
      ...target.value.series,
      currentVersionId: version.id,
      updatedAt: date,
    };
    await writer.addVersion(version, content);
    await writer.putSeries(series);
    return ok(series);
  });

  async function newTarget(
    writer: LibraryWriter,
    existing: Series | undefined,
    subthemeId: string,
  ): Promise<Result<ImportTarget, LibraryError>> {
    if (existing !== undefined) {
      return err(new LibraryError('library/outdated_import_preview'));
    }
    const subtheme = await findOpenSubtheme(writer, subthemeId);
    return subtheme.ok
      ? ok({
          series: { id: generateId(), exchangeId, subthemeId, createdAt: date },
          versionNumber: 1,
        })
      : subtheme;
  }
}

interface ImportTarget {
  readonly series: Omit<Series, 'currentVersionId' | 'updatedAt'>;
  readonly versionNumber: number;
}

/** La série garde sa place et ses anciennes versions ; elle est restaurée si elle était archivée. */
async function replaceTarget(
  writer: LibraryWriter,
  existing: Series | undefined,
  expectedVersionId: string | undefined,
): Promise<Result<ImportTarget, LibraryError>> {
  if (existing === undefined || existing.currentVersionId !== expectedVersionId) {
    return err(new LibraryError('library/outdated_import_preview'));
  }
  const versions = await writer.listVersionsOfSeries(existing.id);
  return ok({
    series: withoutArchive(existing),
    versionNumber: Math.max(...versions.map((version) => version.versionNumber)) + 1,
  });
}

async function compareWithExisting(
  reader: LibraryReader,
  document: SeriesDocumentV1,
  existing: Series,
): Promise<ImportMatch> {
  const content = await reader.getContent(existing.currentVersionId);
  const isExact =
    content !== undefined &&
    compareSeries(document, {
      schema_version: 1,
      series_id: existing.exchangeId,
      exported_at: document.exported_at,
      series: toSeriesV1(content),
    }) === 'exact_duplicate';

  return {
    kind: isExact ? 'exact_duplicate' : 'identity_conflict',
    series: await summarizeSeries(reader, [existing]),
  };
}

/** Seules les versions courantes comptent : une ancienne version n'est plus dans la bibliothèque. */
async function findPotentialDuplicates(
  reader: LibraryReader,
  fingerprint: string,
): Promise<ImportMatch> {
  const versions = await reader.findVersionsByFingerprint(fingerprint);
  if (versions.length === 0) {
    return { kind: 'none', series: [] };
  }
  const versionIds = new Set(versions.map(({ id }) => id));
  const allSeries = await reader.listSeries();
  const duplicates = allSeries.filter((series) => versionIds.has(series.currentVersionId));
  return duplicates.length === 0
    ? { kind: 'none', series: [] }
    : { kind: 'potential_duplicate', series: await summarizeSeries(reader, duplicates) };
}
