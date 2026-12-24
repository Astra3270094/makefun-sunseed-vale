// The vale itself: an analytic heightfield (peaks, lake, river, coast),
// dirt roads painted into the vertex colours, and the sea.
import * as THREE from 'three';
import { WORLD, PALETTE, ROAD_NODES, ROAD_EDGES, RIVER, FLATS } from './config.js';

// Deterministic seeded random so every visit grows the same vale.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gauss = (x, z, cx, cz, r) => Math.exp(-(((x - cx) ** 2) + ((z - cz) ** 2)) / (r * r));

export const ROAD_LINES = ROAD_EDGES.map(([a, b, curve]) =>
  [ROAD_NODES[a], ...curve, ROAD_NODES[b]]);

function distToLine(x, z, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1];
    const dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const px = ax + dx * t - x, pz = az + dz * t - z;
    best = Math.min(best, Math.hypot(px, pz));
  }
  return best;
}

export const distToRoad = (x, z) => Math.min(...ROAD_LINES.map((l) => distToLine(x, z, l)));
export const distToRiver = (x, z) => distToLine(x, z, RIVER);

// Height of the ground at any point: rolling meadows, northern peaks,
// a western ridge, Mirror Lake, the river channel and the southern sea,
// with flat plots blended in where people built.
export function heightAt(x, z) {
  let h = 3.1
    + 2.1 * Math.sin(x * 0.017 + 1.3) * Math.cos(z * 0.015)
    + 1.3 * Math.sin(x * 0.043) * Math.sin(z * 0.038 + 2.1)
    + 0.6 * Math.sin(x * 0.11) * Math.cos(z * 0.09);
  h += smooth(-z, 95, 215) * 30 * (0.72 + 0.28 * Math.sin(x * 0.02 + 0.6)); // northern peaks
  h += 26 * gauss(x, z, -158, -178, 62) + 20 * gauss(x, z, 128, -186, 58);
  h += smooth(-x, 138, 218) * 17;                                          // western ridge
  h += 8 * gauss(x, z, -105, -5, 46);                                      // Windmill Hill
  h += 6 * gauss(x, z, -62, -76, 40);                                      // Cherry Hollow rise
  h -= 8.5 * gauss(x, z, -122, 82, 52);                                    // Mirror Lake bowl
  h -= smooth(z, 152, 218) * 15;                                           // southern sea
  h -= smooth(x, 168, 220) * 13;                                           // eastern sea
  const river = distToRiver(x, z);
  if (river < 9.5) h = h * smooth(river, 3.2, 9.5) + (-0.6) * (1 - smooth(river, 3.2, 9.5));
  for (const [fx, fz, fr, fh] of FLATS) {
    const d = Math.hypot(x - fx, z - fz);
    if (d < fr) { const t = smooth(d, fr * 0.55, fr); h = fh * (1 - t) + h * t; }
  }
  return h;
}

const C = (hex) => new THREE.Color(hex);
const COL = {
  grass: C(PALETTE.grass), dark: C(PALETTE.grassDark), meadow: C(PALETTE.meadow),
  sand: C(PALETTE.sand), dirt: C(PALETTE.dirt), rock: C(PALETTE.rock),
  snow: C(PALETTE.snow), pineFloor: C(0x3f7048), autumnFloor: C(0xc98a4a),
  cherryFloor: C(0xa8c686), fieldA: C(0xd9b95c), fieldB: C(0x8fbf5a),
  fieldC: C(0xb5763f), plaza: C(0xdcc7a0), seabed: C(0x9db98a),
};

// Ground colour at a point, shared by the 3D terrain and the paper map
// so the map always matches the world.
export function groundColor(x, z, out = new THREE.Color()) {
  const h = heightAt(x, z);
  const slope = Math.abs(heightAt(x + 2.2, z) - h) + Math.abs(heightAt(x, z + 2.2) - h);
  const patch = 0.5 + 0.5 * Math.sin(x * 0.09 + Math.sin(z * 0.07) * 2.4) * Math.cos(z * 0.08);
  out.copy(COL.grass).lerp(COL.meadow, patch * 0.55).lerp(COL.dark, smooth(h, 9, 20) * 0.5);
  const speckle = 0.5 + 0.5 * Math.sin(x * 0.52 + Math.sin(z * 0.44) * 3) * Math.sin(z * 0.47);
  out.lerp(COL.dark, speckle * 0.16).lerp(COL.meadow, (1 - speckle) * 0.1);
  // Biome floors under the named woods.
  out.lerp(COL.pineFloor, gauss(x, z, -142, -92, 52) * 0.75);
  out.lerp(COL.pineFloor, gauss(x, z, -160, -30, 60) * 0.6);
  out.lerp(COL.autumnFloor, gauss(x, z, 118, -62, 48) * 0.72);
  out.lerp(COL.cherryFloor, gauss(x, z, -62, -76, 42) * 0.6);
  // Sunfield Farm's striped fields.
  if (x > 58 && x < 112 && z > 40 && z < 96) {
    const stripe = Math.floor((x - 58) / 9) % 3;
    const field = stripe === 0 ? COL.fieldA : stripe === 1 ? COL.fieldB : COL.fieldC;
    const edge = smooth(Math.min(x - 58, 112 - x, z - 40, 96 - z), 0, 4);
    out.lerp(field, edge * 0.9);
  }
  if (h < 1.5) out.lerp(COL.sand, smooth(1.5 - h, 0, 1.1));          // beaches and lake shore
  if (h < WORLD.waterY - 0.4) out.lerp(COL.seabed, 0.65);
  out.lerp(COL.rock, smooth(slope, 1.5, 3.4));                        // cliffs
  out.lerp(COL.snow, smooth(h, 29, 39) * (1 - smooth(slope, 2.6, 4.2)) * (0.72 + 0.28 * Math.sin(x * 0.31 + z * 0.23)));
  const plaza = Math.hypot(x, z - 55);
  if (plaza < 17) out.lerp(COL.plaza, smooth(17 - plaza, 0, 5) * 0.95);
  const road = distToRoad(x, z);
  if (road < 3.4 && h > WORLD.waterY) out.lerp(COL.dirt, smooth(3.4 - road, 0, 1.5) * 0.92);
  return out;
}

export function buildTerrain(scene) {
  const seg = 230, size = WORLD.size;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightAt(x, z));
    groundColor(x, z, col);
    colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.receiveShadow = true;
  mesh.name = 'vale-terrain';
  scene.add(mesh);
  return mesh;
}

// One translucent sea for coast, lake and river, gently breathing.
export function buildWater(scene) {
  const geo = new THREE.PlaneGeometry(760, 760, 48, 48);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshPhongMaterial({
    color: PALETTE.water, transparent: true, opacity: 0.78,
    shininess: 160, specular: 0xbfe8ff,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = WORLD.waterY;
  mesh.name = 'sea-and-lake';
  scene.add(mesh);
  const base = geo.attributes.position.array.slice();
  return {
    mesh,
    update(t) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = base[i * 3], z = base[i * 3 + 2];
        p.setY(i, Math.sin(x * 0.055 + t * 1.15) * 0.09 + Math.cos(z * 0.045 + t * 0.85) * 0.09);
      }
      p.needsUpdate = true;
    },
  };
}
