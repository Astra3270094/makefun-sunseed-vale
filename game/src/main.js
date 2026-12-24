// Sunseed Vale — an open-world lantern-keeper's adventure.
// Cross the vale on foot or by sail-cart, talk to its people, follow the
// golden route on your map, and relight the eight lanterns before the
// festival. Static files, no network, keyboard and mouse.
import * as THREE from 'three';
import { WORLD, LANDMARKS, LANTERNS, VILLAGERS, PLAYER_START } from './config.js';
import { heightAt, buildTerrain, buildWater, distToRoad } from './terrain.js';
import { buildProps } from './props.js';
import { buildBuildings } from './buildings.js';
import { makePerson, animatePerson, makeSailCart, makeSheepFlock } from './characters.js';
import {
  buildSky, buildClouds, buildBirds, buildFireflies, buildSmoke,
  buildWaterfall, buildBeacon, buildFireworks,
} from './effects.js';
import { buildLanterns, buildShards, buildRouteDots, planRoute, routeLength } from './quests.js';
import { createHud } from './hud.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { SHOTS } from './shots.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xf6d9a8, 130, 540);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1400);

const hemi = new THREE.HemisphereLight(0xbfe3ff, 0x6a8a52, 0.95);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe3a3, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -95; sun.shadow.camera.right = 95;
sun.shadow.camera.top = 95; sun.shadow.camera.bottom = -95;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 340;
sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);
const moonlight = new THREE.DirectionalLight(0x8fb4e8, 0);
moonlight.position.set(-80, 120, -60);
scene.add(moonlight);

// ---- Build the vale. ----
buildTerrain(scene);
const water = buildWater(scene);
const props = buildProps(scene);
const buildings = buildBuildings(scene);
const sky = buildSky(scene);
const clouds = buildClouds(scene);
const birds = buildBirds(scene);
const fireflies = buildFireflies(scene);
const smoke = buildSmoke(scene, buildings.chimneys);
const waterfall = buildWaterfall(scene);
const beacon = buildBeacon(scene);
const fireworks = buildFireworks(scene);
const lanterns = buildLanterns(scene);
const shards = buildShards(scene);
const routeDots = buildRouteDots(scene);
const sheep = makeSheepFlock(scene);
const hud = createHud();
const audio = createAudio();
const input = createInput(canvas);

const keeper = makePerson({ cloak: 0x2e7d7b, hat: 0xf3e5c8, scarf: 0xffd166, keeper: true });
scene.add(keeper.group);
const cartRig = makeSailCart();
scene.add(cartRig.group);
const villagers = VILLAGERS.map((def) => {
  const rig = makePerson({ cloak: def.cloak, hat: def.hat, scarf: 0xf3e5c8 });
  scene.add(rig.group);
  return { def, rig, x: def.x, z: def.z, heading: Math.random() * 6.28,
    tx: def.x, tz: def.z, wait: Math.random() * 4, line: 0, speed: 0 };
});

// ---- Game state. ----
const player = {
  x: PLAYER_START.x, z: PLAYER_START.z, y: 0, vy: 0, heading: PLAYER_START.yaw,
  speed: 0, stamina: 1, mounted: false, swimming: false,
};
const cart = { x: 11, z: 67, heading: 0.4, speed: 0 };
let hour = 9.6;
let started = false, paused = false, mapOpen = false;
let dialogue = null; // { villager }
let hudDialogue = false;
const discovered = new Set(['village']);
let route = [], routeTargetId = null, routeAge = 99;
let festivalTimer = 0;

function groundAt(x, z, currentY = Infinity) {
  let g = heightAt(x, z);
  // The Old Stone Bridge deck and Gullhaven dock are walkable boards.
  if (x > 66 && x < 94 && z > 22.8 && z < 29.2) {
    const deck = 2.85 + Math.sin((x - 67) / 26 * Math.PI) * 2.1;
    if (currentY > deck - 1.6) g = Math.max(g, deck);
  }
  if (x > 49.6 && x < 54.4 && z > 149 && z < 179) g = Math.max(g, 1.5);
  return g;
}

