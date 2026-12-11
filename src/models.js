// Modelos 3D del juego (GLB creados con Blender: tools_blender_models.py).
// v1.90: carga en dos tandas. EARLY se precarga de forma bloqueante al
// arrancar la página (el menú vuelo sobre el barrio con sus props GLB y
// los viewmodels de las armas se construyen en el arranque). LATE se
// dispara en segundo plano al pulsar JUGAR: soldado, granada y pickups
// solo se usan durante la partida, y para entonces ya han llegado.
// Si un GLB falta, el juego usa la geometría procedural de respaldo.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// "sniper" se queda fuera a propósito: su mira se ajustó al respaldo
// procedural y el GLB tapa el encuadre al apuntar.
const EARLY = ["rifle", "shotgun", "smg", "lmg",
  // props del barrio (v1.84): sustituyen a la geometría procedural de world.js
  "stall", "dumpster", "crate", "ac", "barrel", "container"];
const LATE = ["soldier", "grenade", "ammo", "medkit", "armor"];
const NAMES = [...EARLY, ...LATE];
const templates = {}; // nombre -> THREE.Group plantilla
export const models = { loaded: 0, total: NAMES.length };

function loadOne(name) {
  const loader = new GLTFLoader();
  return new Promise((resolve) => {
    loader.load(`./assets/${name}.glb`,
      (gltf) => {
        const root = gltf.scene;
        root.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = false;
            o.receiveShadow = false;
            o.frustumCulled = false;
            // marca para que los dispose() individuales no toque la geometría
            // compartida entre clones
            o.geometry.userData.glbShared = true;
          }
        });
        templates[name] = root;
        models.loaded++;
        resolve();
      },
      undefined,
      () => resolve() // fallo silencioso: se mantiene el respaldo procedural
    );
  });
}

// Bloqueante: lo que necesita el menú (props del barrio) y el arranque
// (viewmodels de armas, que se construyen al crear el WeaponManager).
export function preloadModels() {
  return Promise.all(EARLY.map(loadOne)).then(() => models);
}

// En segundo plano al empezar la partida: no bloquea nada. Si una ola
// llegara antes (imposible: el countdown dura varios segundos), el
// respaldo procedural cubre el hueco sin errores visibles.
let lateStarted = false;
export function preloadLateModels() {
  if (lateStarted) return Promise.resolve(models);
  lateStarted = true;
  return Promise.all(LATE.map(loadOne)).then(() => models);
}

export function hasModel(name) { return !!templates[name]; }

// Copia lista para insertar en la escena (comparte geometría y materiales).
export function cloneModel(name, scale = 1) {
  const t = templates[name];
  if (!t) return null;
  const c = t.clone(true);
  c.scale.setScalar(scale);
  return c;
}