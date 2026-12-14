/*
 * Service worker de neutralisation.
 * L'ancien site (cmfidouala.com) enregistrait un service worker (PWA) susceptible
 * de servir des pages en cache après la bascule. Ce fichier prend le relais,
 * vide les anciens caches et se désenregistre : les visiteurs reçoivent le nouveau site.
 */
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      } catch (e) {
        /* ignore */
      }
      try {
        await self.registration.unregister();
      } catch (e) {
        /* ignore */
      }
      await self.clients.claim();
    })()
  );
});

// Aucun cache : tout passe par le réseau.
self.addEventListener('fetch', () => {});