const colliders = [...props.colliders, ...buildings.colliders,
  ...LANTERNS.map((l) => ({ x: l.x, z: l.z, r: 1.7 }))];

function pushOutOfColliders(p, radius) {
  for (const c of colliders) {
    const dx = p.x - c.x, dz = p.z - c.z;
    const d2 = dx * dx + dz * dz, min = c.r + radius;
    if (d2 < min * min && d2 > 0.0001) {
      const d = Math.sqrt(d2);
      p.x = c.x + dx / d * min;
      p.z = c.z + dz / d * min;
    }
  }
}

function objective() {
  return lanterns.nearestUnlit(player.x, player.z);
}

function refreshRoute(force = false) {
  const target = objective();
  const targetId = target ? target.def.id : 'festival';
  if (!force && targetId === routeTargetId && routeAge < 2.5) return;
  routeTargetId = targetId;
  routeAge = 0;
  const [tx, tz] = target ? [target.def.x, target.def.z] : [0, 55];
  route = planRoute(player.x, player.z, tx, tz);
  routeDots.setRoute(route);
  beacon.set(tx, tz);
  hud.setQuest(lanterns.litCount, target ? target.def.name : null, routeLength(route));
}

function journal() {
  return {
    items: LANTERNS.map((l) => ({
      name: l.name.replace(' lantern', ''),
      done: lanterns.lanterns.find((s) => s.def.id === l.id).lit,
    })),
    foot: `◆ ${shards.takenCount}/24 sun shards<br>` +
      `⌂ ${discovered.size}/${LANDMARKS.length} places discovered<br>` +
      `Golden route: ${Math.round(routeLength(route))} m to the next lantern.`,
  };
}

function lightLantern(shrine) {
  shrine.setLit(true);
  audio.chime();
  fireworks.burst(shrine.def.x, heightAt(shrine.def.x, shrine.def.z) + 17, shrine.def.z);
  const n = lanterns.litCount;
  if (n >= 8) {
    audio.fanfare();
    hud.toast('✦ All Eight Lanterns Lit ✦',
      'The roads of Sunseed Vale shine again — return to Emberlight for the festival!', 6500);
  } else {
    hud.toast(`🏮 ${shrine.def.name} lit`, `${n} of 8 lanterns burning · ${8 - n} to go`);
  }
  refreshRoute(true);
}

// ---- Screenshot presets stage a real moment, then hand over control. ----
const shotName = new URLSearchParams(location.search).get('shot');
if (shotName && SHOTS[shotName]) {
  const s = SHOTS[shotName];
  started = true;
  document.getElementById('start').style.display = 'none';
  player.x = s.x; player.z = s.z; player.heading = s.heading;
  input.yaw = s.camYaw; input.pitch = s.pitch; input.dist = s.dist;
  hour = s.hour;
  for (const id of s.lit) lanterns.lanterns.find((l) => l.def.id === id).setLit(true);
  shards.shards.slice(0, s.shards).forEach((sh) => { sh.taken = true; sh.mesh.visible = false; });
  if (s.cartAt) { cart.x = s.cartAt[0]; cart.z = s.cartAt[1]; cart.heading = s.cartAt[2]; }
  if (s.mount) { player.mounted = true; cart.x = s.x; cart.z = s.z; cart.heading = s.heading; }
  if (s.map) { mapOpen = true; }
  if (s.dialogue) { hud.showDialogue(s.dialogue[0], s.dialogue[1]); hudDialogue = true; }
  if (s.toast) setTimeout(() => hud.toast(s.toast[0], s.toast[1], 60000), 60);
  LANDMARKS.forEach((l) => { if (Math.hypot(l.x - s.x, l.z - s.z) < 90) discovered.add(l.id); });
  if (s.map) ['harbor', 'lighthouse', 'windmill', 'lake', 'grove', 'shrine', 'farm', 'bridge', 'cherry']
    .forEach((id) => discovered.add(id));
}
player.y = groundAt(player.x, player.z);
refreshRoute(true);
if (mapOpen) hud.setMapOpen(true, journal());

