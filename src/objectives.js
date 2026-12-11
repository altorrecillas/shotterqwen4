// Objetivos de oleada (v1.83): misiones bonus que se superponen a la oleada
// normal. Tres clases, elegidas al azar desde la oleada 2 (nunca en oleadas
// de jefe: el COLOSUS ya tiene bastante drama):
//   DEFENSA  — mantener viva una zona marcada hasta despejar la oleada.
//              Los enemigos que entran la rompen: 5 de integridad por
//              segundo y enemigo dentro. Si llega a 0, objetivo fallido.
//   BLANCO   — un élite dorado marcado con el doble de vida: la oleada no
//   PRIORITARIO  termina hasta que cae (cuenta en enemies.alive) y su
//              muerte dispara el bonus.
//   RESCATE  — un civil atrapado en la calle: acercarse 2.5 s para liberarlo
//              y escoltarlo hasta el punto de extracción (el extremo opuesto
//              de la calzada donde cayó).
import * as THREE from "three";

export const OBJ_KINDS = ["defend", "hvt", "rescue"];
export const OBJ_INFO = {
  defend: { icon: "🛡", name: "DEFIENDE LA ZONA" },
  hvt: { icon: "🎯", name: "BLANCO PRIORITARIO" },
  rescue: { icon: "🆘", name: "RESCATA AL CIVIL" },
};

const ZONE_R = 6;          // radio de la zona de defensa
const CHANNEL_T = 2.5;     // segundos junto al civil para liberarlo
const CIV_SPEED = 3.2;     // m/s del escolta (más rápido que un soldado a paso)

const _ov = new THREE.Vector3();

export class Objectives {
  constructor(scene) {
    this.scene = scene;
    this.state = null;
    this._buildZone();
    this._buildCiv();
  }

