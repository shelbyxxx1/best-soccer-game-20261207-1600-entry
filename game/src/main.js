import { VIEW, MATCH_SECONDS, PITCH, clamp, seededRandom } from './config.js';
import { resetFormation, goalAt } from './world.js';
import { createBall, updateBall, passBall, shootBall } from './ball.js';
import { createPlayers, updatePlayers, passTarget, selectActive } from './players.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { createUI } from './ui.js';

const canvas = document.getElementById('pitch');
const audio = createAudio();
const renderer = createRenderer(canvas);
const sceneName = new URLSearchParams(window.location.search).get('scene');
const validScenes = ['kickoff', 'play', 'goal', 'fulltime'];

function freshMatch() {
  const match = { players: createPlayers(), ball: createBall(), activeId: 3, score: [0, 0], time: MATCH_SECONDS, phase: 'kickoff', phaseTime: 0, elapsed: 0, visualTime: 0, crowd: 0.38, flow: 0, charge: 0, scoringTeam: 0, scorer: '', paused: false, preview: false, events: [], random: seededRandom(7307), kickoffTeam: 0, passOrigin: null, passTeam: null, lastShotFlow: 0 };
  resetFormation(match);
  return match;
}

function arrangeScene(match, scene) {
  match.preview = true;
  match.phase = scene;
  match.visualTime = 2.25;
  if (scene === 'play') {
    match.score = [1, 0]; match.time = 107; match.flow = 2; match.crowd = 0.68; match.activeId = 2;
    const positions = [[187, 455], [487, 548], [844, 361], [661, 535], [975, 498], [1096, 447], [947, 338], [881, 535], [687, 366], [577, 471]];
    match.players.forEach((player, index) => { [player.x, player.y] = positions[index]; player.vx = player.team === 0 ? 45 : -25; player.vy = -10; player.stride = index * 1.2; });
    match.players[2].stamina = 0.66;
    Object.assign(match.ball, { x: 778, y: 427, z: 11, vx: 388, vy: -350, vz: 6, ownerId: null, kind: 'pass', targetId: 2, lastPlayer: 3, cooldown: 0.12, spin: 0.8, trail: Array.from({ length: 15 }, (_, index) => ({ x: 775 - index * 6, y: 430 + index * 5.3, z: 11 - index * 0.35 })) });
    match.passOrigin = 3; match.passTeam = 0;
  }
  if (scene === 'goal') {
    match.score = [2, 1]; match.time = 42; match.crowd = 1; match.scorer = 'RAKA 7'; match.activeId = 3; match.flow = 3;
    const positions = [[192, 455], [568, 532], [895, 345], [977, 483], [1028, 545], [1096, 407], [927, 574], [841, 520], [716, 416], [546, 363]];
    match.players.forEach((player, index) => { [player.x, player.y] = positions[index]; });
    match.players[3].stamina = 0.48;
    Object.assign(match.ball, { x: 1154, y: 474, ownerId: null, kind: 'shot', trail: [] });
  }
  if (scene === 'fulltime') {
    match.score = [3, 2]; match.time = 0; match.crowd = 0.94; match.activeId = 3;
    match.players[3].stamina = 0.29;
    match.players[3].x = 952; match.players[3].y = 542;
    match.players[2].x = 992; match.players[2].y = 370;
    match.players[4].x = 333; match.players[4].y = 555;
    Object.assign(match.ball, { x: PITCH.centerX, y: PITCH.centerY, ownerId: null });
  }
}

let state = freshMatch();
if (validScenes.includes(sceneName)) arrangeScene(state, sceneName);

function wake() {
  if (state.phase === 'fulltime') return;
  if (state.preview) { state.preview = false; if (state.phase === 'kickoff') state.phase = 'play'; audio.whistle(); }
  if (state.phase === 'kickoff') { state.phase = 'play'; audio.whistle(); }
}

