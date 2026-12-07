import { VIEW, PITCH, TEAMS, clamp, seededRandom } from './config.js';
import { drawPitch, drawGoals } from './world.js';

function roundBox(context, x, y, width, height, radius, fill, stroke = null) {
  context.beginPath(); context.roundRect(x, y, width, height, radius);
  if (fill) { context.fillStyle = fill; context.fill(); }
  if (stroke) { context.strokeStyle = stroke; context.stroke(); }
}

function polygon(context, points, fill) {
  context.fillStyle = fill; context.beginPath();
  points.forEach((point, index) => index ? context.lineTo(...point) : context.moveTo(...point));
  context.closePath(); context.fill();
}

function drawHouse(context, random, x, base, width, height, colour, roof) {
  context.fillStyle = colour; context.fillRect(x, base - height, width, height);
  polygon(context, [[x - 9, base - height + 3], [x + width * 0.5, base - height - 24], [x + width + 9, base - height + 3]], roof);
  context.strokeStyle = '#f3bd8a20'; context.lineWidth = 1;
  for (let tile = 0; tile < width; tile += 11) { context.beginPath(); context.moveTo(x + tile, base - height + 1); context.lineTo(x + width * 0.5, base - height - 22); context.stroke(); }
  for (let windowX = x + 12; windowX < x + width - 15; windowX += 30) {
    const glow = random() > 0.36;
    context.fillStyle = glow ? '#edb06e' : '#403447'; context.fillRect(windowX, base - height + 17, 15, 19);
    context.fillStyle = '#654b4c'; context.fillRect(windowX + 6, base - height + 17, 2, 19);
    if (glow) { context.fillStyle = '#ffc9800c'; context.fillRect(windowX - 5, base - height + 11, 25, 31); }
  }
  context.fillStyle = '#3c3545'; context.fillRect(x + width * 0.63, base - 27, 18, 27);
}

function drawSpectator(context, x, y, index, energy = 0) {
  const colours = ['#eda064', '#a99fba', '#d0b98c', '#6a7e8d', '#b9655b', '#edc9a0'];
  const bounce = Math.sin(index * 2.7) * energy * 3;
  context.fillStyle = '#192b3360'; context.beginPath(); context.ellipse(x, y + 6, 6, 2, 0, 0, Math.PI * 2); context.fill();
  context.fillStyle = colours[index % colours.length];
  context.fillRect(x - 3.5, y - 5 + bounce, 7, 10);
  context.fillStyle = ['#c18a68', '#dba47e', '#aa765f'][index % 3];
  context.beginPath(); context.arc(x, y - 8 + bounce, 3.7, 0, Math.PI * 2); context.fill();
  context.fillStyle = '#302e3d'; context.fillRect(x - 3, y - 11 + bounce, 6, 2);
  context.strokeStyle = colours[index % colours.length]; context.lineWidth = 2.5;
  context.beginPath(); context.moveTo(x - 3, y - 3 + bounce); context.lineTo(x - 7, y - 1 - energy * 10 + bounce); context.moveTo(x + 3, y - 3 + bounce); context.lineTo(x + 7, y - 3 - energy * 9 + bounce); context.stroke();
}

