/* Service Worker — Reloj de Acordes: la app abre y funciona sin internet.
 * Cada vez que cambie index.html, sube el número de CACHE (v2 → v3) para que
 * los teléfonos reciban la versión nueva. */
const CACHE = "reloj-acordes-v3";
const ARCHIVOS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("reloj-acordes-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// La página: primero internet (así llega lo nuevo), pero si tarda más de 4 segundos o no hay
// señal, se abre la guardada. Lo demás sale de lo guardado.
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (!ARCHIVOS.some((a) => new URL(a, self.registration.scope).pathname === u.pathname)) return;
  const pagina = r.mode === "navigate" || u.pathname.endsWith("/index.html");
  const guardada = () => caches.match(pagina ? "./index.html" : r);
  const red = fetch(r).then((x) => { if (x.ok) { const c = x.clone(); caches.open(CACHE).then((k) => k.put(pagina ? "./index.html" : r, c)); } return x; });
  if (pagina) {
    red.catch(() => {});
    const espera = new Promise((ok) => setTimeout(async () => { const g = await guardada(); if (g) ok(g); }, 4000));
    e.respondWith(Promise.race([red, espera]).catch(async () => (await guardada()) || Response.error()));
  } else e.respondWith(guardada().then((g) => g || red));
});
