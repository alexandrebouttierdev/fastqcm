import { Button } from '@/components/ui/Button';
import type { AppUpdate } from './useAppUpdate';

export function UpdatePrompt({ update }: { readonly update: AppUpdate }) {
  return (
    <div role="status">
      {update.isAvailable && (
        <div className="mt-6 border border-slate-400 p-4">
          <p>Une nouvelle version est disponible.</p>
          <div className="mt-3 flex gap-3">
            <Button onClick={update.apply}>Mettre à jour</Button>
            <Button onClick={update.postpone}>Plus tard</Button>
          </div>
        </div>
      )}
    </div>
  );
}
