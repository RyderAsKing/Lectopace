// Text is a list of paragraphs. Headings start with "# ". Every position in a
// text is a word offset, so it survives any change of screen or type size.
export type Paras = string[];

export interface Doc {
  paras: { words: string[]; heading: boolean; start: number }[];
  total: number;
}

export interface Chunk { text: string; start: number; n: number; endsSentence: boolean; ms: number }

/** The included books use long dashes. Each is shown as a comma, a pause or nothing, inside the same word, so saved places still fit. */
export const undash = (w: string) => w
  .replace(/^([“‘(]*)—+(?=[^—])/, '$1…')
  .replace(/([.!?,;:”)])—+(?=[^\s”’)!?.,;:])/g, '$1 ')
  .replace(/([,;:])—+$/, '$1')
  .replace(/—+\.?(?=[”’)!?,;:]|$)/g, '…')
  .replace(/—+/g, ', ');

export function parse(paras: Paras, tidy = false): Doc {
  let start = 0;
  const out = paras.flatMap((p) => {
    const heading = p.startsWith('# ');
    const words = (heading ? p.slice(2) : p).split(/\s+/).filter(Boolean).map((w) => (tidy ? undash(w) : w));
    if (!words.length) return [];
    const item = { words, heading, start };
    start += words.length;
    return [item];
  });
  return { paras: out, total: start };
}

const SHORT = /^[(“"‘']*(Mr|Mrs|Ms|Dr|St|Prof|Sir|vs|etc|No|[A-Z])\.[”"’')]*$/;
export const endsSentence = (w: string) => /[.!?…][”"’')\]]*$/.test(w) && !SHORT.test(w);
const endsClause = (w: string) => /[,;:—][”"’')\]]*$/.test(w);

/** The slice of a text between two word offsets, paragraph by paragraph. */
export function slice(doc: Doc, from: number, to: number) {
  return doc.paras
    .filter((p) => p.start < to && p.start + p.words.length > from)
    .map((p) => {
      const a = Math.max(0, from - p.start);
      return { heading: p.heading, start: p.start + a, words: p.words.slice(a, to - p.start) };
    });
}

/** Phrases of up to `size` words that stop at punctuation and never strand a single word. */
export function chunk(words: string[], start: number, size: number): Chunk[] {
  const out: { a: number; b: number }[] = [];
  let a = 0;
  words.forEach((w, i) => {
    if (i - a + 1 >= size || endsSentence(w) || endsClause(w) || i === words.length - 1) {
      out.push({ a, b: i + 1 });
      a = i + 1;
    }
  });
  if (size > 1) {
    for (let i = 1; i < out.length; i++) {
      const [p, c] = [out[i - 1], out[i]];
      const lone = c.b - c.a === 1 || p.b - p.a === 1;
      if (lone && c.b - p.a <= size + 1 && !endsSentence(words[p.b - 1])) {
        p.b = c.b;
        out.splice(i--, 1);
      }
    }
  }
  return out.map(({ a, b }) => ({
    text: words.slice(a, b).join(' '), start: start + a, n: b - a, endsSentence: endsSentence(words[b - 1]) || b === words.length, ms: 0,
  }));
}

/** Longer phrases get longer, but the page as a whole takes exactly words / wpm. */
export function pace(chunks: Chunk[], wpm: number): Chunk[] {
  const weight = (c: Chunk) => c.text.length + 2 * c.n + (c.endsSentence ? 6 : endsClause(c.text) ? 3 : 0);
  const sum = chunks.reduce((s, c) => s + weight(c), 0);
  const words = chunks.reduce((s, c) => s + c.n, 0);
  return chunks.map((c) => ({ ...c, ms: (weight(c) / sum) * (words / wpm) * 60000 }));
}

/** Where a page should end: a chapter, else the last sentence end, else a natural pause, else `max`. */
export function pageEnd(doc: Doc, from: number, max: number): number {
  const parts = slice(doc, from, max);
  const next = parts.find((p, i) => i > 0 && p.heading && p.start > from);
  if (next && !(parts[0].heading && next === parts[1])) return next.start;
  if (max >= doc.total) return doc.total;
  let best = 0, pause = 0;
  const least = from + (max - from) * 0.5, late = from + (max - from) * 0.7;
  for (const p of parts) p.words.forEach((w, i) => {
    const end = p.start + i + 1;
    // The last paragraph may be cut short by `max`, so its last word proves nothing.
    if (end >= least && !p.heading && (endsSentence(w) || (i === p.words.length - 1 && end < max))) best = end;
    if (end >= late && /[,;:—]["”’)]*$/.test(w)) pause = end;
  });
  return best || pause || max;
}

/** Start of the sentence that holds `word`. */
export function sentenceStart(doc: Doc, word: number): number {
  const p = doc.paras.find((x) => word >= x.start && word < x.start + x.words.length);
  if (!p) return Math.max(0, Math.min(word, doc.total));
  let i = word - p.start;
  while (i > 0 && !endsSentence(p.words[i - 1])) i--;
  return p.start + i;
}

export const chapters = (doc: Doc) => doc.paras.filter((p) => p.heading).map((p) => ({ title: p.words.join(' '), start: p.start }));

/** Word offset just after a phrase, or -1. Used to tie questions to the text. */
export function find(doc: Doc, phrase: string): number {
  for (const p of doc.paras) {
    const t = p.words.join(' ');
    const at = t.indexOf(phrase);
    if (at < 0) continue;
    let end = -1;
    return p.start + p.words.findIndex((w) => (end += w.length + 1) >= at + phrase.length) + 1;
  }
  return -1;
}