function replay() {
  audio.unlock(); input.release(); state = freshMatch(); audio.whistle();
  if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
}

function pause() {
  if (state.phase === 'fulltime') return;
  if (state.preview) { audio.unlock(); wake(); return; }
  state.paused = !state.paused; input.release();
}

function canKick() {
  return !state.paused && state.phase === 'play' && state.ball.ownerId === state.activeId;
}

const input = createInput(canvas, {
  unlock: audio.unlock, wake, pause,
  replay: () => { if (state.phase === 'fulltime') replay(); },
  blur: () => { if (!state.preview && state.phase === 'play') state.paused = true; },
  pass: aim => {
    if (!canKick()) return;
    const player = state.players[state.activeId];
    const target = passTarget(state, player, aim);
    if (target) passBall(state, player, target);
    else shootBall(state, player, aim, 0.18);
    state.charge = 0;
  },
  shoot: (held, aim) => {
    if (!canKick()) return;
    const player = state.players[state.activeId];
    shootBall(state, player, aim || goalAt(0), clamp(held / 1.05, 0.16, 1));
    state.charge = 0;
  },
});

const ui = createUI({ replay, live: () => { audio.unlock(); if (state.phase === 'fulltime') replay(); else pause(); }, sound: () => audio.toggle() });

function scoreGoal(team) {
  if (state.phase !== 'play') return;
  state.score[team]++;
  state.phase = 'goal'; state.phaseTime = 0; state.scoringTeam = team; state.crowd = 1; state.charge = 0;
  const scorer = state.players[state.ball.lastPlayer];
  state.scorer = scorer && scorer.team === team ? `${scorer.name} ${scorer.number}` : 'OWN GOAL';
  state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0; state.ball.z = 0;
  state.ball.x = team === 0 ? PITCH.x + PITCH.width + 19 : PITCH.x - 19;
  state.ball.ownerId = null;
  audio.cheer(); audio.whistle();
}

function step(delta) {
  if (state.paused || state.preview || state.phase === 'fulltime') return;
  state.elapsed += delta; state.visualTime += delta; state.phaseTime += delta;
  if (state.phase === 'kickoff') {
    if (state.phaseTime > 2.4) { state.phase = 'play'; state.phaseTime = 0; audio.whistle(); }
    return;
  }
  if (state.phase === 'goal') {
    if (state.phaseTime > 3.4) {
      resetFormation(state, state.scoringTeam === 0 ? 1 : 0);
      state.phase = state.time <= 0 ? 'fulltime' : 'kickoff'; state.phaseTime = 0;
      if (state.phase === 'fulltime') audio.whistle(true);
    }
    return;
  }
  state.charge = canKick() ? clamp(input.charging() / 1.05, 0, 1) : 0;
  updatePlayers(state, input, delta);
  updateBall(state, delta);
  selectActive(state);
  for (const event of state.events) {
    if (event.type === 'goal') scoreGoal(event.team);
    if (event.type === 'kick') audio.kick(event.power);
    if (event.type === 'tackle') audio.kick(0.2);
  }
  state.events.length = 0;
  state.time = Math.max(0, state.time - delta);
  state.crowd = Math.max(0.3, state.crowd - delta * 0.012);
  if (state.time === 0 && state.phase === 'play') { state.phase = 'fulltime'; state.charge = 0; audio.whistle(true); input.release(); }
}

function resize() {
  document.documentElement.style.setProperty('--scale', Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height));
}
window.addEventListener('resize', resize); resize();

let previous = performance.now();
let accumulator = 0;
function frame(now) {
  accumulator += Math.min((now - previous) / 1000, 0.12); previous = now;
  while (accumulator >= 1 / 120) { step(1 / 120); accumulator -= 1 / 120; }
  renderer.draw(state, input); ui.update(state, audio);
  requestAnimationFrame(frame);
}
renderer.draw(state, input); ui.update(state, audio); requestAnimationFrame(frame);
