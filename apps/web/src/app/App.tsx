import { PageShell } from '@/components/layout/PageShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { SystemStatus, type OpenLocalDatabase } from '@/features/system-status';
import { ErrorScreen } from './ErrorScreen';
import { UpdatePrompt } from './pwa/UpdatePrompt';
import { useAppUpdate } from './pwa/useAppUpdate';

export interface AppProps {
  readonly version: string;
  readonly environmentName: string;
  readonly openLocalDatabase: OpenLocalDatabase;
  readonly onError: (error: unknown) => void;
}

export function App({ version, environmentName, openLocalDatabase, onError }: AppProps) {
  const update = useAppUpdate(onError);

  return (
    <ErrorBoundary fallback={<ErrorScreen />}>
      <PageShell>
        <SystemStatus
          version={version}
          environmentName={environmentName}
          openLocalDatabase={openLocalDatabase}
        />
        <UpdatePrompt update={update} />
      </PageShell>
    </ErrorBoundary>
  );
}
