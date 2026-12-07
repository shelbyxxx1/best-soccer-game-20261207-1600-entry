import { seededRandom } from './config.js';

export function createAudio() {
  let context = null;
  let master = null;
  let enabled = true;
  const unlock = () => {
    if (!context) {
      const AudioConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioConstructor) return;
      context = new AudioConstructor();
      master = context.createGain();
      master.gain.value = 0.26;
      master.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  };
  const tone = (frequency, endFrequency, start, duration, volume, type = 'sine') => {
    if (!context || !enabled) return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
    envelope.gain.setValueAtTime(0.001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(envelope); envelope.connect(master);
    oscillator.start(start); oscillator.stop(start + duration + 0.02);
  };
  return {
    unlock,
    get enabled() { return enabled; },
    toggle() { enabled = !enabled; unlock(); return enabled; },
    kick(power = 0.6) { if (context) tone(155, 43, context.currentTime, 0.14, 0.5 + power * 0.25); },
    whistle(final = false) {
      if (!context) return;
      const start = context.currentTime;
      tone(1700, 2050, start, 0.2, 0.12, 'triangle');
      if (final) { tone(1800, 2150, start + 0.28, 0.16, 0.12, 'triangle'); tone(1750, 2000, start + 0.52, 0.45, 0.13, 'triangle'); }
    },
    cheer() {
      if (!context || !enabled) return;
      const random = seededRandom(818);
      const duration = 2.7;
      const buffer = context.createBuffer(1, context.sampleRate * duration, context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let sample = 0; sample < samples.length; sample++) samples[sample] = (random() * 2 - 1) * (0.6 + Math.sin(sample / context.sampleRate * 17) * 0.25);
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 970; filter.Q.value = 0.65;
      const envelope = context.createGain();
      envelope.gain.setValueAtTime(0, context.currentTime);
      envelope.gain.linearRampToValueAtTime(0.85, context.currentTime + 0.2);
      envelope.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
      source.connect(filter); filter.connect(envelope); envelope.connect(master); source.start();
      for (let voice = 0; voice < 8; voice++) tone(270 + voice * 47, 490 + voice * 44, context.currentTime + voice * 0.045, 1.2 + voice * 0.08, 0.024, 'triangle');
    },
  };
}
