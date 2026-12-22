import { Capacitor } from '@capacitor/core';
import { openIdb } from './idb';
import { Store } from './store';

export async function openStore() {
  if (Capacitor.isNativePlatform()) return new Store(await (await import('./native')).openNative());
  void navigator.storage?.persist?.().catch(() => {}); // ask the browser not to evict it
  return new Store(await openIdb());
}
