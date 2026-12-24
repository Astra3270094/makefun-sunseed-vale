// The lantern-keeper, the villagers, the sail-cart she rides, and sheep.
// Little low-poly rigs with swinging arms and legs, built from primitives.
import * as THREE from 'three';
import { PALETTE } from './config.js';
import { heightAt } from './terrain.js';

const mat = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });

function part(parent, geo, color, x, y, z) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z); m.castShadow = true;
  parent.add(m); return m;
}

// A cloaked traveller about 2.4 m tall in her hat, facing +z.
export function makePerson({ cloak = 0x2e7d7b, hat = 0xf3e5c8, skin = 0xf2c49b,
                             scarf = 0xffd166, keeper = false } = {}) {
  const g = new THREE.Group();
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.19, 0.92, 0); legR.position.set(0.19, 0.92, 0);
  for (const leg of [legL, legR]) {
    part(leg, new THREE.CylinderGeometry(0.13, 0.16, 0.85, 6), 0x5d4a36, 0, -0.42, 0);
    part(leg, new THREE.BoxGeometry(0.24, 0.16, 0.42), 0x4a3826, 0, -0.86, 0.09);
    g.add(leg);
  }
  const cloakMesh = part(g, new THREE.ConeGeometry(0.62, 1.5, 9), cloak, 0, 1.28, -0.05);
  cloakMesh.scale.z = 0.82;
  part(g, new THREE.CapsuleGeometry(0.34, 0.5, 3, 8), cloak, 0, 1.62, 0);
  part(g, new THREE.TorusGeometry(0.35, 0.09, 6, 14), 0x7a5230, 0, 1.38, 0)
    .rotation.x = Math.PI / 2; // belt
  part(g, new THREE.BoxGeometry(0.52, 0.66, 0.3), 0xa87c4f, 0, 1.66, -0.44); // backpack
  part(g, new THREE.CylinderGeometry(0.13, 0.13, 0.56, 7), 0xc94f42, 0, 2.08, -0.44)
    .rotation.z = Math.PI / 2; // bedroll
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(-0.44, 1.86, 0); armR.position.set(0.44, 1.86, 0);
  for (const arm of [armL, armR]) {
    part(arm, new THREE.CylinderGeometry(0.11, 0.13, 0.78, 6), cloak, 0, -0.36, 0);
    part(arm, new THREE.IcosahedronGeometry(0.14, 0), skin, 0, -0.8, 0);
    g.add(arm);
  }
  part(g, new THREE.IcosahedronGeometry(0.35, 2), skin, 0, 2.22, 0); // head
  part(g, new THREE.IcosahedronGeometry(0.13, 0), 0x6b4230, 0, 2.34, -0.26); // hair bun
  for (const sx of [-0.13, 0.13]) // eyes
    part(g, new THREE.IcosahedronGeometry(0.045, 0), 0x2a2118, sx, 2.26, 0.32);
  part(g, new THREE.TorusGeometry(0.3, 0.12, 6, 14), scarf, 0, 1.98, 0).rotation.x = Math.PI / 2;
  const scarfTail = part(g, new THREE.BoxGeometry(0.24, 0.62, 0.08), scarf, 0.24, 1.66, -0.3);
  scarfTail.rotation.x = 0.35;
  part(g, new THREE.CylinderGeometry(0.58, 0.62, 0.09, 14), hat, 0, 2.5, 0); // brim
  part(g, new THREE.ConeGeometry(0.4, 0.62, 12), hat, 0, 2.82, 0);
  part(g, new THREE.TorusGeometry(0.41, 0.06, 5, 14), PALETTE.roofRed, 0, 2.56, 0)
    .rotation.x = Math.PI / 2; // hat band

  let lantern = null;
  if (keeper) {
    // The keeper's hand lantern, with the light she carries through dusk.
    lantern = new THREE.Group();
    lantern.position.set(0, -0.95, 0.18);
    part(lantern, new THREE.CylinderGeometry(0.05, 0.05, 0.3, 5), 0x4a3826, 0, 0.28, 0);
    part(lantern, new THREE.BoxGeometry(0.34, 0.44, 0.34), 0x4a3826, 0, 0, 0);
    const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1),
      new THREE.MeshLambertMaterial({ color: 0xfff0c0, emissive: 0xffc95e, emissiveIntensity: 2.2 }));
    lantern.add(glow);
    const light = new THREE.PointLight(0xffb84d, 8, 14, 1.8);
    light.position.y = 0.2;
    lantern.add(light);
    armR.add(lantern);
    // A walking staff in the other hand.
    const staff = part(armL, new THREE.CylinderGeometry(0.045, 0.055, 2.1, 6), PALETTE.timber, 0, -0.55, 0.16);
    staff.rotation.x = 0.12;
    part(armL, new THREE.OctahedronGeometry(0.13), PALETTE.gold, 0, 0.55, 0.28);
  }
  return { group: g, legL, legR, armL, armR, scarfTail, lantern };
}

