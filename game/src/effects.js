// Sky, weather and magic: gradient heavens with sun and stars, drifting
// clouds, circling birds, fireflies, chimney smoke, the western waterfall,
// the golden objective beacon and festival fireworks.
import * as THREE from 'three';
import { heightAt, makeRng } from './terrain.js';

// A soft round sprite so points render as glowing dots, not squares.
export function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function buildSky(scene) {
  const uniforms = {
    top: { value: new THREE.Color(0x5aa7d6) },
    horizon: { value: new THREE.Color(0xf6d9a8) },
    sunDir: { value: new THREE.Vector3(0, 1, 0) },
    sunColor: { value: new THREE.Color(0xffe3a3) },
  };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(620, 24, 14),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position);' +
        ' gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunColor;' +
        'varying vec3 vDir;' +
        'void main(){ float h = clamp(vDir.y, -0.08, 1.0);' +
        ' vec3 col = mix(horizon, top, pow(max(h, 0.0), 0.62));' +
        ' float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);' +
        ' col += sunColor * (pow(s, 350.0) * 1.6 + pow(s, 18.0) * 0.34);' +
        ' gl_FragColor = vec4(col, 1.0); }',
    }));
  dome.name = 'vale-sky';
  scene.add(dome);

  // Stars, revealed as darkness falls.
  const rng = makeRng(4242);
  const starPos = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const a = rng() * Math.PI * 2, e = Math.asin(rng() * 0.96 + 0.04);
    starPos.set([Math.cos(a) * Math.cos(e) * 590, Math.sin(e) * 590,
      Math.sin(a) * Math.cos(e) * 590], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xfff6e0, size: 2.1, sizeAttenuation: false, transparent: true,
    opacity: 0, fog: false, depthWrite: false,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  const moon = new THREE.Mesh(new THREE.CircleGeometry(26, 24),
    new THREE.MeshBasicMaterial({ color: 0xf4ecd8, transparent: true, opacity: 0, fog: false }));
  moon.position.set(-330, 380, -430);
  moon.lookAt(0, 0, 0);
  scene.add(moon);

  return {
    update(top, horizon, sunDir, sunColor, darkness) {
      uniforms.top.value.copy(top);
      uniforms.horizon.value.copy(horizon);
      uniforms.sunDir.value.copy(sunDir);
      uniforms.sunColor.value.copy(sunColor);
      starMat.opacity = darkness * 0.95;
      moon.material.opacity = darkness * 0.95;
    },
  };
}

export function buildClouds(scene) {
  const rng = makeRng(9182);
  const clouds = [];
  const mat = new THREE.MeshLambertMaterial({
    color: 0xffffff, transparent: true, opacity: 0.8, emissive: 0x555555,
  });
  for (let i = 0; i < 20; i++) {
    const g = new THREE.Group();
    const puffs = 3 + Math.floor(rng() * 4);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(4.5 + rng() * 5, 1), mat);
      m.position.set(p * 5.2 - puffs * 2.4, rng() * 1.8, (rng() - 0.5) * 6);
      m.scale.y = 0.55;
      g.add(m);
    }
    g.position.set((rng() * 2 - 1) * 330, 88 + rng() * 36, (rng() * 2 - 1) * 330);
    scene.add(g);
    clouds.push({ g, speed: 1.1 + rng() * 1.3 });
  }
  return {
    update(t, dt, darkness) {
      mat.opacity = 0.8 - darkness * 0.5;
      mat.emissive.setScalar(0.33 - darkness * 0.26);
      for (const c of clouds) {
        c.g.position.x += c.speed * dt;
        if (c.g.position.x > 360) c.g.position.x = -360;
      }
    },
  };
}

export function buildBirds(scene) {
  const birds = [];
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.BufferAttribute(
    new Float32Array([0, 0, 0.32, 1.15, 0, -0.3, 0, 0, -0.42]), 3));
  wingGeo.computeVertexNormals();
  const wingMat = new THREE.MeshBasicMaterial({ color: 0x33404e, side: THREE.DoubleSide });
  const centres = [[52, 138], [0, 55], [-118, 80], [118, -62], [-105, -5]];
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group();
    const wl = new THREE.Mesh(wingGeo, wingMat);
    const wr = new THREE.Mesh(wingGeo, wingMat);
    wr.scale.x = -1;
    g.add(wl, wr);
    scene.add(g);
    const [cx, cz] = centres[i % centres.length];
    birds.push({ g, wl, wr, cx, cz, r: 16 + (i * 7) % 26, h: 30 + (i * 5) % 17,
      speed: 0.14 + (i % 5) * 0.02, phase: i * 1.37 });
  }
  return {
    update(t) {
      for (const b of birds) {
        const a = t * b.speed + b.phase;
        b.g.position.set(b.cx + Math.cos(a) * b.r,
          heightAt(b.cx, b.cz) + b.h + Math.sin(t * 0.7 + b.phase) * 2.2,
          b.cz + Math.sin(a) * b.r);
        b.g.rotation.y = -a;
        const flap = Math.sin(t * 9 + b.phase * 4) * 0.65;
        b.wl.rotation.z = flap; b.wr.rotation.z = -flap;
      }
    },
  };
}

