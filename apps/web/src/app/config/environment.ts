import { AppError, err, ok, type Result } from '@fastqcm/domain';
import { z } from 'zod';

const environmentNames = ['development', 'test', 'staging', 'production'] as const;
const logLevels = ['debug', 'info', 'warn', 'error'] as const;

export type EnvironmentName = (typeof environmentNames)[number];

export interface Environment {
  readonly name: EnvironmentName;
  readonly logLevel: (typeof logLevels)[number];
  readonly bugsnagApiKey: string | undefined;
  /** Vrai seulement sur le site publié par Vercel, seul à fournir le script (ADR-0023). */
  readonly hasVisitStatistics: boolean;
  readonly cloud: { readonly url: string; readonly publishableKey: string } | undefined;
}

/** Une variable laissée vide équivaut à une variable absente. */
const optional = <TSchema extends z.ZodType>(schema: TSchema) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const environmentSchema = z
  .object({
    MODE: z.string(),
    VITE_APP_ENV: optional(z.enum(environmentNames)),
    VITE_LOG_LEVEL: optional(z.enum(logLevels)),
    VITE_BUGSNAG_API_KEY: optional(z.string().regex(/^[0-9a-f]{32}$/i)),
    VITE_VERCEL_ANALYTICS: optional(z.literal('on')),
    VITE_SUPABASE_URL: optional(z.url({ protocol: /^https?$/ })),
    VITE_SUPABASE_PUBLISHABLE_KEY: optional(
      z.string().refine((key) => !isPrivilegedSupabaseKey(key)),
    ),
  })
  .refine(
    (raw) =>
      (raw.VITE_SUPABASE_URL === undefined) === (raw.VITE_SUPABASE_PUBLISHABLE_KEY === undefined),
    {
      path: ['VITE_SUPABASE_URL'],
    },
  );

/** L'erreur liste les variables fautives sans jamais citer leur valeur. */
export function parseEnvironment(
  raw: Readonly<Record<string, unknown>>,
): Result<Environment, AppError<'configuration/invalid'>> {
  const parsed = environmentSchema.safeParse(raw);
  if (!parsed.success) {
    const variables = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0])))];
    return err(
      new AppError('configuration/invalid', { details: { variables: variables.join(', ') } }),
    );
  }

  const { MODE, ...variables } = parsed.data;
  const name = variables.VITE_APP_ENV ?? toEnvironmentName(MODE);
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: publishableKey } = variables;

  return ok({
    name,
    logLevel: variables.VITE_LOG_LEVEL ?? (name === 'development' ? 'debug' : 'warn'),
    bugsnagApiKey: variables.VITE_BUGSNAG_API_KEY,
    hasVisitStatistics: variables.VITE_VERCEL_ANALYTICS === 'on',
    cloud: url !== undefined && publishableKey !== undefined ? { url, publishableKey } : undefined,
  });
}

function toEnvironmentName(mode: string): EnvironmentName {
  return environmentNames.find((name) => name === mode) ?? 'development';
}

/** Détecte les clés serveur Supabase : format `sb_secret_…` ou JWT de rôle `service_role`. */
function isPrivilegedSupabaseKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) {
    return true;
  }
  const payload = key.split('.')[1];
  if (payload === undefined) {
    return false;
  }
  try {
    return atob(payload.replaceAll('-', '+').replaceAll('_', '/')).includes('service_role');
  } catch {
    return false;
  }
}
