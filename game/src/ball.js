import { PITCH, GOAL, PHYSICS, clamp, distance } from './config.js';

export function createBall() {
  return { x: 640, y: 454, z: 0, vx: 0, vy: 0, vz: 0, ownerId: 3, lastTeam: 0, lastPlayer: 3, targetId: null, cooldown: 0, kind: 'dribble', trail: [], spin: 0 };
}

export function launchBall(state, player, target, speed, lift, kind, targetId = null) {
  const length = Math.hypot(target.x - player.x, target.y - player.y) || 1;
  const directionX = (target.x - player.x) / length;
  const directionY = (target.y - player.y) / length;
  Object.assign(state.ball, {
    x: player.x + directionX * 20, y: player.y + directionY * 20, z: 3,
    vx: directionX * speed, vy: directionY * speed, vz: lift, ownerId: null,
    lastTeam: player.team, lastPlayer: player.id, targetId, cooldown: 0.18, kind, trail: [],
  });
  player.facingX = directionX;
  player.facingY = directionY;
  player.kickTime = 0.25;
  player.holdTime = 0;
  state.crowd = clamp(state.crowd + (kind === 'shot' ? 0.07 : 0.02), 0, 1);
  state.events.push({ type: 'kick', power: kind === 'shot' ? 1 : 0.5 });
}

export function passBall(state, player, target) {
  const travel = distance(player, target);
  launchBall(state, player, { x: target.x + target.vx * 0.22, y: target.y + target.vy * 0.22 }, 445 + travel * 0.21, 43, 'pass', target.id);
  state.passOrigin = player.id;
  state.passTeam = player.team;
}

export function shootBall(state, player, aim, power) {
  const flow = player.team === 0 ? state.flow : 0;
  const error = (state.random() - 0.5) * 0.2 * (1 - flow * 0.06);
  const angle = Math.atan2(aim.y - player.y, aim.x - player.x) + error;
  launchBall(state, player, { x: player.x + Math.cos(angle) * 600, y: player.y + Math.sin(angle) * 600 }, 490 + power * 425, 105 + power * 230, 'shot');
  state.lastShotFlow = flow;
  state.flow = 0;
}

export function claimBall(state, player) {
  const ball = state.ball;
  if (ball.kind === 'pass' && player.id !== state.passOrigin && player.team === state.passTeam) {
    if (player.team === 0) state.flow = Math.min(3, state.flow + 1);
    state.crowd = clamp(state.crowd + 0.035, 0, 1);
  } else if (player.team !== ball.lastTeam) {
    state.flow = 0;
  }
  Object.assign(ball, { ownerId: player.id, lastTeam: player.team, lastPlayer: player.id, targetId: null, kind: 'dribble', z: 0, vx: 0, vy: 0, vz: 0, trail: [] });
  player.holdTime = 0;
}

export function updateBall(state, delta) {
  const ball = state.ball;
  ball.cooldown = Math.max(0, ball.cooldown - delta);
  if (ball.ownerId !== null) {
    const owner = state.players[ball.ownerId];
    ball.x = owner.x + owner.facingX * 17;
    ball.y = owner.y + owner.facingY * 12 + 3;
    ball.z = 1 + Math.abs(Math.sin(owner.stride * 1.1)) * Math.min(2, Math.hypot(owner.vx, owner.vy) / 70);
    ball.spin += delta * Math.hypot(owner.vx, owner.vy) / 25;
    return;
  }
  ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 15) ball.trail.pop();
  ball.x += ball.vx * delta;
  ball.y += ball.vy * delta;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * delta;
    ball.vz -= PHYSICS.gravity * delta;
  }
  ball.spin += delta * Math.hypot(ball.vx, ball.vy) / 35;
  if (ball.z < 0) {
    ball.z = 0;
    const impactSpeed = Math.abs(ball.vz);
    ball.vz = impactSpeed > 65 ? impactSpeed * 0.36 : 0;
    if (impactSpeed > 65) { ball.vx *= 0.93; ball.vy *= 0.93; }
  }
  const friction = Math.exp(-(ball.z > 1 ? 0.16 : PHYSICS.drag) * delta);
  ball.vx *= friction;
  ball.vy *= friction;
  const inMouth = Math.abs(ball.y - PITCH.centerY) < GOAL.halfWidth - 5;
  if (ball.x < PITCH.x || ball.x > PITCH.x + PITCH.width) {
    if (inMouth && ball.z < GOAL.height) {
      state.events.push({ type: 'goal', team: ball.x > PITCH.centerX ? 0 : 1 });
      return;
    }
    ball.x = clamp(ball.x, PITCH.x + 3, PITCH.x + PITCH.width - 3);
    ball.vx *= -PHYSICS.bounce;
    ball.vz = Math.max(0, ball.vz);
  }
  if (ball.y < PITCH.y + 5 || ball.y > PITCH.y + PITCH.height - 5) {
    ball.y = clamp(ball.y, PITCH.y + 5, PITCH.y + PITCH.height - 5);
    ball.vy *= -PHYSICS.bounce;
  }
  if (ball.cooldown > 0) return;
  const candidates = [...state.players].sort((first, second) => distance(first, ball) - distance(second, ball));
  for (const player of candidates) {
    const keeper = player.role === 'keeper';
    if (distance(player, ball) < (keeper ? 27 : 18) && ball.z < (keeper ? 42 : 17)) {
      if (!keeper && ball.kind === 'shot' && Math.hypot(ball.vx, ball.vy) > 660) {
        ball.vx *= -0.36; ball.vy *= -0.5; ball.vz = 95; ball.cooldown = 0.25;
        ball.lastTeam = player.team;
        state.flow = 0;
      } else {
        const savedShot = keeper && ball.kind === 'shot' && ball.lastTeam !== player.team;
        claimBall(state, player);
        if (savedShot) state.events.push({ type: 'save' });
      }
      break;
    }
  }
}
