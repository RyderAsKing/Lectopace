import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { begun, doneToday, finished, further, nextIdea, order, reminderTimes, reviewFor, reviewed, type KnownMap } from '../src/core/ideas';
import { counts, streak, type Session } from '../src/core/training';
import { SERIES } from '../src/ideas';
import { openIdb } from '../src/store/idb';
import { Store, cleanSettings, readBackup } from '../src/store/store';

const all = SERIES.flatMap((s) => s.ideas);
const words = (t: string) => t.split(/\s+/).length;
const done = (id: string, day: string, right = true) => finished(begun(id), right, day);

describe('the ideas themselves', () => {
  it('has two series of seven with unique ids', () => { expect(SERIES.map((s) => s.ideas.length)).toEqual([7, 7]); expect(new Set(all.map((i) => i.id)).size).toBe(14); });
  it.each(all.map((i) => [i.id, i] as const))('%s is complete', (_, i) => {
    const n = words(i.paras.join(' '));
    expect(n).toBeGreaterThan(600); expect(n).toBeLessThan(1000);
    expect(i.title.endsWith('?')).toBe(true);
    expect(i.point.length).toBeGreaterThan(60); expect(i.hook.length).toBeGreaterThan(60);
    expect(i.apply.ask).not.toBe(i.again.ask);
    for (const q of [i.apply, i.again]) { expect(new Set(q.options).size).toBe(3); expect(q.why.length).toBeGreaterThan(40); }
    expect([i.title, ...i.paras, i.point, i.hook].join(' ')).not.toMatch(/['"]|  |—/);
  });
  it('does not give answers away by length', () => {
    const longest = all.flatMap((i) => [i.apply, i.again]).filter((q) => q.options.slice(1).every((o) => o.length < q.options[0].length)).length;
    expect(longest).toBeLessThan(14); // half of 28
  });
});

describe('which idea comes next', () => {
  it('starts with the chosen series, then goes on to the other', () => {
    expect(nextIdea({}, 'chatbot')!.id).toBe('next-word');
    const known: KnownMap = Object.fromEntries(SERIES[1].ideas.map((i) => [i.id, done(i.id, '2026-01-01')]));
    expect(nextIdea(known, 'chatbot')!.id).toBe('gps');
    expect(order('chatbot')).toHaveLength(14);
  });
  it('waits for an unfinished idea, and ends after the last', () => {
    expect(nextIdea({ gps: begun('gps') }, 'phone')!.id).toBe('gps');
    expect(nextIdea(Object.fromEntries(all.map((i) => [i.id, done(i.id, '2026-01-01')])), 'phone')).toBeNull();
  });
  it('knows when today is done', () => { const k = { gps: done('gps', '2026-01-05') }; expect([doneToday(k, '2026-01-05'), doneToday(k, '2026-01-06'), doneToday({ gps: begun('gps') }, '2026-01-05')]).toEqual([true, false, false]); });
});

describe('asking again', () => {
  it('waits three days, asks once a day, and stops when it has stuck', () => {
    let k: KnownMap = { gps: done('gps', '2026-01-01'), clocks: done('clocks', '2026-01-02') };
    expect(reviewFor(k, '2026-01-03')).toBeNull();
    expect(reviewFor(k, '2026-01-20')!.id).toBe('gps');
    k = { ...k, gps: reviewed(k.gps, true, '2026-01-20') };
    expect(reviewFor(k, '2026-01-20')).toBeNull();
    expect(reviewFor(k, '2026-01-21')!.id).toBe('clocks');
    k = { ...k, clocks: reviewed(k.clocks, false, '2026-01-21') };
    expect(reviewFor(k, '2026-01-23')).toBeNull();
    expect(reviewFor(k, '2026-01-24')!.id).toBe('clocks');
  });
});

describe('reminders', () => {
  const at = new Date(2026, 0, 30, 9, 0);
  it('skips today when it is done or the time has passed, then stops after five', () => {
    expect(reminderTimes('18:30', at, false)[0]).toEqual(new Date(2026, 0, 30, 18, 30));
    expect(reminderTimes('18:30', at, true)[0]).toEqual(new Date(2026, 0, 31, 18, 30));
    const late = reminderTimes('08:00', at, false);
    expect(late).toHaveLength(5); expect(late[1]).toEqual(new Date(2026, 1, 1, 8, 0));
  });
});

describe('keeping it', () => {
  it('counts a quickly read idea as a day', () => {
    const s: Session = { id: 'x', at: '2026-01-01T10:00:00Z', day: '2026-01-01', mode: 'idea', bookId: 'gps', title: 'G', words: 660, ms: 50000, pace: 700, top: 700, check: 'question', understood: 'yes' };
    expect(counts(s)).toBe(true); expect(streak([s], '2026-01-01')).toBe(1); expect(counts({ ...s, check: 'none' })).toBe(false);
  });
  it('backs up and restores without losing ground, and accepts old backups', async () => {
    const a = new Store(await openIdb('ia')), b = new Store(await openIdb('ib'));
    await a.saveIdea(begun('gps')); await a.saveIdea({ ...done('clocks', '2026-01-02'), own: 'Gravity “wins”' });
    await b.saveIdea(done('gps', '2026-01-01'));
    const file = await a.backup();
    await b.restore(readBackup(JSON.stringify(file)));
    const got = await b.ideas();
    expect([got.gps.stage, got.clocks.own]).toEqual(['done', 'Gravity “wins”']);
    const { ideas: _, ...old } = file;
    await b.restore(readBackup(JSON.stringify(old)));
    expect(Object.keys(await b.ideas())).toHaveLength(2);
    expect(() => readBackup(JSON.stringify({ ...file, ideas: { gps: { id: 'gps' } } }))).toThrow();
    expect((await b.settings()).pace).toBe(220);
    await b.clear(); expect(await b.ideas()).toEqual({});
  });
  it('prefers the further, then the newer record', () => { const x = { ...begun('gps'), at: '2026-01-02T00:00:00Z' }, y = { ...done('gps', '2026-01-01'), at: '2026-01-01T00:00:00Z' }; expect(further(x, y)).toBe(y); expect(further(y, x)).toBe(y); });
  it('keeps a speed goal, and settings from before goals existed', () => { expect(cleanSettings({ goal: 500, from: 205 })).toMatchObject({ goal: 500, from: 205 }); expect(cleanSettings({ pace: 260 })).toMatchObject({ pace: 260, goal: null, hard: null, hardIds: [] }); expect(cleanSettings({ hard: 203, hardIds: ['pdf-a', 4] })).toMatchObject({ hard: 205, hardIds: ['pdf-a'] }); expect(cleanSettings({ goal: 9999 }).goal).toBe(700); expect(cleanSettings({ goal: 'x' }).goal).toBe(null); });
  it('keeps the new settings and drops bad ones', () => { expect(cleanSettings({ series: 'phone', remind: '07:45' })).toMatchObject({ series: 'phone', remind: '07:45' }); expect(cleanSettings({ series: 'x', remind: '25:00' })).toMatchObject({ series: null, remind: null }); });
});
