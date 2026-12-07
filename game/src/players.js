import { PITCH, PHYSICS, TEAMS, clamp, distance } from './config.js';
import { formation, insidePitch, goalAt } from './world.js';
import { claimBall, passBall, shootBall } from './ball.js';

export function createPlayers() {
  return formation.map((home, id) => ({ ...home, id, team: id < 5 ? 0 : 1, homeX: home.x, homeY: home.y, vx: 0, vy: 0, stamina: 1, stride: id * 0.7, facingX: id < 5 ? 1 : -1, facingY: 0, holdTime: 0, kickTime: 0, tackleCooldown: 0, skin: ['#bd815f', '#ddaa7e', '#bf8767', '#d59b74', '#ac715b'][id % 5] }));
}

export function selectActive(state) {
  if (state.ball.ownerId !== null && state.players[state.ball.ownerId].team === 0) {
    state.activeId = state.ball.ownerId;
    return;
  }
  let best = Infinity;
  for (const player of state.players.filter(candidate => candidate.team === 0)) {
    const cost = distance(player, state.ball) + (player.role === 'keeper' ? 60 : 0) - (player.id === state.activeId ? 15 : 0);
    if (cost < best) { best = cost; state.activeId = player.id; }
  }
}

export function passTarget(state, player, aim) {
  const length = distance(player, aim) || 1;
  const directionX = (aim.x - player.x) / length;
  const directionY = (aim.y - player.y) / length;
  let target = null;
  let best = Infinity;
  for (const teammate of state.players) {
    if (teammate.team !== player.team || teammate.id === player.id) continue;
    const range = distance(player, teammate) || 1;
    const alignment = ((teammate.x - player.x) * directionX + (teammate.y - player.y) * directionY) / range;
    if (alignment < 0.25) continue;
    const cost = range * (0.6 + 2.5 * (1 - alignment)) + distance(teammate, aim) * 0.65;
    if (cost < best) { best = cost; target = teammate; }
  }
  return target;
}

function runTo(player, target, speed, delta) {
  const range = distance(player, target);
  const pace = Math.min(speed, range * 3.2);
  player.vx = range > 2 ? (target.x - player.x) / range * pace : 0;
  player.vy = range > 2 ? (target.y - player.y) / range * pace : 0;
  player.x += player.vx * delta;
  player.y += player.vy * delta;
  if (pace > 15 && range > 2) { player.facingX = player.vx / pace; player.facingY = player.vy / pace; }
}

function keeperTarget(state, player) {
  const ball = state.ball;
  const incoming = player.team === 0 ? ball.vx < -60 : ball.vx > 60;
  const flightTime = incoming ? clamp((player.homeX - ball.x) / (ball.vx || 1), 0, 1.8) : 0;
  const targetY = incoming ? ball.y + ball.vy * flightTime : PITCH.centerY + (ball.y - PITCH.centerY) * 0.38;
  return { x: player.homeX + TEAMS[player.team].direction * (ball.ownerId === player.id ? 25 : 0), y: clamp(targetY, PITCH.centerY - 65, PITCH.centerY + 65) };
}

function supportTarget(state, player, possessionTeam) {
  const attacking = possessionTeam === player.team;
  const direction = TEAMS[player.team].direction;
  const progress = (state.ball.x - PITCH.centerX) * direction;
  let targetX = player.homeX + direction * (attacking ? 95 + progress * 0.35 : -25 + progress * 0.22);
  let targetY = player.homeY + (state.ball.y - PITCH.centerY) * 0.18;
  if (attacking && player.role === 'forward') { targetX = state.ball.x + direction * 190; targetY = PITCH.centerY + 87; }
  if (attacking && player.role === 'wing') { targetX = state.ball.x + direction * 75; targetY = PITCH.y + 63; }
  if (attacking && player.role === 'back') { targetX = state.ball.x - direction * 180; targetY = PITCH.y + PITCH.height - 70; }
  if (attacking && player.role === 'mid') { targetX = state.ball.x + direction * 20; targetY = PITCH.centerY + (state.ball.y > PITCH.centerY ? -90 : 90); }
  for (const other of state.players) {
    const range = Math.hypot(targetX - other.x, targetY - other.y);
    if (other.id !== player.id && range < 75 && range > 0) {
      targetX += (targetX - other.x) / range * 24;
      targetY += (targetY - other.y) / range * 24;
    }
  }
  return { x: clamp(targetX, PITCH.x + 90, PITCH.x + PITCH.width - 90), y: clamp(targetY, PITCH.y + 45, PITCH.y + PITCH.height - 45) };
}