document.getElementById('start-button').addEventListener('click', () => {
  started = true;
  document.getElementById('start').style.display = 'none';
  audio.start(); audio.pop();
  hud.toast('Emberlight Village', 'Relight the eight lanterns before the festival');
});

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---- Day and night. ----
const DAY_TOP = new THREE.Color(0x3f8fd2), DAY_HOR = new THREE.Color(0xd6ecf4);
const GOLD_TOP = new THREE.Color(0x6f8fc4), GOLD_HOR = new THREE.Color(0xf7c489);
const NIGHT_TOP = new THREE.Color(0x0d1830), NIGHT_HOR = new THREE.Color(0x2c3d5e);
const tmpTop = new THREE.Color(), tmpHor = new THREE.Color(), tmpSun = new THREE.Color();

function updateSky() {
  const a = (hour - 6) / 12 * Math.PI;
  const sunDir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0.45 * Math.sin(a)).normalize();
  const elev = sunDir.y;
  const darkness = THREE.MathUtils.clamp((0.1 - elev) / 0.34, 0, 1);
  const golden = Math.exp(-(((elev - 0.16) / 0.2) ** 2)) * (1 - darkness);
  tmpTop.copy(DAY_TOP).lerp(GOLD_TOP, golden).lerp(NIGHT_TOP, darkness);
  tmpHor.copy(DAY_HOR).lerp(GOLD_HOR, golden).lerp(NIGHT_HOR, darkness);
  tmpSun.set(0xfff2d8).lerp(new THREE.Color(0xff8c42), golden);
  sky.update(tmpTop, tmpHor, sunDir, tmpSun, darkness);
  scene.fog.color.copy(tmpHor);
  scene.fog.far = 540 - darkness * 170;
  hemi.intensity = 0.95 - darkness * 0.62;
  hemi.color.copy(tmpTop).lerp(new THREE.Color(0xffffff), 0.45);
  sun.intensity = Math.max(elev, 0) * 2.9;
  sun.color.copy(tmpSun);
  moonlight.intensity = darkness * 0.55;
  const focus = new THREE.Vector3(player.x, player.y, player.z);
  sun.position.copy(focus).addScaledVector(sunDir, 170);
  sun.target.position.copy(focus);
  renderer.toneMappingExposure = 1.12 - darkness * 0.16;
  return darkness;
}

function clockLabel() {
  if (hour < 5.5) return '☾ deep night';
  if (hour < 7.5) return '☀ sunrise';
  if (hour < 11) return '☀ morning';
  if (hour < 14.5) return '☀ midday';
  if (hour < 17) return '☀ afternoon';
  if (hour < 19.2) return '☀ golden hour';
  if (hour < 20.6) return '☾ dusk';
  return '☾ night';
}

// ---- Interaction. ----
function nearestInteractable() {
  if (player.mounted) return { kind: 'dismount', label: '<b>E</b> hop off the sail-cart' };
  for (const shrine of lanterns.lanterns) {
    if (!shrine.lit && Math.hypot(shrine.def.x - player.x, shrine.def.z - player.z) < 6)
      return { kind: 'lantern', shrine, label: `<b>E</b> light the ${shrine.def.name}` };
  }
  for (const v of villagers) {
    if (Math.hypot(v.x - player.x, v.z - player.z) < 4.4)
      return { kind: 'talk', villager: v, label: `<b>E</b> talk to ${v.def.name}` };
  }
  if (Math.hypot(cart.x - player.x, cart.z - player.z) < 5.2)
    return { kind: 'ride', label: '<b>E</b> ride the sail-cart' };
  return null;
}