function makeBackdrop() {
  const layer = document.createElement('canvas'); layer.width = VIEW.width; layer.height = VIEW.height;
  const context = layer.getContext('2d');
  const random = seededRandom(7072026);
  const sky = context.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, '#292637'); sky.addColorStop(0.17, '#6e4b61'); sky.addColorStop(0.31, '#cd876d'); sky.addColorStop(0.48, '#6d6466'); sky.addColorStop(0.78, '#364c4c'); sky.addColorStop(1, '#202e36');
  context.fillStyle = sky; context.fillRect(0, 0, 1280, 800);
  const sunset = context.createRadialGradient(1055, 152, 10, 1055, 152, 230); sunset.addColorStop(0, '#ffc48b38'); sunset.addColorStop(1, '#f6a17e00');
  context.fillStyle = sunset; context.fillRect(750, 80, 530, 260);
  context.fillStyle = '#f5ba86'; context.beginPath(); context.arc(1050, 160, 42, 0, Math.PI * 2); context.fill();
  context.fillStyle = '#ad746e';
  for (let band = 0; band < 5; band++) context.fillRect(1007, 173 + band * 6, 86, 2 + band);
  for (let building = 0; building < 22; building++) {
    const height = 25 + random() * 45;
    context.fillStyle = '#5a4b5f'; context.fillRect(building * 65 - 8, 199 - height, 44 + random() * 30, height);
  }
  drawHouse(context, random, 7, 220, 127, 53, '#91625e', '#493b4d');
  drawHouse(context, random, 145, 213, 113, 45, '#b17d6c', '#604454');
  drawHouse(context, random, 276, 219, 115, 66, '#7e6268', '#483b4d');
  drawHouse(context, random, 401, 217, 106, 46, '#b7826c', '#674453');
  drawHouse(context, random, 517, 218, 101, 57, '#8c6d6b', '#4e3e50');
  drawHouse(context, random, 640, 217, 143, 42, '#b27d66', '#6a4d58');
  drawHouse(context, random, 794, 216, 111, 62, '#88636a', '#4d3d52');
  drawHouse(context, random, 921, 220, 139, 39, '#bb846a', '#684c56');
  drawHouse(context, random, 1081, 220, 184, 57, '#87626b', '#493d51');
  context.fillStyle = '#2d3444'; context.fillRect(27, 184, 115, 20);
  context.fillStyle = '#f0c994'; context.font = 'bold 9px Trebuchet MS, sans-serif'; context.textAlign = 'center'; context.fillText('WARUNG BU RINI', 84, 198);
  for (let pennant = 0; pennant < 36; pennant++) {
    const flagX = 18 + pennant * 35;
    const flagY = 119 + Math.sin(pennant / 35 * Math.PI) * 40;
    context.strokeStyle = '#2e293d'; context.lineWidth = 1;
    context.beginPath(); context.moveTo(flagX - 18, flagY - 2); context.lineTo(flagX + 19, flagY + 2); context.stroke();
    polygon(context, [[flagX - 7, flagY], [flagX + 7, flagY + 1], [flagX, flagY + 15]], ['#f2b277', '#bd8d9f', '#ded2a4', '#658d87'][pennant % 4]);
  }
  context.strokeStyle = '#3a3348'; context.lineWidth = 2;
  context.beginPath(); context.moveTo(0, 142); context.quadraticCurveTo(640, 194, 1280, 142); context.stroke();
  context.fillStyle = '#554e53'; context.fillRect(0, 218, 1280, 493);
  polygon(context, [[78, 228], [1202, 228], [1213, 686], [67, 686]], '#aa7965');
  context.strokeStyle = '#edbc8c55'; context.lineWidth = 2; context.strokeRect(87, 235, 1106, 444);
  context.fillStyle = '#bd8a6c'; context.fillRect(89, 235, 1101, 9);
  context.fillStyle = '#443e49'; context.fillRect(0, 225, 1280, 4);
  for (let spectator = 0; spectator < 78; spectator++) {
    const position = 24 + spectator * 16;
    if (position > 80 && position < 1210) drawSpectator(context, position, 215 + random() * 3, spectator, 0.1);
  }
  for (let spectator = 0; spectator < 12; spectator++) {
    drawSpectator(context, 26 + spectator % 3 * 17, 340 + Math.floor(spectator / 3) * 53, spectator + 3);
    drawSpectator(context, 1223 + spectator % 3 * 17, 346 + Math.floor(spectator / 3) * 53, spectator + 6);
  }
  context.strokeStyle = '#393b426b'; context.lineWidth = 1;
  for (let fence = 0; fence < 62; fence++) {
    context.beginPath(); context.moveTo(fence * 22, 202); context.lineTo(fence * 22 + 18, 233); context.moveTo(fence * 22 + 18, 202); context.lineTo(fence * 22, 233); context.stroke();
  }
  for (let pole = 0; pole < 10; pole++) { context.fillStyle = '#393842'; context.fillRect(91 + pole * 122, 198, 3, 37); }
  context.fillStyle = '#433f48'; context.fillRect(0, 692, 1280, 108);
  const ground = context.createLinearGradient(0, 690, 0, 800); ground.addColorStop(0, '#394648'); ground.addColorStop(1, '#1f2c35');
  context.fillStyle = ground; context.fillRect(0, 694, 1280, 106);
  context.fillStyle = '#d9b48c'; context.font = 'bold 9px Trebuchet MS, sans-serif'; context.textAlign = 'left';
  context.save(); context.translate(68, 623); context.rotate(-Math.PI / 2); context.fillText('SENJA / COMMUNITY COURT', 0, 0); context.restore();
  context.save(); context.translate(1220, 343); context.rotate(Math.PI / 2); context.fillText('SMALL COURT. BIG DREAMS.', 0, 0); context.restore();
  drawPitch(context);
  for (const side of [0, 1]) {
    const lightX = side ? 1190 : 90;
    const beam = context.createLinearGradient(lightX, 210, side ? 850 : 420, 630); beam.addColorStop(0, '#fff0b51c'); beam.addColorStop(1, '#fff0b500');
    polygon(context, [[lightX - 19, 183], [lightX + 19, 183], [side ? 650 : 490, 650], [side ? 1120 : 160, 650]], beam);
    context.fillStyle = '#323342'; context.fillRect(lightX - 3, 174, 6, 75);
    context.save(); context.shadowColor = '#ffdb9b'; context.shadowBlur = 22;
    roundBox(context, lightX - 27, 169, 54, 17, 3, '#ffe4b2', '#f5b880');
    context.shadowBlur = 0;
    for (let bulb = 0; bulb < 5; bulb++) { context.fillStyle = '#fff7d9'; context.fillRect(lightX - 22 + bulb * 10, 173, 7, 8); }
    context.restore();
  }
  for (const corner of [[138, 241], [1142, 241], [138, 671], [1142, 671]]) {
    context.fillStyle = '#d8c49b'; context.fillRect(corner[0] - 1, corner[1] - 13, 2, 20);
    polygon(context, [[corner[0], corner[1] - 15], [corner[0] + 11, corner[1] - 12], [corner[0], corner[1] - 7]], '#fba26c');
  }
  return layer;
}

