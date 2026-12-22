import 'fake-indexeddb/auto';
import Dexie, { type DexieOptions } from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { LocalDatabase, openLocalDatabase } from './local-database.ts';

const TEST_DATABASE = 'fastqcm-test';

describe('openLocalDatabase', () => {
  afterEach(async () => {
    await Dexie.delete(TEST_DATABASE);
  });

  it('creates the database and can reopen it', async () => {
    const first = new LocalDatabase(TEST_DATABASE);
    expect(await openLocalDatabase(first)).toEqual({ ok: true, value: undefined });
    expect(first.verno).toBe(1);
    first.close();

    const second = new LocalDatabase(TEST_DATABASE);
    expect((await openLocalDatabase(second)).ok).toBe(true);
    second.close();
  });

  it.each([
    [new Dexie.MissingAPIError('no IndexedDB'), 'local_database/unsupported'],
    [new Dexie.QuotaExceededError('disk full'), 'local_database/quota_exceeded'],
    [new Error('unexpected'), 'local_database/open_failed'],
  ])('maps %s to a typed error', async (cause, code) => {
    const database = new LocalDatabase(TEST_DATABASE);
    database.open = () => Dexie.Promise.reject(cause);

    const result = await openLocalDatabase(database);

    expect(result).toMatchObject({ ok: false, error: { code, cause } });
  });

  it('reports a browser without IndexedDB as unsupported', async () => {
    const withoutIndexedDb = { indexedDB: undefined, IDBKeyRange: undefined };
    const database = new LocalDatabase(TEST_DATABASE, withoutIndexedDb as unknown as DexieOptions);

    const result = await openLocalDatabase(database);

    expect(result).toMatchObject({ ok: false, error: { code: 'local_database/unsupported' } });
  });
});
