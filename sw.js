// Offline-Betrieb: Seite, Karten und Zugangsdatei immer zuerst aus dem Netz, die Kopie nur ohne Verbindung oder wenn nach vier Sekunden nicht alles da ist (das Netz lädt weiter und erneuert die Kopie). So wirkt eine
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
  const da = () => caches.open(SEITE).then(c => c.match(u.pathname)), netz = fetch(e.request).then(async r => {
    if (r.status === 404) e.waitUntil(caches.open(SEITE).then(c => c.delete(u.pathname)));
    if (r.status !== 200) return r;
    const neu = new Response(await r.arrayBuffer(), {status: 200, headers: {"Content-Type": r.headers.get("Content-Type") || "application/octet-stream"}}), kopie = neu.clone();          // erst ganz laden: Bleibt der Inhalt hängen, gilt die Kopie
    e.waitUntil(caches.open(SEITE).then(c => c.put(u.pathname, kopie))); return neu;
  });
  const kopie = new Promise(r => setTimeout(r, 4000)).then(da).then(k => k || netz);          // hängt die Verbindung, die Kopie nehmen; das Netz läuft weiter und erneuert sie
  e.waitUntil(netz.catch(() => {}));
  e.respondWith((e.request.cache === "reload" ? netz : Promise.race([netz, kopie])).catch(() => da().then(k => k || Response.error())));
});
