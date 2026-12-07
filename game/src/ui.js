import { clamp } from './config.js';

export function formatClock(seconds) {
  const whole = Math.ceil(Math.max(0, seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function createUI(actions) {
  const element = id => document.getElementById(id);
  const nodes = Object.fromEntries(['score-home', 'score-away', 'clock', 'moment', 'flow-label', 'flow-caption', 'active-name', 'shirt-number', 'stamina-value', 'stamina-fill', 'crowd-value', 'banner', 'goal-detail', 'result', 'result-score', 'result-verdict', 'pause-panel', 'live-button', 'sound-button', 'accessibility-status'].map(id => [id, element(id)]));
  const flowPips = [...element('flow-pips').children];
  for (let bar = 0; bar < 22; bar++) element('crowd-bars').append(document.createElement('i'));
  const crowdBars = [...element('crowd-bars').children];
  element('play-again').addEventListener('click', actions.replay);
  nodes['live-button'].addEventListener('click', actions.live);
  nodes['sound-button'].addEventListener('click', actions.sound);
  let lastAnnouncement = '';
  const text = (id, value) => { if (nodes[id].textContent !== String(value)) nodes[id].textContent = value; };
  return {
    update(state, audio) {
      const player = state.players[state.activeId];
      text('score-home', state.score[0]); text('score-away', state.score[1]); text('clock', formatClock(state.time));
      const moments = { kickoff: state.kickoffTeam === 0 ? 'KICK-OFF · YOUR BALL' : 'KICK-OFF · MACAN BALL', play: state.ball.kind === 'pass' ? 'THROUGH THE LANES · KEEP IT MOVING' : state.ball.ownerId !== null && state.players[state.ball.ownerId].team === 1 ? 'WIN IT BACK · PRESS TOGETHER' : 'UNDER THE LIGHTS · BUILD YOUR ATTACK', goal: 'GOAL · LISTEN TO THAT CROWD', fulltime: 'FULL TIME · FOOTBALL BRINGS US HOME' };
      text('moment', state.paused ? 'MATCH PAUSED' : moments[state.phase]);
      text('flow-label', state.flow ? `${state.flow}× PASS FLOW` : 'PASS FLOW');
      text('flow-caption', state.flow ? `+${state.flow * 6}% FINISHING · KEEP IT ALIVE` : 'LINK PASSES. FIND YOUR FINISH.');
      flowPips.forEach((pip, index) => pip.classList.toggle('lit', index < state.flow));
      text('active-name', `${player.name} ↗`); text('shirt-number', player.number);
      text('stamina-value', `${Math.round(player.stamina * 100)}%`);
      nodes['stamina-fill'].style.width = `${clamp(player.stamina, 0, 1) * 100}%`;
      nodes['stamina-fill'].style.background = player.stamina < 0.25 ? '#f39b68' : '#a4dab0';
      text('crowd-value', `${Math.round(state.crowd * 100)}%`);
      crowdBars.forEach((bar, index) => bar.classList.toggle('lit', index < Math.round(state.crowd * 22)));
      nodes.banner.hidden = state.phase !== 'goal';
      text('goal-detail', `${state.scoringTeam === 1 ? 'MACAN MALAM' : 'GARUDA SENJA'} · ${state.scorer || 'RAKA 7'}`);
      nodes.result.hidden = state.phase !== 'fulltime';
      text('result-score', `${state.score[0]} : ${state.score[1]}`);
      text('result-verdict', state.score[0] > state.score[1] ? 'THE NIGHT IS YOURS.' : state.score[0] < state.score[1] ? 'THE REMATCH IS YOURS.' : 'ONE KAMPUNG. EVEN HONOURS.');
      nodes['pause-panel'].hidden = !state.paused;
      text('live-button', state.phase === 'fulltime' ? 'NEW MATCH ↗' : state.preview ? 'PLAY LIVE ↗' : state.paused ? '▶ RESUME' : 'Ⅱ PAUSE');
      text('sound-button', audio.enabled ? '♪ SOUND ON' : '♪ SOUND OFF');
      nodes['sound-button'].setAttribute('aria-pressed', String(audio.enabled));
      const announcement = `${state.phase}. Garuda Senja ${state.score[0]}, Macan Malam ${state.score[1]}.`;
      if (announcement !== lastAnnouncement) { text('accessibility-status', `${announcement} ${formatClock(state.time)} remaining.`); lastAnnouncement = announcement; }
      document.body.dataset.phase = state.phase;
      document.body.dataset.ready = 'true';
    },
  };
}