// Walk-cycle: swing grows with speed, idle is a gentle breathing bob.
export function animatePerson(rig, speed, t, phase = 0) {
  const stride = Math.min(speed / 5.5, 1.6);
  const swing = Math.sin(t * (4 + speed * 1.15) + phase) * 0.62 * stride;
  rig.legL.rotation.x = swing;
  rig.legR.rotation.x = -swing;
  rig.armL.rotation.x = -swing * 0.8;
  rig.armR.rotation.x = swing * 0.8 - (rig.lantern ? 0.35 : 0);
  rig.group.position.y += Math.abs(Math.cos(t * (4 + speed * 1.15) + phase)) * 0.07 * stride
    + Math.sin(t * 1.8 + phase) * 0.015;
  rig.scarfTail.rotation.x = 0.35 + stride * 0.5 + Math.sin(t * 3.1 + phase) * 0.12;
}

// The sail-cart: a wooden cart with a festival sail, faster than feet
// on any road in the vale. Front is +z.
export function makeSailCart() {
  const g = new THREE.Group();
  part(g, new THREE.BoxGeometry(2.1, 0.32, 3.4), 0x8a6238, 0, 0.95, 0); // bed
  for (const sx of [-1.02, 1.02]) part(g, new THREE.BoxGeometry(0.14, 0.72, 3.4), 0xa87c4f, sx, 1.42, 0);
  part(g, new THREE.BoxGeometry(2.1, 0.72, 0.14), 0xa87c4f, 0, 1.42, -1.68);
  part(g, new THREE.BoxGeometry(1.7, 0.24, 0.9), 0xc94f42, 0, 1.5, -0.85); // seat cushion
  part(g, new THREE.BoxGeometry(1.7, 0.9, 0.2), 0xc94f42, 0, 1.95, -1.32); // seat back
  part(g, new THREE.BoxGeometry(0.85, 0.85, 0.85), 0xa87c4f, -0.5, 1.55, 1.05); // crate
  part(g, new THREE.CylinderGeometry(0.42, 0.47, 0.95, 9), 0x7a5230, 0.55, 1.6, 1.1); // barrel
  part(g, new THREE.CylinderGeometry(0.09, 0.12, 5.6, 7), PALETTE.timber, 0, 3.7, 0.55); // mast
  const sailShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 4.1),
    new THREE.Vector2(2.9, 0.35)]);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape),
    new THREE.MeshLambertMaterial({ color: 0xfff3d6, emissive: 0x55482e, side: THREE.DoubleSide }));
  sail.position.set(0.1, 1.9, 0.55); sail.rotation.y = Math.PI / 2 - 0.85;
  sail.castShadow = true;
  g.add(sail);
  const stripeShape = new THREE.Shape([new THREE.Vector2(0, 1.15), new THREE.Vector2(0, 2.0),
    new THREE.Vector2(1.85, 1.28)]);
  const stripe = new THREE.Mesh(new THREE.ShapeGeometry(stripeShape),
    new THREE.MeshLambertMaterial({ color: 0xc94f42, side: THREE.DoubleSide }));
  stripe.position.copy(sail.position); stripe.rotation.copy(sail.rotation);
  stripe.position.x += 0.02;
  g.add(stripe);
  const pennantShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.25, -0.24),
    new THREE.Vector2(0, -0.52)]);
  const pennant = new THREE.Mesh(new THREE.ShapeGeometry(pennantShape),
    new THREE.MeshLambertMaterial({ color: PALETTE.gold, side: THREE.DoubleSide }));
  pennant.position.set(0, 6.55, 0.55); pennant.rotation.y = Math.PI / 2;
  g.add(pennant);
  const wheels = [];
  for (const [wx, wz, wr] of [[-1.18, 1.15, 0.62], [1.18, 1.15, 0.62], [-1.18, -1.25, 0.78], [1.18, -1.25, 0.78]]) {
    const wheel = new THREE.Group();
    wheel.position.set(wx, wr, wz);
    const tyre = part(wheel, new THREE.TorusGeometry(wr - 0.13, 0.14, 7, 16), 0x5d4a36, 0, 0, 0);
    tyre.rotation.y = Math.PI / 2;
    for (let s = 0; s < 3; s++) {
      const spoke = part(wheel, new THREE.BoxGeometry(0.1, (wr - 0.1) * 2, 0.1), 0xa87c4f, 0, 0, 0);
      spoke.rotation.x = s * Math.PI / 3;
    }
    part(wheel, new THREE.IcosahedronGeometry(0.2, 0), PALETTE.gold, 0, 0, 0);
    g.add(wheel); wheels.push(wheel);
  }
  // Front lantern on a curved post.
  part(g, new THREE.CylinderGeometry(0.06, 0.06, 1.5, 5), PALETTE.timber, 0, 1.9, 1.95);
  const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1),
    new THREE.MeshLambertMaterial({ color: 0xfff0c0, emissive: 0xffc95e, emissiveIntensity: 2.0 }));
  glow.position.set(0, 2.75, 1.95);
  g.add(glow);
  return { group: g, wheels, sail, pennant };
}

