import type { KV } from './kv';

/** What a SQLite driver has to do. The phone plugin and the tests each supply one. */
export interface Sql {
  exec(sql: string): Promise<void>;
  query(sql: string, values: string[]): Promise<Record<string, string>[]>;
  /** Runs all statements in one transaction. */
  batch(set: { statement: string; values: string[] }[]): Promise<void>;
}

export async function openSql(db: Sql): Promise<KV> {
  await db.exec('CREATE TABLE IF NOT EXISTS records (c TEXT NOT NULL, id TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY (c, id));');
  return {
    all: async (c) => (await db.query('SELECT id, value FROM records WHERE c = ? ORDER BY id', [c])).map((r) => ({ id: r.id, value: JSON.parse(r.value) })),
    async get(c, id) {
      const [r] = await db.query('SELECT value FROM records WHERE c = ? AND id = ?', [c, id]);
      return r ? JSON.parse(r.value) : undefined;
    },
    async put(rows) {
      if (rows.length) await db.batch(rows.map((r) => ({ statement: 'INSERT OR REPLACE INTO records (c, id, value) VALUES (?, ?, ?)', values: [r.c, r.id, JSON.stringify(r.value)] })));
    },
    async del(rows) {
      if (rows.length) await db.batch(rows.map((r) => ({ statement: 'DELETE FROM records WHERE c = ? AND id = ?', values: [r.c, r.id] })));
    },
    clear: () => db.batch([{ statement: 'DELETE FROM records WHERE c <> ?', values: [''] }]),
  };
}
