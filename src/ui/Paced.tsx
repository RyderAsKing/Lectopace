import { Fragment, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react';
import { chunk, pace as timed, pageEnd, sentenceStart, slice, type Doc } from '../core/text';

export interface Phrase { end: number; words: number; ms: number; endsSentence: boolean }
export interface PacedHandle { turn(by: 1 | -1): void; jump(word: number): void }
interface Props {
  doc: Doc; start: number; pace: number; size: number; type: number; playing: boolean;
  /** Height covered by the controls, so the current phrase can move clear of them. */
  covered: number;
  /** Called after each phrase. Return true to stop. */
  onPhrase(p: Phrase): boolean | void;
  onMove?(word: number): void;
  onEnd(): void;
  ref?: Ref<PacedHandle>;
}

/** Ties the last two words together, so no paragraph ends in a one-word line. */
const tie = (words: string[]) => {
  const s = words.join(' '), at = s.lastIndexOf(' ');
  return at > 0 && (words.at(-2)! + words.at(-1)!).length < 24 ? s.slice(0, at) + '\u00a0' + s.slice(at + 1) : s;
};

/** Cuts the displayed paragraph into phrases, keeping the spaces outside the highlight. */
const spread = (shown: string, chunks: { start: number; text: string }[]) => {
  let at = 0;
  return chunks.map((c) => { const text = shown.slice(at, at + c.text.length), gap = shown.slice(at + c.text.length, at + c.text.length + 1); at += c.text.length + 1; return { start: c.start, text, gap }; });
};

/** One screenful of text with a highlight that moves at the chosen pace. */
export function Paced({ doc, start, pace, size, type, playing, covered, onPhrase, onMove, onEnd, ref }: Props) {
  const box = useRef<HTMLDivElement>(null), ghost = useRef<HTMLDivElement>(null), text = useRef<HTMLDivElement>(null);
  const cursor = useRef(start);
  const [page, setPage] = useState<{ from: number; to: number } | null>(null);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const [lift, setLift] = useState(0);
  const calls = useRef({ onPhrase, onMove, onEnd });
  useLayoutEffect(() => { calls.current = { onPhrase, onMove, onEnd }; });

  // How many words fit, found by measuring real text at the real size.
  const fit = useCallback((from: number) => {
    const g = ghost.current!, h = box.current!.clientHeight;
    const fits = (n: number) => {
      g.replaceChildren(...slice(doc, from, from + n).map((p) => {
        const el = document.createElement('p');
        if (p.heading) el.className = 'head';
        el.textContent = p.heading ? p.words.join(' ') : tie(p.words);
        return el;
      }));
      return g.offsetHeight <= h;
    };
    let lo = 1, hi = Math.min(700, doc.total - from);
    while (lo < hi) { const m = Math.ceil((lo + hi) / 2); if (fits(m)) lo = m; else hi = m - 1; }
    g.replaceChildren();
    return pageEnd(doc, from, from + lo);
  }, [doc]);

  useLayoutEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setRoom((r) => (r.w === el.clientWidth && r.h === el.clientHeight ? r : { w: el.clientWidth, h: el.clientHeight })));
    ro.observe(el);
    setRoom({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // Lay out again when the space or type size changes, keeping the reader's place.
  useLayoutEffect(() => {
    if (!room.w || !room.h) return;
    setPage((p) => {
      const at = cursor.current;
      let from = p && at >= p.from ? p.from : sentenceStart(doc, at);
      let to = fit(from);
      if (at >= to) { from = sentenceStart(doc, at); to = fit(from); }
      if (at >= to) { from = at; to = fit(from); }
      return p && p.from === from && p.to === to ? p : { from, to };
    });
  }, [room, type, doc, fit]);

  const paras = useMemo(() => {
    if (!page) return [];
    const parts = slice(doc, page.from, page.to).map((p) => ({ heading: p.heading, start: p.start, shown: p.heading ? p.words.join(' ') : tie(p.words), chunks: chunk(p.words, p.start, size) }));
    const ms = timed(parts.flatMap((p) => p.chunks), pace);
    let i = 0;
    return parts.map((p) => ({ ...p, chunks: p.chunks.map(() => ms[i++]) }));
  }, [doc, page, size, pace]);

  const mark = useCallback((i: number) => {
    text.current?.querySelectorAll('.c').forEach((el, k) => { el.classList.toggle('now', k === i); el.classList.toggle('done', k < i); });
  }, []);

  useEffect(() => {
    if (!page) return;
    // Paused in the middle of a page turn: finish the turn first.
    if (cursor.current >= page.to && page.to < doc.total) return setPage({ from: page.to, to: fit(page.to) });
    const all = paras.flatMap((p) => p.chunks);
    let i = Math.max(0, all.findIndex((c) => cursor.current < c.start + c.n));
    mark(i);
    if (!playing) return;
    let timer = 0, due = 0, began = 0;
    const step = () => {
      const c = all[i];
      mark(i);
      began = performance.now();
      due = due && began - due < 400 ? due + c.ms : began + c.ms; // absorb small timer delays
      timer = window.setTimeout(() => {
        cursor.current = c.start + c.n;
        const stop = calls.current.onPhrase({ end: cursor.current, words: c.n, ms: performance.now() - began, endsSentence: c.endsSentence });
        if (cursor.current >= doc.total) return calls.current.onEnd();
        if (stop) return;
        if (++i < all.length) return step();
        text.current?.classList.add('leaving');
        timer = window.setTimeout(() => setPage({ from: page.to, to: fit(page.to) }), 170);
      }, Math.max(0, due - began));
    };
    timer = window.setTimeout(step, 320); // let the page settle before the words move
    return () => clearTimeout(timer);
  }, [page, paras, playing, doc, fit, mark]);

  // When paused, slide the text up only if the controls would hide the current phrase.
  useLayoutEffect(() => {
    const now = text.current?.querySelector<HTMLElement>('.now');
    if (!covered || !now) return setLift(0);
    const bottom = now.offsetTop + now.offsetHeight + (text.current!.offsetTop);
    setLift(Math.max(0, bottom + 28 - (box.current!.clientHeight + box.current!.offsetTop + parseFloat(getComputedStyle(box.current!.parentElement!).paddingBottom) - box.current!.offsetTop - covered)));
  }, [covered, page, paras]);

  const move = useCallback((word: number) => {
    const from = Math.max(0, Math.min(doc.total - 1, word));
    cursor.current = from;
    calls.current.onMove?.(from);
    setPage({ from, to: fit(from) });
  }, [doc, fit]);
  useImperativeHandle(ref, () => ({
    jump: move,
    turn(by) {
      if (!page) return;
      if (by === 1) { if (page.to < doc.total) move(page.to); return; }
      // Walk forward from a safe distance back, so this page starts where the earlier one ends.
      let at = sentenceStart(doc, Math.max(0, page.from - 500)), last = at;
      while (at < page.from) { last = at; at = fit(at); }
      move(last);
    },
  }), [page, doc, fit, move]);

  return (
    <div className="paced">
      <div ref={box} className="room">
        <div ref={ghost} className="text ghost" aria-hidden="true" />
        <div ref={text} key={page?.from} className="text" style={{ translate: `0 ${-lift}px` }}>
          {paras.map((p) => (
            <p key={p.start} className={p.heading ? 'head' : undefined}>{spread(p.shown, p.chunks).map((c) => <Fragment key={c.start}><span className="c">{c.text}</span>{c.gap}</Fragment>)}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
