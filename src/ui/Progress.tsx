import { isDone } from '../core/ideas';
import { counts, dayOf, goalShare, paceFor, streak, totals } from '../core/training';
import { go, useApp } from './app';
import { Page } from './parts';

const date = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString(undefined, o);

export function Progress() {
  const { sessions, known, settings } = useApp();
  const { pace, goal, from } = settings;
  const laps = sessions.filter((s) => s.mode !== 'free' && !s.hard && counts(s));
  const bars = laps.slice(-7), t = totals(sessions), days = streak(sessions, dayOf(new Date()));
  const top = Math.max(1, ...bars.map((s) => s.pace)) * 1.08;
  const nat = t.natural, last = nat.at(-1);
  const read = sessions.filter((s) => s.mode !== 'natural').reverse().slice(0, 20);
  if (!sessions.length) return (
    <Page title="Progress"><p>Your pace, streak and history will grow here after your first read.</p><button type="button" className="go" onClick={() => go('home')}>Start reading</button></Page>
  );
  return (
    <Page title="Progress">
      <section>
        <h2>{!goal ? `${pace} words a minute` : pace >= goal ? `You reached ${goal}` : `${pace}, on the way to ${goal}`}</h2>
        {goal && <div className="track" role="img" aria-label={`${Math.round(goalShare(settings) * 100)}% of the way`}><i style={{ width: `${Math.max(4, goalShare(settings) * 100)}%` }} /></div>}
        {goal && pace < goal && <p>{goal - pace} to go. You started at {from}.</p>}
        <button type="button" className="quiet left" onClick={() => go('goal')}>{!goal ? 'Set a speed goal' : pace >= goal ? 'Set a new goal' : 'Change my goal'}</button>
      </section>
      {bars.length > 0 && <figure>
        <figcaption>Training pace in your last {bars.length === 1 ? 'session' : `${bars.length} sessions`}, in words per minute</figcaption>
        <div className="bars">{bars.map((s) => (
          <div key={s.id}><b>{s.pace}</b><span><i className={s.understood === 'no' ? 'hollow' : undefined} style={{ height: `${(s.pace / top) * 100}%` }} /></span><small>{date(s.at, { weekday: 'short' })}</small></div>
        ))}</div>
        {bars.some((s) => s.understood === 'no') && <p className="note">An outlined bar means the meaning slipped that day.</p>}
      </figure>}
      <dl className="stats">
        <div><dt>Ideas understood</dt><dd>{Object.values(known).filter((k) => isDone(k) && (k.right || (k.seen && !k.due))).length}</dd></div>
        <div><dt>Days in a row</dt><dd>{days}</dd></div>
        <div><dt>Minutes read</dt><dd>{t.minutes.toLocaleString()}</dd></div>
        <div><dt>Words read</dt><dd>{t.words.toLocaleString()}</dd></div>
        <div><dt>Questions right</dt><dd>{t.asked ? `${t.right} of ${t.asked}` : 'None yet'}</dd></div>
        {settings.hardIds.length > 0 && <div><dt>Harder reading</dt><dd>{paceFor(settings, settings.hardIds[0])}</dd></div>}
      </dl>
      <section className="natural">
        <h2>Natural speed</h2>
        <p>{last ? `${last.pace} words per minute on ${date(last.at, { day: 'numeric', month: 'long' })}${nat.length > 1 ? `, and ${nat[0].pace} when you started.` : '. Check again in a week or two to see it move.'}` : 'Read a short page without the highlight to see your real, unpaced speed.'}</p>
        <button type="button" className="quiet left" onClick={() => go('speed')}>{last ? 'Check it again' : 'Find my speed'}</button>
      </section>
      {read.length > 0 && <section><h2>History</h2><ul className="history">{read.map((s) => (
        <li key={s.id}><b>{s.title}</b><span>{date(s.at, { weekday: 'short', day: 'numeric', month: 'short' })}, {Math.max(1, Math.round(s.ms / 60000))} min, {s.words.toLocaleString()} words</span></li>
      ))}</ul></section>}
    </Page>
  );
}
