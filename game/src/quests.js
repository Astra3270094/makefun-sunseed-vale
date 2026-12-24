// The quest itself: eight lantern shrines to relight, twenty-four sun
// shards hidden where the road bends, and the golden route planned over
// the road graph to whichever lantern is next.
import * as THREE from 'three';
import { LANTERNS, ROAD_NODES, ROAD_EDGES, PALETTE } from './config.js';
import { heightAt } from './terrain.js';
import { dotTexture } from './effects.js';

const mat = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });

// Dijkstra over the road graph, then stitch the curve points of each
// travelled edge into one polyline for the map and the world dots.
export function planRoute(fromX, fromZ, toX, toZ) {
  const names = Object.keys(ROAD_NODES);
  const nearest = (x, z) => names.reduce((best, n) => {
    const [nx, nz] = ROAD_NODES[n];
    const d = Math.hypot(nx - x, nz - z);
    return d < best.d ? { n, d } : best;
  }, { n: names[0], d: Infinity }).n;
  const start = nearest(fromX, fromZ), goal = nearest(toX, toZ);
  const dist = {}, prev = {}, done = new Set();
  names.forEach((n) => { dist[n] = Infinity; });
  dist[start] = 0;
  const edgeLen = (line) => line.reduce((s, p, i) =>
    i ? s + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : s, 0);
  while (done.size < names.length) {
    let u = null;
    for (const n of names) if (!done.has(n) && (u === null || dist[n] < dist[u])) u = n;
    if (u === null || dist[u] === Infinity) break;
    done.add(u);
    if (u === goal) break;
    for (const [a, b, curve] of ROAD_EDGES) {
      if (a !== u && b !== u) continue;
      const v = a === u ? b : a;
      const line = [ROAD_NODES[a], ...curve, ROAD_NODES[b]];
      const w = dist[u] + edgeLen(line);
      if (w < dist[v]) { dist[v] = w; prev[v] = u; }
    }
  }
  const chain = [];
  for (let n = goal; n; n = prev[n]) { chain.unshift(n); if (n === start) break; }
  const points = [[fromX, fromZ]];
  for (let i = 0; i < chain.length - 1; i++) {
    const edge = ROAD_EDGES.find(([a, b]) =>
      (a === chain[i] && b === chain[i + 1]) || (b === chain[i] && a === chain[i + 1]));
    if (!edge) continue;
    const [a, b, curve] = edge;
    const line = [ROAD_NODES[a], ...curve, ROAD_NODES[b]];
    if (a !== chain[i]) line.reverse();
    points.push(...line.slice(1));
  }
  points.push([toX, toZ]);
  return points;
}

export const routeLength = (points) => points.reduce((s, p, i) =>
  i ? s + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : s, 0);

// One lantern shrine: stone pedestal, twin posts, a floating orb that
// wakes gold when lit and throws a beam into the sky.
function makeLanternShrine(def) {
  const g = new THREE.Group();
  const y = heightAt(def.x, def.z);
  g.position.set(def.x, y, def.z);
  const add = (geo, color, x, yy, z) => {
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(x, yy, z); m.castShadow = true; m.receiveShadow = true;
    g.add(m); return m;
  };
  add(new THREE.CylinderGeometry(2.5, 3.0, 0.65, 10), 0xcbb489, 0, 0.33, 0);
  add(new THREE.CylinderGeometry(0.85, 1.25, 1.9, 8), 0xa8a29a, 0, 1.55, 0);
  for (const sx of [-1.55, 1.55]) add(new THREE.BoxGeometry(0.42, 4.6, 0.42), PALETTE.timber, sx, 2.3, 0);
  add(new THREE.BoxGeometry(4.3, 0.5, 0.8), 0xb54434, 0, 4.85, 0);
  add(new THREE.BoxGeometry(3.4, 0.36, 0.62), PALETTE.timber, 0, 4.15, 0);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    add(new THREE.DodecahedronGeometry(0.42), 0x9a948a,
      Math.cos(a) * 3.1, 0.3, Math.sin(a) * 3.1);
  }
  const orbMat = new THREE.MeshLambertMaterial({
    color: 0x9fb4c4, emissive: 0x5a7a94, emissiveIntensity: 0.35,
  });
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.78, 1), orbMat);
  orb.position.y = 3.15;
  g.add(orb);
  const cage = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.07, 6, 20), mat(PALETTE.gold));
  cage.position.y = 3.15; cage.rotation.x = Math.PI / 2.4;
  g.add(cage);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.5, 56, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffc95e, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
  beam.position.y = 30;
  g.add(beam);
  const light = new THREE.PointLight(0xffb84d, 0, 26, 1.7);
  light.position.y = 3.4;
  g.add(light);
  return {
    def, group: g, orb, cage, beam, light, lit: false,
    setLit(on) {
      this.lit = on;
      orbMat.color.set(on ? 0xffe9a8 : 0x9fb4c4);
      orbMat.emissive.set(on ? 0xffa63d : 0x5a7a94);
      orbMat.emissiveIntensity = on ? 1.9 : 0.35;
      beam.material.opacity = on ? 0.08 : 0;
      light.intensity = on ? 55 : 0;
    },
    update(t) {
      orb.position.y = 3.15 + Math.sin(t * 1.5 + def.x) * 0.16;
      orb.rotation.y = t * (this.lit ? 1.1 : 0.25);
      cage.rotation.z = t * 0.6;
      if (this.lit) beam.material.opacity = 0.07 + Math.sin(t * 1.8 + def.z) * 0.025;
    },
  };
}

