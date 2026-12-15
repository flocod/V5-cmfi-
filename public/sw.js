/*
 * Service worker du site CMFI Douala (cmfidouala.com)
 * - PWA : page hors-ligne + cache des ressources statiques (jamais l'API ni les pages HTML)
 * - Web Push : affiche la notification reçue et ouvre l'article au clic
 */
const VERSION = 'cmfi-v2';
const STATIC_CACHE = VERSION + '-static';
const OFFLINE_URL = '/offline.html';
const PRECACHE = [
  OFFLINE_URL,
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/placeholder.svg',
];

// --- Installation : précache minimal ---
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await cache.addAll(PRECACHE).catch(() => {});
      await self.skipWaiting();
    })()
  );
});

// --- Activation : purge des anciens caches (dont ceux de l'ancien PWA) ---
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

// --- Fetch ---
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return; // API Ghost, images distantes : réseau direct
  if (url.pathname.startsWith('/api/')) return;

  // Navigations : réseau d'abord, sinon cache, sinon page hors-ligne
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          return await fetch(req);
        } catch (e) {
          const cached = await caches.match(req, { ignoreSearch: true });
          return cached || (await caches.match(OFFLINE_URL)) || Response.error();
        }
      })()
    );
    return;
  }

  // Ressources statiques : cache d'abord
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.startsWith('/partners/') ||
    /\.(png|svg|ico|webp|jpg|jpeg|woff2?)$/.test(url.pathname)
  ) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && res.ok && res.type === 'basic') {
            const cache = await caches.open(STATIC_CACHE);
            cache.put(req, res.clone());
          }
          return res;
        } catch (e) {
          return Response.error();
        }
      })()
    );
  }
});

// --- Web Push ---
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    try {
      data = { body: event.data && event.data.text() };
    } catch (e2) {
      data = {};
    }
  }
  const title = data.title || 'CMFI Douala';
  const options = {
    body: data.body || '',
    icon: data.icon || '/icons/icon-192.png',
    badge: data.badge || '/icons/icon-192.png',
    image: data.image || undefined,
    data: { url: data.url || '/fr' },
    vibrate: [150, 80, 150],
    tag: data.tag || 'cmfi-article',
    renotify: true,
    lang: 'fr',
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// --- Clic sur la notification : ouvre (ou réutilise) l'onglet de l'article ---
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/fr';
  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clients) {
        if ('focus' in client) {
          try {
            await client.navigate(target);
          } catch (e) {
            /* navigation refusée : simple focus */
          }
          return client.focus();
        }
      }
      return self.clients.openWindow(target);
    })()
  );
});