function opponentAttack(state, player, delta) {
  const goal = goalAt(player.team);
  const pressure = state.players.filter(other => other.team !== player.team).reduce((nearest, other) => Math.min(nearest, distance(player, other)), Infinity);
  player.holdTime += delta;
  if (player.role === 'keeper' && player.holdTime > 0.65) {
    const outlet = state.players.filter(other => other.team === player.team && other.role !== 'keeper').sort((first, second) => distance(player, first) - distance(player, second))[0];
    passBall(state, player, outlet);
    return;
  }
  if (distance(player, goal) < 335 && player.holdTime > 0.34) {
    shootBall(state, player, { x: goal.x, y: goal.y + (state.random() - 0.5) * 78 }, 0.35 + state.random() * 0.3);
    return;
  }
  if ((pressure < 66 && player.holdTime > 0.26) || player.holdTime > 2.8) {
    const teammates = state.players.filter(other => other.team === player.team && other.id !== player.id && other.role !== 'keeper');
    teammates.sort((first, second) => (first.x - second.x) * TEAMS[player.team].direction * -1 + (distance(first, player) - distance(second, player)) * 0.2);
    if (teammates[0]) { passBall(state, player, teammates[0]); return; }
  }
  runTo(player, { x: goal.x, y: goal.y + Math.sin(state.elapsed * 0.8 + player.id) * 65 }, PHYSICS.walk * 0.72, delta);
}

export function updatePlayers(state, input, delta) {
  selectActive(state);
  const owner = state.ball.ownerId === null ? null : state.players[state.ball.ownerId];
  const possessionTeam = owner ? owner.team : state.ball.lastTeam;
  const pressers = [0, 1].map(team => state.players.filter(player => player.team === team && player.role !== 'keeper' && player.id !== state.activeId).sort((first, second) => distance(first, state.ball) - distance(second, state.ball)).slice(0, 2).map(player => player.id));
  for (const player of state.players) {
    player.kickTime = Math.max(0, player.kickTime - delta);
    player.tackleCooldown = Math.max(0, player.tackleCooldown - delta);
    const controlled = player.id === state.activeId;
    if (controlled) {
      const movement = input.movement();
      const sprinting = movement.length > 0 && input.sprinting() && player.stamina > 0.07;
      const speed = (sprinting ? PHYSICS.sprint : PHYSICS.walk) * (state.charge > 0 ? 0.47 : 1);
      player.vx = movement.x * speed;
      player.vy = movement.y * speed;
      player.x += player.vx * delta;
      player.y += player.vy * delta;
      if (movement.length > 0) { player.facingX = movement.x; player.facingY = movement.y; }
      player.stamina = clamp(player.stamina + (sprinting ? -0.25 : 0.115) * delta, 0, 1);
    } else if (player.role === 'keeper') {
      if (owner?.id === player.id) opponentAttack(state, player, delta);
      else runTo(player, keeperTarget(state, player), PHYSICS.walk * 0.91, delta);
    } else if (owner?.id === player.id) {
      opponentAttack(state, player, delta);
    } else {
      const chasing = possessionTeam !== player.team && pressers[player.team].includes(player.id);
      const target = chasing ? { x: state.ball.x + state.ball.vx * 0.1, y: state.ball.y + state.ball.vy * 0.1 } : supportTarget(state, player, possessionTeam);
      runTo(player, target, PHYSICS.walk * (chasing ? 0.9 : 0.65), delta);
    }
    if (!controlled) player.stamina = clamp(player.stamina + 0.07 * delta, 0, 1);
    player.stride += Math.hypot(player.vx, player.vy) * delta * 0.075;
    insidePitch(player);
    if (owner && player.team !== owner.team && distance(player, owner) < 29 && player.tackleCooldown === 0 && state.ball.cooldown === 0) {
      player.tackleCooldown = 0.9;
      owner.tackleCooldown = 0.55;
      claimBall(state, player);
      state.ball.cooldown = 0.4;
      state.events.push({ type: 'tackle' });
      break;
    }
  }
  for (let firstIndex = 0; firstIndex < state.players.length; firstIndex++) {
    for (let secondIndex = firstIndex + 1; secondIndex < state.players.length; secondIndex++) {
      const first = state.players[firstIndex];
      const second = state.players[secondIndex];
      const range = distance(first, second);
      if (range < 25 && range > 0.1) {
        const pushX = (first.x - second.x) / range * (25 - range) * 0.35;
        const pushY = (first.y - second.y) / range * (25 - range) * 0.35;
        first.x += pushX; first.y += pushY; second.x -= pushX; second.y -= pushY;
        insidePitch(first); insidePitch(second);
      }
    }
  }
}
