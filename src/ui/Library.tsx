import { useRef, useState, type ReactNode } from 'react';
import { INCLUDED } from '../books';
import { isDone, nextIdea } from '../core/ideas';
import { SERIES, type Series } from '../ideas';
import { go, useApp, useBook } from './app';
import { isHard, looksHard, paceFor } from '../core/training';
import { Icon, Page, Pick } from './parts';

const ART: Record<string, { bg: string; ink: string; art: ReactNode }> = {
  alice: { bg: '#1f63bd', ink: '#fff', art: <><ellipse cx="66" cy="122" rx="11" ry="40" fill="#fff" /><ellipse cx="96" cy="122" rx="11" ry="40" fill="#fff" /><ellipse cx="66" cy="126" rx="5" ry="28" fill="#ffb3c7" /><ellipse cx="96" cy="126" rx="5" ry="28" fill="#ffb3c7" /><circle cx="81" cy="180" r="34" fill="#fff" /></> },
  'time-machine': { bg: '#f2703f', ink: '#2a0f08', art: <><circle cx="80" cy="150" r="62" fill="#ffc9a3" /><circle cx="80" cy="150" r="44" fill="#f2703f" /><path d="M80 150V114M80 150l22 14" stroke="#2a0f08" strokeWidth="6" strokeLinecap="round" /></> },
  jekyll: { bg: '#2b2440', ink: '#fff', art: <><circle cx="80" cy="132" r="42" fill="#e9e2ff" /><path d="M80 90a42 42 0 0 1 0 84z" fill="#7d63c9" /></> },
  sherlock: { bg: '#c9d9c4', ink: '#17251a', art: <><circle cx="72" cy="112" r="36" fill="#fff" stroke="#17251a" strokeWidth="8" /><path d="M99 139l38 38" stroke="#17251a" strokeWidth="13" strokeLinecap="round" /></> },
};
const SERIES_ART: typeof ART = {
  phone: { bg: '#0f6b66', ink: '#fff', art: <><rect x="50" y="74" width="60" height="110" rx="12" fill="#fff" /><rect x="58" y="86" width="44" height="90" fill="#9fe0d4" /><g fill="none" stroke="#ffd166" strokeWidth="6" strokeLinecap="round"><path d="M122 104a22 22 0 0 1 0 34M134 92a40 40 0 0 1 0 58" /></g></> },
  chatbot: { bg: '#ffc94d', ink: '#33230a', art: <><path d="M26 92h108a10 10 0 0 1 10 10v46a10 10 0 0 1-10 10H70l-24 20v-20H26a10 10 0 0 1-10-10v-46a10 10 0 0 1 10-10z" fill="#33230a" /><g fill="#ffc94d"><circle cx="54" cy="125" r="8" /><circle cx="80" cy="125" r="8" /><circle cx="106" cy="125" r="8" /></g></> },
};
const PDF = { bg: '#ffd9c7', ink: '#3a1522', art: <g stroke="#c23f22" strokeWidth="6" strokeLinecap="round"><path d="M34 112h92M34 130h92M34 148h58" /></g> };

function Book({ id, onOpen }: { id: string; onOpen: () => void }) {
  const b = useBook(id), a = ART[id] ?? PDF, { settings } = useApp();
  return (
    <button type="button" className="book" onClick={onOpen}>
      <span className="cover" style={{ background: a.bg, color: a.ink }}>
        <svg viewBox="0 0 160 176" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{a.art}<rect width="7" height="176" fill="#000" opacity=".16" /></svg>
        <b>{b.title}</b>
      </span>
      <span>{b.done ? 'Finished' : b.word ? `${Math.max(1, Math.round(b.share * 100))}% read` : b.author}{settings.bookId === id && <em>Reading now</em>}</span>
    </button>
  );
}