function interact() {
  if (dialogue) {
    const v = dialogue.villager;
    v.line++;
    if (v.line >= v.def.lines.length) {
      dialogue = null; v.line = 0;
      hud.hideDialogue();
    } else hud.showDialogue(v.def.name, v.def.lines[v.line]);
    audio.pop();
    return;
  }
  const near = nearestInteractable();
  if (!near) return;
  if (near.kind === 'lantern') lightLantern(near.shrine);
  else if (near.kind === 'talk') {
    dialogue = { villager: near.villager };
    near.villager.line = 0;
    hud.showDialogue(near.villager.def.name, near.villager.def.lines[0]);
    audio.pop();
  } else if (near.kind === 'ride') {
    player.mounted = true;
    audio.pop();
    hud.toast('⛵ The sail-cart', 'W to roll · A/D to steer · S to brake · E to hop off', 2600);
  } else if (near.kind === 'dismount') {
    player.mounted = false;
    player.x = cart.x + Math.cos(cart.heading) * 2.6;
    player.z = cart.z - Math.sin(cart.heading) * 2.6;
    player.y = groundAt(player.x, player.z);
    cart.speed = 0;
    audio.pop();
  }
}

// ---- Movement. ----
function turnToward(current, target, maxStep) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return current + THREE.MathUtils.clamp(d, -maxStep, maxStep);
}

function updatePlayer(dt) {
  const fwd = { x: Math.sin(input.yaw), z: -Math.cos(input.yaw) };
  const right = { x: Math.cos(input.yaw), z: Math.sin(input.yaw) };
  let ix = 0, iz = 0;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) { ix += fwd.x; iz += fwd.z; }
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) { ix -= fwd.x; iz -= fwd.z; }
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) { ix += right.x; iz += right.z; }
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) { ix -= right.x; iz -= right.z; }
  const moving = Math.hypot(ix, iz) > 0.01;
  const ground = groundAt(player.x, player.z, player.y);
  player.swimming = ground < WORLD.waterY - 0.45 && player.y <= WORLD.waterY + 0.2;

  if (player.mounted) {
    const onRoad = distToRoad(cart.x, cart.z) < 4.2;
    const top = onRoad ? 19 : 12.5;
    if (input.keys.has('KeyW') || input.keys.has('ArrowUp'))
      cart.speed = Math.min(cart.speed + 11 * dt, top);
    else if (input.keys.has('KeyS') || input.keys.has('ArrowDown'))
      cart.speed = Math.max(cart.speed - 16 * dt, -4);
    else cart.speed -= cart.speed * Math.min(1, dt * 0.55);
    const steer = (input.keys.has('KeyA') || input.keys.has('ArrowLeft') ? 1 : 0) -
      (input.keys.has('KeyD') || input.keys.has('ArrowRight') ? 1 : 0);
    cart.heading += steer * dt * 1.15 * THREE.MathUtils.clamp(Math.abs(cart.speed) / 7, 0, 1)
      * Math.sign(cart.speed || 1);
    cart.x += Math.sin(cart.heading) * cart.speed * dt;
    cart.z += Math.cos(cart.heading) * cart.speed * dt;
    cart.x = THREE.MathUtils.clamp(cart.x, -WORLD.bound, WORLD.bound);
    cart.z = THREE.MathUtils.clamp(cart.z, -WORLD.bound, WORLD.bound);
    pushOutOfColliders(cart, 1.5);
    player.x = cart.x - Math.sin(cart.heading) * 0.85;
    player.z = cart.z - Math.cos(cart.heading) * 0.85;
    player.heading = cart.heading;
    player.speed = Math.abs(cart.speed);
    player.y = groundAt(cart.x, cart.z, player.y) + 1.55;
    player.stamina = Math.min(1, player.stamina + dt * 0.25);
    return;
  }

  const sprinting = (input.keys.has('ShiftLeft') || input.keys.has('ShiftRight')) &&
    moving && player.stamina > 0.02 && !player.swimming;
  const topSpeed = player.swimming ? 3.6 : sprinting ? 11.2 : 7.3;
  player.stamina = THREE.MathUtils.clamp(
    player.stamina + (sprinting ? -dt * 0.24 : dt * 0.17), 0, 1);
  if (moving) {
    const len = Math.hypot(ix, iz);
    ix /= len; iz /= len;
    player.heading = turnToward(player.heading, Math.atan2(ix, iz), dt * 9);
    player.speed = Math.min(player.speed + 34 * dt, topSpeed);
    player.x += ix * player.speed * dt;
    player.z += iz * player.speed * dt;
  } else {
    player.speed = Math.max(0, player.speed - 30 * dt);
  }
  player.x = THREE.MathUtils.clamp(player.x, -WORLD.bound, WORLD.bound);
  player.z = THREE.MathUtils.clamp(player.z, -WORLD.bound, WORLD.bound);
  pushOutOfColliders(player, 0.55);

  const floor = player.swimming ? WORLD.waterY - 0.62 : groundAt(player.x, player.z, player.y);
  if (input.wasPressed('Space') && player.y <= floor + 0.05 && !player.swimming)
    player.vy = 7.6;
  player.vy -= 21 * dt;
  player.y += player.vy * dt;
  if (player.y <= floor) {
    if (player.vy < -6 && player.swimming) audio.splash();
    player.y = floor; player.vy = 0;
  }
}

