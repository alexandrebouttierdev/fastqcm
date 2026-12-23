import { useLocalDatabaseStatus, type OpenLocalDatabase } from '../hooks/useLocalDatabaseStatus';

export interface SystemStatusProps {
  readonly version: string;
  readonly environmentName: string;
  readonly openLocalDatabase: OpenLocalDatabase;
}

/** Bas de page : version à citer pour signaler un problème, et alerte si rien ne peut être enregistré. */
export function SystemStatus({ version, environmentName, openLocalDatabase }: SystemStatusProps) {
  const databaseStatus = useLocalDatabaseStatus(openLocalDatabase);

  return (
    <div>
      <p>
        Version {version}
        {environmentName !== 'production' && ` (${environmentName})`}
      </p>
      {databaseStatus === 'unavailable' && (
        <p role="alert" className="mt-2 font-bold text-ko">
          Ce navigateur ne permet pas d’enregistrer vos séries. Quittez la navigation privée ou
          essayez un autre navigateur.
        </p>
      )}
    </div>
  );
}