// Fireflies by night, butterflies by day: one drifting point cloud each.
export function buildFireflies(scene) {
  const rng = makeRng(1357);
  const N = 320, base = [], pos = new Float32Array(N * 3);
  const spots = [[0, 55], [-62, -76], [-118, 80], [118, -62], [-142, -92], [82, 64], [132, 18]];
  for (let i = 0; i < N; i++) {
    const [cx, cz] = spots[i % spots.length];
    const x = cx + (rng() * 2 - 1) * 34, z = cz + (rng() * 2 - 1) * 34;
    base.push([x, heightAt(x, z) + 0.8 + rng() * 2.6, z, rng() * 9]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffd98a, size: 0.55, map: dotTexture(), transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);
  return {
    update(t, darkness) {
      mat.opacity = darkness * (0.65 + Math.sin(t * 2.2) * 0.3);
      if (mat.opacity <= 0.01) return;
      base.forEach(([x, y, z, p], i) => {
        pos.set([x + Math.sin(t * 0.6 + p) * 1.8, y + Math.sin(t * 1.1 + p * 2) * 0.55,
          z + Math.cos(t * 0.5 + p) * 1.8], i * 3);
      });
      geo.attributes.position.needsUpdate = true;
    },
  };
}

export function buildSmoke(scene, chimneys) {
  const per = 14, N = chimneys.length * per;
  const pos = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xf2ede2, size: 0.9, map: dotTexture(), transparent: true, opacity: 0.22, depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);
  return {
    update(t) {
      chimneys.forEach(([x, y, z], c) => {
        for (let i = 0; i < per; i++) {
          const life = ((t * 0.14 + i / per + c * 0.37) % 1);
          pos.set([x + life * 3.4 + Math.sin(life * 9 + c) * 0.4,
            y + life * 6.5, z + life * 1.2], (c * per + i) * 3);
        }
      });
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// The waterfall off the western ridge, feeding Mirror Lake's stream.
export function buildWaterfall(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(190,230,245,0.85)'; ctx.fillRect(0, 0, 64, 128);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 26; i++) ctx.fillRect(Math.random() * 60, Math.random() * 128, 2.5, 22 + Math.random() * 40);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 21),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.82, side: THREE.DoubleSide }));
  fall.position.set(-169, 12.5, -32);
  fall.rotation.y = Math.PI / 2.35;
  scene.add(fall);
  const foam = new THREE.Mesh(new THREE.CircleGeometry(5.2, 16),
    new THREE.MeshBasicMaterial({ color: 0xeaf7fb, transparent: true, opacity: 0.75 }));
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(-163, 2.4, -29);
  scene.add(foam);
  return { update(t) { tex.offset.y = -(t * 0.55 % 1); foam.scale.setScalar(1 + Math.sin(t * 2.4) * 0.08); } };
}

// The golden pillar that marks the next lantern, seen across the vale.
export function buildBeacon(scene) {
  const g = new THREE.Group();
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.4, 44, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffc95e, transparent: true, opacity: 0.11,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
  pillar.position.y = 22;
  g.add(pillar);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.17, 8, 36),
    new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.9 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.35;
  g.add(ring);
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.95),
    new THREE.MeshLambertMaterial({ color: 0xffe9a8, emissive: 0xffa63d, emissiveIntensity: 1.6 }));
  diamond.position.y = 7.2;
  g.add(diamond);
  scene.add(g);
  return {
    group: g,
    set(x, z) { g.position.set(x, heightAt(x, z), z); },
    update(t) {
      diamond.rotation.y = t * 1.8;
      diamond.position.y = 7.2 + Math.sin(t * 2.1) * 0.55;
      ring.scale.setScalar(1 + Math.sin(t * 2.6) * 0.13);
      pillar.material.opacity = 0.04 + Math.sin(t * 1.6) * 0.015;
    },
  };
}

export function buildFireworks(scene) {
  const N = 1100;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const vel = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.95, map: dotTexture(), vertexColors: true, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);
  let life = 0;
  const hues = [[1, 0.72, 0.3], [1, 0.45, 0.55], [0.45, 0.85, 1], [0.6, 1, 0.55], [0.85, 0.6, 1]];
  return {
    burst(x, y, z) {
      life = 1;
      for (let i = 0; i < N; i++) {
        const shell = i % 5;
        const cx = x + (shell - 2) * 17, cy = y + (shell % 3) * 9, cz = z + ((shell * 7) % 5 - 2) * 8;
        const a = Math.random() * Math.PI * 2, e = Math.acos(Math.random() * 2 - 1);
        const sp = 7 + Math.random() * 10;
        pos.set([cx, cy, cz], i * 3);
        vel.set([Math.sin(e) * Math.cos(a) * sp, Math.cos(e) * sp, Math.sin(e) * Math.sin(a) * sp], i * 3);
        col.set(hues[shell], i * 3);
      }
      geo.attributes.color.needsUpdate = true;
    },
    update(dt) {
      if (life <= 0) { mat.opacity = 0; return; }
      life -= dt * 0.32;
      mat.opacity = Math.max(life, 0);
      for (let i = 0; i < N; i++) {
        vel[i * 3 + 1] -= 5.5 * dt;
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      }
      geo.attributes.position.needsUpdate = true;
    },
    get active() { return life > 0; },
  };
}