function updateVillagers(dt, t) {
  for (const v of villagers) {
    const talking = dialogue && dialogue.villager === v;
    if (talking) {
      v.speed = 0;
      v.heading = turnToward(v.heading,
        Math.atan2(player.x - v.x, player.z - v.z), dt * 5);
    } else if (v.wait > 0) {
      v.wait -= dt; v.speed = 0;
    } else {
      const dx = v.tx - v.x, dz = v.tz - v.z, d = Math.hypot(dx, dz);
      if (d < 0.6) {
        v.wait = 2.5 + Math.random() * 4;
        const a = Math.random() * Math.PI * 2, r = Math.random() * v.def.wander;
        v.tx = v.def.x + Math.cos(a) * r;
        v.tz = v.def.z + Math.sin(a) * r;
      } else {
        v.speed = 1.7;
        v.heading = turnToward(v.heading, Math.atan2(dx, dz), dt * 4);
        v.x += Math.sin(v.heading) * v.speed * dt;
        v.z += Math.cos(v.heading) * v.speed * dt;
      }
    }
    v.rig.group.position.set(v.x, groundAt(v.x, v.z), v.z);
    v.rig.group.rotation.y = v.heading;
    animatePerson(v.rig, v.speed, t, v.def.x);
  }
}

function checkDiscoveriesAndShards() {
  for (const lm of LANDMARKS) {
    if (!discovered.has(lm.id) && Math.hypot(lm.x - player.x, lm.z - player.z) < lm.r * 0.72) {
      discovered.add(lm.id);
      hud.toast(`✦ ${lm.name}`, `Discovered · ${discovered.size} of ${LANDMARKS.length} places`);
      audio.pop();
    }
  }
  for (const s of shards.shards) {
    if (!s.taken && Math.hypot(s.x - player.x, s.z - player.z) < (player.mounted ? 3.2 : 2.3)) {
      s.taken = true; s.mesh.visible = false;
      audio.shard();
      hud.toast('◆ Sun shard', `${shards.takenCount} of 24 gathered`, 1800);
    }
  }
}

