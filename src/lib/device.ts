import { useEffect } from 'react';
import { flushSync } from 'react-dom';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { KeepAwake } from '@capacitor-community/keep-awake';

/** Keeps the phone's clock and battery readable when the app's colours differ from the phone's. */
export function matchBars(theme: 'auto' | 'light' | 'dark') {
  if (!Capacitor.isNativePlatform()) return;
  const style = theme === 'auto' ? SystemBarsStyle.Default : theme === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light;
  void SystemBars.setStyle({ style }).catch(() => {});
}

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Runs a screen change as one soft cross-fade where the browser can. */
export function smooth(change: () => void) {
  if (!document.startViewTransition || calm() || document.hidden) return change();
  let ran = false;
  const once = () => { if (!ran) { ran = true; flushSync(change); } };
  const fade = document.startViewTransition(once);
  fade.ready.catch(() => {});
  // Right after launch a phone can be too busy to start the fade. Never make a tap wait for it.
  setTimeout(() => { if (!ran) { fade.skipTransition(); once(); } }, 180);
}

/** Nobody touches the screen while reading, so stop it from going dark. */
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on) return;
    if (Capacitor.isNativePlatform()) {
      void KeepAwake.keepAwake().catch(() => {});
      return () => { void KeepAwake.allowSleep().catch(() => {}); };
    }
    let lock: WakeLockSentinel | undefined, over = false;
    navigator.wakeLock?.request('screen').then((l) => { if (over) void l.release(); else lock = l; }).catch(() => {});
    return () => { over = true; void lock?.release().catch(() => {}); };
  }, [on]);
}

export function useHidden(fn: () => void) {
  useEffect(() => {
    const f = () => { if (document.hidden) fn(); };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  });
}

// randomUUID needs a secure page, which a phone on the home network doesn't have.
export const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Fingerprint of a text, so importing the same file twice doesn't duplicate it. */
export function fingerprint(s: string) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
}

export async function saveFile(name: string, text: string) {
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    try { await Share.share({ title: name, files: [uri] }); } catch (e) { if (!/cancel/i.test(String(e))) throw e; }
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
