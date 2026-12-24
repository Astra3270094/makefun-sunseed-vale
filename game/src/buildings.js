// Everything people built in the vale: Emberlight Village and its market,
// Gullhaven harbor and lighthouse, the windmill, Highkeep Castle, the
// Shrine of First Light, Sunfield barn and the Old Stone Bridge.
import * as THREE from 'three';
import { PALETTE } from './config.js';
import { heightAt, makeRng } from './terrain.js';

const mat = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });
const windowMat = new THREE.MeshLambertMaterial({
  color: 0xffe2a0, emissive: 0xffb84d, emissiveIntensity: 0.25,
});
const lampMat = new THREE.MeshLambertMaterial({
  color: 0xfff0c0, emissive: 0xffc95e, emissiveIntensity: 0.7,
});

function box(parent, w, h, d, x, y, z, color, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
function cyl(parent, rt, rb, h, x, y, z, color, seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
function cone(parent, r, h, x, y, z, color, seg = 10) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat(color));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
function ball(parent, r, x, y, z, color, material = null) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), material || mat(color));
  m.position.set(x, y, z); m.castShadow = true;
  parent.add(m); return m;
}

// A cottage: cream walls, pyramid roof, glowing windows, chimney.
function house(parent, x, z, ry, w, d, wallH, wall, roof, colliders) {
  const g = new THREE.Group();
  g.position.set(x, heightAt(x, z), z); g.rotation.y = ry;
  box(g, w, wallH, d, 0, wallH / 2, 0, wall);
  box(g, w + 0.5, 0.55, d + 0.5, 0, 0.28, 0, 0x9a8a76); // stone foot
  const roofH = 1.5 + w * 0.13;
  const r = cone(g, 1, roofH, 0, wallH + roofH / 2 - 0.05, 0, roof, 4);
  r.rotation.y = Math.PI / 4;
  r.scale.set((w / 2 + 0.65) / Math.SQRT1_2, 1, (d / 2 + 0.65) / Math.SQRT1_2);
  box(g, 1.15, 2.15, 0.18, 0, 1.1, d / 2 + 0.06, PALETTE.timber); // door
  ball(g, 0.09, 0.38, 1.1, d / 2 + 0.2, PALETTE.gold);
  for (const sx of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.05), windowMat);
    win.position.set(sx * w * 0.3, wallH * 0.58, d / 2 + 0.06);
    g.add(win);
    const backWin = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.05), windowMat);
    backWin.position.set(sx * w * 0.3, wallH * 0.58, -d / 2 - 0.06);
    backWin.rotation.y = Math.PI;
    g.add(backWin);
    const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.0), windowMat);
    sideWin.position.set(sx * (w / 2 + 0.06), wallH * 0.58, 0);
    sideWin.rotation.y = sx * Math.PI / 2;
    g.add(sideWin);
    box(g, 1.15, 0.16, 0.3, sx * w * 0.3, wallH * 0.58 - 0.62, d / 2 + 0.14, PALETTE.timber);
    ball(g, 0.22, sx * w * 0.3, wallH * 0.58 - 0.42, d / 2 + 0.22, 0xff8fab);
  }
  box(g, 0.62, 1.7, 0.62, w * 0.28, wallH + roofH * 0.55, 0, 0xa89888); // chimney
  parent.add(g);
  colliders.push({ x, z, r: Math.max(w, d) * 0.62 });
  return g;
}

// A festival lantern post; heads share one material that brightens at dusk.
function lanternPost(parent, x, z, hgt = 3.4) {
  const y = heightAt(x, z);
  cyl(parent, 0.09, 0.13, hgt, x, y + hgt / 2, z, PALETTE.timber, 6);
  box(parent, 0.62, 0.78, 0.62, x, y + hgt + 0.3, z, 0x4a3826);
  const head = ball(parent, 0.34, x, y + hgt + 0.3, z, 0, lampMat);
  head.castShadow = false;
  cone(parent, 0.62, 0.5, x, y + hgt + 0.92, z, PALETTE.roofRed, 4).rotation.y = Math.PI / 4;
}

