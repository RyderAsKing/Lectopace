import 'fake-indexeddb/auto';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { openIdb } from '../src/store/idb';
import { openSql } from '../src/store/sql';
import { Store, readBackup } from '../src/store/store';
import { DEFAULTS, type Session } from '../src/core/training';

const sqlite = () => {
  const db = new DatabaseSync(':memory:');
  return openSql({
    exec: async (s) => db.exec(s),
    query: async (s, v) => db.prepare(s).all(...v) as Record<string, string>[],
    batch: async (set) => {
      db.exec('BEGIN');
      try { for (const x of set) db.prepare(x.statement).run(...x.values); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  });
};
let n = 0;
const ses = (id: string): Session => ({ id, at: '2026-05-01T08:00:00.000Z', day: '2026-05-01', mode: 'laps', bookId: 'alice', title: 'Alice’s “tale”', words: 1200, ms: 300000, pace: 220, top: 286, check: 'recall', understood: 'partly' });

describe.each([['IndexedDB', () => openIdb('t' + n++)], ['SQLite', sqlite]] as const)('%s', (_, open) => {
  it('starts with defaults and keeps settings', async () => {
    const s = new Store(await open());
    expect(await s.settings()).toEqual(DEFAULTS);
    await s.saveSettings({ ...DEFAULTS, pace: 300, ready: true });
    expect((await s.settings()).pace).toBe(300);
  });
  it('keeps sessions, places and imported files', async () => {
    const s = new Store(await open());
    await s.addSession(ses('b')); await s.addSession({ ...ses('a'), at: '2026-05-02T08:00:00.000Z' });
    expect((await s.sessions()).map((x) => x.id)).toEqual(['b', 'a']);
    await s.savePlace('alice', 42); await s.savePlace('alice', 77);
    expect((await s.places()).alice.word).toBe(77);
    await s.addDoc({ id: 'pdf-1', title: 'P', words: 2, added: '2026-05-01T00:00:00Z' }, ['Hello there’']);
    expect(await s.text('pdf-1')).toEqual(['Hello there’']);
    await s.removeDoc('pdf-1');
    expect([await s.docs(), await s.text('pdf-1')]).toEqual([[], undefined]);
  });
  it('restores a backup, and twice changes nothing more', async () => {
    const a = new Store(await open()), b = new Store(await open());
    await a.addSession(ses('one')); await a.savePlace('alice', 500);
    await a.addDoc({ id: 'pdf-9', title: 'P', words: 1, added: '2026-05-01T00:00:00Z' }, ['Hi']);
    const file = readBackup(JSON.stringify(await a.backup()));
    await b.addSession(ses('two'));
    await b.restore(file); await b.restore(file);
    expect((await b.sessions()).length).toBe(2);
    expect((await b.places()).alice.word).toBe(500);
    expect(await b.text('pdf-9')).toEqual(['Hi']);
    await b.savePlace('alice', 900);
    await b.restore(file);
    expect((await b.places()).alice.word).toBe(900);
    await b.clear();
    expect(await b.sessions()).toEqual([]);
  });
});

it('refuses other files and damaged backups', () => {
  for (const t of ['nope', '{}', '[]', 'null', '{"app":"lectopace","version":2}', '{"app":"lectopace","version":1,"sessions":[{"id":1}],"docs":[],"places":{}}']) expect(() => readBackup(t)).toThrow();
});
