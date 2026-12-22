import { isDone, nextIdea, order, reviewFor } from '../core/ideas';
import { MAX_PACE, dayOf, goalShare, streak } from '../core/training';
import { SERIES } from '../ideas';
import { go, useApp, useBook } from './app';
import { useToday } from './Idea';
import { Icon, Scene } from './parts';

export function Home() {
  const { settings, sessions, known, places, set } = useApp();
  const book = useBook(settings.bookId);
  const now = new Date(), today = dayOf(now), hour = now.getHours();
  const days = streak(sessions, today);
  const hello = hour >= 5 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 18 ? 'Good afternoon' : 'Good evening';
  const run = days > 1 ? ` That’s ${days} days in a row.` : '';
  const next = nextIdea(known, settings.series), done = useToday();
  const partway = !!next && (!!known[next.id] || !!places[next.id]);
  const minutes = next ? Math.max(1, Math.round(next.paras.join(' ').split(/\s+/).length / settings.pace)) + 1 : 0;
  const { pace, goal } = settings;
  const fresh = !settings.ready && !settings.series && !sessions.length;
  const newGoal = (!goal || (pace >= goal && pace < MAX_PACE)) && <button type="button" className="quiet" onClick={() => go('goal')}>{goal ? 'Set a new goal' : 'Set a speed goal'}</button>;
  const readBook = <button type="button" className="quiet" onClick={() => go(book.word && !book.done ? 'laps' : 'library')}>{book.word && !book.done ? `Carry on with ${book.title}` : 'Read a book or a PDF'}</button>;
  return (
    <main className="home">
      <div className="view"><Scene share={goal ? goalShare(settings) : undefined} /></div>
      <div className="words"><div className="col">
        {fresh ? <>
          <h1>How fast do you read?</h1>
          <p>Read one short page to find out. Then train your eyes to go faster.</p>
          <button type="button" className="go" onClick={() => go('speed')}>Find my speed</button>
          <button type="button" className="quiet" onClick={() => { set({ ready: true }); go('goal'); }}>Skip, start at {pace}</button>
        </> : !settings.series ? <>
          <h1>Pick your first read</h1>
          <p>Short tech reads to train on, about four minutes each.</p>
          {SERIES.map((s) => <button key={s.id} type="button" className="topic" onClick={() => { set({ series: s.id }); go('idea', order(s.id).find((i) => !isDone(known[i.id]))?.id); }}><b>{s.title}</b><span>{s.ideas[0].title}</span></button>)}
          {readBook}
        </> : !next ? <>
          <h1>You’ve read every idea</h1>
          <p>{order(null).length} things that you can now explain.{run}</p>
          {reviewFor(known, today) ? <button type="button" className="go" onClick={() => go('idea', 'review')}>Try one quick question</button> : null}
          {readBook}
        </> : done && !partway ? <>
          <p className="lead">Next time</p>
          <h1 className="hook">{next.title}</h1>
          <p>That’s today done.{run}</p>
          <button type="button" className="go" onClick={() => go('idea', next.id)}>Read it now</button>
          {readBook}
        </> : <>
          <p className="lead">{!goal ? hello : pace >= goal ? `You reached ${goal} words a minute` : `${pace} words a minute, goal ${goal}`}</p>
          <h1 className="hook">{next.title}</h1>
          <p>{partway ? 'You’re partway through this one.' : `About ${minutes} minutes.${run}`}</p>
          <button type="button" className="go" onClick={() => go('idea', next.id)}>{partway ? 'Carry on' : 'Start reading'}</button>
          {newGoal}
        </>}
        <nav aria-label="Main">
          <button type="button" onClick={() => go('library')}><Icon d="M4 5h5a3 3 0 0 1 3 3v12a3 3 0 0 0-3-3H4zM20 5h-5a3 3 0 0 0-3 3v12a3 3 0 0 1 3-3h5z" />Library</button>
          <button type="button" onClick={() => go('progress')}><Icon d="M5 20v-6M12 20V9M19 20V4" />Progress</button>
          <button type="button" onClick={() => go('settings')}><Icon d="M4 8h9M19 8h1M4 16h1M11 16h9M16 5v6M8 13v6" />Settings</button>
        </nav>
      </div></div>
    </main>
  );
}
