import { useEffect, useState } from 'react';
import { PageShell } from '@/components/layout/PageShell';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { AttemptPanel, type AttemptServices } from '@/features/attempt';
import { LibraryPanel, type LibraryServices, type PlayRequest } from '@/features/library';
import { SystemStatus, type OpenLocalDatabase } from '@/features/system-status';
import { installBackNavigation } from '@/lib/back-navigation';
import { installDoubleClickGuard } from '@/lib/double-click-guard';
import { ErrorScreen } from './ErrorScreen';
import { UpdatePrompt } from './pwa/UpdatePrompt';
import { useAppUpdate } from './pwa/useAppUpdate';

export interface AppProps {
  readonly version: string;
  readonly environmentName: string;
  readonly openLocalDatabase: OpenLocalDatabase;
  readonly libraryServices: LibraryServices;
  readonly attemptServices: AttemptServices;
  readonly onError: (error: unknown) => void;
}

export function App({
  version,
  environmentName,
  openLocalDatabase,
  libraryServices,
  attemptServices,
  onError,
}: AppProps) {
  const update = useAppUpdate(onError);
  const [played, setPlayed] = useState<PlayRequest>();
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const uninstall = [installBackNavigation(), installDoubleClickGuard(window)];
    return () => {
      uninstall.forEach((remove) => {
        remove();
      });
    };
  }, []);

  return (
    <ErrorBoundary fallback={<ErrorScreen />}>
      {played === undefined ? (
        <PageShell width="wide">
          {/* Jamais proposée pendant une partie ou une modification (ADR-0006). */}
          {!isEditing && <UpdatePrompt update={update} />}
          <LibraryPanel
            services={libraryServices}
            onPlay={setPlayed}
            onEditingChange={setIsEditing}
          />
          {!isEditing && (
            <SiteFooter>
              <SystemStatus
                version={version}
                environmentName={environmentName}
                openLocalDatabase={openLocalDatabase}
              />
            </SiteFooter>
          )}
        </PageShell>
      ) : (
        <AttemptPanel
          services={attemptServices}
          {...played}
          onExit={() => {
            setPlayed(undefined);
          }}
        />
      )}
    </ErrorBoundary>
  );
}
