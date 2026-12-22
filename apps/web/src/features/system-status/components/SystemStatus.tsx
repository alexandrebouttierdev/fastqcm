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

/** Bas de page : dit si l'application peut enregistrer, et avec quelle version signaler un problème. */
export function SystemStatus({ version, environmentName, openLocalDatabase }: SystemStatusProps) {
  const isOnline = useOnlineStatus();
  const databaseStatus = useLocalDatabaseStatus(openLocalDatabase);
  const entries = [
    ['Version', environmentName === 'production' ? version : `${version} (${environmentName})`],
    ['Connexion', isOnline ? 'En ligne' : 'Hors ligne'],
    ['Stockage local', databaseLabels[databaseStatus]],
  ] as const;

  return (
    <footer className="mt-auto pt-6 text-[15px] text-muted">
      <dl aria-live="polite" className="flex flex-wrap gap-x-5 gap-y-1">
        {entries.map(([label, value]) => (
          <div key={label} className="flex gap-1">
            <dt>{label} :</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {databaseStatus === 'unavailable' && (
        <p role="alert" className="mt-2 font-bold text-ko">
          Ce navigateur ne permet pas d’enregistrer vos séries. Quittez la navigation privée ou
          essayez un autre navigateur.
        </p>
      )}
    </footer>
  );
}
