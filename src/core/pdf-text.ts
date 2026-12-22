// Turns positioned lines from a PDF into readable paragraphs.
export interface Line { text: string; x: number; y: number; right: number; size: number }

const norm = (s: string) => s.toLowerCase().replace(/\d+|\b[ivxl]+\b/g, '#').replace(/\s+/g, ' ').trim();
const median = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0);

/** Pages hold lines in reading order; y grows downwards. */
export function toParagraphs(pages: Line[][]): string[] {
  // Repeated first or last lines are running heads, feet and page numbers.
  const seen = new Map<string, number>();
  const edges = (p: Line[]) => {
    const byY = [...p].sort((a, b) => a.y - b.y);
    return [...new Set([...byY.slice(0, 2), ...byY.slice(-2)])];
  };
  for (const p of pages) for (const k of new Set(edges(p).map((l) => norm(l.text)))) seen.set(k, (seen.get(k) ?? 0) + 1);
  // "Chapter 1", "Chapter 2" repeat too, but they are set larger than the text.
  const body = median(pages.flat().map((l) => l.size));
  const repeats = (l: Line) => /^[\W\d]*$/.test(l.text) || (l.size <= body * 1.2 && pages.length >= 3 && (seen.get(norm(l.text)) ?? 0) >= Math.max(3, pages.length * 0.4));
  const clean = pages.map((p) => {
    const e = new Set(edges(p).filter(repeats));
    return p.filter((l) => l.text.trim() && !e.has(l));
  });

  const gaps = clean.flatMap((p) => p.slice(1).map((l, i) => l.y - p[i].y).filter((g) => g > 0));
  const gap = median(gaps) || body * 1.2;
  const out: { t: string; heading: boolean }[] = [];
  let prev: Line | null = null;

  for (const page of clean) {
    page.forEach((l, i) => {
      const text = l.text.replace(/\s+/g, ' ').trim();
      const heading = l.size > body * 1.2 && text.length < 90;
      const cur = out.at(-1);
      let fresh = !cur || !prev || heading !== cur.heading;
      if (!fresh && prev && i > 0) {
        const dy = l.y - prev.y;
        const done = /[.!?:][”"’')]*$/.test(prev.text.trim());
        fresh = dy > gap * 1.45 || (dy > 0 && l.x - prev.x > body * 0.8 && done) || (done && dy > 0 && prev.right < l.right - body * 4);
      } else if (!fresh && prev) {
        fresh = /[.!?][”"’')]*$/.test(prev.text.trim()) && !/^[a-z]/.test(text);
      }
      if (fresh) out.push({ t: text, heading });
      else if (cur) {
        if (/[\u00ad]$/.test(cur.t) || (/[A-Za-z]-$/.test(cur.t) && /^[a-z]/.test(text))) cur.t = cur.t.slice(0, -1) + text;
        else cur.t += ' ' + text;
      }
      prev = l;
    });
  }
  return out.map((p) => (p.heading ? '# ' : '') + p.t.replace(/\u00ad/g, '')).filter((t) => /[\p{L}\p{N}]/u.test(t));
}
