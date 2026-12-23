import { collection, doc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { auth, firestore } from '@/lib/firebase';
import { dueAt, type Reminder } from '@/lib/reminders';

const REMINDER_CACHE = 'reminder-cache';

export function areNotificationsAllowed(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted';
}

/** Ask for permission. Call this only from a button: browsers ignore or block it otherwise. */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return false;
  const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
  if (permission !== 'granted') return false;
  await registerBackgroundCheck();
  return true;
}

/** Where the browser supports it (installed app on Chrome or Edge), also check now and then in the background. */
async function registerBackgroundCheck() {
  try {
    const registration = (await navigator.serviceWorker.ready) as ServiceWorkerRegistration & {
      periodicSync?: { register: (tag: string, options: { minInterval: number }) => Promise<void> };
    };
    await registration.periodicSync?.register('check-reminders', { minInterval: 60 * 60 * 1000 });
  } catch {
    // Not installed, or not supported: reminders still show while the app is open.
  }
}

/** Shows a notification for every reminder that has come due, once each. */
export async function checkDueReminders(): Promise<void> {
  const user = auth.currentUser;
  if (!user?.email || !areNotificationsAllowed()) return;

  try {
    const snapshot = await getDocs(
      query(
        collection(firestore, 'reminders'),
        where('userEmail', '==', user.email),
        where('completed', '==', false),
        where('notificationSent', '==', false),
      ),
    );
    const reminders = snapshot.docs.map((d) => ({ ...(d.data() as Reminder), id: d.id }));
    const now = new Date();
    const waiting = reminders.filter((r) => dueAt(r) > now);

    // A small copy for the service worker, which cannot read the database.
    const cache = await caches.open(REMINDER_CACHE);
    await cache.put(
      'reminders',
      new Response(
        JSON.stringify(
          waiting.map((r) => ({ id: r.id, title: r.title, plantName: r.plantName, reminderType: r.reminderType, dueDate: dueAt(r).toISOString() })),
        ),
      ),
    );

    const registration = await navigator.serviceWorker.ready;
    for (const r of reminders.filter((r) => dueAt(r) <= now)) {
      await registration.showNotification(`Plant care: ${r.title}`, {
        body: r.description || (r.plantName ? `For ${r.plantName}` : ''),
        icon: `/icons/${r.reminderType === 'other' ? 'logo' : r.reminderType}.png`,
        badge: '/icons/badge.png',
        tag: `reminder-${r.id}`,
      });
      await updateDoc(doc(firestore, 'reminders', r.id), { notificationSent: true });
    }
  } catch (error) {
    console.error('Error checking due reminders:', error);
  }
}

/** Remove everything this browser kept for the person signing out. */
export async function forgetLocalData(): Promise<void> {
  try {
    sessionStorage.clear();
    Object.keys(localStorage).filter((k) => k.startsWith('identify_')).forEach((k) => localStorage.removeItem(k));
    if ('caches' in window) await caches.delete(REMINDER_CACHE);
  } catch {
    // Storage can be switched off; then there is nothing to remove.
  }
}
