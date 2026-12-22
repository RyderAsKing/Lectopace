import { useEffect, useMemo, useRef, useState } from 'react';
import { begun, doneToday, finished, isDone, nextIdea, reviewFor, reviewed, type Known } from '../core/ideas';
import { parse } from '../core/text';
import { clampPace, dayOf, nextPace, startAt, toGoal, wpm, type Session } from '../core/training';
import { ideaById, seriesOf, type Idea as IdeaText } from '../ideas';
import { newId, smooth, useHidden } from '../lib/device';
import { allowReminders, canRemind } from '../lib/remind';
import { go, goHome, useApp } from './app';
import type { Phrase } from './Paced';
import { AskWhy, PaceStepper } from './parts';
import { Stage } from './Stage';

/** #idea/<id> opens one idea, #idea/next the next one, #idea/review only the question from before. */
export function Idea({ param }: { param: string }) {
  const app = useApp();
  const [idea] = useState(() => (param === 'review' ? null : ideaById(param) ?? nextIdea(app.known, app.settings.series)));
  const [review, setReview] = useState(() => (idea && (isDone(app.known[idea.id]) || app.known[idea.id] || app.places[idea.id]) ? null : reviewFor(app.known, dayOf(new Date()))));
  const nothing = !idea && !review;
  useEffect(() => { if (nothing) goHome(); }, [nothing]);
  if (review) return <Review known={review} onDone={() => (idea ? smooth(() => { setReview(null); scrollTo(0, 0); }) : goHome())} />;
  return idea ? <Run idea={idea} /> : <div className="center" />;
}

function Review({ known, onDone }: { known: Known; onDone: () => void }) {
  const app = useApp(), idea = ideaById(known.id)!;
  return <AskWhy q={idea.again} lead="A quick one from before" onPick={(right) => app.saveIdea(reviewed(known, right, dayOf(new Date())))} onDone={onDone} />;
}

type Phase = 'gauge' | 'cue' | 'read' | 'explain' | 'compare' | 'apply' | 'end' | 'recap';

function Run({ idea }: { idea: IdeaText }) {
  const app = useApp();
  const { settings } = app;
  const doc = useMemo(() => parse([`# ${idea.title}`, ...idea.paras]), [idea]);
  const [before] = useState(() => app.known[idea.id]);
  const again = isDone(before);
  const known = app.known[idea.id] ?? begun(idea.id);
  // The opening of a first idea doubles as the speed check: enough paragraphs for a fair timing.
  const opening = useMemo(() => { const i = doc.paras.findIndex((p) => p.start >= 130); return { paras: idea.paras.slice(0, i - 1), end: doc.paras[i].start }; }, [doc, idea]);
  const [first] = useState(() => { const w = again ? 0 : app.places[idea.id]?.word ?? 0; return w < doc.total ? w : 0; });
  const [start, setStart] = useState(first);
  const [phase, setPhase] = useState<Phase>(() => (before && !again ? (before.stage === 'apply' ? 'apply' : 'explain') : settings.ready || first ? 'read' : 'gauge'));
  const [playing, setPlaying] = useState(() => !document.hidden);
  const [gauged, setGauged] = useState(0);
  const [own, setOwn] = useState(known.own);
  const [pace, setPace] = useState({ from: settings.pace, to: settings.pace });
  const log = useRef({ id: newId(), began: new Date(), words: 0, ms: 0, cursor: first, placed: 0, top: 0 });
  const clock = useRef(0);
  const to = (p: Phase) => smooth(() => { setPhase(p); scrollTo(0, 0); });

  // Time spent away from the page isn't reading.
  useHidden(() => { if (phase === 'gauge') clock.current = NaN; });
  useEffect(() => { if (phase === 'gauge') clock.current = performance.now(); }, [phase]);

  const place = () => {
    const l = log.current;
    if (!l.ms || phase !== 'read') return;
    if (!again) app.savePlace(idea.id, l.cursor);
    l.placed = Date.now();
    if (l.ms >= 20000) app.saveSession(session());
  };
  const session = (): Session => {
    const l = log.current;
    return { id: l.id, at: l.began.toISOString(), day: dayOf(l.began), mode: 'idea', bookId: idea.id, title: idea.title, words: l.words, ms: Math.round(l.ms), pace: settings.pace, top: l.top, check: 'none', understood: null };
  };
  const latest = useRef(place);
  useEffect(() => { latest.current = place; });
  useEffect(() => () => latest.current(), []);

  const onPhrase = (p: Phrase) => {
    const l = log.current;
    l.words += p.words; l.ms += p.ms; l.cursor = p.end; l.top = Math.max(l.top, settings.pace);
    if (Date.now() - l.placed > 5000) place();
  };
  const read = () => {
    place();
    setPlaying(false);
    if (again) return to('recap');
    app.saveSession(session());
    app.saveIdea(begun(idea.id));
    to('explain');
  };
  const applied = (right: boolean) => {
    const today = dayOf(new Date());
    // The answer belongs to the session in which the text was finished, even if that was earlier.
    const s = app.sessions.findLast((x) => x.mode === 'idea' && x.bookId === idea.id);
    const next = nextPace(settings.pace, right ? 'yes' : 'no', app.sessions.filter((x) => x.id !== s?.id));
    if (s) app.saveSession({ ...s, check: 'question', understood: right ? 'yes' : 'no', questionId: idea.id });
    app.saveIdea(finished(known, right, today));
    setPace({ from: settings.pace, to: next });
    app.set({ pace: next });
  };

  switch (phase) {
    case 'gauge': return (
      <main className="passage in">
        <h1>{idea.title}</h1>
        <div className="text">{opening.paras.map((p) => <p key={p}>{p}</p>)}</div>
        <button type="button" className="go" onClick={() => {
          const ms = performance.now() - clock.current, v = wpm(opening.end, ms), ok = v >= 80 && v <= 700;
          if (ok) {
            const now = new Date();
            app.saveSession({ id: newId(), at: now.toISOString(), day: dayOf(now), mode: 'natural', bookId: idea.id, title: idea.title, words: opening.end, ms: Math.round(ms), pace: v, top: v, check: 'none', understood: null });
          }
          app.set({ ready: true, ...(ok ? startAt(v, settings.goal) : {}) });
          app.savePlace(idea.id, opening.end);
          log.current.cursor = opening.end;
          setGauged(ok ? clampPace(v) : 0); setStart(opening.end); to('cue');
        }}>Carry on</button>
      </main>
    );
    case 'cue': return (
      <div className="center in"><div className="col mid">
        <h1>{gauged ? `That was about ${gauged} words a minute` : `Let’s start at ${settings.pace} words a minute`}</h1>
        <p>From here the words light up at that pace, so your eyes can follow along. Tap anywhere to pause or change it.</p>
        <button type="button" className="go" onClick={() => { log.current.began = new Date(); setPlaying(true); to('read'); }}>Keep reading</button>
      </div></div>
    );
    case 'read': return (
      <Stage doc={doc} start={start} pace={settings.pace} playing={playing} setPlaying={(p) => { if (!p) place(); setPlaying(p); }} onPhrase={onPhrase} onEnd={read}>
        <PaceStepper />
        <button type="button" className="go" onClick={() => setPlaying(true)}>Keep reading</button>
        <button type="button" className="quiet" onClick={goHome}>Stop here for now</button>
      </Stage>
    );
    case 'explain': return (
      <main className="ask in"><form className="col" onSubmit={(e) => { e.preventDefault(); app.saveIdea({ ...known, own: own.trim() }); to('compare'); }}>
        <h2>{idea.title}</h2>
        <label htmlFor="own">Explain it in a sentence, as if to a friend.</label>
        <textarea id="own" rows={3} maxLength={600} value={own} onChange={(e) => setOwn(e.target.value)} />
        <button type="submit" className="go">{own.trim() ? 'Compare it' : 'I said it in my head'}</button>
      </form></main>
    );
    case 'compare': return (
      <main className="ask in"><div className="col">
        <Answers own={own} point={idea.point} />
        <button type="button" className="go" onClick={() => { app.saveIdea({ ...known, own: own.trim(), stage: 'apply' }); to('apply'); }}>Now use the idea</button>
      </div></main>
    );
    case 'apply': return <AskWhy q={idea.apply} onPick={applied} onDone={() => to('end')} />;
    case 'recap': return (
      <main className="ask in"><div className="col">
        <Answers own={known.own} point={idea.point} />
        <button type="button" className="go" onClick={goHome}>Done</button>
      </div></main>
    );
    case 'end': return <End idea={idea} pace={pace} />;
  }
}

