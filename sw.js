// Service worker de SHOTTER (v1.85): la app es 100 % estática, así que el
// worker la deja jugable sin conexión. Estrategia:
//   · shell (HTML/CSS/manifest/iconos) precacheado en la instalación;
//   · navegación: red primero (así los despliegues llegan al instante) con
//     respaldo a la caché cuando no hay red;
//   · resto (módulos, GLB, texturas, vendor): cache-first y relleno de
//     caché al vuelo — tras una primera partida todo funciona offline.
// OJO al desplegar: SUBE `CACHE` con cada cambio para purgar la caché vieja.
const CACHE = "shotter-v186";

const SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.webmanifest",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch { return; }
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    // red primero; sin red, el índice cacheado (modo avión = sigue jugando)
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("./index.html", copy));
          return res;
        })
        .catch(() => caches.match("./index.html").then((r) => r || caches.match("./")))
    );
    return;
  }

  // assets: cache-first con relleno al vuelo
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok && (res.type === "basic" || res.type === "cors")) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});