function drawPlayer(context, player, state) {
  const team = TEAMS[player.team];
  const active = player.id === state.activeId;
  const celebration = state.phase === 'goal' && player.team === state.scoringTeam;
  const stride = Math.sin(player.stride) * Math.min(4, Math.hypot(player.vx, player.vy) / 40);
  const jump = celebration ? Math.max(0, Math.sin(state.visualTime * 7 + player.id)) * 8 : 0;
  context.save(); context.translate(player.x, player.y);
  context.fillStyle = '#142d3890'; context.beginPath(); context.ellipse(6, 9, 16, 6, -0.25, 0, Math.PI * 2); context.fill();
  if (active) {
    context.strokeStyle = '#ffe1a0'; context.lineWidth = 2.4;
    context.beginPath(); context.ellipse(0, 7, 22, 12, 0, 0, Math.PI * 2); context.stroke();
    context.strokeStyle = '#ffbf5d50'; context.lineWidth = 5;
    context.beginPath(); context.ellipse(0, 7, 25, 15, 0, 0, Math.PI * 2); context.stroke();
  } else if (state.ball.targetId === player.id) {
    context.strokeStyle = '#f8e6b987'; context.lineWidth = 1.5; context.setLineDash([3, 4]);
    context.beginPath(); context.ellipse(0, 8, 22, 13, 0, 0, Math.PI * 2); context.stroke(); context.setLineDash([]);
  }
  context.translate(0, -jump);
  context.fillStyle = '#242d35';
  roundBox(context, -9, 2 + stride, 7, 11, 2, '#252e35'); roundBox(context, 3, 2 - stride, 7, 11, 2, '#252e35');
  context.fillStyle = team.light; context.fillRect(-9, 4 + stride, 6, 4); context.fillRect(4, 4 - stride, 6, 4);
  roundBox(context, -10, -4, 21, 10, 3, team.shorts);
  context.strokeStyle = player.skin; context.lineWidth = 6; context.lineCap = 'round';
  context.beginPath(); context.moveTo(-11, -14); context.lineTo(-16, celebration ? -29 : -1 + stride); context.moveTo(11, -14); context.lineTo(16, celebration ? -29 : -1 - stride); context.stroke();
  roundBox(context, -12, -21, 25, 22, 5, player.role === 'keeper' ? (player.team === 0 ? '#e1c278' : '#98aaa1') : team.kit, '#222c3d60');
  context.fillStyle = team.light; context.fillRect(-11, -18, 4, 6); context.fillRect(8, -18, 4, 6);
  context.fillStyle = player.role === 'keeper' ? '#334148' : '#fff1d5'; context.font = 'bold 11px Arial, sans-serif'; context.textAlign = 'center'; context.fillText(String(player.number), 1, -5);
  context.fillStyle = '#252d3950'; context.beginPath(); context.arc(1, -25, 8.5, 0, Math.PI * 2); context.fill();
  context.fillStyle = player.skin; context.beginPath(); context.arc(0, -27, 7.8, 0, Math.PI * 2); context.fill();
  context.fillStyle = '#302e37'; context.beginPath(); context.arc(-0.5, -29, 7.5, Math.PI * 0.89, Math.PI * 2.12); context.fill();
  if (player.id === 2) { context.beginPath(); context.arc(-7, -29, 4, 0, Math.PI * 2); context.fill(); }
  if (active) {
    polygon(context, [[-5, -47], [5, -47], [0, -40]], '#ffd995');
    context.font = 'bold 10px Trebuchet MS, sans-serif';
    const label = `${player.number} ${player.name}`;
    const labelWidth = context.measureText(label).width + 16;
    roundBox(context, -labelWidth / 2, 21 + jump, labelWidth, 18, 4, '#223335e8', '#efd49a65');
    context.fillStyle = '#fff1d2'; context.fillText(label, 0, 33 + jump);
    roundBox(context, -22, 42 + jump, 44, 4, 2, '#192c34');
    roundBox(context, -22, 42 + jump, Math.max(1, 44 * player.stamina), 4, 2, player.stamina < 0.25 ? '#fba46e' : '#adddb4');
  }
  context.restore();
}

