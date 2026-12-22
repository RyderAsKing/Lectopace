import { useCallback, useEffect, useRef, useState } from 'react';
import { questionFor, type Question } from '../books';
import { slice, type Doc } from '../core/text';
import { LAPS, dayOf, isHard, lapMs, lapPace, nextPace, paceFor, streak, toGoal, withPace, wpm, type Session, type Understood } from '../core/training';
import { newId, smooth } from '../lib/device';
import { goHome, useApp, useBook, useDoc } from './app';
import type { Phrase } from './Paced';
import { Choices, PaceStepper } from './parts';
import { Stage } from './Stage';

export function Laps() {
  const { settings } = useApp();
  const [id] = useState(settings.bookId);
  const book = useBook(id);
  const { doc, failed } = useDoc(book.id);
  if (failed) return <Missing />;
  return doc ? <Run doc={doc} book={book} /> : <div className="center" />;
}
export const Missing = () => (
  <div className="center in"><div className="col mid"><h2>This text couldn’t be opened</h2><p>Pick another one to carry on.</p><button type="button" className="go" onClick={() => location.replace('#library')}>Open the library</button></div></div>
);

function Run({ doc, book }: { doc: Doc; book: ReturnType<typeof useBook> }) {
  const app = useApp();
  const { settings } = app;
  const pace = paceFor(settings, book.id), hard = isHard(settings, book.id);
  const [first] = useState(() => (book.word >= doc.total - 1 ? 0 : book.word));
  const [plan] = useState({ minutes: settings.minutes });
  const [phase, setPhase] = useState<'intro' | 'read' | 'check' | 'result'>('intro');
  const [lap, setLap] = useState(0);
  const [at, setAt] = useState(first);
  const [playing, setPlaying] = useState(false);
  const [quiz, setQuiz] = useState<Question | null>(null);
  const [saved, setSaved] = useState<{ session: Session; before: number; next: number }>();
  const log = useRef({ id: newId(), began: new Date(), lap: 0, words: 0, ms: 0, cursor: first, top: 0, placed: 0 });

  const begin = useCallback(() => smooth(() => { setPhase('read'); setPlaying(!document.hidden); }), []);
  useEffect(() => {
    if (phase !== 'intro') return;
    const t = setTimeout(begin, 3400);
    return () => clearTimeout(t);
  }, [phase, lap, begin]);


  const record = (check: Session['check'], understood: Understood, questionId?: string): Session => {
    const l = log.current;
    return { id: l.id, at: l.began.toISOString(), day: dayOf(l.began), mode: 'laps', bookId: book.id, title: book.title, words: l.words, ms: Math.round(l.ms), pace, top: l.top, check, understood, questionId, ...(hard && { hard }) };
  };
  // Leaving early, or the phone closing the app, still counts what was read.
  const place = () => {
    const l = log.current;
    if (!l.ms || (phase !== 'read' && phase !== 'intro')) return;
    app.savePlace(book.id, l.cursor);
    l.placed = Date.now();
    if (l.ms >= 20000) app.saveSession(record('none', null));
  };
  const finish = () => {
    const l = log.current;
    place();
    setPlaying(false);
    if (l.ms < 60000 && l.cursor < doc.total) return goHome();
    app.saveSession(record('none', null)); // kept even if the app is closed before the check
    const used = new Set(app.sessions.flatMap((s) => (s.questionId ? [s.questionId] : [])));
    smooth(() => { setQuiz(questionFor(book.id, doc, first, l.cursor, used)); setPhase('check'); });
  };
  const latest = useRef(place);
  useEffect(() => { latest.current = place; });
  useEffect(() => () => latest.current(), []);

  const onPhrase = (p: Phrase) => {
    const l = log.current;
    l.words += p.words; l.ms += p.ms; l.lap += p.ms; l.cursor = p.end;
    l.top = Math.max(l.top, lapPace(pace, lap));
    if (Date.now() - l.placed > 5000) place();
    if (!p.endsSentence || l.lap < lapMs(plan.minutes, lap) || p.end >= doc.total) return false;
    if (lap === LAPS.length - 1) { finish(); return true; }
    l.lap = 0;
    setPlaying(false);
    smooth(() => { setAt(l.cursor); setLap(lap + 1); setPhase('intro'); });
    return true;
  };
  const answer = (understood: Understood) => {
    const s = record(quiz ? 'question' : 'recall', understood, quiz?.id);
    const next = nextPace(pace, understood, app.sessions.filter((x) => x.id !== s.id), hard);
    app.saveSession(s);
    app.set(withPace(settings, book.id, next));
    smooth(() => { setSaved({ session: s, before: pace, next }); setPhase('result'); });
  };

  if (phase === 'intro') return (
    <div className="center in" key={lap}><div className="col mid">
      <h1 className="big">{LAPS[lap].name}</h1>
      <p>{LAPS[lap].hint}</p>
      <div className="fill" aria-hidden="true"><i /></div>
      <button type="button" className="quiet" onClick={begin}>Go now</button>
    </div></div>
  );
  if (phase === 'read') {
    const left = Math.max(1, Math.ceil((lapMs(plan.minutes, lap) - log.current.lap) / 60000));
    return (
      <Stage key={lap} doc={doc} id={book.id} start={at} pace={lapPace(pace, lap)} playing={playing} setPlaying={(p) => { if (!p) place(); setPlaying(p); }} onPhrase={onPhrase} onEnd={finish}>
        <p className="note">{LAPS[lap].name}, about {left} {left === 1 ? 'minute' : 'minutes'} left</p>
        <PaceStepper id={book.id} />
        <button type="button" className="go" onClick={() => setPlaying(true)}>Keep reading</button>
        <button type="button" className="quiet" onClick={finish}>End session</button>
      </Stage>
    );
  }
  if (phase === 'check') return quiz
    ? <Choices ask={quiz.ask} options={quiz.options} onPick={(right) => answer(right ? 'yes' : 'no')} />
    : <Recall doc={doc} from={Math.max(first, log.current.cursor - 70)} to={log.current.cursor} onPick={answer} />;

  const { session: s, before, next } = saved!;
  const days = streak(app.sessions, dayOf(new Date()));
  return (
    <div className="center in"><div className="col mid">
      <div className="huge">{next}</div>
      <p className="unit">{hard ? 'words per minute for harder reading' : 'words per minute next time'}</p>
      <h2>{s.understood === 'yes' ? 'You followed it' : s.understood === 'no' ? 'That one slipped past' : 'Good, steady reading'}</h2>
      <p>{next > before ? `Up from ${before}, because you kept hold of the meaning.${hard ? '' : toGoal(next, settings.goal)}` : next < before ? `Down from ${before}, so the meaning can catch up.` : 'Your pace stays the same until it feels clear.'}</p>
      <p>You read {s.words.toLocaleString()} words at {wpm(s.words, s.ms)} a minute{days > 1 ? `, ${days} days in a row.` : '.'}</p>
      <button type="button" className="go" onClick={goHome}>Done for today</button>
      <button type="button" className="quiet" onClick={() => { location.replace('#progress'); }}>See my progress</button>
    </div></div>
  );
}

function Recall({ doc, from, to, onPick }: { doc: Doc; from: number; to: number; onPick: (u: Understood) => void }) {
  const [show, setShow] = useState(false);
  return (
    <div className="center in"><div className="col">
      <h2>What was the main point?</h2>
      <p>Say it to yourself in one sentence. How clear was it?</p>
      {show ? <blockquote>… {slice(doc, from, to).map((p) => p.words.join(' ')).join(' ')}</blockquote>
        : <button type="button" className="quiet left" onClick={() => smooth(() => setShow(true))}>Show me the last few lines</button>}
      <div className="choices">
        <button type="button" onClick={() => onPick('yes')}>Clear</button>
        <button type="button" onClick={() => onPick('partly')}>Roughly there</button>
        <button type="button" onClick={() => onPick('no')}>I lost the thread</button>
      </div>
    </div></div>
  );
}
