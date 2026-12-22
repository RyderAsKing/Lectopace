import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { chunk, chapters, find, pace, pageEnd, parse, sentenceStart, slice } from '../src/core/text';
import { DEFAULTS, addDays, clampGoal, clampPace, goalShare, lapMs, nextPace, startAt, streak, suggestGoal, toGoal, totals, type Session } from '../src/core/training';
import { toParagraphs, type Line } from '../src/core/pdf-text';
import { INCLUDED, PASSAGES, QUESTIONS, questionFor } from '../src/books';

const load = (id: string) => parse(JSON.parse(fs.readFileSync(`src/books/${id}.json`, 'utf8')));
const S = (o: Partial<Session>): Session => ({ id: 'x', at: '2026-01-01T10:00:00Z', day: '2026-01-01', mode: 'laps', bookId: 'alice', title: 'A', words: 1000, ms: 300000, pace: 220, top: 286, check: 'question', understood: 'yes', ...o });

describe('text', () => {
  const doc = parse(['# One', 'Dr. Jekyll sat down. He was tired, and it was late.', '# Two', 'Then he slept.']);
  it('covers every word once, in order, for every book and phrase size', () => {
    for (const b of INCLUDED) {
      const d = load(b.id);
      for (const size of [1, 4, 6]) {
        let at = 0;
        for (const p of d.paras) for (const c of chunk(p.words, p.start, size)) {
          expect(c.start).toBe(at); at += c.n;
          expect(c.n).toBeLessThanOrEqual(size + (size > 1 ? 1 : 0));
        }
        expect(at).toBe(d.total);
      }
      expect(Math.abs(d.total - b.words)).toBeLessThan(200);
      expect(chapters(d).length).toBeGreaterThan(9);
    }
  });
  it('does not strand a single word inside a sentence', () => {
    expect(chunk('He was tired, and late, too.'.split(' '), 0, 4).map((c) => c.text)).toEqual(['He was tired,', 'and late, too.']);
  });
  it('knows that Dr. does not end a sentence', () => expect(sentenceStart(doc, 4)).toBe(1));
  it('takes exactly words / wpm for a page', () => {
    const c = pace(chunk(doc.paras[1].words, 1, 3), 300);
    expect(c.reduce((s, x) => s + x.ms, 0)).toBeCloseTo((doc.paras[1].words.length / 300) * 60000);
  });
  it('starts a new page at a chapter', () => expect(pageEnd(doc, 0, doc.total)).toBe(doc.paras[2].start));
  it('pages always move forward and reach the end', () => {
    for (const b of INCLUDED) {
      const d = load(b.id);
      for (const n of [7, 90, 260]) {
        let at = 0;
        while (at < d.total) { const e = pageEnd(d, at, Math.min(d.total, at + n)); expect(e).toBeGreaterThan(at); at = e; }
        expect(at).toBe(d.total);
      }
    }
  });
  it('slices across paragraphs', () => expect(slice(doc, 3, 13).map((p) => p.words.length).reduce((a, b) => a + b)).toBe(10));
});

describe('questions', () => {
  it('are tied to text that is really in the book', () => {
    for (const [id, qs] of Object.entries(QUESTIONS)) for (const q of qs) expect(find(load(id), q.after), q.id).toBeGreaterThan(0);
  });
  it('are asked only for words just read, and once', () => {
    const d = load('alice'), at = find(d, QUESTIONS.alice[0].after);
    expect(questionFor('alice', d, 0, at, new Set())?.id).toBe('a1');
    expect(questionFor('alice', d, 0, at - 1, new Set())).toBeNull();
    expect(questionFor('alice', d, 0, at, new Set(['a1']))).toBeNull();
  });
  it('speed check passages are long enough to measure', () => { for (const p of PASSAGES) expect(parse(p.paras).total).toBeGreaterThan(130); });
});

