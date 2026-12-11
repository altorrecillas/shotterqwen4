// Controles táctiles personalizables: joystick, zona de mirada y botones arrastrables
import { settings, loadTouchLayout, saveTouchLayout, haptic } from "./settings.js";
import { sfx } from "./audio.js";

// Iconos SVG (24×24, trazo redondeado): nítidos a cualquier tamaño y
// consistentes en todas las plataformas — los glifos Unicode se veían
// distintos en cada SO y el texto se hacía ilegible en botones pequeños
const SVG = (inner) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const ICONS = {
  fire: SVG(`<circle cx="12" cy="12" r="6.2"/><path d="M12 1.8v3.4M12 18.8v3.4M1.8 12h3.4M18.8 12h3.4"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/>`),
  ads: SVG(`<path d="M4 8.5V6a2 2 0 0 1 2-2h2.5M15.5 4H18a2 2 0 0 1 2 2v2.5M20 15.5V18a2 2 0 0 1-2 2h-2.5M8.5 20H6a2 2 0 0 1-2-2v-2.5"/><circle cx="12" cy="12" r="2.1"/><path d="M12 7.4v1.8M12 14.8v1.8M7.4 12h1.8M14.8 12h1.8"/>`),
  jump: SVG(`<path d="M12 16.5V4.5M6.8 9.7 12 4.5l5.2 5.2M5.5 20.5h13"/>`),
  reload: SVG(`<path d="M20.4 12a8.4 8.4 0 1 1-2.5-6"/><path d="M20.6 3.4v4.4h-4.4"/>`),
  crouch: SVG(`<path d="M12 4.5v12.6M6.8 11.9 12 17.1l5.2-5.2M5.5 20.5h13"/>`),
  sprint: SVG(`<path d="M5.5 5.5 12 12l-6.5 6.5M12.5 5.5 19 12l-6.5 6.5"/>`),
  wpn: SVG(`<path d="M3.5 8.5h13M13.5 5l3.5 3.5-3.5 3.5M20.5 15.5h-13M10.5 12 7 15.5l3.5 3.5"/>`),
  grenade: SVG(`<circle cx="12" cy="14.6" r="5.7"/><path d="M10.3 6.9h3.4l.6 2.3H9.7z"/><path d="M13.7 7.6 17 5.2"/><circle cx="8" cy="4.6" r="1.7"/>`),
  melee: SVG(`<path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5M7.2 10.2 10.2 7.2M13.8 7.2 16.8 10.2"/>`),
};

// Posiciones por defecto como fracción del viewport (centro del botón), mano
// derecha. Cluster en abanico tipo CODM/PUBG: el disparo manda (1.6× el resto,
// como recomiendan las guías de competitivos), el resto orbita en arco hacia
// la esquina inferior derecha; el esprint vive junto al joystick (pulgar de
// movimiento). Los tamaños siguen la regla 120-150 % para los de uso frecuente.
// Las fracciones las validó un solvedor geométrico (/tmp/opencode/solve_layout.py)
// contra 7 viewports (320×568 … 915×412): sin solapes, sin salir de pantalla y
// sin tapar la munición ni la vida.
const DEFAULT_BUTTONS = [
  // v1.89: botones en la franja inferior, pegados al borde derecho (columna
  // saltar/recarga/cuchillo + disparo grande) y el resto en fila por el
  // centro-izquierda; la mitad superior queda libre para la visión y el HUD.
  { id: "fire",   label: "DISPARAR",  ico: "◎", svg: ICONS.fire,     x: 0.845, y: 0.730, size: 112, opacity: 0.85, hidden: false },
  { id: "ads",    label: "APUNTAR",   ico: "⊕", svg: ICONS.ads,      x: 0.720, y: 0.730, size: 76,  opacity: 0.75, hidden: false },
  { id: "jump",   label: "SALTAR",    ico: "⤒", svg: ICONS.jump,     x: 0.955, y: 0.500, size: 70,  opacity: 0.72, hidden: false },
  { id: "reload", label: "RECARGA",   ico: "↻", svg: ICONS.reload,   x: 0.955, y: 0.690, size: 62,  opacity: 0.70, hidden: false },
  { id: "crouch", label: "AGACHAR",   ico: "▼", svg: ICONS.crouch,   x: 0.500, y: 0.870, size: 62,  opacity: 0.70, hidden: false },
  { id: "sprint", label: "ESPRINT",   ico: "»", svg: ICONS.sprint,   x: 0.260, y: 0.870, size: 62,  opacity: 0.70, hidden: false },
  { id: "wpn",    label: "ARMA",      ico: "⭦", svg: ICONS.wpn,      x: 0.620, y: 0.870, size: 60,  opacity: 0.68, hidden: false },
  { id: "grenade",label: "GRENA",     ico: "◉", svg: ICONS.grenade,  x: 0.380, y: 0.870, size: 60,  opacity: 0.68, hidden: false },
  { id: "melee",  label: "CUCHILLO",  ico: "⚔", svg: ICONS.melee,    x: 0.955, y: 0.880, size: 60,  opacity: 0.68, hidden: false },
];