// ---- Main loop. ----
const clock = new THREE.Clock();
let elapsed = 0;
const camTarget = new THREE.Vector3();
let camInit = false;

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.1);
  elapsed += dt;
  const t = elapsed;

  if (started && !paused) {
    if (input.wasPressed('KeyM')) {
      mapOpen = !mapOpen;
      hud.setMapOpen(mapOpen, journal());
      audio.pop();
    }
    if (input.wasPressed('KeyT')) { hour = (hour + 2) % 24; audio.pop(); }
    if (input.wasPressed('KeyP')) { paused = true; hud.toast('Paused', 'P to resume', 2000); }
    if ((input.wasPressed('KeyE') || (input.clicked && dialogue)) && !mapOpen) interact();
    if (!mapOpen && !dialogue) updatePlayer(dt);
    else player.speed = 0;
    hour = (hour + dt * 24 / 720) % 24; // a full day in twelve minutes
    routeAge += dt;
    refreshRoute();
    checkDiscoveriesAndShards();
    if (lanterns.litCount >= 8 && Math.hypot(player.x, player.z - 55) < 55) {
      festivalTimer -= dt;
      if (festivalTimer <= 0) {
        festivalTimer = 4.5;
        fireworks.burst(0, heightAt(0, 55) + 34, 55);
      }
    }
  } else if (paused && input.wasPressed('KeyP')) {
    paused = false;
  }

  const darkness = updateSky();
  water.update(t);
  buildings.update(t, darkness);
  lanterns.update(t);
  shards.update(t);
  routeDots.update(t);
  beacon.update(t);
  clouds.update(t, dt, darkness);
  birds.update(t);
  fireflies.update(t, darkness);
  smoke.update(t);
  waterfall.update(t);
  sheep.update(t);
  fireworks.update(dt);
  audio.update(dt, darkness);
  updateVillagers(started && !paused ? dt : 0, t);

  // Place the keeper and her cart.
  cartRig.group.position.set(cart.x, groundAt(cart.x, cart.z, player.y), cart.z);
  cartRig.group.rotation.y = cart.heading;
  cartRig.group.rotation.z = Math.sin(t * 7) * 0.006 * Math.abs(cart.speed);
  for (const w of cartRig.wheels) w.rotation.x += cart.speed * dt / 0.7;
  cartRig.pennant.rotation.y = Math.PI / 2 + Math.sin(t * 6) * 0.3;
  keeper.group.position.set(player.x, player.y, player.z);
  keeper.group.rotation.y = player.heading;
  if (player.mounted) {
    keeper.legL.rotation.x = keeper.legR.rotation.x = -1.25;
    keeper.armL.rotation.x = keeper.armR.rotation.x = -0.55;
    keeper.group.position.y += Math.abs(Math.sin(t * 9)) * 0.03 * Math.min(player.speed / 8, 1);
  } else if (player.swimming) {
    keeper.group.rotation.x = 0.5;
    animatePerson(keeper, 3.2, t);
  } else {
    keeper.group.rotation.x = 0;
    animatePerson(keeper, player.speed, t);
  }

  // Camera: orbit behind the keeper, never under the ground.
  const fwd = new THREE.Vector3(Math.sin(input.yaw), 0, -Math.cos(input.yaw));
  camTarget.set(player.x, player.y + 2.7, player.z);
  const desired = camTarget.clone()
    .addScaledVector(fwd, -input.dist * Math.cos(input.pitch))
    .add(new THREE.Vector3(0, input.dist * Math.sin(input.pitch), 0));
  desired.y = Math.max(desired.y, heightAt(desired.x, desired.z) + 1.7);
  if (!camInit) { camera.position.copy(desired); camInit = true; }
  else camera.position.lerp(desired, 1 - Math.exp(-dt * 7));
  camera.lookAt(camTarget.clone().addScaledVector(fwd, 4.5));

  // Instruments.
  const target = objective();
  hud.update({
    t, x: player.x, z: player.z, heading: player.heading, camYaw: input.yaw,
    route, litIds: new Set(lanterns.lanterns.filter((l) => l.lit).map((l) => l.def.id)),
    nextId: target ? target.def.id : null,
    nextPos: target ? [target.def.x, target.def.z] : [0, 55],
    mapOpen,
  });
  hud.setStatus(player.stamina, shards.takenCount, clockLabel());
  const near = started && !dialogue && !hudDialogue && !mapOpen ? nearestInteractable() : null;
  hud.setPrompt(near ? near.label : null);

  renderer.render(scene, camera);
  input.endFrame();
}
frame();

// A small handle for automated play-tests: read state, teleport, verify.
window.__sunseed = {
  get state() {
    return {
      x: player.x, z: player.z, y: player.y, heading: player.heading,
      speed: player.speed, mounted: player.mounted, swimming: player.swimming,
      lit: lanterns.litCount, shards: shards.takenCount,
      discovered: [...discovered], hour, mapOpen, started,
      next: objective() ? objective().def.id : null,
      routeMetres: Math.round(routeLength(route)),
      npcs: villagers.map((v) => [v.def.name, Math.round(v.x * 10) / 10, Math.round(v.z * 10) / 10]),
    };
  },
  teleport(x, z, heading = player.heading) {
    player.x = x; player.z = z; player.heading = heading;
    player.y = groundAt(x, z);
    refreshRoute(true);
  },
  setHour(h) { hour = h; },
};
