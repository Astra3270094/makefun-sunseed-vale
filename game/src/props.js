// Everything that grows or lies scattered: pine forest, autumn grove,
// cherry hollow, meadow flowers, reeds, rocks, fences and hay bales.
// All instanced, all placed by one seeded scatter that keeps off the
// roads, out of the water and out of people's gardens.
import * as THREE from 'three';
import { PALETTE, LANDMARKS, WORLD } from './config.js';
import { heightAt, distToRoad, distToRiver, makeRng } from './terrain.js';

const dummy = new THREE.Object3D();
const lambert = (color, flat = true) =>
  new THREE.MeshLambertMaterial({ color, flatShading: flat });

function scatter(rng, count, accept, tries = count * 30) {
  const pts = [];
  for (let i = 0; i < tries && pts.length < count; i++) {
    const x = (rng() * 2 - 1) * 212, z = (rng() * 2 - 1) * 212;
    const h = heightAt(x, z);
    if (accept(x, z, h)) pts.push([x, z, h]);
  }
  return pts;
}

const clearOf = (x, z, roadGap = 5.5) =>
  distToRoad(x, z) > roadGap && distToRiver(x, z) > 6 &&
  !LANDMARKS.some((l) => Math.hypot(x - l.x, z - l.z) < l.r * 0.68);

function instanced(scene, geo, mat, pts, place, shadow = true) {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(pts.length, 1));
  pts.forEach(([x, z, h], i) => { place(x, z, h, i); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); });
  mesh.count = pts.length;
  mesh.castShadow = shadow; mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

