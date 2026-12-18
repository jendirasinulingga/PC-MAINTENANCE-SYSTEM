/* sw.js — Service Worker (KERANGKA PERSIAPAN Web Push)
   STATUS: BELUM mengirim push apa pun. File ini hanya menyiapkan penerima push.
   Notifikasi background baru berfungsi setelah: (1) VAPID key dibuat, (2) tabel
   push_subscriptions + Edge Function pengirim dibuat di Supabase, (3) diuji pada perangkat nyata.
   Lihat README bagian "Mengembangkan Push Notification". */

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
  const title = data.title || 'PC Maintenance System';
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || 'Ada jadwal maintenance yang perlu diperhatikan.',
    tag: data.tag || 'pc-maintenance',     // tag sama = tidak menumpuk notifikasi berulang
    data: { url: data.url || './' }
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ('focus' in c) { c.navigate(url); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
