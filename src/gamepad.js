// SHOTTER — soporte de mando (gamepad) (v1.95)
// Mapeo estándar (Xbox/PS): sticks izquierdo/derecho = mover/mirar;
// RT = disparar · LT = apuntar · A = saltar · X = recargar · B = agacharse
// (mantener) · Y = cuerpo a cuerpo · RB = granada · LB = cambiar arma.
// Se sondea cada frame desde el bucle principal y se vuelca directamente
// sobre `input` (las acciones de flanco se disparan en el flanco del botón,
// igual que el teclado; disparar/apuntar son de estado y se liberan al
// soltar el gatillo). Morte de sticks 0.22 y curva exponencial en la mirada
// para puntería fina cerca del centro.
const DEADZONE = 0.22;

export function createGamepad(input) {
  let prev = [];          // estado de botones del frame anterior (flancos)
  let padFire = false;    // ¿el mando estaba disparando el frame pasado?
  let padAds = false;
  let connected = false;

  const dz = (v) => (Math.abs(v) < DEADZONE ? 0 : v);
  // curva fina en la mirada: cerca del centro, giro preciso; a tope, rápido
  const curve = (v) => { const a = dz(v); return Math.sign(a) * a * a; };

  return {
    get connected() { return connected; },
    poll() {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = pads && pads.find((p) => p && p.connected);
      if (!gp) {
        // soltar lo nuestro al desconectar (evita disparos fantasma)
        if (connected) { input.fire = false; input.ads = false; input.crouch = false; }
        connected = false; prev = []; padFire = false; padAds = false;
        return;
      }
      connected = true;
      const b = gp.buttons.map((x) => (typeof x === "object" ? x.pressed : x === true));
      const v = (i) => (b[i] ? 1 : 0);
      const edge = (i) => b[i] && !prev[i];

      // --- mover: stick izquierdo sumado a teclado/táctil en main.js ---
      input.padMoveX = dz(gp.axes[0] || 0);
      input.padMoveY = -(dz(gp.axes[1] || 0));
      input.padSprint = Math.hypot(gp.axes[0] || 0, gp.axes[1] || 0) > 0.94;

      // --- mirar: stick derecho (px-equivalentes; el factor vive en main) ---
      const lx = curve(gp.axes[2] || 0);
      const ly = -curve(gp.axes[3] || 0);
      if (lx || ly) { input.lookDX += lx * 46; input.lookDY += ly * 32; }

      // --- disparar (RT) y apuntar (LT): estado con liberación ---
      if (b[7]) input.fire = true;
      else if (padFire) input.fire = false;
      padFire = !!b[7];
      if (b[6]) input.ads = true;
      else if (padAds) input.ads = false;
      padAds = !!b[6];

      // --- agacharse: mantener B ---
      if (b[1]) input.crouch = true;

      // --- acciones de flanco (como el teclado: uno-shot) ---
      if (edge(0)) input.jump = true;       // A
      if (edge(2)) input.reload = true;     // X
      if (edge(3)) input.melee = true;      // Y
      if (edge(5)) input.grenade = true;    // RB
      if (edge(4)) input.wpnSwitch = true;  // LB

      prev = b;
    },
  };
}