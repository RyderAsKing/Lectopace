import { useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import type { Doc } from '../core/text';
import { useAwake, useHidden } from '../lib/device';
import { paceFor, withPace } from '../core/training';
import { useApp } from './app';
import { Paced, type PacedHandle, type Phrase } from './Paced';

interface Props { doc: Doc; id?: string; start: number; pace: number; playing: boolean; setPlaying(p: boolean): void; onPhrase(p: Phrase): boolean | void; onMove?(w: number): void; onEnd(): void; handle?: Ref<PacedHandle>; children: ReactNode }

/** Reading itself: only the words. A tap pauses and brings up the controls. */
export function Stage({ doc, id, start, pace, playing, setPlaying, onPhrase, onMove, onEnd, handle, children }: Props) {
  const { settings, set } = useApp();
  const sheet = useRef<HTMLDivElement>(null), tap = useRef<HTMLButtonElement>(null), own = useRef<PacedHandle>(null);
  const [covered, setCovered] = useState(0);
  useAwake(playing);
  useHidden(() => { if (playing) setPlaying(false); });
  useLayoutEffect(() => { setCovered(playing ? 0 : sheet.current!.offsetHeight); }, [playing]);
  useLayoutEffect(() => { if (playing) tap.current?.focus({ preventScroll: true }); }, [playing]);
  return (
    <div className="stage in" onKeyDown={(e) => {
      const by = { ArrowUp: 10, ArrowDown: -10 }[e.key];
      if (by) { e.preventDefault(); set(withPace(settings, id, paceFor(settings, id) + by)); }
      if (e.key === 'Escape') setPlaying(false);
    }}>
      <Paced ref={handle ?? own} doc={doc} start={start} pace={pace} size={settings.size} type={settings.type} playing={playing} covered={covered} onPhrase={onPhrase} onMove={onMove} onEnd={onEnd} />
      <button ref={tap} type="button" className="tap" aria-label={playing ? 'Pause' : 'Keep reading'} onClick={() => setPlaying(!playing)} />
      <div ref={sheet} className={playing ? 'sheet away' : 'sheet'} inert={playing}><div className="col">{children}</div></div>
    </div>
  );
}
