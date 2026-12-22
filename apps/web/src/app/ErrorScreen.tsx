import { Button } from '@/components/ui/Button';
import { PageShell } from '@/components/layout/PageShell';

export function ErrorScreen() {
  return (
    <PageShell>
      <div role="alert">
        <h1 className="text-2xl font-bold">Une erreur est survenue</h1>
        <p className="my-4">Vos données locales sont conservées.</p>
        <Button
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
