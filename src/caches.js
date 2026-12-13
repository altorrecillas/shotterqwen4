// SHOTTER — cachés de suministros fijas (v1.97)
// Ocho puntos repartidos por el barrio (tienda, búnker, plaza, callejones y
// esquinas) con un crate militar que surte salud / cartuchos / blindaje.
// Al recoger, la caché se vacía y reaparece a los 45 s (mientras tanto solo
// se ve un anillo tenue en el suelo: el jugador planifica rutas de supply).
// Los crates son sólidos (colliders) y no se limpian entre partidas: son
// part del mapa, como las farolas.
import * as THREE from "three";
import { sfx } from "./audio.js";

const SITES = [
  { x: -8.5, z: -24, kind: "health" }, // junto a la puerta de la tienda
  { x: 33,   z: -22, kind: "ammo"   }, // junto al búnker
  { x: 11,   z: -9,  kind: "health" }, // borde de la plaza
  { x: -20,  z: 6,   kind: "ammo"   }, // callejón oeste
  { x: -34,  z: 34,  kind: "armor"  }, // esquina noroeste
  { x: 46,   z: 42,  kind: "ammo"   }, // esquina noreste
  { x: 8,    z: -34, kind: "health" }, // calle sur
  { x: -48,  z: -30, kind: "armor"  }, // junto al garaje
];

const KIND_COL = { health: 0xff5040, ammo: 0xffb840, armor: 0x5aa0e8 };
const COOLDOWN = 45; // s entre usos de la misma caché

// estarcido del crate: icono del contenido sobre fondo militar
function stencilTex(kind) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#4b5240";
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = "rgba(0,0,0,.35)";
  g.strokeRect(3.5, 3.5, 57, 57);
  if (kind === "health") {
    g.fillStyle = "#d8d4ca";
    g.fillRect(26, 10, 12, 44);
    g.fillRect(10, 26, 44, 12);
    g.fillStyle = "#b03028";
    g.fillRect(28, 12, 8, 40);
    g.fillRect(12, 28, 40, 8);
  } else if (kind === "ammo") {
    g.fillStyle = "#c9a83c";
    for (let i = 0; i < 4; i++) g.fillRect(14 + i * 10, 22, 6, 22);
    g.fillStyle = "#8a7428";
    for (let i = 0; i < 4; i++) g.fillRect(14 + i * 10, 18, 6, 5);
  } else {
    g.fillStyle = "#9fc4ea";
    g.beginPath();
    g.moveTo(32, 10); g.lineTo(52, 18); g.lineTo(52, 34);
    g.quadraticCurveTo(52, 50, 32, 56);
    g.quadraticCurveTo(12, 50, 12, 34);
    g.lineTo(12, 18); g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const CRATE_GEO = new THREE.BoxGeometry(0.95, 0.62, 0.65);
const LID_GEO = new THREE.BoxGeometry(0.99, 0.1, 0.69);
const BEAM_GEO = new THREE.CylinderGeometry(0.07, 0.16, 2.6, 8, 1, true);
const RING_GEO = new THREE.RingGeometry(0.5, 0.64, 24);

export class SupplyCaches {
  constructor(scene, colliders) {
    this.scene = scene;
    this.colliders = colliders;
    this.items = [];
    const beamMatCache = {};
    for (const s of SITES) {
      const col = KIND_COL[s.kind];
      const grp = new THREE.Group();
      // cuerpo del crate con estarcido del contenido
      const side = new THREE.MeshStandardMaterial({ map: stencilTex(s.kind), roughness: 0.75 });
      const plain = new THREE.MeshStandardMaterial({ color: 0x4b5240, roughness: 0.8 });
      const body = new THREE.Mesh(CRATE_GEO, [plain, plain, plain, plain, side, side]);
      body.position.y = 0.31;
      body.castShadow = true;
      const lid = new THREE.Mesh(LID_GEO, plain);
      lid.position.y = 0.67;
      lid.castShadow = true;
      // haz de luz tenue del color del contenido: visible sobre tejados
      const beamMat = beamMatCache[col] || (beamMatCache[col] = new THREE.MeshBasicMaterial({
        color: col, transparent: true, opacity: 0.13,
        side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      const beam = new THREE.Mesh(BEAM_GEO, beamMat);
      beam.position.y = 1.9;
      grp.add(body, lid, beam);
      grp.position.set(s.x, 0, s.z);
      scene.add(grp);
      // anillo de recarga (solo visible mientras la caché está vacía)
      const ring = new THREE.Mesh(RING_GEO, new THREE.MeshBasicMaterial({
        color: col, transparent: true, opacity: 0.4,
        side: THREE.DoubleSide, depthWrite: false,
      }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(s.x, 0.03, s.z);
      ring.visible = false;
      scene.add(ring);
      // crate sólido: collider simple como el resto del mapa
      const col_ = { minX: s.x - 0.55, maxX: s.x + 0.55, minZ: s.z - 0.4, maxZ: s.z + 0.4, top: 0.7 };
      colliders.push(col_);
      this.items.push({
        kind: s.kind, grp, ring, col: col_,
        ready: true, t: 0, phase: Math.random() * 6,
      });
    }
  }

  update(dt, playerPos, give) {
    for (const c of this.items) {
      c.phase += dt * 2.4;
      if (c.ready) {
        // el crate flota un poco y el haz respira
        c.grp.position.y = 0.02 + Math.sin(c.phase) * 0.03;
        const px = playerPos.x - c.grp.position.x;
        const pz = playerPos.z - c.grp.position.z;
        if (px * px + pz * pz < 1.96 && Math.abs(playerPos.y) < 2) {
          give(c.kind);
          sfx.pickup();
          c.ready = false;
          c.t = COOLDOWN;
          c.grp.visible = false;
          c.ring.visible = true;
        }
      } else {
        c.t -= dt;
        // el anillo se apaga al acercarse el reaparición
        c.ring.material.opacity = 0.14 + 0.3 * Math.min(1, (COOLDOWN - c.t) / COOLDOWN);
        if (c.t <= 0) {
          c.ready = true;
          c.grp.visible = true;
          c.ring.visible = false;
        }
      }
    }
  }
}