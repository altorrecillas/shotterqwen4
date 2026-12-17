// Service worker de SHOTTER (v1.85): la app es 100 % estática, así que el
// worker la deja jugable sin conexión. Estrategia:
//   · shell (HTML/CSS/manifest/iconos + TODOS los módulos JS) precacheado en
//     la instalación — v1.99: los módulos también se precachean, antes solo
//     se cacheaban al vuelo y el arranque offline sin sesión online previa
//     fallaba (el índice salía de caché pero los módulos no);
//   · navegación: red primero (así los despliegues llegan al instante) con
//     respaldo a la caché cuando no hay red;
//   · resto (GLB, texturas): cache-first y relleno de caché al vuelo — los
//     GLB no precachean por tamaño; sin llegar caen a geometría procedural
//     (preloadModels tiene fallback de 3 s), el juego arranca igual.
// OJO al desplegar: SUBE `CACHE` con cada cambio para purgar la caché vieja.
// Y si se añaden/quitan módulos JS o vendor, ACTUALIZAR la lista SHELL.
const CACHE = "shotter-v199";

const SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.webmanifest",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png",
  // módulos de la app
  "./src/audio.js",
  "./src/boot-ui.js",
  "./src/caches.js",
  "./src/enemies.js",
  "./src/fx.js",
  "./src/gamepad.js",
  "./src/grenades.js",
  "./src/hud.js",
  "./src/main.js",
  "./src/melee.js",
  "./src/menupad.js",
  "./src/models.js",
  "./src/objectives.js",
  "./src/pickups.js",
  "./src/player.js",
  "./src/progression.js",
  "./src/settings.js",
  "./src/sky.js",
  "./src/touch.js",
  "./src/weapons.js",
  "./src/world.js",
  // vendor (three + addons usados)
  "./vendor/three.module.js",
  "./vendor/jsm/environments/RoomEnvironment.js",
  "./vendor/jsm/loaders/GLTFLoader.js",
  "./vendor/jsm/postprocessing/EffectComposer.js",
  "./vendor/jsm/postprocessing/MaskPass.js",
  "./vendor/jsm/postprocessing/OutputPass.js",
  "./vendor/jsm/postprocessing/Pass.js",
  "./vendor/jsm/postprocessing/RenderPass.js",
  "./vendor/jsm/postprocessing/ShaderPass.js",
  "./vendor/jsm/postprocessing/SMAAPass.js",
  "./vendor/jsm/postprocessing/UnrealBloomPass.js",
  "./vendor/jsm/shaders/CopyShader.js",
  "./vendor/jsm/shaders/FXAAShader.js",
  "./vendor/jsm/shaders/LuminosityHighPassShader.js",
  "./vendor/jsm/shaders/OutputShader.js",
  "./vendor/jsm/shaders/SMAAShader.js",
  "./vendor/jsm/utils/BufferGeometryUtils.js",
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