  // ---- geometría ----
  _buildZone() {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(ZONE_R - 0.5, ZONE_R, 48),
      new THREE.MeshBasicMaterial({
        color: 0x7ec850, transparent: true, opacity: 0.85,
        side: THREE.DoubleSide, depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(ZONE_R - 0.5, 48),
      new THREE.MeshBasicMaterial({
        color: 0x7ec850, transparent: true, opacity: 0.1,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.01;
    g.add(ring, glow);
    g.position.y = 0.06;
    g.visible = false;
    this.scene.add(g);
    this.zone = { group: g, ring, glow };
  }

  _buildCiv() {
    // civil procedural: camisa clara, pantalón oscuro y cabeza con piel
    const g = new THREE.Group();
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.5, 4, 10), mat(0xd8d4c8));
    torso.position.y = 1.05;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat(0xc98e63));
    head.position.y = 1.62;
    const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.5, 4, 10), mat(0x3a4148));
    legs.position.y = 0.45;
    g.add(torso, head, legs);
    g.visible = false;
    this.scene.add(g);
    this.civ = { group: g, t: 0 };
  }

  // ---- ciclo de vida ----
  start(kind, playerPos, colliders = []) {
    this.cleanup();
    this._cols = colliders || [];
    const spot = this._streetPoint(playerPos, 18, 45);
    const pos = spot.p;
    if (kind === "defend") {
      this.state = { kind, state: "active", integrity: 100 };
      this.zone.group.position.set(pos.x, 0.06, pos.z);
      this.zone.group.visible = true;
    } else if (kind === "rescue") {
      // extracción: el extremo opuesto de la calzada donde cayó el civil
      const exit = spot.axis === "h"
        ? new THREE.Vector3(pos.x > 0 ? -95 : 95, 0, 0)
        : new THREE.Vector3(0, 0, pos.z > 0 ? -95 : 95);
      this.state = { kind, state: "active", phase: "channel", progress: 0, exit };
      this.civ.group.position.set(pos.x, 0, pos.z);
      this.civ.t = 0;
      this.civ.group.visible = true;
    } else {
      // el BLANCO lo spawnea main.js (necesita al manager de enemigos)
      this.state = { kind, state: "active", enemy: null };
    }
    return this.state;
  }

  // punto que el HUD señala (zona / civil / blanco)
  markerPos() {
    if (!this.state) return null;
    if (this.state.kind === "defend") return this.zone.group.position;
    if (this.state.kind === "rescue") return this.civ.group.position;
    return this.state.enemy ? this.state.enemy.pos : null;
  }

  // distancia del punto al colisionador más cercano (0 si está dentro):
  // el civil debe tener rodeo libre para que el jugador pueda acercarse
  // a canalizar el rescate sin que la física lo empuje fuera de 2,2 m
  _clearance(p) {
    let m = Infinity;
    for (const c of this._cols || []) {
      const dx = Math.max(c.minX - p.x, 0, p.x - c.maxX);
      const dz = Math.max(c.minZ - p.z, 0, p.z - c.maxZ);
      const d = Math.hypot(dx, dz);
      if (d < m) m = d;
    }
    return m;
  }

  // un punto de calzada a minD-maxD m del jugador: la avenida horizontal
  // (a lo largo de X) o la vertical (a lo largo de Z), nunca en acera
  _streetPoint(playerPos, minD, maxD) {
    let best = null;
    for (let tries = 0; tries < 24; tries++) {
      const a = Math.random() * Math.PI * 2;
      const d = minD + Math.random() * (maxD - minD);
      const x = THREE.MathUtils.clamp(playerPos.x + Math.cos(a) * d, -100, 100);
      const z = THREE.MathUtils.clamp(playerPos.z + Math.sin(a) * d, -100, 100);
      // encaja en la calzada más cercana: asfalto de 14 m de ancho
      let p, axis;
      if (Math.abs(z) <= Math.abs(x)) {
        p = new THREE.Vector3(x, 0, THREE.MathUtils.clamp(z, -5, 5));
        axis = "h";
      } else {
        p = new THREE.Vector3(THREE.MathUtils.clamp(x, -5, 5), 0, z);
        axis = "v";
      }
      const dist = p.distanceTo(playerPos);
      if (dist < minD * 0.8 || dist > maxD) continue;
      // rodeo libre: 2,2 m del canal + radio del jugador (0,42) + margen
      const cl = this._clearance(p);
      if (cl >= 2.7) return { p, axis };
      if (!best || cl > best.cl) best = { p, axis, cl };
    }
    if (best) return { p: best.p, axis: best.axis };
    return { p: new THREE.Vector3(THREE.MathUtils.clamp(playerPos.x + minD, -95, 95), 0, 0), axis: "h" };
  }

  update(dt, ctx) {
    const st = this.state;
    if (!st || st.state !== "active") return;
    if (st.kind === "defend") {
      // los enemigos dentro de la zona la rompen
      let inside = 0;
      for (const e of ctx.enemies) {
        if (!e.alive) continue;
        if (e.pos.distanceTo(this.zone.group.position) < ZONE_R) inside++;
      }
      if (inside > 0) {
        st.integrity -= 5 * inside * dt;
        if (st.integrity <= 0) {
          st.integrity = 0;
          st.state = "failed";
          this.zone.group.visible = false;
          ctx.onFail("LA ZONA HA CAÍDO");
        }
      }
      // el color sigue la integridad: verde → ámbar → rojo
      const f = st.integrity / 100;
      const col = f > 0.6 ? 0x7ec850 : f > 0.3 ? 0xe8b23a : 0xe05038;
      this.zone.ring.material.color.setHex(col);
      this.zone.glow.material.color.setHex(col);
      this.zone.glow.material.opacity = 0.08 + 0.05 * Math.sin(ctx.time * 6);
    } else if (st.kind === "rescue") {
      const civ = this.civ.group.position;
      if (st.phase === "channel") {
        if (ctx.playerPos.distanceTo(civ) < 2.2) st.progress += dt / CHANNEL_T;
        else st.progress = Math.max(0, st.progress - dt * 0.5);
        if (st.progress >= 1) {
          st.phase = "follow";
          ctx.onPhase("EL CIVIL TE SIGUE — ESCÓRTALO HASTA LA EXTRACCIÓN");
        }
      } else {
        _ov.copy(st.exit).sub(civ);
        _ov.y = 0;
        const d = _ov.length();
        if (d < 2) {
          st.state = "done";
          ctx.onDone("CIVIL A SALVO");
        } else {
          _ov.multiplyScalar(1 / d);
          civ.addScaledVector(_ov, Math.min(CIV_SPEED * dt, d));
          this.civ.t += dt;
          // vaivenes de paso y giro hacia la extracción
          this.civ.group.position.y = Math.abs(Math.sin(this.civ.t * 7)) * 0.06;
          this.civ.group.rotation.y = Math.atan2(_ov.x, _ov.z);
        }
      }
    }
    // hvt: la finalización la dispara main.js al matarlo; aquí solo vive la ref
  }

  cleanup() {
    this.state = null;
    this.zone.group.visible = false;
    this.civ.group.visible = false;
  }
}