function signpost(parent, x, z, text, ry) {
  const y = heightAt(x, z);
  cyl(parent, 0.1, 0.14, 2.9, x, y + 1.45, z, PALETTE.timber, 6);
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#8a6238'; ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 504, 88);
  ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.64, 0.12),
    [mat(0x8a6238), mat(0x8a6238), mat(0x8a6238), mat(0x8a6238),
     new THREE.MeshLambertMaterial({ map: tex }), new THREE.MeshLambertMaterial({ map: tex })]);
  board.position.set(x, y + 2.55, z); board.rotation.y = ry;
  board.castShadow = true;
  parent.add(board);
}

export function buildBuildings(scene) {
  const rng = makeRng(777);
  const colliders = [];
  const chimneys = [];
  const root = new THREE.Group();
  root.name = 'vale-buildings';
  scene.add(root);

  // ---- Emberlight Village: cottages around the plaza, market, well. ----
  const roofs = [PALETTE.roofRed, PALETTE.roofTeal, PALETTE.roofPlum, 0xd9822b];
  const villageHouses = [
    [-15, 40, 0.5], [-20, 56, 1.35], [-14, 72, 2.5], [2, 76, 3.1], [17, 70, -2.4],
    [21, 54, -1.5], [16, 39, -0.45], [-4, 34, 0.1], [26, 66, -2.0], [-26, 66, 2.0],
  ];
  villageHouses.forEach(([x, z, ry], i) => {
    house(root, x, z, ry, 5.4 + rng() * 1.8, 4.8 + rng() * 1.4, 3.4 + rng() * 1.1,
      i % 3 ? PALETTE.cream : 0xf7e8d8, roofs[i % roofs.length], colliders);
    chimneys.push([x, heightAt(x, z) + 6.4, z]);
  });
  // Market stalls with striped canopies and crates of produce.
  const stallCols = [0xc94f42, 0x2e7d7b, 0xe08a3c, 0x7a4a7d, 0x3d6fa8];
  [[-9, 50, 0.4], [11, 62, -2.2], [-8, 63, 2.6], [12, 46, -0.7], [0, 42, 0.05]].forEach(([x, z, ry], i) => {
    const g = new THREE.Group();
    g.position.set(x, heightAt(x, z), z); g.rotation.y = ry;
    box(g, 3.6, 1.05, 1.7, 0, 0.55, 0, PALETTE.timber);
    for (const sx of [-1.65, 1.65]) for (const sz of [-0.75, 0.75])
      cyl(g, 0.07, 0.07, 2.7, sx, 1.35, sz, PALETTE.timber, 5);
    for (let s = 0; s < 6; s++) {
      const stripe = box(g, 0.72, 0.09, 2.3, -1.8 + s * 0.72, 2.85, 0,
        s % 2 ? 0xfff3d6 : stallCols[i]);
      stripe.rotation.z = 0.16;
    }
    for (let c = 0; c < 7; c++)
      ball(g, 0.3, -1.4 + rng() * 2.8, 1.28, (rng() - 0.5) * 1.1,
        [0xe2543e, 0xf2b544, 0x7fb069, 0xf2a7c3][Math.floor(rng() * 4)]);
    root.add(g);
    colliders.push({ x, z, r: 2.2 });
  });
  // The plaza well.
  cyl(root, 1.35, 1.5, 1.1, -3, heightAt(-3, 58) + 0.55, 58, 0xa89888, 10);
  cyl(root, 0.12, 0.12, 2.6, -4.2, heightAt(-3, 58) + 1.3, 58, PALETTE.timber, 6);
  cyl(root, 0.12, 0.12, 2.6, -1.8, heightAt(-3, 58) + 1.3, 58, PALETTE.timber, 6);
  cone(root, 2.1, 1.1, -3, heightAt(-3, 58) + 3.1, 58, PALETTE.roofTeal, 4).rotation.y = Math.PI / 4;
  colliders.push({ x: -3, z: 58, r: 1.9 });
  signpost(root, 7, 76, 'Emberlight Village', 0.2);
  signpost(root, 20, 100, 'Gullhaven →', -0.5);
  signpost(root, -46, 34, '← Windmill Hill', 0.9);

  // Festival bunting strung across the plaza.
  const flagCols = [0xff8fab, 0xffd166, 0x7fd08a, 0x6ec6e8, 0xc39bd3];
  const flagGeo = new THREE.ConeGeometry(0.34, 0.85, 3);
  for (const [ax, az, bx, bz] of [[-14, 44, 14, 44], [-16, 62, 16, 62], [0, 38, 0, 72]]) {
    const ay = heightAt(ax, az) + 6.2, by = heightAt(bx, bz) + 6.2;
    for (let i = 1; i < 16; i++) {
      const t = i / 16;
      const flag = new THREE.Mesh(flagGeo, mat(flagCols[i % flagCols.length]));
      flag.position.set(ax + (bx - ax) * t,
        ay + (by - ay) * t - Math.sin(t * Math.PI) * 1.5, az + (bz - az) * t);
      flag.rotation.x = Math.PI; flag.rotation.y = rng() * 0.6;
      root.add(flag);
    }
  }

  // ---- Gullhaven Harbor: dock, boats, crates; the lighthouse beyond. ----
  house(root, 40, 138, 2.7, 6, 5, 3.6, PALETTE.cream, PALETTE.roofTeal, colliders);
  house(root, 64, 136, -2.6, 5.4, 4.8, 3.4, 0xdcecf5, PALETTE.roofRed, colliders);
  house(root, 44, 128, 3.0, 5, 4.6, 3.2, PALETTE.cream, 0xd9822b, colliders);
  signpost(root, 52, 134, 'Gullhaven Harbor', 0);
  const dockY = 1.35;
  for (let i = 0; i < 9; i++) box(root, 4.4, 0.28, 3.1, 52, dockY, 152 + i * 3.05, 0x8a6238);
  for (let i = 0; i < 6; i++) for (const sx of [-2, 2])
    cyl(root, 0.16, 0.16, 2.6, 52 + sx, 0.4, 154 + i * 4.4, PALETTE.timber, 6);
  const boats = [];
  [[44, 164, 0.4, 0xc94f42], [61, 170, -0.5, 0x2e7d7b], [47, 180, 0.9, 0xe08a3c], [112, 156, -0.8, 0x3d6fa8]]
    .forEach(([x, z, ry, col]) => {
      const g = new THREE.Group();
      g.position.set(x, 0.75, z); g.rotation.y = ry;
      const hull = box(g, 2.2, 1.0, 5.6, 0, 0.3, 0, col);
      hull.scale.x = 1;
      cone(g, 1.1, 2.2, 0, 0.3, 3.7, col, 4).rotation.set(Math.PI / 2, Math.PI / 4, 0);
      box(g, 1.9, 0.22, 5.2, 0, 0.85, 0, 0xe8dcc0);
      cyl(g, 0.09, 0.11, 4.6, 0, 3.0, 0.2, PALETTE.timber, 6);
      const sailShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 3.4),
        new THREE.Vector2(2.1, 0.25)]);
      const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape),
        new THREE.MeshLambertMaterial({ color: 0xfff6e0, emissive: 0x4a3f2a, side: THREE.DoubleSide }));
      sail.position.set(0.08, 1.15, 0.2); sail.rotation.y = Math.PI / 2;
      sail.castShadow = true;
      g.add(sail);
      root.add(g); boats.push(g);
    });
  for (let i = 0; i < 10; i++) {
    const x = 42 + rng() * 22, z = 146 + rng() * 8;
    if (rng() < 0.5) box(root, 1.05, 1.05, 1.05, x, heightAt(x, z) + 0.53, z, 0xa87c4f, rng());
    else cyl(root, 0.52, 0.58, 1.15, x, heightAt(x, z) + 0.58, z, 0x8a6238, 9);
  }

  // The lighthouse: red-and-white bands, a gallery, a turning beam.
  const lh = new THREE.Group();
  lh.position.set(128, heightAt(128, 136), 136);
  cyl(lh, 3.4, 4.1, 1.6, 0, 0.8, 0, 0xa89888, 14);
  const bands = [0xf7f2e6, 0xc94f42, 0xf7f2e6, 0xc94f42, 0xf7f2e6];
  bands.forEach((col, i) => cyl(lh, 2.15 - i * 0.17, 2.32 - i * 0.17, 3.1, 0, 3.1 + i * 3.1, 0, col, 14));
  cyl(lh, 2.5, 2.5, 0.5, 0, 18.9, 0, 0x44546e, 14);
  const lhLamp = ball(lh, 1.15, 0, 20.1, 0, 0, lampMat);
  lhLamp.castShadow = false;
  cone(lh, 2.0, 2.2, 0, 22.2, 0, 0x44546e, 12);
  box(lh, 1.2, 2.3, 0.2, 0, 1.6, 3.55, PALETTE.timber);
  const beamGeo = new THREE.ConeGeometry(4.6, 46, 18, 1, true);
  beamGeo.translate(0, -23, 0); beamGeo.rotateX(-Math.PI / 2 - 0.06);
  const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({
    color: 0xffe9a8, transparent: true, opacity: 0.16,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  }));
  beam.position.set(0, 20.1, 0);
  lh.add(beam);
  root.add(lh);
  colliders.push({ x: 128, z: 136, r: 4.4 });

  // ---- Windmill Hill: stone tower, turning sails. ----
  const wm = new THREE.Group();
  wm.position.set(-105, heightAt(-105, -5), -5);
  cyl(wm, 2.9, 3.9, 13, 0, 6.5, 0, 0xd8cbb2, 12);
  cone(wm, 3.9, 3.6, 0, 14.8, 0, PALETTE.roofRed, 12);
  box(wm, 1.4, 2.5, 0.22, 0, 1.3, 3.75, PALETTE.timber);
  for (const wy of [5, 8.6, 11.8]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), windowMat);
    win.position.set(0, wy, 3.35 - wy * 0.045); wm.add(win);
  }
  const sails = new THREE.Group();
  sails.position.set(0, 12.6, 3.6);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = i * Math.PI / 2 + 0.4;
    box(arm, 0.28, 8.6, 0.28, 0, 4.3, 0, PALETTE.timber);
    box(arm, 2.3, 6.4, 0.1, 1.35, 5.0, 0.12, 0xfff6e0);
    sails.add(arm);
  }
  ball(sails, 0.62, 0, 0, 0.2, PALETTE.gold);
  wm.add(sails);
  wm.rotation.y = 0.65; // sails face the village road
  root.add(wm);
  house(root, -94, -14, 0.8, 5.2, 4.6, 3.3, PALETTE.cream, PALETTE.roofTeal, colliders);
  colliders.push({ x: -105, z: -5, r: 4.3 });

  // ---- Highkeep Castle on the northern shoulder. ----
  const keep = new THREE.Group();
  keep.position.set(28, heightAt(28, -138), -138);
  box(keep, 17, 15, 14, 0, 7.5, 0, 0xb9b3ac);
  box(keep, 18.4, 1.6, 15.4, 0, 15.6, 0, 0xa39d94);
  for (const sx of [-8.6, 8.6]) for (const sz of [-7.1, 7.1]) {
    cyl(keep, 2.5, 2.9, 19, sx, 9.5, sz, 0xc2bcb4, 10);
    cone(keep, 3.3, 4.6, sx, 21.2, sz, 0x44546e, 10);
  }
  cone(keep, 8.6, 6.4, 0, 19.4, 0, 0x51637e, 4).rotation.y = Math.PI / 4;
  cyl(keep, 0.12, 0.12, 5.4, 0, 25.2, 0, PALETTE.timber, 6);
  const bannerShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(3.4, -0.75),
    new THREE.Vector2(0, -1.6)]);
  const banner = new THREE.Mesh(new THREE.ShapeGeometry(bannerShape),
    new THREE.MeshLambertMaterial({ color: 0xc94f42, side: THREE.DoubleSide }));
  banner.position.set(0.1, 27.8, 0);
  keep.add(banner);
  box(keep, 4.4, 6.2, 0.5, 0, 3.1, 7.15, 0x3a2c20); // gate
  for (const [wx, wy] of [[-5, 10], [5, 10], [-5, 5.5], [5, 5.5], [0, 12.4]]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.7), windowMat);
    win.position.set(wx, wy, 7.06); keep.add(win);
  }
  for (const sx of [-3.4, 3.4]) { // hanging banners by the gate
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 4.6),
      new THREE.MeshLambertMaterial({ color: sx < 0 ? 0x2e7d7b : 0xc94f42, side: THREE.DoubleSide }));
    b.position.set(sx, 9.6, 7.25); keep.add(b);
    ball(keep, 0.42, sx, 6.9, 7.25, PALETTE.gold);
  }
  root.add(keep);
  colliders.push({ x: 28, z: -138, r: 11.5 });
  house(root, 8, -122, 0.4, 5.6, 5, 3.5, PALETTE.cream, 0x51637e, colliders);
  house(root, 48, -124, -0.5, 5.2, 4.8, 3.3, 0xf7e8d8, PALETTE.roofRed, colliders);
  signpost(root, 18, -116, 'Highkeep Castle', 0.15);

  // ---- Shrine of First Light: standing stones and a sun crystal. ----
  const shrine = new THREE.Group();
  shrine.position.set(132, heightAt(132, 18), 18);
  cyl(shrine, 7.5, 8.4, 0.7, 0, 0.35, 0, 0xcbb489, 18);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const stone = box(shrine, 1.3, 4.6 + (i % 3), 0.9, Math.cos(a) * 6.4, 2.4, Math.sin(a) * 6.4, 0xa8a29a);
    stone.rotation.y = -a; stone.rotation.z = (rng() - 0.5) * 0.09;
  }
  box(shrine, 1.1, 6.4, 1.1, -2.6, 3.2, 0, 0xb9b3ac);
  box(shrine, 1.1, 6.4, 1.1, 2.6, 3.2, 0, 0xb9b3ac);
  box(shrine, 7.6, 1.0, 1.4, 0, 6.9, 0, 0xa39d94);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.5),
    new THREE.MeshLambertMaterial({ color: 0xffd98a, emissive: 0xffa63d, emissiveIntensity: 0.85 }));
  crystal.position.set(0, 3.6, 0); crystal.castShadow = true;
  shrine.add(crystal);
  root.add(shrine);
  colliders.push({ x: 132, z: 18, r: 2.4 });

  // ---- Sunfield Farm: red barn, silo, scarecrow. ----
  const barn = new THREE.Group();
  barn.position.set(66, heightAt(66, 58), 58); barn.rotation.y = 0.35;
  box(barn, 10, 6, 8, 0, 3, 0, 0xb54434);
  const barnRoof = cone(barn, 1, 3.6, 0, 7.8, 0, 0x7a3b2e, 4);
  barnRoof.rotation.y = Math.PI / 4;
  barnRoof.scale.set(5.7 / Math.SQRT1_2, 1, 4.7 / Math.SQRT1_2);
  box(barn, 3.6, 4.4, 0.25, 0, 2.2, 4.08, 0x8a3a2c);
  box(barn, 3.9, 0.35, 0.3, 0, 4.4, 4.1, 0xfff3d6);
  const silo = cyl(barn, 1.9, 1.9, 10.5, 7.2, 5.25, -1, 0xc9cfd4, 12);
  cone(barn, 2.3, 2.0, 7.2, 11.4, -1, 0x8d99a6, 12);
  root.add(barn);
  colliders.push({ x: 66, z: 58, r: 6.4 });
  house(root, 94, 48, -0.4, 5.6, 5, 3.5, PALETTE.cream, 0xd9822b, colliders);
  signpost(root, 76, 54, 'Sunfield Farm', -0.3);

  // ---- The Old Stone Bridge over the river. ----
  const bridge = new THREE.Group();
  for (let i = 0; i < 11; i++) {
    const t = i / 10, x = 67 + t * 26;
    const y = 2.5 + Math.sin(t * Math.PI) * 2.1;
    const deck = box(bridge, 2.9, 0.7, 5.6, x, y, 26, 0xb0a89c);
    deck.rotation.z = Math.cos(t * Math.PI) * 0.24;
    for (const sz of [-2.6, 2.6]) {
      box(bridge, 0.42, 1.15, 0.42, x, y + 0.85, 26 + sz, 0xa39d94);
      if (i < 10) {
        const rail = box(bridge, 2.9, 0.2, 0.3, x + 1.3, y + 1.42, 26 + sz, 0x9a948a);
        rail.rotation.z = Math.cos((t + 0.05) * Math.PI) * 0.24;
      }
    }
  }
  for (const px of [73, 87]) box(bridge, 2.6, 5.2, 5.2, px, 0.6, 26, 0x9a948a);
  root.add(bridge);
  lanternPost(root, 67.5, 22.6); lanternPost(root, 92.5, 29.4);
  signpost(root, 64, 31, 'Old Stone Bridge', 0.3);

  // ---- Pinewatch stones, Cherry Hollow torii-like gate of blossom. ----
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.4;
    const x = -142 + Math.cos(a) * 7, z = -92 + Math.sin(a) * 7;
    const stone = box(root, 1.4, 3.6 + rng() * 1.6, 1, x, heightAt(x, z) + 1.8, z, 0x8f969e);
    stone.rotation.y = -a; stone.rotation.z = (rng() - 0.5) * 0.12;
  }
  signpost(root, -132, -80, 'Pinewatch', 0.7);
  const gateY = heightAt(-62, -66);
  box(root, 0.85, 6.2, 0.85, -65.4, gateY + 3.1, -66, 0xc94f42);
  box(root, 0.85, 6.2, 0.85, -58.6, gateY + 3.1, -66, 0xc94f42);
  box(root, 10.4, 0.95, 1.25, -62, gateY + 6.6, -66, 0xb54434);
  box(root, 8.2, 0.7, 1.0, -62, gateY + 5.2, -66, 0xc94f42);
  signpost(root, -56, -62, 'Cherry Hollow', -0.4);
  signpost(root, 108, -44, 'Autumn Grove', 0.5);
  signpost(root, -78, 88, 'Mirror Lake', 0.8);
  signpost(root, 120, 122, 'Lighthouse', -0.6);

  // Lantern posts where people gather after dark.
  for (const [x, z] of [[-12, 46], [13, 50], [-11, 66], [12, 68], [46, 142], [60, 146],
    [8, 84], [18, 104], [-50, 36], [48, 32], [80, 56], [-96, 12], [30, -120], [124, 28]])
    lanternPost(root, x, z);

  return {
    colliders, chimneys,
    update(t, darkness) {
      sails.rotation.z = t * 0.55;
      beam.rotation.y = t * 0.45;
      beam.material.opacity = 0.015 + darkness * 0.2;
      crystal.rotation.y = t * 0.8;
      crystal.position.y = 3.6 + Math.sin(t * 1.4) * 0.32;
      banner.rotation.y = Math.sin(t * 1.7) * 0.35;
      boats.forEach((b, i) => {
        b.position.y = 0.75 + Math.sin(t * 1.1 + i * 1.7) * 0.14;
        b.rotation.z = Math.sin(t * 0.9 + i) * 0.035;
      });
      windowMat.emissiveIntensity = 0.22 + darkness * 1.5;
      lampMat.emissiveIntensity = 0.55 + darkness * 1.9;
    },
  };
}
