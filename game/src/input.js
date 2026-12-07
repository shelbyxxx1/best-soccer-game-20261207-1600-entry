import { VIEW } from './config.js';

export function createInput(canvas, actions) {
  const keys = new Set();
  const pointer = { x: 1149, y: 454, moved: false };
  let pointerStart = null;
  let spaceStart = null;
  const clock = () => performance.now() / 1000;
  const wake = () => { actions.unlock(); actions.wake(); };
  const point = event => {
    const bounds = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - bounds.left) / bounds.width * VIEW.width;
    pointer.y = (event.clientY - bounds.top) / bounds.height * VIEW.height;
    pointer.moved = true;
  };
  window.addEventListener('keydown', event => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Escape') { actions.pause(); return; }
    if (event.code === 'KeyR') { actions.replay(); return; }
    if (event.code === 'Space') { wake(); spaceStart = clock(); }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(event.code)) wake();
  });
  window.addEventListener('keyup', event => {
    keys.delete(event.code);
    if (event.code === 'Space' && spaceStart !== null) { actions.shoot(clock() - spaceStart, pointer.moved ? pointer : null); spaceStart = null; }
  });
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    point(event); wake(); pointerStart = clock(); canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', event => {
    if (pointerStart === null) return;
    point(event);
    const held = clock() - pointerStart;
    if (held < 0.2) actions.pass(pointer);
    else actions.shoot(held, pointer);
    pointerStart = null;
  });
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  const release = () => { keys.clear(); pointerStart = null; spaceStart = null; };
  window.addEventListener('blur', () => { release(); actions.blur(); });
  canvas.addEventListener('pointercancel', release);
  return {
    pointer,
    movement() {
      const horizontal = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
      const vertical = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'));
      const length = Math.hypot(horizontal, vertical);
      return { x: length ? horizontal / length : 0, y: length ? vertical / length : 0, length };
    },
    sprinting: () => keys.has('ShiftLeft') || keys.has('ShiftRight'),
    charging: () => spaceStart !== null ? clock() - spaceStart : pointerStart !== null && clock() - pointerStart > 0.2 ? clock() - pointerStart : 0,
    release,
  };
}
