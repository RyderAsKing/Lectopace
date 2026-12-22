import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { toParagraphs, type Line } from '../core/pdf-text';
import { fingerprint } from './device';

/** Reads a PDF's text on this device. Nothing is uploaded. */
export async function readPdf(file: File, onPage: (n: number, of: number) => void) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await task.promise.catch((e: Error) => {
      throw new Error(e.name === 'PasswordException' ? 'This PDF is locked with a password. Save an unlocked copy and try again.' : 'This file couldn’t be opened. It may be damaged, or not a PDF.');
    });
    const pages: Line[][] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      onPage(n, pdf.numPages);
      const page = await pdf.getPage(n);
      const top = page.getViewport({ scale: 1 }).height;
      const { items } = await page.getTextContent();
      const lines: Line[] = [];
      let cur: Line | null = null;
      for (const it of items as TextItem[]) {
        if (typeof it.str !== 'string') continue;
        const x = it.transform[4], y = top - it.transform[5], size = Math.hypot(it.transform[2], it.transform[3]) || it.height;
        if (it.str.trim()) {
          // Same line: about the same height, and further right.
          if (cur && Math.abs(cur.y - y) < Math.max(cur.size, size) * 0.6 && x >= cur.right - size) {
            if (x - cur.right > size * 0.15 && !cur.text.endsWith(' ')) cur.text += ' ';
            cur.text += it.str;
            cur.right = x + it.width;
          } else {
            cur = { text: it.str, x, y, right: x + it.width, size };
            lines.push(cur);
          }
        } else if (cur && it.str) cur.text += ' ';
        if (it.hasEOL) cur = null;
      }
      pages.push(lines);
      page.cleanup();
    }
    const paras = toParagraphs(pages);
    const words = paras.join(' ').replace(/(^| )# /g, '$1').split(/\s+/).filter(Boolean).length;
    if (words < 20) throw new Error('No readable text was found. This PDF is probably a scan: pictures of pages, which Lectopace can’t read yet.');
    const info = (await pdf.getMetadata().catch(() => null))?.info as { Title?: string } | undefined;
    const named = info?.Title?.trim();
    const title = named && named.length > 3 && !/^untitled|\.(docx?|indd|tex|pdf)$|^microsoft word/i.test(named) ? named : file.name.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ');
    return { meta: { id: 'pdf-' + fingerprint(paras.join('\n')), title: title.slice(0, 120), words, added: new Date().toISOString() }, paras };
  } finally {
    void task.destroy();
  }
}
