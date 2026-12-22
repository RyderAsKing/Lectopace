import { useEffect, useRef, useState } from 'react';
import { chapters, type Doc } from '../core/text';
import { dayOf, paceFor, wpm } from '../core/training';
import { newId, smooth } from '../lib/device';
import { goHome, useApp, useBook, useDoc } from './app';
import { Missing } from './Laps';
import type { PacedHandle, Phrase } from './Paced';
import { Icon, PaceStepper } from './parts';
import { Stage } from './Stage';

export function Reader() {
  const { settings } = useApp();
  const book = useBook(settings.bookId);
  const { doc, failed } = useDoc(book.id);
  if (failed) return <Missing />;
  return doc ? <Open doc={doc} book={book} /> : <div className="center" />;
}

function Open({ doc, book }: { doc: Doc; book: ReturnType<typeof useBook> }) {
  const app = useApp();
  const [first] = useState(() => (book.word >= doc.total - 1 ? 0 : book.word));
  const [playing, setPlaying] = useState(false);
  const [list, setList] = useState(false);
  const [ended, setEnded] = useState(false);
  const pages = useRef<PacedHandle>(null);
  const log = useRef({ id: newId(), began: new Date(), words: 0, ms: 0, cursor: first, moved: false, placed: 0 });
  const toc = chapters(doc);

  const keep = () => {
    const l = log.current;
    if (l.moved) app.savePlace(book.id, l.cursor);
    l.placed = Date.now();
    if (l.ms < 20000) return;
    const pace = wpm(l.words, l.ms);
    app.saveSession({ id: l.id, at: l.began.toISOString(), day: dayOf(l.began), mode: 'free', bookId: book.id, title: book.title, words: l.words, ms: Math.round(l.ms), pace, top: pace, check: 'none', understood: null });
  };
  const latest = useRef(keep);
  useEffect(() => { latest.current = keep; });
  useEffect(() => () => latest.current(), []);

  const onPhrase = (p: Phrase) => {
    const l = log.current;
    l.words += p.words; l.ms += p.ms; l.cursor = p.end; l.moved = true;
    if (Date.now() - l.placed > 5000) keep();
  };
  if (ended) return (
    <div className="center in"><div className="col mid">
      <h1 className="big">The end</h1><p>You finished {book.title}.</p>
      <button type="button" className="go" onClick={() => location.replace('#library')}>Pick your next one</button>
      <button type="button" className="quiet" onClick={goHome}>Back home</button>
    </div></div>
  );
  return (
    <Stage doc={doc} id={book.id} start={first} pace={paceFor(app.settings, book.id)} playing={playing} setPlaying={(p) => { if (!p) keep(); setList(false); setPlaying(p); }} handle={pages}
      onPhrase={onPhrase} onMove={(w) => { log.current.cursor = w; log.current.moved = true; keep(); }} onEnd={() => { keep(); setPlaying(false); smooth(() => setEnded(true)); }}>
      {list ? <>
        <ol className="toc">{toc.map((c) => <li key={c.start}><button type="button" onClick={() => { pages.current?.jump(c.start); setList(false); }}>{c.title}</button></li>)}</ol>
        <button type="button" className="quiet" onClick={() => setList(false)}>Close chapters</button>
      </> : <>
        <PaceStepper id={book.id} />
        <div className="row">
          <button type="button" className="round" aria-label="Back a page" onClick={() => pages.current?.turn(-1)}><Icon d="M15 5l-7 7 7 7" /></button>
          <button type="button" className="go" onClick={() => setPlaying(true)}>{log.current.moved ? 'Keep reading' : 'Start reading'}</button>
          <button type="button" className="round" aria-label="Forward a page" onClick={() => pages.current?.turn(1)}><Icon d="M9 5l7 7-7 7" /></button>
        </div>
        <div className="row">
          {toc.length > 1 && <button type="button" className="quiet" onClick={() => setList(true)}>Chapters</button>}
          <button type="button" className="quiet" onClick={goHome}>Done</button>
        </div>
      </>}
    </Stage>
  );
}
