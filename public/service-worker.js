// Keeps the app opening on a weak connection, and shows plant care reminders.
const CACHE = 'greenhealth-v2';
const ICONS = ['logo', 'badge', 'water', 'fertilize', 'prune', 'repot'].map((n) => `/icons/${n}.png`);

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(['/manifest.json', ...ICONS])));
});

// Remove caches from older versions (the first one kept an old home page for ever).
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== 'reminder-cache').map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function keep(request, response) {
  if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Always the newest page; the last copy only when there is no connection.
    event.respondWith(
      fetch(request)
        .then((response) => keep(request, response))
        .catch(async () => (await caches.match(request, { ignoreSearch: true })) || Response.error()),
    );
  } else if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    // These files get a new name whenever they change, so a saved copy is always right.
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((response) => keep(request, response))));
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((windows) => {
      const open = windows.find((w) => w.url.includes('/garden'));
      return open ? open.focus() : self.clients.openWindow('/garden');
    }),
  );
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'check-reminders') event.waitUntil(showDueReminders());
});

async function showDueReminders() {
  const cache = await caches.open('reminder-cache');
  const saved = await cache.match('reminders');
  if (!saved) return;
  const reminders = await saved.json();
  const now = new Date();
  for (const r of reminders.filter((r) => new Date(r.dueDate) <= now)) {
    await self.registration.showNotification(`Plant care: ${r.title}`, {
      body: r.plantName ? `For ${r.plantName}` : '',
      icon: `/icons/${r.reminderType === 'other' ? 'logo' : r.reminderType}.png`,
      badge: '/icons/badge.png',
      tag: `reminder-${r.id}`,
    });
  }
  await cache.put('reminders', new Response(JSON.stringify(reminders.filter((r) => new Date(r.dueDate) > now))));
}
