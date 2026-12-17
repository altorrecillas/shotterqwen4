// SHOTTER — UI de carga (v1.96)
// Barra de progreso con datos reales: durante la precarga de GLB muestra
// models.loaded/total; entre fases, la barra avanza suavemente hacia un
// techo (85 %) para que nunca se sienta muerta mientras el hilo principal
// está bloqueado construyendo el barrio. Las animaciones CSS (brillo del
// logo, destello de la barra, puntos) siguen animando en compositor aunque
// el JS esté bloqueado.
import { models } from "./models.js";
import { VERSION } from "./settings.js";

const fill = document.getElementById("load-fill");
const pctEl = document.getElementById("load-pct");
const phaseEl = document.getElementById("load-phase");
const verEl = document.getElementById("load-version");
if (verEl) verEl.textContent = "v" + VERSION;

let pct = 0;
const t0 = Date.now();

// el techo temporal crece ~12 %/s hasta 85 %: si los GLB van lentos (o la
// precarga está capped a 3 s), la barra sigue dando sensación de avance
function tick() {
  const real = models.total ? (models.loaded / models.total) * 70 : 0;
  const temporal = Math.min(85, ((Date.now() - t0) / 1000) * 12);
  const target = Math.max(real, temporal);
  pct += (target - pct) * 0.35;
  if (pct > 99.5) pct = 99.5; // el 100 % se reserva para loadDone()
  fill.style.width = pct.toFixed(1) + "%";
  pctEl.textContent = Math.round(pct) + "%";
}
const tickId = setInterval(tick, 200);
tick();

/** Cambia el texto de fase (las «…» animadas son CSS). */
export function setLoadPhase(text) {
  phaseEl.innerHTML = text + '<span class="dots"><i>.</i><i>.</i><i>.</i></span>';
}

/** 100 % + fundido de salida; el llamador oculta el overlay después. */
export function loadDone() {
  clearInterval(tickId); // v1.99: el tick a 5 Hz ya no tiene nada que pintar
  fill.style.width = "100%";
  pctEl.textContent = "100%";
  document.getElementById("loading").classList.add("load-done");
}