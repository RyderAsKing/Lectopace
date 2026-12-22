import { useMemo, useState, type ReactNode } from 'react';
import { clampGoal, paceFor, withPace } from '../core/training';
import type { Ask } from '../ideas';
import { useApp, goHome } from './app';

export function Stepper({ value, unit, less, more, onLess, onMore }: { value: ReactNode; unit: string; less: string; more: string; onLess: () => void; onMore: () => void }) {
  return (
    <div className="stepper">
      <button type="button" className="round" aria-label={less} onClick={onLess}>−</button>
      <div aria-live="polite"><strong>{value}</strong><span>{unit}</span></div>
      <button type="button" className="round" aria-label={more} onClick={onMore}>+</button>
    </div>
  );
}
export function Pick<T extends string | number>({ name, value, options, onPick }: { name: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <fieldset><legend>{name}</legend><div className="pick">{options.map(([v, label]) => (
      <label key={v}><input type="radio" name={name} checked={v === value} onChange={() => onPick(v)} /><span>{label}</span></label>
    ))}</div></fieldset>
  );
}

/** Changes the pace of one text: the main pace, or the one for harder texts. */
export function PaceStepper({ id }: { id?: string }) {
  const { settings, set } = useApp(), pace = paceFor(settings, id);
  return <Stepper value={pace} unit="words per minute" less="Slower" more="Faster" onLess={() => set(withPace(settings, id, pace - 10))} onMore={() => set(withPace(settings, id, pace + 10))} />;
}

export const GoalStepper = ({ goal, pace, onGoal }: { goal: number; pace: number; onGoal: (goal: number) => void }) => (
  <Stepper value={goal} unit="words per minute" less="Lower goal" more="Higher goal" onLess={() => onGoal(clampGoal(goal - 25, pace))} onMore={() => onGoal(clampGoal(goal + 25, pace))} />
);

export const Page = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="page">
    <header><button type="button" className="round" aria-label="Back home" onClick={goHome}><Icon d="M15 5l-7 7 7 7" /></button><h1>{title}</h1></header>
    {children}
  </main>
);
export const Icon = ({ d }: { d: string }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

/** A question that explains its answer, whichever one you picked. */
export function AskWhy({ q, lead, onPick, onDone }: { q: Ask; lead?: string; onPick: (right: boolean) => void; onDone: () => void }) {
  const [picked, setPicked] = useState<string>();
  const order = useMemo(() => q.options.map((text) => ({ text, k: Math.random() })).sort((a, b) => a.k - b.k), [q]);
  const right = q.options[0], ok = picked === right;
  return (
    <main className="ask in"><div className="col">
      {lead && <p className="lead">{lead}</p>}
      <h2>{q.ask}</h2>
      <div className="choices">{order.map(({ text }) => (
        <button type="button" key={text} disabled={!!picked} className={!picked ? undefined : text === right ? 'right' : text === picked ? 'wrong' : 'other'} onClick={() => { setPicked(text); onPick(text === right); }}>
          <span>{text}</span>{picked && text === right && <Icon d="M5 13l5 5L20 7" />}{picked === text && !ok && <Icon d="M6 6l12 12M18 6L6 18" />}
        </button>
      ))}</div>
      <div role="status">{picked && <div className="why in"><p><b>{ok ? 'Yes.' : 'Not quite.'}</b> {q.why}</p></div>}</div>
      {picked && <button type="button" className="go in" ref={(b) => { b?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }} onClick={onDone}>Carry on</button>}
    </div></main>
  );
}

/** Three answers in a shuffled order that stays put while you look at it. */
export function Choices({ ask, options, onPick }: { ask: string; options: string[]; onPick: (right: boolean) => void }) {
  const order = useMemo(() => options.map((text, i) => ({ text, right: i === 0, k: Math.random() })).sort((a, b) => a.k - b.k), [options]);
  return (
    <div className="center in"><div className="col">
      <h2>{ask}</h2>
      <div className="choices">{order.map((o) => <button type="button" key={o.text} onClick={() => onPick(o.right)}>{o.text}</button>)}</div>
    </div></div>
  );
}

/** The sun climbs as the goal gets closer. */
export const Scene = ({ share = 0.35 }: { share?: number }) => (
  <svg className="scene" viewBox="0 0 390 440" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--sky1)' }} /><stop offset="1" style={{ stopColor: 'var(--sky2)' }} /></linearGradient></defs>
    <rect width="390" height="440" fill="url(#sky)" />
    <g className="height" style={{ transform: `translateY(${Math.round(30 - share * 90)}px)` }}><circle className="sun" cx="262" cy="176" r="62" fill="var(--sun)" /></g>
    <path d="M0 226C70 178 128 184 196 214S330 236 390 192V440H0z" fill="var(--hill1)" />
    <path d="M0 268C96 226 176 236 250 256S350 268 390 250V440H0z" fill="var(--hill2)" />
    <path d="M-70 440C-30 352 120 330 196 304C246 287 252 268 236 254L254 257C292 274 300 300 268 326C226 360 268 392 330 440z" fill="var(--road)" />
    <g fill="none" stroke="var(--line)" strokeWidth="3" strokeLinecap="round"><path d="M56 440C78 372 176 344 220 314C258 288 258 270 243 256" /><path d="M192 440C168 384 206 350 244 320C276 294 274 272 249 257" /></g>
  </svg>
);