function Answers({ own, point }: { own: string; point: string }) {
  return <>
    {own.trim() && <><p className="lead">Your words</p><p className="own">{own.trim()}</p></>}
    <p className="lead">One good answer</p>
    <blockquote>{point}</blockquote>
  </>;
}

/** Ends on an open question instead of a score. */
function End({ idea, pace }: { idea: IdeaText; pace: { from: number; to: number } }) {
  const app = useApp();
  const next = nextIdea(app.known, app.settings.series);
  const follows = !!next && seriesOf(next.id) === seriesOf(idea.id);
  const [now] = useState(() => { const d = new Date(), m = Math.floor(d.getMinutes() / 5) * 5; return `${String(d.getHours()).padStart(2, '0')}:${String(m).padStart(2, '0')}`; });
  const [said, setSaid] = useState('');
  const offer = canRemind && !!next && !app.settings.remind && !said && Object.values(app.known).filter(isDone).length <= 3;
  return (
    <main className="ask in"><div className="col wide">
      <p className="lead">{follows ? 'Next time' : 'You finished the series'}</p>
      <h1 className="hook">{idea.hook.replace(/ (\S+)$/, '\u00a0$1')}</h1>
      {!follows && next && <p>Next up: {next.title}</p>}
      {pace.to !== pace.from && <p>{pace.to > pace.from ? `You understood it, so your pace goes from ${pace.from} to ${pace.to}.${toGoal(pace.to, app.settings.goal)}` : `Your pace eases from ${pace.from} to ${pace.to}, so the meaning can catch up.`}</p>}
      <button type="button" className="go" onClick={goHome}>Done for today</button>
      {offer && <button type="button" className="quiet" onClick={async () => {
        if (await allowReminders().catch(() => false)) { app.set({ remind: now }); setSaid(`You’ll get a reminder each day at ${now}. Change it in Settings.`); }
        else setSaid('Your phone is blocking notifications for Lectopace. You can allow them in the phone’s settings.');
      }}>Remind me at this time tomorrow</button>}
      {said && <p className="note" role="status">{said}</p>}
      {next && <button type="button" className="quiet" onClick={() => go('idea', next.id)}>I can’t wait, read it now</button>}
    </div></main>
  );
}
export const useToday = () => { const { known } = useApp(); return doneToday(known, dayOf(new Date())); };
