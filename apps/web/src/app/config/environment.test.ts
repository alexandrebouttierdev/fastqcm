import { describe, expect, it } from 'vitest';
import { parseEnvironment } from './environment';

const cloudUrl = 'https://example.supabase.co';
const toJwt = (role: string) => `header.${btoa(JSON.stringify({ role }))}.signature`;

describe('parseEnvironment', () => {
  it('starts without any variable', () => {
    expect(parseEnvironment({ MODE: 'development' })).toEqual({
      ok: true,
      value: {
        name: 'development',
        logLevel: 'debug',
        bugsnagApiKey: undefined,
        hasVisitStatistics: false,
        cloud: undefined,
      },
    });
  });

  it('treats empty variables as missing', () => {
    const result = parseEnvironment({
      MODE: 'production',
      VITE_APP_ENV: '',
      VITE_LOG_LEVEL: '',
      VITE_SUPABASE_URL: '',
      VITE_SUPABASE_PUBLISHABLE_KEY: '',
    });

    expect(result).toMatchObject({ ok: true, value: { name: 'production', logLevel: 'warn' } });
  });

  it('lets a production build target another environment', () => {
    expect(parseEnvironment({ MODE: 'production', VITE_APP_ENV: 'staging' })).toMatchObject({
      value: { name: 'staging' },
    });
  });

  it('offers visit statistics only where they are turned on', () => {
    expect(parseEnvironment({ MODE: 'production', VITE_VERCEL_ANALYTICS: 'on' })).toMatchObject({
      value: { hasVisitStatistics: true },
    });
  });

  it('falls back to development for an unknown Vite mode', () => {
    expect(parseEnvironment({ MODE: 'custom' })).toMatchObject({ value: { name: 'development' } });
  });

  it.each(['sb_publishable_abc', 'not.base64!.key', toJwt('anon')])(
    'accepts the public Supabase key %s',
    (publishableKey) => {
      const result = parseEnvironment({
        MODE: 'test',
        VITE_SUPABASE_URL: cloudUrl,
        VITE_SUPABASE_PUBLISHABLE_KEY: publishableKey,
      });

      expect(result).toMatchObject({ value: { cloud: { url: cloudUrl, publishableKey } } });
    },
  );

  it.each(['sb_secret_abc', toJwt('service_role')])(
    'rejects the privileged Supabase key without quoting it',
    (key) => {
      const result = parseEnvironment({
        MODE: 'test',
        VITE_SUPABASE_URL: cloudUrl,
        VITE_SUPABASE_PUBLISHABLE_KEY: key,
      });

      expect(result).toMatchObject({
        ok: false,
        error: { details: { variables: 'VITE_SUPABASE_PUBLISHABLE_KEY' } },
      });
      expect(JSON.stringify(result)).not.toContain(key);
    },
  );

  it.each([
    [{ VITE_SUPABASE_URL: cloudUrl }, 'VITE_SUPABASE_URL'],
    [{ VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc' }, 'VITE_SUPABASE_URL'],
    [
      { VITE_LOG_LEVEL: 'verbose', VITE_BUGSNAG_API_KEY: 'short' },
      'VITE_LOG_LEVEL, VITE_BUGSNAG_API_KEY',
    ],
  ])('lists the invalid variables of %o', (raw, variables) => {
    expect(parseEnvironment({ MODE: 'test', ...raw })).toMatchObject({
      ok: false,
      error: { code: 'configuration/invalid', details: { variables } },
    });
  });
});