// Sunfield sheep, grazing in slow circles.
export function makeSheepFlock(scene) {
  const flock = [];
  const spots = [[74, 74], [88, 80], [96, 70], [70, 86], [102, 90], [84, 92]];
  for (const [x, z] of spots) {
    const g = new THREE.Group();
    const body = part(g, new THREE.IcosahedronGeometry(0.85, 1), 0xf7f2e6, 0, 0.95, 0);
    body.scale.set(1, 0.82, 1.25);
    part(g, new THREE.IcosahedronGeometry(0.5, 1), 0xffffff, 0, 1.35, -0.3);
    const head = part(g, new THREE.BoxGeometry(0.42, 0.48, 0.62), 0x4a4038, 0, 0.95, 1.15);
    for (const sx of [-0.42, 0.42]) for (const sz of [-0.55, 0.55])
      part(g, new THREE.CylinderGeometry(0.09, 0.09, 0.7, 5), 0x4a4038, sx, 0.35, sz);
    g.position.set(x, heightAt(x, z), z);
    scene.add(g);
    flock.push({ g, head, cx: x, cz: z, phase: Math.random() * 9 });
  }
  return {
    update(t) {
      for (const s of flock) {
        const a = t * 0.045 + s.phase;
        const x = s.cx + Math.cos(a) * 3.2, z = s.cz + Math.sin(a) * 3.2;
        s.g.position.set(x, heightAt(x, z), z);
        s.g.rotation.y = -a;
        s.head.position.y = 0.95 - Math.max(0, Math.sin(t * 0.55 + s.phase)) * 0.42; // graze
      }
    },
  };
}