export function buildProps(scene) {
  const rng = makeRng(20261224);
  const colliders = [];
  const near = (cx, cz, r) => (x, z) => Math.hypot(x - cx, z - cz) < r;

  // --- Trees, four kinds, each a trunk mesh plus canopy layers. ---
  const treeSets = [
    { // pines: the north-west forest and the high slopes
      pts: scatter(rng, 430, (x, z, h) => h > 2.2 && h < 27 && clearOf(x, z) &&
        (near(-142, -92, 78)(x, z) || near(-165, -25, 70)(x, z) || h > 11 || rng() < 0.06)),
      trunk: 0x6b4a2f, layers: [[2.0, 3.4, 2.6], [1.55, 2.8, 4.3], [1.05, 2.2, 5.9]],
      geo: (r, hgt) => new THREE.ConeGeometry(r, hgt, 8), color: PALETTE.pine, jitter: 0.16,
    },
    { // round meadow trees
      pts: scatter(rng, 240, (x, z, h) => h > 1.6 && h < 15 && clearOf(x, z) &&
        !near(118, -62, 52)(x, z) && !near(-62, -76, 46)(x, z)),
      trunk: 0x7a5230, layers: [[1.9, 1.9, 3.1], [1.25, 1.25, 4.15]],
      geo: (r) => new THREE.IcosahedronGeometry(r, 1), color: PALETTE.leaf, jitter: 0.2,
    },
    { // the Autumn Grove burns orange
      pts: scatter(rng, 130, (x, z, h) => h > 1.6 && clearOf(x, z, 4.5) && near(118, -62, 56)(x, z)),
      trunk: 0x6b4230, layers: [[1.95, 1.95, 3.1], [1.3, 1.3, 4.2]],
      geo: (r) => new THREE.IcosahedronGeometry(r, 1), color: PALETTE.autumn, jitter: 0.24,
    },
    { // Cherry Hollow, pink as a festival
      pts: scatter(rng, 95, (x, z, h) => h > 1.6 && clearOf(x, z, 4.5) && near(-62, -76, 50)(x, z)),
      trunk: 0x5d4037, layers: [[2.0, 1.7, 3.0], [1.35, 1.15, 4.0]],
      geo: (r) => new THREE.IcosahedronGeometry(r, 1), color: PALETTE.cherry, jitter: 0.13,
    },
  ];

  for (const set of treeSets) {
    const scales = set.pts.map(() => 0.6 + rng() * 0.55);
    const rots = set.pts.map(() => rng() * Math.PI * 2);
    instanced(scene, new THREE.CylinderGeometry(0.2, 0.36, 2.0, 6), lambert(set.trunk),
      set.pts, (x, z, h, i) => {
        dummy.position.set(x, h + 0.9 * scales[i], z);
        dummy.rotation.set(0, rots[i], 0); dummy.scale.setScalar(scales[i]);
      });
    for (const [r, hgt, lift] of set.layers) {
      const mesh = instanced(scene, set.geo(r, hgt), lambert(0xffffff), set.pts, (x, z, h, i) => {
        dummy.position.set(x, h + lift * scales[i], z);
        dummy.rotation.set(0, rots[i] + lift, 0); dummy.scale.setScalar(scales[i]);
      });
      const base = new THREE.Color(set.color), c = new THREE.Color();
      set.pts.forEach((_, i) => {
        c.copy(base).offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * set.jitter);
        mesh.setColorAt(i, c);
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    for (const [x, z] of set.pts) colliders.push({ x, z, r: 0.75 });
  }

  // --- Rocks on slopes and shores. ---
  const rocks = scatter(rng, 190, (x, z, h) => h > 0.4 && distToRoad(x, z) > 4 &&
    (h > 9 || h < 1.6 || rng() < 0.25));
  instanced(scene, new THREE.DodecahedronGeometry(1, 0), lambert(PALETTE.rock), rocks,
    (x, z, h) => {
      const s = 0.35 + rng() * 1.5;
      dummy.position.set(x, h + s * 0.35, z);
      dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      dummy.scale.set(s, s * (0.65 + rng() * 0.5), s);
    });

  // --- Meadow flowers and grass tufts, coloured per instance. ---
  const flowers = scatter(rng, 1500, (x, z, h) => h > 1.4 && h < 14 && distToRoad(x, z) > 2.6 &&
    (near(0, 55, 80)(x, z) || near(-62, -76, 55)(x, z) || near(82, 64, 60)(x, z) || rng() < 0.3));
  const flowerMesh = instanced(scene, new THREE.IcosahedronGeometry(0.15, 0),
    lambert(0xffffff, false), flowers, (x, z, h) => {
      dummy.position.set(x, h + 0.26, z); dummy.rotation.set(0, rng() * 3, 0);
      dummy.scale.setScalar(0.8 + rng() * 0.9);
    }, false);
  const petal = [0xff8fab, 0xffd166, 0xffffff, 0xc39bd3, 0xff7b54].map((c) => new THREE.Color(c));
  flowers.forEach((_, i) => flowerMesh.setColorAt(i, petal[Math.floor(rng() * petal.length)]));
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;

  const tufts = scatter(rng, 2400, (x, z, h) => h > 1.2 && h < 18 && distToRoad(x, z) > 2.4);
  instanced(scene, new THREE.ConeGeometry(0.34, 0.75, 5), lambert(0x5da24e), tufts,
    (x, z, h) => {
      dummy.position.set(x, h + 0.3, z); dummy.rotation.set((rng() - 0.5) * 0.35, rng() * 3, 0);
      dummy.scale.setScalar(0.8 + rng() * 1.1);
    }, false);

  // --- Reeds where land meets water, lily pads on Mirror Lake. ---
  const reeds = scatter(rng, 420, (x, z, h) => h > WORLD.waterY - 0.5 && h < WORLD.waterY + 0.75 &&
    distToRoad(x, z) > 3.5);
  instanced(scene, new THREE.ConeGeometry(0.13, 1.7, 4), lambert(0x7fae56), reeds,
    (x, z, h) => {
      dummy.position.set(x, Math.max(h, WORLD.waterY) + 0.7, z);
      dummy.rotation.set((rng() - 0.5) * 0.3, rng() * 3, (rng() - 0.5) * 0.3);
      dummy.scale.setScalar(0.8 + rng() * 0.7);
    }, false);

  const lilies = scatter(rng, 70, (x, z, h) => h < WORLD.waterY - 0.3 && near(-122, 82, 44)(x, z));
  instanced(scene, new THREE.CircleGeometry(0.85, 9), lambert(0x4e9a5a, false), lilies,
    (x, z) => {
      dummy.position.set(x, WORLD.waterY + 0.06, z);
      dummy.rotation.set(-Math.PI / 2, 0, rng() * 3); dummy.scale.setScalar(0.7 + rng());
    }, false);

  // --- Mushrooms in the pine dark. ---
  const shrooms = scatter(rng, 90, (x, z, h) => h > 2.5 && near(-142, -92, 70)(x, z) && distToRoad(x, z) > 3);
  instanced(scene, new THREE.ConeGeometry(0.42, 0.4, 8), lambert(0xc94f42), shrooms,
    (x, z, h) => {
      dummy.position.set(x, h + 0.42, z); dummy.rotation.set(0, rng() * 3, 0);
      dummy.scale.setScalar(0.8 + rng());
    }, false);

  // --- Farm fences and hay bales at Sunfield. ---
  const fenceRuns = [
    [58, 40, 112, 40], [58, 96, 112, 96], [58, 40, 58, 96], [112, 40, 112, 96],
    [-26, 78, 26, 78], [30, 128, 74, 128],
  ];
  const posts = [], rails = [];
  for (const [ax, az, bx, bz] of fenceRuns) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.floor(len / 3.4);
    for (let i = 0; i <= n; i++) posts.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n]);
    rails.push([ax, az, bx, bz]);
  }
  instanced(scene, new THREE.BoxGeometry(0.22, 1.25, 0.22), lambert(PALETTE.timber),
    posts.map(([x, z]) => [x, z, heightAt(x, z)]), (x, z, h) => {
      dummy.position.set(x, h + 0.6, z); dummy.rotation.set(0, rng() * 0.4, 0); dummy.scale.setScalar(1);
    });
  for (const [ax, az, bx, bz] of rails) {
    const len = Math.hypot(bx - ax, bz - az);
    for (const lift of [0.55, 1.0]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.1), lambert(0x8a6238));
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      rail.position.set(mx, heightAt(mx, mz) + lift, mz);
      rail.rotation.y = -Math.atan2(bz - az, bx - ax);
      rail.castShadow = true;
      scene.add(rail);
    }
  }
  const bales = [[68, 50], [96, 58], [74, 84], [102, 86], [88, 46]];
  instanced(scene, new THREE.CylinderGeometry(1.05, 1.05, 1.5, 12), lambert(0xe3c26a),
    bales.map(([x, z]) => [x, z, heightAt(x, z)]), (x, z, h) => {
      dummy.position.set(x, h + 1.02, z);
      dummy.rotation.set(Math.PI / 2, 0, rng() * 3); dummy.scale.setScalar(1);
    });

  return { colliders };
}
