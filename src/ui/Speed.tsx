import { useMemo, useRef, useState } from 'react';
import { PASSAGES } from '../books';
import { parse } from '../core/text';
import { dayOf, startAt, totals, wpm } from '../core/training';
import { newId, smooth, useHidden } from '../lib/device';
import { goHome, useApp } from './app';
import { Choices } from './parts';

/** Measures natural reading: no highlight, no pace, just a page and a clock. */
export function Speed() {
  const app = useApp();
  const [passage] = useState(() => PASSAGES[totals(app.sessions).natural.length % PASSAGES.length]);
  const words = useMemo(() => parse(passage.paras).total, [passage]);
  const [phase, setPhase] = useState<'ready' | 'read' | 'check' | 'result' | 'again'>('ready');
  const [speed, setSpeed] = useState(0);
  const [right, setRight] = useState(false);
  const t = useRef({ from: 0, ms: 0 });
  const to = (p: typeof phase) => smooth(() => { setPhase(p); scrollTo(0, 0); });
  useHidden(() => { if (phase === 'read') setPhase('again'); });

  if (phase === 'ready' || phase === 'again') return (
    <div className="center in" key={phase}><div className="col mid">
      <h1>{phase === 'ready' ? 'Find your natural speed' : 'Let’s try that again'}</h1>
      <p>{phase === 'ready' ? 'Read one short page the way you normally would. Tap the button at the bottom when you reach the end.' : 'That timing didn’t look like one calm read-through, so it wasn’t counted.'}</p>
      <button type="button" className="go" onClick={() => { t.current.from = performance.now(); to('read'); }}>Show me the page</button>
      {app.settings.ready ? <button type="button" className="quiet" onClick={goHome}>Not now</button>
        : <button type="button" className="quiet" onClick={() => { app.set({ ready: true }); location.replace('#goal'); }}>Skip, start at {app.settings.pace}</button>}
    </div></div>
  );
  if (phase === 'read') return (
    <main className="passage in">
      <h1>{passage.title}</h1>
      <div className="text">{passage.paras.map((p) => <p key={p}>{p}</p>)}</div>
      <button type="button" className="go" onClick={() => {
        const ms = performance.now() - t.current.from, v = wpm(words, ms);
        if (v > 900 || v < 50) return to('again');
        t.current.ms = ms; setSpeed(v); to('check');
      }}>I’ve finished</button>
    </main>
  );
  if (phase === 'check') return <Choices ask={passage.question.ask} options={passage.question.options} onPick={(ok) => {
    const now = new Date();
    app.saveSession({ id: newId(), at: now.toISOString(), day: dayOf(now), mode: 'natural', bookId: passage.id, title: passage.title, words, ms: Math.round(t.current.ms), pace: speed, top: speed, check: 'question', understood: ok ? 'yes' : 'no', questionId: passage.question.id });
    // Training starts from here until the first paced read. Later checks only measure.
    if (!app.settings.ready || app.sessions.every((s) => s.mode === 'natural')) app.set(startAt(ok ? speed : speed * 0.9, app.settings.goal));
    setRight(ok); to('result');
  }} />;
  return (
    <div className="center in"><div className="col mid">
      <div className="huge">{speed}</div>
      <p className="unit">words per minute, naturally</p>
      <h2>{right ? 'And you took it in' : 'A little quick to take it all in'}</h2>
      <p>Most people read at 175 to 300. Your training pace is {app.settings.pace}, and it goes up as you understand more.</p>
      {app.settings.goal ? <button type="button" className="go" onClick={goHome}>Back home</button>
        : <button type="button" className="go" onClick={() => location.replace('#goal')}>Set my goal</button>}
    </div></div>
  );
}