describe('training', () => {
  it('laps add up to the session', () => expect(lapMs(5, 0) + lapMs(5, 1) + lapMs(5, 2)).toBeCloseTo(300000));
  it('raises pace only when understood, eases after two misses', () => {
    expect(nextPace(220, 'yes', [])).toBe(230);
    expect(nextPace(220, 'partly', [])).toBe(220);
    expect(nextPace(220, 'no', [])).toBe(220);
    expect(nextPace(220, 'no', [S({ understood: 'no' })])).toBe(210);
    expect(clampPace(9999)).toBe(700);
  });
  it('counts streaks across months, and keeps yesterday’s alive', () => {
    const s = ['2026-02-27', '2026-02-28', '2026-03-01'].map((day) => S({ day }));
    expect(streak(s, '2026-03-01')).toBe(3);
    expect(streak(s, '2026-03-02')).toBe(3);
    expect(streak(s, '2026-03-03')).toBe(0);
    expect(streak([S({ ms: 20000 })], '2026-01-01')).toBe(0);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('keeps questions and self-ratings apart', () => {
    const t = totals([S({}), S({ understood: 'no' }), S({ check: 'recall' }), S({ mode: 'natural', check: 'none' })]);
    expect([t.asked, t.right, t.minutes]).toEqual([2, 1, 15]);
  });
  it('has sane defaults', () => expect(DEFAULTS.minutes).toBe(5));
});

describe('pdf text', () => {
  const L = (text: string, y: number, o: Partial<Line> = {}): Line => ({ text, y, x: 50, right: 400, size: 10, ...o });
  it('joins lines, mends hyphens, drops running heads and page numbers', () => {
    const page = (n: number, a: string, b: string) => [L('My Paper', 10), L(a, 40), L(b, 52), L(String(n), 200)];
    expect(toParagraphs([page(1, 'The quick brown inter-', 'national fox ran'), page(2, 'over the hill and', 'then home.'), page(3, 'Another day began', 'at once.')]))
      .toEqual(['The quick brown international fox ran over the hill and then home.', 'Another day began at once.']);
  });
  it('splits on gaps, indents and larger headings', () => {
    expect(toParagraphs([[L('Results', 10, { size: 16 }), L('First line here', 40), L('ends now.', 52, { right: 120 }), L('Second one starts', 64, { x: 62 }), L('and ends.', 76), L('Third.', 110)]]))
      .toEqual(['# Results', 'First line here ends now.', 'Second one starts and ends.', 'Third.']);
  });
  it('returns nothing for a scan', () => expect(toParagraphs([[], []])).toEqual([]));
});

it('chapter titles at the top of pages are kept, running heads are not', () => {
  const line = (text: string, y: number, size = 12) => ({ text, x: 50, y, right: 300, size });
  const pages = [1, 2, 3, 4].map((n) => [line('My Book', 20, 9), line(`Chapter ${n}`, 60, 24), line('It was a quiet morning by the', 100), line('sea and nobody spoke.', 118), line(String(n), 560, 9)]);
  const out = toParagraphs(pages);
  expect(out.filter((p) => p.startsWith('# '))).toEqual(['# Chapter 1', '# Chapter 2', '# Chapter 3', '# Chapter 4']);
  expect(out.join(' ')).not.toContain('My Book');
});

it('pages end at a sentence, or at least at a pause', () => {
  for (const b of INCLUDED) {
    const d = load(b.id), words = d.paras.flatMap((p) => p.words);
    const ends = new Set(d.paras.map((p) => p.start + p.words.length));
    let at = 0, pages = 0, abrupt = 0;
    while (at < d.total) { at = pageEnd(d, at, Math.min(d.total, at + 100)); pages++; if (!ends.has(at) && !/[.!?,;:—]["”’)]*$/.test(words[at - 1])) abrupt++; }
    expect(abrupt / pages).toBeLessThan(0.03);
  }
});

describe('speed goal', () => {
  const at = (pace: number, goal: number | null, from = 200) => goalShare({ ...DEFAULTS, pace, goal, from });
  it('suggests 500, or a step further for fast readers', () => { expect(suggestGoal(220)).toBe(500); expect(suggestGoal(480)).toBe(575); expect(suggestGoal(700)).toBe(700); });
  it('stays above the current pace and within reach', () => { expect(clampGoal(100, 260)).toBe(275); expect(clampGoal(250, 250)).toBe(275); expect(clampGoal(999, 260)).toBe(700); expect(clampGoal(500, 695)).toBe(700); });
  it('measures the way from where it began', () => { expect(at(350, 500)).toBe(0.5); expect(at(180, 500)).toBe(0); expect(at(510, 500)).toBe(1); expect(at(300, null)).toBe(0); expect(at(700, 700, 700)).toBe(1); });
  it('never passes the whole way, even with odd saved values', () => { expect(at(200, 225, 260)).toBeLessThanOrEqual(1); expect(at(300, 500, 600)).toBeLessThanOrEqual(1); });
  it('starts from the first measured speed', () => { expect(startAt(352, 500)).toEqual({ ready: true, pace: 350, from: 350, goal: 500 }); expect(startAt(520, 500).goal).toBe(null); });
  it('says when it is reached', () => { expect(toGoal(490, 500)).toContain('Your goal is 500'); expect(toGoal(500, 500)).toContain('reached'); expect(toGoal(300, null)).toBe(''); });
});
