// Keyboard and mouse: WASD to walk, drag to orbit the camera around the
// keeper, wheel to zoom. Yaw 0 looks north; pitch is the camera's height
// angle above her.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const state = {
    keys, yaw: 0, pitch: 0.42, dist: 17, dragging: false, clicked: false,
    wasPressed(code) { return pressed.has(code); },
    endFrame() { pressed.clear(); state.clicked = false; },
  };
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
      e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  let lastX = 0, lastY = 0, moved = 0;
  canvas.addEventListener('pointerdown', (e) => {
    state.dragging = true; moved = 0;
    lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    lastX = e.clientX; lastY = e.clientY;
    state.yaw -= dx * 0.0052;
    state.pitch = Math.max(0.08, Math.min(1.25, state.pitch + dy * 0.0042));
  });
  canvas.addEventListener('pointerup', () => {
    state.dragging = false;
    if (moved < 6) state.clicked = true;
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    state.dist = Math.max(7, Math.min(44, state.dist + Math.sign(e.deltaY) * 2.4));
  }, { passive: false });
  return state;
}
