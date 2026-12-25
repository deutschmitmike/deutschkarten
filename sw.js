// Offline-Betrieb: Seite, Karten und Zugangsdatei immer zuerst aus dem Netz, die Kopie nur ohne Verbindung. So wirkt eine
// Sperre sofort (404 kommt durch). Aufnahmen: Kopie zuerst, sie ändern sich unter demselben Namen nie.
// Gleiche Herkunft wie Mikes andere Apps (deutschmitmike.github.io): dieser Worker löscht nur Speicher „dkarten-…".
const SEITE = "dkarten-seite-v1", TON = "dkarten-ton-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("dkarten-") && k !== SEITE && k !== TON).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.endsWith("version.json")) return;
  if (u.pathname.includes("/ton/")) {
    e.respondWith(caches.open(TON).then(c => c.match(u.pathname).then(da => da || fetch(e.request).then(r => { if (r.status === 200) c.put(u.pathname, r.clone()); return r; }))));
    return;
  }
  e.respondWith(fetch(e.request).then(r => {
    const kopie = r.clone();
    if (r.status === 200) e.waitUntil(caches.open(SEITE).then(c => c.put(u.pathname, kopie)));
    else if (r.status === 404) e.waitUntil(caches.open(SEITE).then(c => c.delete(u.pathname)));
    return r;
  }).catch(() => caches.open(SEITE).then(c => c.match(u.pathname)).then(da => da || Response.error())));
});