const JOY_DEFAULT = { x: 0.16, y: 0.7, radius: 62 };

export class TouchControls {
  constructor(container, input, camera) {
    this.container = container;
    this.input = input;
    this.camera = camera;
    this.enabled = false;
    this.editing = false;
    this.selected = null;

    this.layout = loadTouchLayout() || null;
    this.buttons = this._resolveButtons();
    this.joy = this.layout?.joy ? { ...this.layout.joy } : { ...JOY_DEFAULT };

    this._buildDom();
    this._bindGlobal();
  }

  _resolveButtons() {
    const left = settings.lefthanded;
    const saved = this.layout?.buttons;
    const wasMirrored = !!this.layout?.mirrored;
    return DEFAULT_BUTTONS.map((def) => {
      let b;
      if (saved) {
        const s = saved.find((x) => x.id === def.id);
        b = s ? { ...def, ...s } : { ...def };
        // si el usuario activó/desactivó "controles zurdos", espejar las posiciones guardadas
        if (left !== wasMirrored) b.x = 1 - b.x;
      } else {
        b = { ...def };
        if (left) b.x = 1 - b.x;
      }
      return b;
    });
  }

  _buildDom() {
    const ui = document.createElement("div");
    ui.id = "touch-ui";
    this.ui = ui;

    // zona de joystick (semifondo invisible a la izquierda)
    this.joyZone = document.createElement("div");
    this.joyZone.id = "joy-zone";
    ui.appendChild(this.joyZone);

    // zona de mirada (derecha)
    this.lookZone = document.createElement("div");
    this.lookZone.id = "look-zone";
    ui.appendChild(this.lookZone);

    // base y stick del joystick
    this.joyBase = document.createElement("div");
    this.joyBase.id = "joy-base";
    this.joyStick = document.createElement("div");
    this.joyStick.id = "joy-stick";
    this.joyBase.style.display = "none";
    this.joyStick.style.display = "none";
    ui.appendChild(this.joyBase);
    ui.appendChild(this.joyStick);

    // botones: solo icono (los textos táctiles ensuciaban el botón y se leían
    // fatal en tamaños pequeños); la etiqueta vive en aria-label
    this.btnEls = {};
    for (const b of this.buttons) {
      const el = document.createElement("div");
      el.className = "tbtn" + (b.id === "fire" ? " tbtn-fire" : "");
      el.id = "tb-" + b.id;
      el.innerHTML = b.svg || `<span class="ico">${b.ico}</span><span>${b.label}</span>`;
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", b.label);
      ui.appendChild(el);
      this.btnEls[b.id] = el;
    }

    ui.style.display = "none";
    this.container.appendChild(ui);
    this._applyLayout();
    this._bindTouchEvents();
  }

