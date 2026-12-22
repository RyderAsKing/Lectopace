import { useRef, useState } from 'react';
import { dayOf, type Settings as S } from '../core/training';
import { saveFile } from '../lib/device';
import { allowReminders, canRemind } from '../lib/remind';
import { readBackup } from '../store/store';
import { go, useApp } from './app';
import { Page, PaceStepper, Stepper } from './parts';

function Pick<T extends string | number>({ name, value, options, onPick }: { name: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <fieldset><legend>{name}</legend><div className="pick">{options.map(([v, label]) => (
      <label key={v}><input type="radio" name={name} checked={v === value} onChange={() => onPick(v)} /><span>{label}</span></label>
    ))}</div></fieldset>
  );
}

export function Settings() {
  const app = useApp(), { settings: s, set } = app;
  const [said, setSaid] = useState('');
  const [sure, setSure] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const attempt = async (f: () => Promise<string>) => { try { setSaid(await f()); } catch (e) { setSaid(e instanceof Error ? e.message : 'That didn’t work.'); } };
  return (
    <Page title="Settings">
      <fieldset>
        <legend>Training pace</legend>
        <PaceStepper />
        <button type="button" className="quiet" onClick={() => go('goal')}>{s.goal ? `Change my goal of ${s.goal}` : 'Set a speed goal'}</button>
        <button type="button" className="quiet" onClick={() => go('speed')}>Check my natural speed</button>
      </fieldset>
      <Pick<S['minutes']> name="Book sessions" value={s.minutes} options={[[5, '5 minutes'], [10, '10 minutes']]} onPick={(minutes) => set({ minutes })} />
      <fieldset><legend>Highlight</legend><Stepper value={s.size} unit={s.size === 1 ? 'word at a time' : 'words at a time'} less="Fewer words" more="More words" onLess={() => set({ size: Math.max(1, s.size - 1) })} onMore={() => set({ size: Math.min(6, s.size + 1) })} /></fieldset>
      {canRemind && <fieldset>
        <legend>Daily reminder</legend>
        <div className="pick">{([[false, 'Off'], [true, 'On']] as const).map(([on, label]) => <label key={label}><input type="radio" name="Daily reminder" checked={!!s.remind === on} onChange={async () => {
          setBlocked(false);
          if (!on) return set({ remind: null });
          if (await allowReminders().catch(() => false)) set({ remind: '08:00' }); else setBlocked(true);
        }} /><span>{label}</span></label>)}</div>
        {s.remind && <input type="time" aria-label="Reminder time" value={s.remind} onChange={(e) => { if (e.target.value) set({ remind: e.target.value }); }} />}
        {blocked && <p className="note" role="status">Your phone is blocking notifications for Lectopace. You can allow them in the phone’s settings.</p>}
      </fieldset>}
      <Pick name="Text size" value={s.type} options={[[0, 'Small'], [1, 'Medium'], [2, 'Large'], [3, 'Extra']]} onPick={(type) => set({ type })} />
      <p className="sample text">The words will look like this.</p>
      <Pick<S['theme']> name="Colours" value={s.theme} options={[['auto', 'Match device'], ['light', 'Light'], ['dark', 'Dark']]} onPick={(theme) => set({ theme })} />
      <section>
        <h2>Your data</h2>
        <p>Everything is stored on this device, with no account. Save a backup now and then, or to move to another device.</p>
        <button type="button" className="go" onClick={() => attempt(async () => { await saveFile(`lectopace-${dayOf(new Date())}.json`, JSON.stringify(await app.store.backup())); return 'Backup ready.'; })}>Save a backup</button>
        <button type="button" className="quiet" onClick={() => file.current!.click()}>Restore from a backup</button>
        <input ref={file} type="file" accept="application/json,.json" hidden aria-label="Backup file" onChange={(e) => {
          const f = e.target.files?.[0]; e.target.value = '';
          if (f) void attempt(async () => { const b = readBackup(await f.text()); await app.store.restore(b); await app.reload(); return `Restored ${b.sessions.length} ${b.sessions.length === 1 ? 'session' : 'sessions'}.`; });
        }} />
        <button type="button" className="quiet warn" onClick={() => { if (!sure) return setSure(true); void attempt(async () => { await app.store.clear(); await app.reload(); setSure(false); return 'Everything was erased.'; }); }}>{sure ? 'Tap again to erase everything for good' : 'Erase everything'}</button>
        <p className="note" role="status">{said}</p>
      </section>
    </Page>
  );
}