function Ideas() {
  const app = useApp(), dlg = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Series>(SERIES[0]);
  const count = (s: Series) => s.ideas.filter((i) => isDone(app.known[i.id])).length;
  const next = open.ideas.find((i) => !isDone(app.known[i.id]));
  const read = (id: string) => { dlg.current!.close(); go('idea', id); };
  const current = nextIdea(app.known, app.settings.series);
  return <>
    <h2>Ideas</h2>
    <div className="shelf">{SERIES.map((s) => (
      <button key={s.id} type="button" className="book" onClick={() => { setOpen(s); dlg.current!.showModal(); }}>
        <span className="cover" style={{ background: SERIES_ART[s.id].bg, color: SERIES_ART[s.id].ink }}><svg viewBox="0 0 160 176" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{SERIES_ART[s.id].art}</svg><b>{s.title}</b></span>
        <span>{count(s) === s.ideas.length ? 'Finished' : `${count(s)} of ${s.ideas.length} read`}{app.settings.series && current && s.ideas.includes(current) && <em>Reading now</em>}</span>
      </button>
    ))}</div>
    <dialog ref={dlg} aria-labelledby="series-title" onClick={(e) => { if (e.target === dlg.current) dlg.current!.close(); }}>
      <div className="col">
        <h2 id="series-title">{open.title}</h2>
        <p>{open.about}</p>
        <ol className="toc">{open.ideas.map((i) => <li key={i.id}>{isDone(app.known[i.id]) ? <button type="button" onClick={() => read(i.id)}><b>{i.title}</b><Icon d="M5 13l5 5L20 7" /></button> : <span className={i === next ? 'next' : undefined}>{i.title}</span>}</li>)}</ol>
        {next && <button type="button" className="go" onClick={() => { app.set({ series: open.id }); read(next.id); }}>{count(open) ? 'Read the next one' : 'Start this series'}</button>}
        <button type="button" className="quiet" onClick={() => dlg.current!.close()}>Close</button>
      </div>
    </dialog>
  </>;
}

export function Library() {
  const app = useApp();
  const [open, setOpen] = useState(app.settings.bookId);
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const [sure, setSure] = useState(false);
  const file = useRef<HTMLInputElement>(null), dlg = useRef<HTMLDialogElement>(null);
  const show = (id: string) => { setOpen(id); setSure(false); dlg.current!.showModal(); };
  const book = useBook(open), isPdf = open.startsWith('pdf-');

  const mark = (id: string, hard: boolean) => app.set({ hardIds: [...app.settings.hardIds.filter((x) => x !== id), ...(hard ? [id] : [])] });

  const take = async (f: File) => {
    setProblem(''); setBusy('Opening your PDF');
    try {
      const { readPdf } = await import('../lib/pdf');
      const { meta, paras } = await readPdf(f, (n, of) => setBusy(`Reading page ${n} of ${of}`));
      await app.store.addDoc(meta, paras);
      await app.reload();
      if (!app.docs.some((d) => d.id === meta.id) && looksHard(paras.join(' ').split(/\s+/))) mark(meta.id, true);
      show(meta.id);
    } catch (e) { setProblem(e instanceof Error ? e.message : 'That PDF couldn’t be added.'); }
    setBusy('');
  };
  const use = (to: 'laps' | 'read') => { app.set({ bookId: open, ready: true }); dlg.current!.close(); go(to); };

  return (
    <Page title="Library">
      <Ideas />
      <h2>Your PDFs</h2>
      <button type="button" className="go" disabled={!!busy} onClick={() => file.current!.click()}><Icon d="M12 16V5M7 10l5-5 5 5M5 20h14" />{busy || 'Import a PDF'}</button>
      <input ref={file} type="file" accept="application/pdf,.pdf" hidden aria-label="PDF file" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void take(f); }} />
      <p className="note" role="status">{problem || 'Your files stay on this device.'}</p>
      {app.docs.length > 0 && <div className="shelf">{app.docs.map((d) => <Book key={d.id} id={d.id} onOpen={() => show(d.id)} />)}</div>}
      <h2>Books included</h2>
      <div className="shelf">{INCLUDED.map((b) => <Book key={b.id} id={b.id} onOpen={() => show(b.id)} />)}</div>
      <dialog ref={dlg} aria-labelledby="book-title" onClick={(e) => { if (e.target === dlg.current) dlg.current!.close(); }}>
        <div className="col">
          <h2 id="book-title">{book.title}</h2>
          <p>{book.author}, {book.words.toLocaleString()} words. About {Math.max(1, Math.round((book.words * (1 - (book.done ? 0 : book.share))) / paceFor(app.settings, open)))} minutes {book.word && !book.done ? 'left' : 'to read'} at {paceFor(app.settings, open)} words a minute.</p>
          <Pick name="This text is" value={isHard(app.settings, open) ? 1 : 0} options={[[0, 'Easy to follow'], [1, 'Harder']]} onPick={(v) => mark(open, v === 1)} />
          <button type="button" className="go" onClick={() => use('laps')}>Start a timed session</button>
          <button type="button" className="quiet" onClick={() => use('read')}>Just read</button>
          {isPdf && <button type="button" className="quiet warn" onClick={async () => {
            if (!sure) return setSure(true);
            dlg.current!.close();
            await app.store.removeDoc(open);
            mark(open, false);
            if (app.settings.bookId === open) app.set({ bookId: 'alice' });
            await app.reload();
          }}>{sure ? 'Tap again to remove it' : 'Remove from library'}</button>}
          <button type="button" className="quiet" onClick={() => dlg.current!.close()}>Close</button>
        </div>
      </dialog>
    </Page>
  );
}
