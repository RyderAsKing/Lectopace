import { Fragment, useEffect, useState } from 'react';
import { calm, smooth } from '../lib/device';
import { goHome, useApp } from './app';

/** Steps light up words from..to (exclusive) for a while, then the line starts again. */
type Step = [from: number, to: number, ms: number];
interface Card { title: string; text: string; words: string[]; steps: Step[]; still: number }
const each = (n: number, ms: number): Step[] => Array.from({ length: n }, (_, i) => [i, i + 1, ms]);

const CARDS: Card[] = [
  { title: 'Hear that voice in your head?', text: 'It says the words as you read them. That’s called subvocalization, and most people do it.',
    words: ['You', 'can', 'hear', 'this', 'right', 'now'], steps: each(6, 480), still: 2 },
  { title: 'The voice isn’t the problem', text: 'It helps you hold on to ideas. In experiments, people who had to block it understood less.',
    words: ['It', 'keeps', 'the', 'whole', 'thought', 'together'], steps: [[0, 1, 420], [0, 2, 420], [0, 3, 420], [0, 4, 420], [0, 5, 420], [0, 6, 1500]], still: 5 },
  { title: 'So what slows you down?', text: 'Mostly recognising words and making sense of them. Long words, new topics and going back all add time.',
    words: ['The', 'electromagnetic', 'wave', 'moved', 'on'], steps: [[0, 1, 400], [1, 2, 1500], [2, 3, 450], [1, 2, 1000], [2, 3, 450], [3, 4, 420], [4, 5, 700]], still: 1 },
  { title: 'Here’s how you get faster', text: 'A highlight keeps your place and speeds up bit by bit. Questions make sure you still follow. Harder texts get a slower pace.',
    words: ['Your', 'eyes', 'follow', 'along', 'one', 'phrase', 'at', 'a', 'time'], steps: [[0, 2, 750], [2, 4, 750], [4, 6, 750], [6, 9, 1000]], still: 1 },
];

function Line({ words, steps, still }: Card) {
  const [at, setAt] = useState(() => (calm() ? still : 0));
  useEffect(() => {
    if (calm()) return;
    const t = setTimeout(() => setAt((at + 1) % steps.length), steps[at][2]);
    return () => clearTimeout(t);
  }, [at, steps]);
  const [from, to] = steps[at];
  return <p className="line" aria-hidden="true">{words.map((w, i) => <Fragment key={i}><span className={i >= from && i < to ? 'on' : undefined}>{w}</span> </Fragment>)}</p>;
}

/** What subvocalization is, what really limits speed, and what the app does about it. */
export function Why() {
  const { settings } = useApp();
  const [n, setN] = useState(0);
  const card = CARDS[n], last = n === CARDS.length - 1;
  const to = (i: number) => smooth(() => { setN(i); scrollTo(0, 0); });
  return (
    <div className="center in" key={n}><div className="col mid whys">
      <Line {...card} />
      <h1>{card.title}</h1>
      <p>{card.text}</p>
      {!last ? <button type="button" className="go" onClick={() => to(n + 1)}>Next</button>
        : !settings.ready ? <button type="button" className="go" onClick={() => location.replace('#speed')}>Find my speed</button>
        : !settings.goal ? <button type="button" className="go" onClick={() => location.replace('#goal')}>Set my goal</button>
        : <button type="button" className="go" onClick={goHome}>Got it</button>}
      <button type="button" className="quiet" onClick={n ? () => to(n - 1) : goHome}>{n ? 'Back' : 'Not now'}</button>
    </div></div>
  );
}
