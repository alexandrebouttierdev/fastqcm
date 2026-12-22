import { ok, type Result } from '@fastqcm/domain';
import { readSeriesFile } from './read-series-file.ts';
import type { SeriesFileError } from './series-file-error.ts';
import type { SeriesDocumentV1, SeriesV1 } from './v1/schema.ts';

export interface SeriesExport {
  readonly seriesId: string;
  readonly series: SeriesV1;
  readonly exportedAt: Date;
}

/** Produit un fichier relu par l'import lui-même : tout export accepté est réimportable. */
export function writeSeriesFile(
  input: SeriesExport,
): Result<Uint8Array<ArrayBuffer>, SeriesFileError> {
  const document: SeriesDocumentV1 = {
    schema_version: 1,
    series_id: input.seriesId,
    exported_at: input.exportedAt.toISOString(),
    series: input.series,
  };
  const bytes = new TextEncoder().encode(`${JSON.stringify(document, null, 2)}\n`);

  const read = readSeriesFile({ name: 'export.json', bytes });
  return read.ok ? ok(bytes) : read;
}
