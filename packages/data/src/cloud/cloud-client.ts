import { createClient } from '@supabase/supabase-js';

export interface CloudConfiguration {
  readonly url: string;
  /** Clé publique uniquement : la clé service-role ne quitte jamais le serveur. */
  readonly publishableKey: string;
}

export type CloudClient = ReturnType<typeof createClient>;

/** Session persistante et renouvelée automatiquement (cahier des charges, § 10). */
export function createCloudClient(configuration: CloudConfiguration): CloudClient {
  return createClient(configuration.url, configuration.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
}
