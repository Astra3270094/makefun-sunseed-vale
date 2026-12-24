// The keeper's instruments: a round minimap, a compass strip, the quest
// panel, discovery toasts, dialogue, and the full parchment map with the
// vale journal. The map is painted from the same ground colours as the
// 3D terrain, so it always matches the world.
import { LANDMARKS, LANTERNS, WORLD, RIVER } from './config.js';
import { heightAt, groundColor, ROAD_LINES } from './terrain.js';

const $ = (id) => document.getElementById(id);

// Paint the whole vale once into an offscreen canvas, 1 px per metre.
function paintBaseMap() {
  const c = document.createElement('canvas');
  c.width = c.height = 440;
  const ctx = c.getContext('2d');
  const col = { r: 0, g: 0, b: 0 };
  // groundColor returns a THREE.Color; read its channels without importing three.
  const tmp = groundColor(0, 0);
  for (let pz = 0; pz < 440; pz += 2) {
    for (let px = 0; px < 440; px += 2) {
      const x = px - 220, z = pz - 220;
      if (heightAt(x, z) < WORLD.waterY) {
        ctx.fillStyle = '#4d97b5';
      } else {
        groundColor(x, z, tmp);
        col.r = tmp.r; col.g = tmp.g; col.b = tmp.b;
        ctx.fillStyle = `rgb(${col.r * 255 | 0},${col.g * 255 | 0},${col.b * 255 | 0})`;
      }
      ctx.fillRect(px, pz, 2, 2);
    }
  }
  return c;
}

