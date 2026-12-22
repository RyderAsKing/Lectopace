import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { App as Phone } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { INCLUDED } from '../books';
import { parse, type Doc } from '../core/text';
import type { Known, KnownMap } from '../core/ideas';
import type { Session, Settings } from '../core/training';
import { smooth } from '../lib/device';
import type { DocMeta, Place, Store } from '../store/store';

export const ROUTES = ['home', 'idea', 'laps', 'read', 'library', 'progress', 'settings', 'speed', 'goal', 'why'] as const;
export type Route = (typeof ROUTES)[number];
// An address is a screen, or a screen and an idea: #idea/gps
const here = (): { route: Route; param: string } => { const [h, param = ''] = location.hash.slice(1).split('/'); return ROUTES.includes(h as Route) ? { route: h as Route, param } : { route: 'home', param: '' }; };
export const go = (r: Route, param?: string) => { location.hash = param ? `${r}/${param}` : r; };
export const goHome = () => location.replace('#home');

export interface Data { settings: Settings; sessions: Session[]; places: Record<string, Place>; docs: DocMeta[]; known: KnownMap }
export const readAll = async (s: Store): Promise<Data> => {
  const [settings, sessions, places, docs, known] = await Promise.all([s.settings(), s.sessions(), s.places(), s.docs(), s.ideas()]);
  return { settings, sessions, places, docs, known };
};

function useModel(store: Store, first: Data) {
  const [data, setData] = useState(first);
  const [error, setError] = useState('');
  return useMemo(() => {
    const keep = (p: Promise<void>) => { p.catch(() => setError('Your last change couldn’t be saved. This device may be out of space.')); };
    return {
      ...data, error, store,
      set(change: Partial<Settings>) {
        setData((d) => { const settings = { ...d.settings, ...change }; keep(store.saveSettings(settings)); return { ...d, settings }; });
      },
      saveSession(s: Session) {
        keep(store.addSession(s));
        setData((d) => ({ ...d, sessions: [...d.sessions.filter((x) => x.id !== s.id), s].sort((a, b) => a.at.localeCompare(b.at)) }));
      },
      saveIdea(k: Known) {
        const now = { ...k, at: new Date().toISOString() };
        keep(store.saveIdea(now));
        setData((d) => ({ ...d, known: { ...d.known, [k.id]: now } }));
      },
      savePlace(id: string, word: number) {
        keep(store.savePlace(id, word));
        setData((d) => ({ ...d, places: { ...d.places, [id]: { word, at: new Date().toISOString() } } }));
      },
      async reload() { setData(await readAll(store)); },
    };
  }, [data, error, store]);
}
type Model = ReturnType<typeof useModel>;
const Ctx = createContext<Model>(null!);
export const useApp = () => use(Ctx);
export const Provider = ({ store, first, children }: { store: Store; first: Data; children: ReactNode }) => <Ctx value={useModel(store, first)}>{children}</Ctx>;

export function useRoute() {
  const [at, setAt] = useState(here);
  useEffect(() => {
    const f = () => smooth(() => { setAt(here()); scrollTo(0, 0); });
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const h = Phone.addListener('backButton', () => {
      const open = document.querySelector<HTMLDialogElement>('dialog[open]');
      if (open) open.close(); else if (here().route === 'home') void Phone.exitApp(); else goHome();
    });
    return () => { void h.then((x) => x.remove()); };
  }, []);
  return at;
}

export function useBook(id: string) {
  const { docs, places } = useApp();
  const inc = INCLUDED.find((b) => b.id === id);
  const pdf = docs.find((d) => d.id === id);
  const book = inc ?? pdf ?? INCLUDED[0];
  const word = places[book.id]?.word ?? 0;
  return { id: book.id, title: book.title, author: inc || !pdf ? (book as (typeof INCLUDED)[0]).author : 'Your PDF', words: book.words, word, share: Math.min(1, word / book.words), done: !!places[book.id] && word >= book.words * 0.995 };
}

/** The full text of a book, or null while it loads. */
export function useDoc(id: string): { doc: Doc | null; failed: boolean } {
  const { store } = useApp();
  const [got, setGot] = useState<{ id: string; doc: Doc | null }>();
  useEffect(() => {
    let live = true;
    const inc = INCLUDED.find((b) => b.id === id);
    (inc ? inc.load().then((m) => m.default) : store.text(id))
      .then((t) => { if (live) setGot({ id, doc: t?.length ? parse(t, !!inc) : null }); })
      .catch(() => { if (live) setGot({ id, doc: null }); });
    return () => { live = false; };
  }, [id, store]);
  return got?.id === id ? { doc: got.doc, failed: !got.doc } : { doc: null, failed: false };
}
