/* ZZzzz LIVE : mini service worker pour les notifications systeme (Android notamment).
   Aucune donnee ne transite, aucun cache, il ne fait que relayer les notifications de la page. */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    if (cs.length) return cs[0].focus();
    return self.clients.openWindow("./");
  }));
});