function drawBall(context, state) {
  const ball = state.ball;
  if (ball.ownerId === null && ball.trail.length > 1) {
    context.save();
    for (let segment = ball.trail.length - 1; segment > 0; segment--) {
      const point = ball.trail[segment]; const next = ball.trail[segment - 1];
      context.strokeStyle = `rgba(255,221,157,${(1 - segment / ball.trail.length) * 0.65})`;
      context.lineWidth = Math.max(1, (1 - segment / ball.trail.length) * 6); context.lineCap = 'round';
      context.beginPath(); context.moveTo(point.x, point.y - point.z); context.lineTo(next.x, next.y - next.z); context.stroke();
    }
    context.restore();
  }
  context.fillStyle = '#132d3590'; context.beginPath(); context.ellipse(ball.x + ball.z * 0.17 + 2, ball.y + 6, 7 + ball.z * 0.025, 3.5, 0, 0, Math.PI * 2); context.fill();
  context.save(); context.translate(ball.x, ball.y - ball.z); context.rotate(ball.spin);
  context.shadowColor = '#fff2c0'; context.shadowBlur = ball.ownerId === null ? 10 : 2;
  context.fillStyle = '#fff5d9'; context.strokeStyle = '#23323b'; context.lineWidth = 1.3;
  context.beginPath(); context.arc(0, 0, 7.5, 0, Math.PI * 2); context.fill(); context.stroke(); context.shadowBlur = 0;
  polygon(context, [[0, -3.5], [3.3, -1], [2, 3], [-2, 3], [-3.3, -1]], '#263744');
  context.strokeStyle = '#263744'; context.lineWidth = 1.3;
  for (let seam = 0; seam < 5; seam++) { const angle = seam * Math.PI * 0.4 - Math.PI / 2; context.beginPath(); context.moveTo(Math.cos(angle) * 4.7, Math.sin(angle) * 4.7); context.lineTo(Math.cos(angle) * 7.2, Math.sin(angle) * 7.2); context.stroke(); }
  context.restore();
}

