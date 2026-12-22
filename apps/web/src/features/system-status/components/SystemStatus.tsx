import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import {
  useLocalDatabaseStatus,
  type LocalDatabaseStatus,
  type OpenLocalDatabase,
} from '../hooks/useLocalDatabaseStatus';

const databaseLabels: Readonly<Record<LocalDatabaseStatus, string>> = {
  checking: 'Vérification…',
  available: 'Disponible',
  unavailable: 'Indisponible',
};

export interface SystemStatusProps {
  readonly version: string;
  readonly environmentName: string;
  readonly openLocalDatabase: OpenLocalDatabase;
}

/** Écran technique temporaire : il vérifie le socle et ne préfigure aucun écran produit. */
export function SystemStatus({ version, environmentName, openLocalDatabase }: SystemStatusProps) {
  const isOnline = useOnlineStatus();
  const databaseStatus = useLocalDatabaseStatus(openLocalDatabase);

  return (
    <section aria-labelledby="system-status-title">
      <h1 id="system-status-title" className="text-2xl font-bold">
        FastQcm
      </h1>
      <p className="mt-2">Écran technique temporaire.</p>
      <dl className="mt-6 grid grid-cols-2 gap-2" aria-live="polite">
        <dt>Version</dt>
        <dd>{version}</dd>
        <dt>Environnement</dt>
        <dd>{environmentName}</dd>
        <dt>Connexion</dt>
        <dd>{isOnline ? 'En ligne' : 'Hors ligne'}</dd>
        <dt>Stockage local</dt>
        <dd>{databaseLabels[databaseStatus]}</dd>
      </dl>
    </section>
  );
}
