export const VIEW = Object.freeze({ width: 1280, height: 800 });
export const PITCH = Object.freeze({ x: 150, y: 250, width: 980, height: 408, centerX: 640, centerY: 454 });
export const GOAL = Object.freeze({ depth: 39, halfWidth: 66, height: 54 });
export const MATCH_SECONDS = 180;
export const PHYSICS = Object.freeze({ walk: 176, sprint: 266, gravity: 610, drag: 0.48, bounce: 0.66, playerRadius: 14, ballRadius: 7 });
export const TEAMS = Object.freeze([
  { name: 'Garuda Senja', short: 'GS', kit: '#f8914c', light: '#ffcc8a', shorts: '#394246', direction: 1 },
  { name: 'Macan Malam', short: 'MM', kit: '#695081', light: '#cfb5e9', shorts: '#312a48', direction: -1 },
]);
export const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
export const distance = (first, second) => Math.hypot(first.x - second.x, first.y - second.y);
export function seededRandom(seed = 7307) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