  // Escala de tamaño: en pantallas con el lado mínimo < 430 px los botones
  // encogen para que el cluster quepa sin solaparse (fracciones validadas por
  // solvedor geométrico contra 7 viewports).
  _scale() {
    return Math.max(0.72, Math.min(1, Math.min(window.innerWidth, window.innerHeight) / 430));
  }

  _applyLayout() {
    const w = window.innerWidth, h = window.innerHeight;
    const s = this._scale();
    for (const b of this.buttons) {
      const el = this.btnEls[b.id];
      const sz = b.size * s;
      el.style.width = el.style.height = sz + "px";
      // clamp: ningún botón puede salirse de la pantalla (notch, gestos del SO)
      const half = sz / 2 + 6;
      const cx = Math.min(Math.max(b.x * w, half), w - half);
      const cy = Math.min(Math.max(b.y * h, half), h - half);
      el.style.left = (cx - sz / 2) + "px";
      el.style.top = (cy - sz / 2) + "px";
      el.style.opacity = b.opacity;
      el.style.display = b.hidden && !this.editing ? "none" : "flex";
    }
    // zona de joystick
    if (settings.fixedjoy) {
      const r = this.joy.radius;
      this.joyZone.style.left = "0px";
      this.joyZone.style.top = "0px";
      this.joyZone.style.width = w * 0.45 + "px";
      this.joyZone.style.height = h + "px";
      this._placeJoyFixed(this.joy.x * w, this.joy.y * h);
    } else {
      this.joyZone.style.left = "0px";
      this.joyZone.style.top = "0px";
      this.joyZone.style.width = w * 0.45 + "px";
      this.joyZone.style.height = h + "px";
    }
    // zona de mirada: el resto
    this.lookZone.style.left = w * 0.45 + "px";
    this.lookZone.style.top = "0px";
    this.lookZone.style.width = w * 0.55 + "px";
    this.lookZone.style.height = h + "px";
  }

  _placeJoyFixed(cx, cy) {
    const r = this.joy.radius;
    this.joyBase.style.display = "block";
    this.joyStick.style.display = "block";
    this.joyBase.style.width = this.joyBase.style.height = r * 2 + "px";
    this.joyBase.style.left = cx - r + "px";
    this.joyBase.style.top = cy - r + "px";
    this._stickAt(cx, cy);
  }

  _stickAt(cx, cy) {
    const s = this.joy.radius * 0.44;
    this.joyStick.style.width = this.joyStick.style.height = s * 2 + "px";
    this.joyStick.style.left = cx - s + "px";
    this.joyStick.style.top = cy - s + "px";
  }

