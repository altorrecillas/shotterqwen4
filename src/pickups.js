// Botín: cajas de munición y botiquines que sueltan los enemigos
import * as THREE from "three";
import { sfx } from "./audio.js";
import { cloneModel } from "./models.js";

let ammoTex = null, healTex = null, armorTex = null;

function makePickupTex(kind) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (kind === "ammo") {
    g.fillStyle = "#4a4432";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#c9a83c";
    g.fillRect(6, 26, 52, 12);
    g.fillStyle = "#2a2618";
    g.font = "bold 14px sans-serif";
    g.textAlign = "center";
    g.fillText("AMMO", 32, 37);
  } else if (kind === "armor") {
    // placa de blindaje: fondo azulado con un escudo claro en relieve
    g.fillStyle = "#26364e";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#8fc1f2";
    g.beginPath();
    g.moveTo(32, 7);
    g.lineTo(53, 15);
    g.lineTo(53, 33);
    g.quadraticCurveTo(53, 50, 32, 58);
    g.quadraticCurveTo(11, 50, 11, 33);
    g.lineTo(11, 15);
    g.closePath();
    g.fill();
    g.fillStyle = "#26364e";
    g.fillRect(28, 16, 8, 32); // franja central del escudo
  } else {
    g.fillStyle = "#e8e4dc";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#c22a2a";
    g.fillRect(26, 10, 12, 44);
    g.fillRect(10, 26, 44, 12);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const PICKUP_GEO = new THREE.BoxGeometry(0.45, 0.3, 0.32);
// cristales de potenciador: forma propia y emisivos, nada que ver con las cajas
const BUFF_OCTA = new THREE.OctahedronGeometry(0.24);
const BUFF_ICO = new THREE.IcosahedronGeometry(0.22);

export class Pickups {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    ammoTex = ammoTex || makePickupTex("ammo");
    healTex = healTex || makePickupTex("heal");
    armorTex = armorTex || makePickupTex("armor");
    this.matAmmo = new THREE.MeshStandardMaterial({ map: ammoTex, roughness: 0.6, emissive: 0x332a10, emissiveIntensity: 0.5 });
    this.matHeal = new THREE.MeshStandardMaterial({ map: healTex, roughness: 0.5, emissive: 0x221010, emissiveIntensity: 0.4 });
    this.matArmor = new THREE.MeshStandardMaterial({ map: armorTex, roughness: 0.45, metalness: 0.35, emissive: 0x0e1c30, emissiveIntensity: 0.55 });
  }

  drop(pos, kind) {
    if (this.items.length >= 8) return; // tope de 8 objetos en el suelo
    let mesh;
    if (kind === "dmg2" || kind === "rapid") {
      // cristal emisivo: daño x2 (rojo) o cadencia rápida (cian), con haz de
      // luz vertical para verlos desde lejos sobre los tejados
      const col = kind === "dmg2" ? 0xff4030 : 0x30c8ff;
      const grp = new THREE.Group();
      const crys = new THREE.Mesh(kind === "dmg2" ? BUFF_OCTA : BUFF_ICO,
        new THREE.MeshStandardMaterial({
          color: col, emissive: col, emissiveIntensity: 1.7,
          roughness: 0.25, metalness: 0.55,
        }));
      crys.scale.setScalar(1.4);
      crys.position.y = 0.45;
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.14, 3.2, 8, 1, true), // geometría propia: se disposea al recogerlo
        new THREE.MeshBasicMaterial({
          color: col, transparent: true, opacity: 0.16,
          side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
        }));
      beam.position.y = 1.6;
      beam.geometry.userData.own = true; // geometría propia del drop
      grp.add(crys, beam);
      mesh = grp;
    } else {
      // modelo GLB (Blender) con un halo emissive propio de cada tipo;
      // si falta el GLB, la caja texturizada procedural de respaldo
      const glbName = kind === "ammo" ? "ammo" : kind === "armor" ? "armor" : "medkit";
      const emissive = kind === "ammo" ? 0x2a2208 : kind === "armor" ? 0x0e2038 : 0x301010;
      const fallbackMat = kind === "ammo" ? this.matAmmo : kind === "armor" ? this.matArmor : this.matHeal;
      const glb = cloneModel(glbName, 1.35);
      if (glb) {
        glb.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.material = o.material.clone();
            o.material.emissive = new THREE.Color(emissive);
            o.material.emissiveIntensity = 1.0;
          }
        });
        mesh = glb;
      } else {
        mesh = new THREE.Mesh(PICKUP_GEO, fallbackMat);
        mesh.castShadow = true;
      }
    }
    mesh.position.set(pos.x, 0.35, pos.z);
    this.scene.add(mesh);
    this.items.push({ mesh, kind, life: 25, phase: Math.random() * 6 });
  }

  update(dt, playerPos, onPickup) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.life -= dt;
      it.phase += dt * 3;
      it.mesh.rotation.y += dt * 1.5;
      it.mesh.position.y = 0.35 + Math.sin(it.phase) * 0.08;
      // parpadeo cuando está a punto de desaparecer
      it.mesh.visible = it.life > 5 || Math.sin(it.life * 10) > -0.3;

      const dx = it.mesh.position.x - playerPos.x;
      const dz = it.mesh.position.z - playerPos.z;
      if (dx * dx + dz * dz < 1.6 && Math.abs(playerPos.y) < 2) {
        onPickup(it.kind);
        sfx.pickup();
        this._drop(it.mesh);
        this.items.splice(i, 1);
        continue;
      }
      if (it.life <= 0) {
        this._drop(it.mesh);
        this.items.splice(i, 1);
      }
    }
  }

  // libera la GPU del botín: los materiales clones del GLB y los del haz
  // son propios de cada drop; la geometría compartida (PICKUP_GEO, cristales)
  // se queda
  _drop(mesh) {
    this.scene.remove(mesh);
    mesh.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m === this.matAmmo || m === this.matHeal || m === this.matArmor) continue;
        m.dispose?.();
      }
      // solo se disposea la geometría marcada como propia: los GLB y los
      // cristales comparten geometría entre drops
      if (o.geometry?.userData?.own) o.geometry.dispose?.();
    });
  }

  clear() {
    for (const it of this.items) this._drop(it.mesh);
    this.items.length = 0;
  }
}