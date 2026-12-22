import 'fake-indexeddb/auto';
import Dexie, { type DexieOptions } from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import {
  LocalDatabase,
  openLocalDatabase,
  toLocalDatabaseName,
  type LocalSpace,
} from './local-database.ts';

const guest: LocalSpace = { kind: 'guest' };
const firstAccount: LocalSpace = { kind: 'account', userId: 'user-1' };
const secondAccount: LocalSpace = { kind: 'account', userId: 'user-2' };

describe('openLocalDatabase', () => {
  afterEach(async () => {
    await Dexie.delete(toLocalDatabaseName(guest));
  });

  it('creates the database and can reopen it', async () => {
    const first = new LocalDatabase(guest);
    expect(await openLocalDatabase(first)).toEqual({ ok: true, value: undefined });
    expect(first.verno).toBe(2);
    first.close();

    const second = new LocalDatabase(guest);
    expect((await openLocalDatabase(second)).ok).toBe(true);
    second.close();
  });

  it.each([
    [new Dexie.MissingAPIError('no IndexedDB'), 'local_database/unsupported'],
    [new Dexie.QuotaExceededError('disk full'), 'local_database/quota_exceeded'],
    [new Error('unexpected'), 'local_database/open_failed'],
  ])('maps %s to a typed error', async (cause, code) => {
    const database = new LocalDatabase(guest);
    database.open = () => Dexie.Promise.reject(cause);

    const result = await openLocalDatabase(database);

    expect(result).toMatchObject({ ok: false, error: { code, cause } });
  });

  it('reports a browser without IndexedDB as unsupported', async () => {
    const withoutIndexedDb = { indexedDB: undefined, IDBKeyRange: undefined };
    const database = new LocalDatabase(guest, withoutIndexedDb as unknown as DexieOptions);

    const result = await openLocalDatabase(database);

    expect(result).toMatchObject({ ok: false, error: { code: 'local_database/unsupported' } });
  });
});

describe('local spaces', () => {
  const spaces = [guest, firstAccount, secondAccount];

  afterEach(async () => {
    await Promise.all(spaces.map((space) => Dexie.delete(toLocalDatabaseName(space))));
  });

  it('gives each space its own database', async () => {
    const databases = spaces.map((space) => new LocalDatabase(space));
    await Promise.all(databases.map((database) => openLocalDatabase(database)));

    expect((await Dexie.getDatabaseNames()).toSorted()).toEqual([
      'fastqcm-account-user-1',
      'fastqcm-account-user-2',
      'fastqcm-guest',
    ]);
    databases.forEach((database) => {
      database.close();
    });
  });

  it('leaves the other spaces intact when an account is removed', async () => {
    const databases = spaces.map((space) => new LocalDatabase(space));
    await Promise.all(databases.map((database) => openLocalDatabase(database)));

    await databases[1]?.delete();

    expect((await Dexie.getDatabaseNames()).toSorted()).toEqual([
      'fastqcm-account-user-2',
      'fastqcm-guest',
    ]);
    expect(databases[0]?.isOpen()).toBe(true);
    databases.forEach((database) => {
      database.close();
    });
  });
});