export function createHud() {
  const base = paintBaseMap();
  const minimap = $('minimap'), mctx = minimap.getContext('2d');
  const bigmap = $('bigmap'), bctx = bigmap.getContext('2d');
  const compass = $('compass'), cctx = compass.getContext('2d');
  let toastTimer = 0;

  function drawWorld(ctx, size, centreX, centreZ, span, state, labels) {
    const scale = size / span;
    const toX = (x) => size / 2 + (x - centreX) * scale;
    const toY = (z) => size / 2 + (z - centreZ) * scale;
    ctx.save();
    ctx.fillStyle = '#4d97b5';
    ctx.fillRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(base,
      centreX - span / 2 + 220, centreZ - span / 2 + 220, span, span,
      0, 0, size, size);
    // River and roads over the painted ground.
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(77,151,181,0.9)';
    ctx.lineWidth = Math.max(1.6, 3 * scale);
    ctx.beginPath();
    RIVER.forEach(([x, z], i) => i ? ctx.lineTo(toX(x), toY(z)) : ctx.moveTo(toX(x), toY(z)));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(146,104,52,0.85)';
    ctx.lineWidth = Math.max(1.4, 3.4 * scale);
    for (const line of ROAD_LINES) {
      ctx.beginPath();
      line.forEach(([x, z], i) => i ? ctx.lineTo(toX(x), toY(z)) : ctx.moveTo(toX(x), toY(z)));
      ctx.stroke();
    }
    // The golden route to the next lantern.
    if (state.route && state.route.length > 1) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = Math.max(2.2, 3.6 * scale);
      ctx.setLineDash([7, 6]);
      ctx.shadowColor = 'rgba(255,170,60,0.9)'; ctx.shadowBlur = 5;
      ctx.beginPath();
      state.route.forEach(([x, z], i) => i ? ctx.lineTo(toX(x), toY(z)) : ctx.moveTo(toX(x), toY(z)));
      ctx.stroke();
      ctx.setLineDash([]); ctx.shadowBlur = 0;
    }
    // Lanterns: gold when lit, pale when waiting; the next one pulses.
    for (const l of LANTERNS) {
      const x = toX(l.x), y = toY(l.z);
      if (x < -20 || y < -20 || x > size + 20 || y > size + 20) continue;
      const lit = state.litIds.has(l.id);
      const isNext = state.nextId === l.id;
      if (isNext) {
        ctx.fillStyle = 'rgba(255,209,102,0.4)';
        ctx.beginPath(); ctx.arc(x, y, 11 + Math.sin(state.t * 4) * 3, 0, 7); ctx.fill();
      }
      ctx.fillStyle = lit ? '#ffb84d' : '#e8eef2';
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x, y, labels ? 6 : 4.6, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7a3b12';
      ctx.font = `${labels ? 11 : 9}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('✦', x, y + 0.5);
    }
    // Landmark icons and, on the big map, their names.
    for (const lm of LANDMARKS) {
      const x = toX(lm.x), y = toY(lm.z);
      if (x < -30 || y < -30 || x > size + 30 || y > size + 30) continue;
      ctx.font = `${labels ? 17 : 13}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(255,248,230,0.95)'; ctx.shadowBlur = 4;
      ctx.fillStyle = '#4a3826';
      ctx.fillText(lm.icon, x, y - (labels ? 13 : 9));
      ctx.shadowBlur = 0;
      if (labels) {
        const off = { shrine: [34, 4], bridge: [-30, 14], harbor: [-6, 16],
          lighthouse: [16, 15], castle: [0, 13], farm: [4, 14], grove: [10, 13],
          pinewatch: [-2, 17], lake: [0, 12] }[lm.id] || [0, 12];
        ctx.font = 'bold 13.5px Georgia, serif';
        ctx.shadowColor = 'rgba(255,248,230,0.95)'; ctx.shadowBlur = 5;
        ctx.fillText(lm.name, x + off[0], y + off[1]);
        ctx.shadowBlur = 0;
      }
    }
    // The keeper herself, an arrow in her heading.
    const px = toX(state.x), py = toY(state.z);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.atan2(Math.sin(state.heading), -Math.cos(state.heading)));
    ctx.fillStyle = '#fff3d6';
    ctx.strokeStyle = '#b5502f'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.lineTo(6.5, 7); ctx.lineTo(0, 3.4); ctx.lineTo(-6.5, 7);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function drawCompass(state) {
    const w = compass.width, h = compass.height;
    cctx.clearRect(0, 0, w, h);
    // Camera yaw: 0 looks north (-z). Bearing of a world direction:
    const view = Math.atan2(Math.sin(state.camYaw), Math.cos(state.camYaw));
    const dirs = [[0, 'N'], [Math.PI / 2, 'E'], [Math.PI, 'S'], [-Math.PI / 2, 'W'],
      [Math.PI / 4, 'NE'], [3 * Math.PI / 4, 'SE'], [-3 * Math.PI / 4, 'SW'], [-Math.PI / 4, 'NW']];
    cctx.textAlign = 'center'; cctx.textBaseline = 'middle';
    for (const [bearing, label] of dirs) {
      let rel = bearing - view;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      if (Math.abs(rel) > 1.25) continue;
      const x = w / 2 + rel * (w / 2.6);
      cctx.fillStyle = label.length === 1 ? '#ffe3a3' : '#cfd8c9';
      cctx.font = label.length === 1 ? 'bold 16px Georgia, serif' : '11px sans-serif';
      cctx.fillText(label, x, h / 2);
    }
    if (state.nextPos) {
      const bearing = Math.atan2(state.nextPos[0] - state.x, -(state.nextPos[1] - state.z));
      let rel = bearing - view;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      const x = w / 2 + Math.max(-1.25, Math.min(1.25, rel)) * (w / 2.6);
      cctx.fillStyle = '#ffd166';
      cctx.font = '15px sans-serif';
      cctx.fillText('◆', x, h / 2 + 1);
    }
    cctx.fillStyle = '#ffd166';
    cctx.beginPath();
    cctx.moveTo(w / 2 - 5, 1); cctx.lineTo(w / 2 + 5, 1); cctx.lineTo(w / 2, 8);
    cctx.closePath(); cctx.fill();
  }

  return {
    update(state) {
      mctx.clearRect(0, 0, minimap.width, minimap.height);
      mctx.save();
      mctx.beginPath();
      mctx.arc(98, 98, 97, 0, 7); mctx.clip();
      drawWorld(mctx, 196, state.x, state.z, 205, state, false);
      mctx.restore();
      // North marker on the rim.
      mctx.fillStyle = '#ffe3a3';
      mctx.font = 'bold 14px Georgia, serif';
      mctx.textAlign = 'center';
      mctx.shadowColor = 'rgba(0,0,0,0.8)'; mctx.shadowBlur = 4;
      mctx.fillText('N', 98, 17);
      mctx.shadowBlur = 0;
      drawCompass(state);
      if (state.mapOpen) {
        drawWorld(bctx, 640, 0, 0, 452, state, true);
        bctx.strokeStyle = 'rgba(122,82,48,0.9)'; bctx.lineWidth = 5;
        bctx.strokeRect(3, 3, 634, 634);
        bctx.fillStyle = '#4a3826';
        bctx.font = 'bold 24px Georgia, serif'; bctx.textAlign = 'left';
        bctx.shadowColor = 'rgba(255,248,230,0.95)'; bctx.shadowBlur = 6;
        bctx.fillText('Sunseed Vale', 18, 36);
        bctx.font = '14px Georgia, serif';
        bctx.fillText('— the golden road leads to the next lantern —', 18, 58);
        bctx.shadowBlur = 0;
      }
    },
    setQuest(litCount, nextName, routeMetres) {
      $('quest-pips').textContent =
        '●'.repeat(litCount) + '○'.repeat(8 - litCount);
      $('lantern-count').textContent = `${litCount}/8`;
      $('lantern-fill').style.width = `${Math.max(litCount / 8 * 100, 4)}%`;
      $('quest-next').innerHTML = nextName
        ? `Next lantern: <b>${nextName}</b>`
        : '<b>All eight lanterns are lit!</b> The festival can begin.';
      $('quest-route').textContent = nextName
        ? `Golden route: ${Math.round(routeMetres)} m by road · follow the ◆`
        : 'Return to Emberlight Village and celebrate.';
    },
    setStatus(stamina01, shards, clockLabel) {
      $('stamina-fill').style.width = `${stamina01 * 100}%`;
      $('shards').textContent = `◆ ${shards} sun shard${shards === 1 ? '' : 's'}`;
      $('clock').textContent = clockLabel;
    },
    setPrompt(html) {
      const el = $('prompt');
      if (html) { el.innerHTML = html; el.style.display = 'block'; }
      else el.style.display = 'none';
    },
    toast(big, small = '', holdMs = 3400) {
      const el = $('toast');
      el.querySelector('.big').textContent = big;
      el.querySelector('.small').textContent = small;
      el.style.opacity = '1';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { el.style.opacity = '0'; }, holdMs);
    },
    showDialogue(name, text) {
      $('dialogue-name').textContent = name;
      $('dialogue-text').textContent = text;
      $('dialogue').style.display = 'block';
    },
    hideDialogue() { $('dialogue').style.display = 'none'; },
    setMapOpen(open, journal) {
      $('map-overlay').style.display = open ? 'flex' : 'none';
      if (open && journal) {
        $('journal-list').innerHTML = journal.items.map((it) =>
          `<li class="${it.done ? 'done' : 'todo'}">${it.done ? '✦' : '○'} ${it.name}</li>`).join('');
        $('journal-foot').innerHTML = journal.foot;
      }
    },
  };
}