function drawAim(context, state, input) {
  if (state.phase !== 'play' || state.charge <= 0) return;
  const player = state.players[state.activeId];
  if (state.ball.ownerId !== player.id) return;
  const aim = input.pointer.moved ? input.pointer : { x: 1145, y: PITCH.centerY };
  const angle = Math.atan2(aim.y - player.y, aim.x - player.x);
  context.save(); context.strokeStyle = '#ffe7ad9c'; context.lineWidth = 2; context.setLineDash([5, 7]);
  context.beginPath(); context.moveTo(player.x + Math.cos(angle) * 30, player.y + Math.sin(angle) * 30); context.lineTo(player.x + Math.cos(angle) * (90 + state.charge * 170), player.y + Math.sin(angle) * (90 + state.charge * 170)); context.stroke(); context.setLineDash([]);
  roundBox(context, player.x - 28, player.y - 63, 56, 7, 3, '#263239', '#f1d59790');
  roundBox(context, player.x - 27, player.y - 62, 54 * state.charge, 5, 2, state.charge > 0.85 ? '#f7966b' : '#ffcf7e');
  context.restore();
}

function drawConfetti(context, state) {
  if (state.phase !== 'goal' && state.phase !== 'fulltime') return;
  const random = seededRandom(221);
  for (let piece = 0; piece < 95; piece++) {
    const startX = 170 + random() * 940;
    const startY = 255 + random() * 360;
    const drift = Math.sin(state.visualTime * 1.6 + piece) * 6;
    context.save(); context.translate(startX + drift, startY); context.rotate(piece + state.visualTime);
    context.fillStyle = ['#ffc775', '#f4dcaa', '#b99bd1', '#f08b65'][piece % 4];
    context.globalAlpha = 0.5 + random() * 0.5; context.fillRect(-2, -1, 4 + random() * 3, 3); context.restore();
  }
  for (let spectator = 0; spectator < 60; spectator++) drawSpectator(context, 170 + spectator * 16, 215, spectator, 1);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d', { alpha: false });
  const backdrop = makeBackdrop();
  return {
    draw(state, input) {
      context.drawImage(backdrop, 0, 0);
      drawGoals(context, state);
      drawAim(context, state, input);
      for (const player of [...state.players].sort((first, second) => first.y - second.y)) drawPlayer(context, player, state);
      drawBall(context, state);
      if (state.preview && state.phase === 'play') {
        context.save();
        context.strokeStyle = '#f5dfab80'; context.lineWidth = 1.5; context.setLineDash([4, 6]);
        context.beginPath(); context.moveTo(state.ball.x + 18, state.ball.y - 15); context.lineTo(829, 375); context.stroke(); context.setLineDash([]);
        roundBox(context, 674, 473, 115, 22, 4, '#203639de', '#e3c79270');
        context.fillStyle = '#f9dfaa'; context.font = 'bold 9px Trebuchet MS, sans-serif'; context.textAlign = 'center'; context.fillText('THROUGH BALL ↗', 731, 488);
        context.restore();
      }
      drawConfetti(context, state);
      if (state.phase === 'fulltime' || state.paused) { context.fillStyle = '#15263255'; context.fillRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height); }
      const vignette = context.createRadialGradient(640, 420, 370, 640, 420, 800); vignette.addColorStop(0, '#13223300'); vignette.addColorStop(1, '#101e2938');
      context.fillStyle = vignette; context.fillRect(0, 115, 1280, 590);
    },
  };
}