  _bindTouchEvents() {
    // ---- Joystick ----
    this.joyPointer = null;
    let joyOrigin = { x: 0, y: 0 };

    const onJoyDown = (e) => {
      if (this.joyPointer !== null || !this.enabled || this.editing) return;
      this.joyPointer = e.pointerId;
      const w = window.innerWidth, h = window.innerHeight;
      if (settings.fixedjoy) {
        joyOrigin = { x: this.joy.x * w, y: this.joy.y * h };
      } else {
        joyOrigin = { x: e.clientX, y: e.clientY };
      }
      this._placeJoyFixed(joyOrigin.x, joyOrigin.y);
      this.joyBase.style.opacity = "1";
      e.preventDefault();
    };
    const onJoyMove = (e) => {
      if (e.pointerId !== this.joyPointer) return;
      const r = this.joy.radius;
      let dx = e.clientX - joyOrigin.x;
      let dy = e.clientY - joyOrigin.y;
      const len = Math.hypot(dx, dy);
      if (len > r) { dx = (dx / len) * r; dy = (dy / len) * r; }
      this._stickAt(joyOrigin.x + dx, joyOrigin.y + dy);
      const dead = 0.14;
      let nx = dx / r, ny = dy / r;
      const mag = Math.hypot(nx, ny);
      if (mag < dead) { nx = ny = 0; }
      else {
        const k = (mag - dead) / (1 - dead) / mag;
        nx *= k; ny *= k;
      }
      this.input.touchMoveX = nx;
      this.input.touchMoveY = -ny;
      // esprint automático al empujar a fondo hacia delante
      this.input.joySprint = ny < -0.93;
      e.preventDefault();
    };
    const onJoyUp = (e) => {
      if (e.pointerId !== this.joyPointer) return;
      this.joyPointer = null;
      this.input.touchMoveX = 0;
      this.input.touchMoveY = 0;
      this.input.joySprint = false;
      this.joyBase.style.display = settings.fixedjoy ? "block" : "none";
      this.joyStick.style.display = settings.fixedjoy ? "block" : "none";
      if (settings.fixedjoy) this._placeJoyFixed(this.joy.x * window.innerWidth, this.joy.y * window.innerHeight);
      e.preventDefault();
    };

    this.joyZone.addEventListener("pointerdown", onJoyDown);
    window.addEventListener("pointermove", onJoyMove, { passive: false });
    window.addEventListener("pointerup", onJoyUp);
    window.addEventListener("pointercancel", onJoyUp);

    // ---- Mirada ----
    let lookPointer = null;
    let lastLook = { x: 0, y: 0 };
    this.lookZone.addEventListener("pointerdown", (e) => {
      if (lookPointer !== null || !this.enabled || this.editing) return;
      lookPointer = e.pointerId;
      lastLook = { x: e.clientX, y: e.clientY };
      e.preventDefault();
    });
    window.addEventListener("pointermove", (e) => {
      if (e.pointerId !== lookPointer) return;
      const dx = e.clientX - lastLook.x;
      const dy = e.clientY - lastLook.y;
      lastLook = { x: e.clientX, y: e.clientY };
      // en pausa el delta se descarta pero el ancla sigue fresca: al reanudar
      // la cámara no daba un portazo con el arrastre acumulado
      if (!this.enabled) return;
      this.input.lookDX += dx;
      this.input.lookDY += dy;
    }, { passive: true });
    const lookUp = (e) => { if (e.pointerId === lookPointer) lookPointer = null; };
    window.addEventListener("pointerup", lookUp);
    window.addEventListener("pointercancel", lookUp);

    // ---- Botones ----
    const bind = (id) => {
      const el = this.btnEls[id];
      // slide-to-aim (solo disparo, estilo PUBG): arrastrar el dedo mientras
      // se mantém pulsado mueve la mira — el botón captura el puntero, así
      // que los pointermove llegan aquí aunque el dedo salga del botón
      let aimPointer = null, lastAim = null;
      const down = (e) => {
        if (!this.enabled || this.editing) return;
        e.preventDefault(); e.stopPropagation();
        el.setPointerCapture?.(e.pointerId);
        el.classList.add("active");
        this._press(id, true);
        haptic(id === "fire" ? 12 : 8);   // feedback táctil al pulsar botón
        if (id === "fire") {
          aimPointer = e.pointerId;
          lastAim = { x: e.clientX, y: e.clientY };
        }
      };
      const move = (e) => {
        if (aimPointer === null || e.pointerId !== aimPointer) return;
        const dx = e.clientX - lastAim.x;
        const dy = e.clientY - lastAim.y;
        lastAim = { x: e.clientX, y: e.clientY };
        if (!this.enabled) return; // en pausa el delta se descarta, ancla fresca
        this.input.lookDX += dx;
        this.input.lookDY += dy;
      };
      const up = (e) => {
        if (aimPointer !== null && (!e.pointerId || e.pointerId === aimPointer)) {
          aimPointer = null; lastAim = null;
        }
        el.classList.remove("active");
        this._press(id, false);
      };
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      el.addEventListener("lostpointercapture", up);
    };
    for (const b of this.buttons) bind(b.id);
  }

  _press(id, down) {
    const i = this.input;
    switch (id) {
      case "fire": i.fire = down; break;
      case "ads": if (down) { i.ads = !i.ads; sfx.click(); } break;
      case "jump": if (down) i.jump = true; break;
      case "reload": if (down) i.reload = true; break;
      case "crouch": if (down) i.crouch = !i.crouch; break;
      case "sprint": if (down) i.sprintToggle = !i.sprintToggle; break;
      case "wpn": if (down) i.wpnSwitch = true; break;
      case "grenade": if (down) i.grenade = true; break;
      case "melee": if (down) i.melee = true; break;
    }
  }