export function buildLanterns(scene) {
  const lanterns = LANTERNS.map((def) => {
    const shrine = makeLanternShrine(def);
    scene.add(shrine.group);
    return shrine;
  });
  return {
    lanterns,
    get litCount() { return lanterns.filter((l) => l.lit).length; },
    nearestUnlit(x, z) {
      const open = lanterns.filter((l) => !l.lit);
      if (!open.length) return null;
      return open.reduce((best, l) =>
        Math.hypot(l.def.x - x, l.def.z - z) < Math.hypot(best.def.x - x, best.def.z - z) ? l : best);
    },
    update(t) { lanterns.forEach((l) => l.update(t)); },
  };
}

// Sun shards: small gold crystals tucked along roads and landmarks.
const SHARD_SPOTS = [
  [14, 70], [-30, 44], [-70, 20], [-64, 68], [-96, 108], [24, 118], [70, 146],
  [102, 132], [-6, -14], [4, -78], [52, -116], [92, -84], [100, -30], [96, 20],
  [62, 48], [90, 78], [-44, -58], [-104, -84], [-128, -64], [-150, -20],
  [140, 34], [126, -38], [-24, 96], [38, 22],
];

export function buildShards(scene) {
  const shards = SHARD_SPOTS.map(([x, z], i) => {
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.52),
      new THREE.MeshLambertMaterial({ color: 0xffe9a8, emissive: 0xffa63d, emissiveIntensity: 1.15 }));
    mesh.position.set(x, heightAt(x, z) + 1.5, z);
    mesh.castShadow = true;
    scene.add(mesh);
    return { mesh, x, z, taken: false, phase: i * 1.31 };
  });
  return {
    shards,
    get takenCount() { return shards.filter((s) => s.taken).length; },
    update(t) {
      for (const s of shards) {
        if (s.taken) continue;
        s.mesh.rotation.y = t * 2.2 + s.phase;
        s.mesh.position.y = heightAt(s.x, s.z) + 1.5 + Math.sin(t * 2.4 + s.phase) * 0.28;
      }
    },
  };
}

// Golden dots floating along the planned route, so the road itself
// seems to remember where the keeper is going.
export function buildRouteDots(scene) {
  const MAX = 420;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(MAX * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const matDots = new THREE.PointsMaterial({
    color: 0xffd98a, size: 0.8, map: dotTexture(), transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const points = new THREE.Points(geo, matDots);
  points.frustumCulled = false;
  scene.add(points);
  return {
    setRoute(route) {
      let n = 0;
      for (let i = 0; i < route.length - 1 && n < MAX; i++) {
        const [ax, az] = route[i], [bx, bz] = route[i + 1];
        const len = Math.hypot(bx - ax, bz - az);
        const steps = Math.max(1, Math.floor(len / 4.2));
        for (let s = 0; s < steps && n < MAX; s++) {
          const x = ax + (bx - ax) * s / steps, z = az + (bz - az) * s / steps;
          pos.set([x, heightAt(x, z) + 0.85, z], n * 3);
          n++;
        }
      }
      geo.setDrawRange(0, n);
      geo.attributes.position.needsUpdate = true;
    },
    update(t) { matDots.opacity = 0.62 + Math.sin(t * 3) * 0.28; },
  };
}
