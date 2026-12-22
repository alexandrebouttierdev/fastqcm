import type { AppError, Result } from '@fastqcm/domain';
import { useEffect, useState } from 'react';

export type OpenLocalDatabase = () => Promise<Result<void, AppError>>;
export type LocalDatabaseStatus = 'checking' | 'available' | 'unavailable';

export function useLocalDatabaseStatus(openLocalDatabase: OpenLocalDatabase): LocalDatabaseStatus {
  const [status, setStatus] = useState<LocalDatabaseStatus>('checking');

  useEffect(() => {
    let isCurrent = true;
    void openLocalDatabase().then((result) => {
      if (isCurrent) {
        setStatus(result.ok ? 'available' : 'unavailable');
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [openLocalDatabase]);

  return status;
}
