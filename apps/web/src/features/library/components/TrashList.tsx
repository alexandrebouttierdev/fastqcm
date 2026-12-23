import type { SeriesSummary } from '@fastqcm/application';
import { Button } from '@/components/ui/Button';

export interface TrashListProps {
  readonly series: readonly SeriesSummary[];
  readonly isBusy: boolean;
  readonly onRestore: (series: SeriesSummary) => void;
}

export function TrashList({ series, isBusy, onRestore }: TrashListProps) {
  return (
    series.length > 0 && (
      <details className="rounded-3xl border-2 border-line bg-surface px-4 py-3">
        <summary className="flex min-h-8 cursor-pointer items-center font-bold underline underline-offset-4">
          Corbeille ({series.length})
        </summary>
        <ul className="mt-3 flex flex-col gap-3">
          {series.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3">
              <span className="min-w-0 flex-1 basis-40 font-bold wrap-anywhere">{item.title}</span>
              <Button
                isCompact
                disabled={isBusy}
                aria-label={`Restaurer ${item.title}`}
                onClick={() => {
                  onRestore(item);
                }}
              >
                Restaurer
              </Button>
            </li>
          ))}
        </ul>
      </details>
    )
  );
}
