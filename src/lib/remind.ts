import { Capacitor } from '@capacitor/core';
import { reminderTimes } from '../core/ideas';

/** Only the phone app can remind: a web page can't do it without a server. */
export const canRemind = Capacitor.isNativePlatform();
// Hands back the module, never the plugin itself: awaiting a Capacitor plugin calls its missing `then` and hangs.
const load = () => import('@capacitor/local-notifications');

/** Asks the phone for permission. Call it only when the reader has asked for a reminder. */
export async function allowReminders() {
  const { LocalNotifications: p } = await load();
  const { display } = await p.requestPermissions();
  return display === 'granted';
}

let queue = Promise.resolve();
/** Replaces every planned reminder, so none is ever about an idea that has been read. */
export function planReminders(time: string | null, title: string | null, skipToday: boolean) {
  if (!canRemind) return;
  queue = queue.then(async () => {
    const { LocalNotifications: p } = await load();
    const { notifications } = await p.getPending();
    if (notifications.length) await p.cancel({ notifications: notifications.map(({ id }) => ({ id })) });
    if (!time || !title || (await p.checkPermissions()).display !== 'granted') return;
    await p.schedule({ notifications: reminderTimes(time, new Date(), skipToday).map((at, i) => ({ id: i + 1, title, body: 'Find out in about four minutes.', schedule: { at, allowWhileIdle: true }, isExactNotification: false })) }); // a few minutes late is fine, and exact times need an extra permission
  }).catch((e) => console.warn('Reminders could not be planned', e));
}

export function onReminderTap(open: () => void) {
  if (!canRemind) return () => {};
  const h = load().then(({ LocalNotifications: p }) => p.addListener('localNotificationActionPerformed', open));
  return () => { void h.then((x) => x.remove()); };
}
