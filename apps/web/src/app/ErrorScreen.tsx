import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { MascotSpeech } from '@/components/ui/MascotSpeech';

export function ErrorScreen() {
  return (
    <PageShell>
      <div role="alert" className="my-auto flex flex-col gap-5">
        <MascotSpeech mood="sorry">
          <h1 className="text-2xl">Une erreur est survenue</h1>
          <p className="mt-1">Vos données locales sont conservées.</p>
        </MascotSpeech>
        <Button
          tone="cobalt"
          isWide
          onClick={() => {
            window.location.reload();
          }}
        >
          Recharger l’application
        </Button>
      </div>
    </PageShell>
  );
}
