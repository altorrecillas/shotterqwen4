// SHOTTER — navegación de menús con mando (v1.98)
// UX de consola: el stick/dpad mueve el foco entre botones y controles del
// overlay visible; A confirma, B vuelve (el botón «volver» propio de cada
// overlay). Sliders: izquierda/derecha ajustan; checkboxes: izquierda/derecha
// conmutan. Solo activo fuera de partida (ni jugando ni cargando).
import { sfx } from "./audio.js";

const OVERLAYS = ["menu", "settings", "help", "pause", "gameover"];
// botón «volver» de cada overlay (B); null = sin vuelta
const BACK = {
  settings: "btn-settings-back",
  pause: "btn-resume",
  help: "btn-help-back",
};
const DZ = 0.35;

export function createMenuPad(getMode) {
  let overlay = null;   // overlay actual (cambia → foco se reinicia)
  let items = [];       // foco candidate en DOM order
  let idx = -1;
  let prev = [];
  let holdT = 0;        // cuánto llevamos pulsando la dirección actual
  let dir = null;       // dirección sostenida ("up","down","left","right")

  const visible = (el) => !el.classList.contains("hidden") && el.offsetParent !== null;

  function collect() {
    items = [...overlay.querySelectorAll("button, input[type=range], input[type=checkbox]")]
      .filter(visible);
    idx = items.length ? 0 : -1;
    paint();
  }
  function paint() {
    // limpiar TODOS los focos (el overlay anterior puede tener el suyo)
    document.querySelectorAll(".pad-focus").forEach((el) => el.classList.remove("pad-focus"));
    if (items[idx]) items[idx].classList.add("pad-focus");
    if (items[idx]) items[idx].scrollIntoView?.({ block: "nearest" });
  }
  function move(dy) {
    if (!items.length) return;
    idx = (idx + dy + items.length) % items.length;
    paint();
  }
  function act(d) {
    if (d === "up") move(-1);
    else if (d === "down") move(1);
    else adjust(d === "left" ? -1 : 1);
  }

  function adjust(d) {
    const el = items[idx];
    if (!el) return;
    if (el.type === "range") {
      const step = Math.max(1, (+el.max - +el.min) / 20);
      el.value = String(Math.min(+el.max, Math.max(+el.min, +el.value + d * step)));
      el.dispatchEvent(new Event("input", { bubbles: true }));
    } else if (el.type === "checkbox") {
      el.checked = !el.checked;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  return {
    update() {
      const mode = getMode();
      if (mode === "playing" || mode === "loading") {
        if (overlay) { overlay = null; items = []; idx = -1; paint(); }
        return;
      }
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = pads && pads.find((p) => p && p.connected);
      if (!gp) {
        if (overlay) { overlay = null; items = []; idx = -1; paint(); }
        return;
      }
      // overlay visible actual (el de tope en la pila)
      let ov = null;
      for (const id of OVERLAYS) {
        const el = document.getElementById(id);
        if (el && !el.classList.contains("hidden")) ov = el;
      }
      if (ov !== overlay) {
        overlay = ov;
        if (ov) collect(); else { items = []; idx = -1; }
        prev = []; holdT = 0; dir = null;
        if (!ov) return;
      }
      const b = gp.buttons.map((x) => (typeof x === "object" ? x.pressed : x === true));
      const edge = (i) => b[i] && !prev[i];
      const ax = (v) => (Math.abs(v) < DZ ? 0 : Math.sign(v));

      // dirección actual: dpad o stick izquierdo; se reinicia al soltar
      let d = null;
      const up = b[12] || ax(gp.axes[1] || 0) < 0;
      const dn = b[13] || ax(gp.axes[1] || 0) > 0;
      const lf = b[14] || ax(gp.axes[0] || 0) < 0;
      const rt = b[15] || ax(gp.axes[0] || 0) > 0;
      if (up) d = "up"; else if (dn) d = "down";
      else if (lf) d = "left"; else if (rt) d = "right";

      if (d !== dir) {
        dir = d;
        holdT = 0;
        if (dir) { act(dir); holdT = 1; } // el primer pulso actúa al instante
      } else if (dir) {
        holdT++;
        // repetición: tras ~0.55 s sostenida, un paso cada ~0.22 s
        if (holdT > 33 && (holdT - 33) % 13 === 0) act(dir);
      }

      if (edge(0) && items[idx] && items[idx].tagName === "BUTTON") {
        sfx.click();
        items[idx].click();
      }
      if (edge(1) && BACK[overlay.id]) {
        sfx.click();
        document.getElementById(BACK[overlay.id]).click();
      }
      prev = b;
    },
  };
}