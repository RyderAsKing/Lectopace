import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { openSql } from './sql';

export async function openNative() {
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  // A reload of the web view keeps the native connection alive, so reuse it.
  await sqlite.checkConnectionsConsistency().catch(() => {});
  const open = (await sqlite.isConnection('lectopace', false)).result;
  const db = open ? await sqlite.retrieveConnection('lectopace', false) : await sqlite.createConnection('lectopace', false, 'no-encryption', 1, false);
  await db.open();
  return openSql({
    exec: async (sql) => { await db.execute(sql); },
    query: async (sql, values) => (await db.query(sql, values)).values ?? [],
    batch: async (set) => { await db.executeSet(set, true); },
  });
}