  // ---------------- Editor de layout ----------------
  enterEdit() {
    this.editing = true;
    this.enabled = false;
    this.ui.style.display = "";
    document.body.classList.add("editing-touch");
    for (const b of this.buttons) {
      const el = this.btnEls[b.id];
      el.style.display = "flex";
      el.style.opacity = Math.max(0.5, b.opacity);
    }
    this._bindEditor();
  }

  exitEdit() {
    this.editing = false;
    this._select(null);
    document.body.classList.remove("editing-touch");
    this._applyLayout();
  }

  _select(b) {
    for (const id in this.btnEls) this.btnEls[id].classList.remove("selected");
    this.selected = b;
    if (b) {
      this.btnEls[b.id].classList.add("selected");
      document.getElementById("touch-editor-panel").classList.remove("hidden");
      document.getElementById("edit-size").value = b.size;
      document.getElementById("edit-opacity").value = Math.round(b.opacity * 100);
      document.getElementById("edit-x").value = (b.x * 100).toFixed(1);
      document.getElementById("edit-y").value = (b.y * 100).toFixed(1);
    } else {
      document.getElementById("touch-editor-panel").classList.add("hidden");
    }
  }

  _bindEditor() {
    if (this._editorBound) return;
    this._editorBound = true;
    let dragBtn = null, dragOff = { x: 0, y: 0 }, moved = false;

    for (const b of this.buttons) {
      const el = this.btnEls[b.id];
      el.addEventListener("pointerdown", (e) => {
        if (!this.editing) return;
        e.preventDefault(); e.stopPropagation();
        el.setPointerCapture?.(e.pointerId);
        // resolver por id: resetLayout/refreshLayout reemplazan this.buttons
        // con objetos nuevos y los listeners (bound una sola vez) señalarían
        // al objeto viejo — el arrastre se veía pero save() guardaba defaults
        dragBtn = this.buttons.find((x) => x.id === b.id) || b;
        moved = false;
        const r = el.getBoundingClientRect();
        dragOff = { x: e.clientX - (r.left + r.width / 2), y: e.clientY - (r.top + r.height / 2) };
        this._select(dragBtn); // al tocar un botón, sus deslizadores ya son los suyos
      });
    }
    window.addEventListener("pointermove", (e) => {
      if (!dragBtn || !this.editing) return;
      moved = true;
      const w = window.innerWidth, h = window.innerHeight;
      const x = THREE_clamp((e.clientX - dragOff.x) / w, 0.02, 0.98);
      const y = THREE_clamp((e.clientY - dragOff.y) / h, 0.02, 0.98);
      dragBtn.x = x; dragBtn.y = y;
      const el = this.btnEls[dragBtn.id];
      const sz = dragBtn.size * this._scale();
      el.style.left = (x * w - sz / 2) + "px";
      el.style.top = (y * h - sz / 2) + "px";
      // los deslizadores de posición siguen al arrastre
      if (this.selected === dragBtn) {
        document.getElementById("edit-x").value = (x * 100).toFixed(1);
        document.getElementById("edit-y").value = (y * 100).toFixed(1);
      }
    });
    window.addEventListener("pointerup", (e) => {
      if (!dragBtn || !this.editing) return;
      // sincroniza los sliders al soltar (el move puede llegar coalescido)
      if (this.selected === dragBtn) {
        document.getElementById("edit-x").value = (dragBtn.x * 100).toFixed(1);
        document.getElementById("edit-y").value = (dragBtn.y * 100).toFixed(1);
      }
      dragBtn = null;
    });

    document.getElementById("edit-size").addEventListener("input", (e) => {
      if (!this.selected) return;
      this.selected.size = +e.target.value;
      this._applyLayout();
    });
    document.getElementById("edit-x").addEventListener("input", (e) => {
      if (!this.selected) return;
      this.selected.x = +e.target.value / 100;
      this._applyLayout();
    });
    document.getElementById("edit-y").addEventListener("input", (e) => {
      if (!this.selected) return;
      this.selected.y = +e.target.value / 100;
      this._applyLayout();
    });
    document.getElementById("edit-opacity").addEventListener("input", (e) => {
      if (!this.selected) return;
      this.selected.opacity = +e.target.value / 100;
      this.btnEls[this.selected.id].style.opacity = this.selected.opacity;
    });
    // RESTAURAR: vuelve el layout completo a los valores por defecto,
    // conservando la selección para poder seguir ajustando
    document.getElementById("edit-reset").addEventListener("click", () => {
      const selId = this.selected && this.selected.id;
      this.resetLayout();
      this._select(this.buttons.find((b) => b.id === selId) || null);
    });
    document.getElementById("edit-hide").addEventListener("click", () => {
      if (!this.selected) return;
      this.selected.hidden = true;
      this._select(null);
      this._applyLayout();
    });
    document.getElementById("edit-deselect").addEventListener("click", () => this._select(null));
    // el panel puede tapar botones en apaisado: plegable para alcanzarlos
    document.getElementById("edit-toggle").addEventListener("click", () => {
      const body = document.getElementById("edit-body");
      const off = body.classList.toggle("collapsed");
      document.getElementById("edit-toggle").textContent = off ? "▴ MOSTRAR" : "▾ OCULTAR";
    });
  }

