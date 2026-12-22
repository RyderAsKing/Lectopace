// Turns Project Gutenberg plain-text files into clean JSON for the app.
// Usage: node scripts/build-books.mjs <folder with 11.txt 35.txt 43.txt 1661.txt>
// The Gutenberg header, footer and licence are removed: the works themselves are out of copyright.
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
const books = [
  { id: 'alice', file: '11', from: /^CHAPTER I\.$/, head: /^CHAPTER [IVXL]+\.$/, joinNext: true },
  { id: 'time-machine', file: '35', from: /^ ?I\.$/, head: /^ ?[IVXL]+\.$/, joinNext: true, nth: 2 },
  { id: 'jekyll', file: '43', from: /^STORY OF THE DOOR$/, head: /^(STORY OF THE DOOR|SEARCH FOR MR\. HYDE|DR\. JEKYLL WAS QUITE AT EASE|THE CAREW MURDER CASE|INCIDENT OF THE LETTER|INCIDENT OF DR\. LANYON|INCIDENT AT THE WINDOW|THE LAST NIGHT|DR\. LANYON’S NARRATIVE|HENRY JEKYLL’S FULL STATEMENT OF THE CASE)$/ },
  { id: 'sherlock', file: '1661', from: /^I\. A SCANDAL IN BOHEMIA$/, head: /^[IVXL]+\. [A-Z][A-Z’\- ]+$/ },
];
const small = new Set(['of', 'the', 'a', 'an', 'in', 'to', 'and', 'with', 'was', 'at', 'on']);
const title = (s) => s.toLowerCase().split(' ').map((w, i) => (i && small.has(w) ? w : w.replace(/(^|-)([a-z])/g, (_, a, b) => a + b.toUpperCase()))).join(' ');

for (const b of books) {
  const raw = fs.readFileSync(path.join(dir, b.file + '.txt'), 'utf8').replace(/^\uFEFF/, '').replace(/\r/g, '');
  const a = raw.indexOf('\n', raw.indexOf('*** START OF THE PROJECT GUTENBERG'));
  const z = raw.indexOf('*** END OF THE PROJECT GUTENBERG');
  const lines = raw.slice(a, z).split('\n');
  const starts = lines.flatMap((l, i) => (b.from.test(l) ? [i] : []));
  const body = lines.slice(starts[0]);
  const paras = [];
  let buf = [];
  const flush = () => {
    const t = buf.join(' ').replace(/\[Illustration[^\]]*\]/g, '').replace(/_/g, '').replace(/\s+/g, ' ').trim();
    if (t && !/^[*\s]+$/.test(t) && !/^THE END\.?$/i.test(t)) paras.push(t);
    buf = [];
  };
  for (let i = 0; i < body.length; i++) {
    const l = body[i].trim();
    if (b.head.test(body[i])) {
      flush();
      let h = l;
      if (b.joinNext) {
        h = h.replace(/^CHAPTER [IVXL]+\.$/, '');
        const n = body[i + 1]?.trim();
        if (n) { h = n; i++; }
      } else if (b.id === 'sherlock') h = title(h.replace(/^[IVXL]+\. /, ''));
      else h = title(h);
      paras.push('# ' + h);
    } else if (!l) flush();
    else buf.push(l);
  }
  flush();
  const words = paras.join(' ').replace(/# /g, '').split(' ').length;
  if (/gutenberg/i.test(paras.join(' '))) throw new Error('Source wording left in ' + b.id);
  fs.writeFileSync(`src/books/${b.id}.json`, JSON.stringify(paras));
  console.log(b.id, words, paras.filter((p) => p.startsWith('# ')).map((p) => p.slice(2)).join(' | '));
}
