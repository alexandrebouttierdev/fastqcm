import { Button } from '@/components/ui/Button';
import type { AppUpdate } from './useAppUpdate';

export function UpdatePrompt({ update }: { readonly update: AppUpdate }) {
  return (
    <div role="status" className="empty:-mb-5">
      {update.isAvailable && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-line p-4">
          <p>Une nouvelle version est disponible.</p>
          <div className="flex flex-wrap gap-3">
            <Button tone="cobalt" onClick={update.apply}>
              Mettre à jour
            </Button>
            <Button onClick={update.postpone}>Plus tard</Button>
          </div>
        </div>
      )}
    </div>
  );
}
