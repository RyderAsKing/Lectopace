import { DEFAULTS, MAX_PACE, MIN_PACE, clampPace, type Session, type Settings } from '../core/training';
import { further, type Known, type KnownMap } from '../core/ideas';
import type { KV } from './kv';

export interface Place { word: number; at: string }
export interface DocMeta { id: string; title: string; words: number; added: string }
export interface Backup {
  app: 'lectopace'; version: 1; exported: string;
  settings: Settings; sessions: Session[];
  places: Record<string, Place>;
  ideas?: KnownMap; // missing in backups made before ideas existed
  docs: (DocMeta & { paras: string[] })[];
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const str = (v: unknown): v is string => typeof v === 'string';
const isDate = (v: unknown) => str(v) && !Number.isNaN(Date.parse(v));
const okSession = (s: unknown) => isObj(s) && str(s.id) && !!s.id && isDate(s.at) && str(s.day) && /^\d{4}-\d\d-\d\d$/.test(s.day)
  && ['idea', 'laps', 'free', 'natural'].includes(s.mode as string) && str(s.bookId) && str(s.title) && num(s.words) && num(s.ms) && num(s.pace) && num(s.top)
  && ['question', 'recall', 'none'].includes(s.check as string) && ['yes', 'partly', 'no', null].includes(s.understood as string | null);
const dayOrNull = (v: unknown) => v === null || (str(v) && /^\d{4}-\d\d-\d\d$/.test(v));
const okKnown = ([id, k]: [string, unknown]) => isObj(k) && k.id === id && isDate(k.at) && ['explain', 'apply', 'done'].includes(k.stage as string)
  && dayOrNull(k.day) && dayOrNull(k.due) && dayOrNull(k.seen) && str(k.own) && [true, false, null].includes(k.right as boolean | null);
const okDoc = (d: unknown) => isObj(d) && str(d.id) && d.id.startsWith('pdf-') && str(d.title) && num(d.words) && isDate(d.added) && Array.isArray(d.paras) && d.paras.length > 0 && d.paras.every(str);

export function cleanSettings(v: unknown): Settings {
  const s = isObj(v) ? v : {};
  return {
    pace: num(s.pace) ? clampPace(s.pace as number) : DEFAULTS.pace,
    minutes: s.minutes === 10 ? 10 : 5,
    size: num(s.size) ? Math.min(6, Math.max(1, Math.round(s.size as number))) : DEFAULTS.size,
    type: num(s.type) ? Math.min(3, Math.round(s.type as number)) : DEFAULTS.type,
    theme: s.theme === 'light' || s.theme === 'dark' ? s.theme : 'auto',
    bookId: str(s.bookId) ? s.bookId : DEFAULTS.bookId,
    ready: s.ready === true,
    series: s.series === 'phone' || s.series === 'chatbot' ? s.series : null,
    remind: str(s.remind) && /^([01]\d|2[0-3]):[0-5]\d$/.test(s.remind) ? s.remind : null,
    goal: num(s.goal) && (s.goal as number) >= MIN_PACE ? Math.min(MAX_PACE, s.goal as number) : null,
    from: num(s.from) ? clampPace(s.from as number) : DEFAULTS.from,
    hard: num(s.hard) ? clampPace(s.hard as number) : null,
    hardIds: Array.isArray(s.hardIds) ? s.hardIds.filter(str) : [],
  };
}

export function readBackup(text: string): Backup {
  let b: unknown;
  try { b = JSON.parse(text); } catch { throw new Error('That file isn’t a Lectopace backup.'); }
  if (!isObj(b) || b.app !== 'lectopace') throw new Error('That file isn’t a Lectopace backup.');
  if (b.version !== 1) throw new Error('This backup comes from a newer version of Lectopace.');
  const places = isObj(b.places) ? Object.values(b.places) : [];
  if (!Array.isArray(b.sessions) || !b.sessions.every(okSession) || !Array.isArray(b.docs) || !b.docs.every(okDoc)
    || !isObj(b.places) || !places.every((p) => isObj(p) && num(p.word) && isDate(p.at))
    || (b.ideas !== undefined && !(isObj(b.ideas) && Object.entries(b.ideas).every(okKnown)))) throw new Error('This backup is damaged, so nothing was changed.');
  return { ...(b as unknown as Backup), settings: cleanSettings(b.settings) };
}

export class Store {
  constructor(private kv: KV) {}
  async settings() { return cleanSettings(await this.kv.get('settings', 'main')); }
  saveSettings(s: Settings) { return this.kv.put([{ c: 'settings', id: 'main', value: s }]); }
  async sessions() { return ((await this.kv.all('sessions')).map((r) => r.value) as Session[]).sort((a, b) => a.at.localeCompare(b.at)); }
  addSession(s: Session) { return this.kv.put([{ c: 'sessions', id: s.id, value: s }]); }
  async places() { return Object.fromEntries((await this.kv.all('places')).map((r) => [r.id, r.value as Place])); }
  savePlace(bookId: string, word: number) { return this.kv.put([{ c: 'places', id: bookId, value: { word, at: new Date().toISOString() } }]); }
  // Ideas share the settings collection, so databases made by the first version need no upgrade.
  async ideas(): Promise<KnownMap> { return Object.fromEntries((await this.kv.all('settings')).filter((r) => r.id.startsWith('idea:')).map((r) => [r.id.slice(5), r.value as Known])); }
  saveIdea(k: Known) { return this.kv.put([{ c: 'settings', id: `idea:${k.id}`, value: k }]); }
  async docs() { return ((await this.kv.all('docs')).map((r) => r.value) as DocMeta[]).sort((a, b) => b.added.localeCompare(a.added)); }
  text(id: string) { return this.kv.get('texts', id) as Promise<string[] | undefined>; }
  addDoc(meta: DocMeta, paras: string[]) { return this.kv.put([{ c: 'docs', id: meta.id, value: meta }, { c: 'texts', id: meta.id, value: paras }]); }
  removeDoc(id: string) { return this.kv.del([{ c: 'docs', id }, { c: 'texts', id }, { c: 'places', id }]); }
  clear() { return this.kv.clear(); }

  async backup(): Promise<Backup> {
    const [settings, sessions, places, docs, ideas] = await Promise.all([this.settings(), this.sessions(), this.places(), this.docs(), this.ideas()]);
    return {
      app: 'lectopace', version: 1, exported: new Date().toISOString(), settings, sessions, places, ideas,
      docs: await Promise.all(docs.map(async (d) => ({ ...d, paras: (await this.text(d.id)) ?? [] }))),
    };
  }
  /** Merges: sessions join by id, the most recent place in each book wins, and ideas never lose ground. */
  async restore(b: Backup) {
    const mine = await this.places(), known = await this.ideas();
    await this.kv.put([
      { c: 'settings', id: 'main', value: b.settings },
      ...b.sessions.map((s) => ({ c: 'sessions' as const, id: s.id, value: s })),
      ...Object.entries(b.places).filter(([id, p]) => !mine[id] || p.at > mine[id].at).map(([id, p]) => ({ c: 'places' as const, id, value: p })),
      ...Object.values(b.ideas ?? {}).map((k) => ({ c: 'settings' as const, id: `idea:${k.id}`, value: known[k.id] ? further(known[k.id], k) : k })),
      ...b.docs.flatMap(({ paras, ...meta }) => [{ c: 'docs' as const, id: meta.id, value: meta }, { c: 'texts' as const, id: meta.id, value: paras }]),
    ]);
  }
}