  save() {
    this.layout = {
      mirrored: settings.lefthanded,
      joy: { ...this.joy },
      buttons: this.buttons.map(({ id, x, y, size, opacity, hidden }) => ({ id, x, y, size, opacity, hidden })),
    };
    saveTouchLayout(this.layout);
  }

  resetLayout() {
    this.layout = null;
    saveTouchLayout(null);
    try { localStorage.removeItem("shotter_touch_v3"); } catch { /* ignorar */ }
    this.buttons = this._resolveButtons();
    for (const b of this.buttons) {
      const el = this.btnEls[b.id];
      el.style.display = "flex";
    }
    this._applyLayout();
  }

  // corta toda entrada táctil en curso (al pausar, perder foco, etc.)
  resetAll() {
    this.joyPointer = null;
    const i = this.input;
    i.touchMoveX = 0; i.touchMoveY = 0;
    i.joySprint = false;
    i.fire = false;
    i.lookDX = 0; i.lookDY = 0; // la mirada pendiente no salta la cámara al reanudar
    this.joyBase.style.display = settings.fixedjoy && this.enabled ? "block" : "none";
    this.joyStick.style.display = settings.fixedjoy && this.enabled ? "block" : "none";
    if (settings.fixedjoy && this.enabled) {
      this._placeJoyFixed(this.joy.x * window.innerWidth, this.joy.y * window.innerHeight);
    }
  }

  setEnabled(on) {
    this.enabled = on && !this.editing;
    this.ui.style.display = on || this.editing ? "" : "none";
    if (!on) {
      this.resetAll();
      this.input.moveX = 0; this.input.moveY = 0;
    } else if (settings.fixedjoy) {
      this._placeJoyFixed(this.joy.x * window.innerWidth, this.joy.y * window.innerHeight);
    }
  }

  refreshLayout() {
    // si el editor está abierto y hay selección, re-enlazar al botón nuevo:
    // _resolveButtons crea objetos frescos y los sliders apuntarían a huérfanos
    const selId = this.editing && this.selected ? this.selected.id : null;
    this.buttons = this._resolveButtons();
    if (selId) this._select(this.buttons.find((b) => b.id === selId) || null);
    this._applyLayout();
  }

  _bindGlobal() {
    window.addEventListener("resize", () => this._applyLayout());
    window.addEventListener("orientationchange", () => setTimeout(() => this._applyLayout(), 250));
  }
}

function THREE_clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }