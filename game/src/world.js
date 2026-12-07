import { PITCH, GOAL, clamp } from './config.js';

export const formation = [
  { name: 'ADI', number: 1, role: 'keeper', x: 187, y: 454 },
  { name: 'BAYU', number: 4, role: 'back', x: 357, y: 348 },
  { name: 'SARI', number: 11, role: 'wing', x: 369, y: 560 },
  { name: 'RAKA', number: 7, role: 'mid', x: 620, y: 454 },
  { name: 'DIMAS', number: 9, role: 'forward', x: 501, y: 539 },
  { name: 'KIRANA', number: 1, role: 'keeper', x: 1093, y: 454 },
  { name: 'NURI', number: 3, role: 'back', x: 924, y: 348 },
  { name: 'JATI', number: 6, role: 'wing', x: 914, y: 560 },
  { name: 'WIRA', number: 10, role: 'mid', x: 731, y: 400 },
  { name: 'BIMA', number: 8, role: 'forward', x: 749, y: 522 },
];

export function resetFormation(state, team = 0) {
  for (const player of state.players) {
    const home = formation[player.id];
    player.x = team === 1 && player.id === 3 ? 550 : home.x;
    player.y = home.y;
    if (team === 1 && player.id === 8) { player.x = 660; player.y = PITCH.centerY; }
    player.vx = 0;
    player.vy = 0;
    player.holdTime = 0;
    player.stamina = Math.min(1, player.stamina + 0.16);
  }
  Object.assign(state.ball, { x: PITCH.centerX, y: PITCH.centerY, z: 0, vx: 0, vy: 0, vz: 0, ownerId: team === 0 ? 3 : 8, lastTeam: team, kind: 'dribble', cooldown: 0, trail: [] });
  state.activeId = 3;
  state.flow = 0;
  state.charge = 0;
  state.kickoffTeam = team;
}

export function insidePitch(player) {
  player.x = clamp(player.x, PITCH.x + 15, PITCH.x + PITCH.width - 15);
  player.y = clamp(player.y, PITCH.y + 20, PITCH.y + PITCH.height - 17);
}

export function goalAt(team) {
  return { x: team === 0 ? PITCH.x + PITCH.width + GOAL.depth / 2 : PITCH.x - GOAL.depth / 2, y: PITCH.centerY };
}

export function drawPitch(context) {
  const { x, y, width, height, centerX, centerY } = PITCH;
  context.save();
  context.shadowColor = '#101e2b80';
  context.shadowBlur = 24;
  context.shadowOffsetY = 11;
  context.fillStyle = '#273e3e';
  context.fillRect(x - 17, y - 17, width + 34, height + 34);
  context.shadowBlur = 0;
  context.shadowOffsetY = 0;
  context.fillStyle = '#386d60';
  context.fillRect(x, y, width, height);
  for (let stripe = 0; stripe < 10; stripe++) {
    context.fillStyle = stripe % 2 ? '#397362' : '#356c5e';
    context.fillRect(x + stripe * width / 10, y, width / 10, height);
  }
  const light = context.createRadialGradient(centerX, centerY, 25, centerX, centerY, 600);
  light.addColorStop(0, '#83aa7922');
  light.addColorStop(1, '#142e382b');
  context.fillStyle = light;
  context.fillRect(x, y, width, height);
  context.globalAlpha = 0.06;
  context.strokeStyle = '#e4e8b7';
  context.lineWidth = 1;
  for (let stripe = 0; stripe < 100; stripe++) {
    context.beginPath();
    context.moveTo(x + stripe * 10, y);
    context.lineTo(x + stripe * 10, y + height);
    context.stroke();
  }
  context.globalAlpha = 1;
  context.strokeStyle = '#eee7bcbb';
  context.lineWidth = 2;
  context.strokeRect(x, y, width, height);
  context.beginPath();
  context.moveTo(centerX, y);
  context.lineTo(centerX, y + height);
  context.stroke();
  context.beginPath();
  context.arc(centerX, centerY, 61, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = '#e9e4bd';
  context.beginPath();
  context.arc(centerX, centerY, 3.2, 0, Math.PI * 2);
  context.fill();
  for (const side of [-1, 1]) {
    const edge = side < 0 ? x : x + width;
    const inward = -side;
    context.strokeRect(side < 0 ? edge : edge - 139, centerY - 116, 139, 232);
    context.strokeRect(side < 0 ? edge : edge - 53, centerY - 65, 53, 130);
    const spot = edge + inward * 105;
    context.beginPath();
    context.arc(spot, centerY, 2.6, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(spot, centerY, 61, side < 0 ? -0.97 : Math.PI - 0.97, side < 0 ? 0.97 : Math.PI + 0.97);
    context.stroke();
    for (const cornerY of [y, y + height]) {
      context.beginPath();
      context.arc(edge, cornerY, 13, side < 0 ? (cornerY === y ? 0 : -Math.PI / 2) : (cornerY === y ? Math.PI / 2 : Math.PI), side < 0 ? (cornerY === y ? Math.PI / 2 : 0) : (cornerY === y ? Math.PI : Math.PI * 1.5));
      context.stroke();
    }
  }
  context.restore();
}

export function drawGoals(context, state) {
  for (const side of [-1, 1]) {
    const edge = side < 0 ? PITCH.x : PITCH.x + PITCH.width;
    const outside = side < 0 ? edge - GOAL.depth : edge;
    const top = PITCH.centerY - GOAL.halfWidth;
    const ripple = state.phase === 'goal' && state.scoringTeam === (side > 0 ? 0 : 1) ? Math.sin(state.visualTime * 15) * 2 : 0;
    context.fillStyle = '#202d3e65';
    context.fillRect(outside, top + 4, GOAL.depth, GOAL.halfWidth * 2);
    context.strokeStyle = '#c6cfbf60';
    context.lineWidth = 1;
    for (let netX = 0; netX <= GOAL.depth; netX += 8) {
      context.beginPath(); context.moveTo(outside + netX, top); context.lineTo(outside + netX + ripple, top + GOAL.halfWidth * 2); context.stroke();
    }
    for (let netY = 0; netY <= GOAL.halfWidth * 2; netY += 9) {
      context.beginPath(); context.moveTo(outside, top + netY); context.lineTo(outside + GOAL.depth, top + netY + ripple); context.stroke();
    }
    context.strokeStyle = '#f5e7c7';
    context.lineWidth = 4;
    context.lineJoin = 'round';
    context.strokeRect(outside, top, GOAL.depth, GOAL.halfWidth * 2);
    context.strokeStyle = '#ffffffbd';
    context.lineWidth = 2;
    context.beginPath(); context.moveTo(edge, top - 1); context.lineTo(edge, top + GOAL.halfWidth * 2 + 1); context.stroke();
  }
}
