import type { SeriesSummary } from '@fastqcm/application';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';

interface TrashActions {
  readonly isBusy: boolean;
  readonly onRestore: (series: SeriesSummary) => void;
  readonly onDelete: (series: SeriesSummary) => void;
}

export interface TrashListProps extends TrashActions {
  readonly series: readonly SeriesSummary[];
}

export function TrashList({ series, ...itemProps }: TrashListProps) {
  return (
    series.length > 0 && (
      <details className="rounded-3xl border-2 border-line bg-surface px-4 py-3">
        <summary className="flex min-h-8 cursor-pointer items-center font-bold underline underline-offset-4">
          Corbeille ({series.length})
        </summary>
        <ul className="mt-3 flex flex-col gap-4">
          {series.map((item) => (
            <TrashItem key={item.id} series={item} {...itemProps} />
          ))}
        </ul>
      </details>
    )
  );
}

function TrashItem({
  series,
  isBusy,
  onRestore,
  onDelete,
}: TrashActions & { readonly series: SeriesSummary }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { title } = series;

  return (
    <li className="flex flex-wrap items-center justify-between gap-3">
      <span className="min-w-0 flex-1 basis-40 font-bold wrap-anywhere">{title}</span>
      {isDeleting ? (
        <div className="flex basis-full flex-col gap-3.5 rounded-2xl border-2 border-ko p-3">
          <p>
            <strong>Supprimer définitivement cette série&nbsp;?</strong> Ses questions et toutes vos
            parties sur cette série seront effacées. Vous ne pourrez pas revenir en arrière.
          </p>
          <Button
            isCompact
            autoFocus
            onClick={() => {
              setIsDeleting(false);
            }}
          >
            Garder dans la corbeille
          </Button>
          <Button
            tone="ko"
            isCompact
            disabled={isBusy}
            onClick={() => {
              onDelete(series);
            }}
          >
            Supprimer définitivement
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button
            isCompact
            disabled={isBusy}
            aria-label={`Restaurer ${title}`}
            onClick={() => {
              onRestore(series);
            }}
          >
            Restaurer
          </Button>
          <Button
            tone="link"
            isCompact
            disabled={isBusy}
            aria-label={`Supprimer définitivement ${title}`}
            onClick={() => {
              setIsDeleting(true);
            }}
          >
            Supprimer définitivement
          </Button>
        </div>
      )}
    </li>
  );
}
