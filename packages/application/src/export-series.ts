import { err, LibraryError, type Result } from '@fastqcm/domain';
import { writeSeriesFile, type SeriesFileError } from '@fastqcm/json-contract';
import type { LibraryDependencies, LibraryStoreError } from './library-store.ts';
import { toSeriesV1 } from './series-content.ts';

/** Exporte la version courante d'une série, archivée ou non. */
export async function exportSeries(
  { store, now }: Pick<LibraryDependencies, 'store' | 'now'>,
  seriesId: string,
): Promise<Result<Uint8Array<ArrayBuffer>, LibraryError | LibraryStoreError | SeriesFileError>> {
  const found = await store.read(async (reader) => {
    const series = await reader.getSeries(seriesId);
    const content = series && (await reader.getContent(series.currentVersionId));
    return content && { exchangeId: series.exchangeId, content };
  });
  if (!found.ok) {
    return found;
  }
  if (found.value === undefined) {
    return err(new LibraryError('library/not_found'));
  }
  return writeSeriesFile({
    seriesId: found.value.exchangeId,
    series: toSeriesV1(found.value.content),
    exportedAt: now(),
  });
}
