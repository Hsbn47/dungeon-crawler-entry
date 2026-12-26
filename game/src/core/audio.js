// Every sound is synthesised here: struck glass, steel, monsters, and a score that tightens when a room seals.
'use strict';

const SCALE_STEPS = [0, 2, 3, 5, 7, 8, 10];
const MOODS = { calm: { bpm: 76, drums: 0, bass: 0.5, pluck: 0.5 }, fight: { bpm: 116, drums: 0.8, bass: 0.9, pluck: 0.7 }, boss: { bpm: 138, drums: 1, bass: 1, pluck: 0.9 } };

class SoundBox {
  constructor() { this.ctx = null; this.mood = 'calm'; this.volume = 0.7; this.last = {}; this.beat = 0; this.nextBeat = 0; this.root = 45; }
  // Browsers only allow sound after a gesture, so the first click or key calls this.
  wake() {
    if (this.ctx) { this.ctx.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const c = this.ctx = new Ctx();
    this.master = c.createGain(); this.master.gain.value = this.volume;
    const press = c.createDynamicsCompressor(); this.master.connect(press); press.connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = 0.34; this.music.connect(this.master);
    // A hall made of noise that dies away.
    const hall = c.createConvolver(), n = c.sampleRate * 1.9, ir = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    hall.buffer = ir; this.hall = c.createGain(); this.hall.gain.value = 0.3; this.hall.connect(hall); hall.connect(this.master);
    const len = c.sampleRate; this.noise = c.createBuffer(1, len, len); const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.nextBeat = c.currentTime + 0.2;
  }
  setVolume(v) { this.volume = clamp(v, 0, 1); if (this.ctx) this.master.gain.value = this.volume; }

  // One pitched voice with a slide and a decay.
  tone(freq, o = {}) {
    const c = this.ctx, t = (o.at || c.currentTime) + (o.delay || 0), osc = c.createOscillator(), g = c.createGain(), life = o.life || 0.2;
    osc.type = o.wave || 'triangle'; osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + life);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.gain || 0.2, t + (o.attack || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + life);
    osc.connect(g); g.connect(o.out || this.master); if (o.wet) g.connect(this.hall);
    osc.start(t); osc.stop(t + life + 0.05);
  }
  // Filtered noise: whooshes, cracks, footsteps.
  hiss(freq, o = {}) {
    const c = this.ctx, t = (o.at || c.currentTime) + (o.delay || 0), src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), life = o.life || 0.15;
    src.buffer = this.noise; src.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(freq, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + life);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.gain || 0.2, t + (o.attack || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + life);
    src.connect(f); f.connect(g); g.connect(o.out || this.master); if (o.wet) g.connect(this.hall);
    src.start(t, Math.random() * 0.5); src.stop(t + life + 0.05);
  }
  chime(notes, o = {}) { notes.forEach((n, i) => { this.tone(440 * Math.pow(2, n / 12), Object.assign({ life: 0.5, gain: 0.13, delay: i * (o.gap || 0.07), wave: 'sine', wet: true }, o)); this.tone(880 * Math.pow(2, n / 12) * 1.503, { life: 0.22, gain: 0.04, delay: i * (o.gap || 0.07), wave: 'sine', wet: true }); }); }

  play(name, v = 1) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (now - (this.last[name] || 0) < 0.035) return;
    this.last[name] = now;
    const sound = SOUNDS[name];
    if (sound) sound(this, v);
  }

  // Schedules the score a little ahead: bass, plucked glass, and drums when there is a fight.
  updateMusic() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const m = MOODS[this.mood], step = 60 / m.bpm / 2;
    if (this.nextBeat < this.ctx.currentTime - 0.5) this.nextBeat = this.ctx.currentTime + 0.05;
    while (this.nextBeat < this.ctx.currentTime + 0.18) {
      const t = this.nextBeat, b = this.beat++, bar = Math.floor(b / 16), chord = [0, 5, 3, this.mood === 'boss' ? 1 : 4][bar % 4], out = this.music, hz = (deg, oct) => 440 * Math.pow(2, (this.root - 69 + SCALE_STEPS[((deg % 7) + 7) % 7] + 12 * (oct + Math.floor(deg / 7))) / 12);
      if (b % 16 === 0) for (const d of [0, 2, 4]) this.tone(hz(chord + d, 1), { at: t, life: step * 17, attack: step * 3, gain: 0.07, wave: 'sawtooth', out: this.padFilter(), wet: false });
      if (b % (this.mood === 'calm' ? 8 : 2) === 0) this.tone(hz(chord + (b % 16 === 14 ? 4 : 0), 0), { at: t, life: step * 1.7, gain: 0.32 * m.bass, wave: 'triangle', out });
      const arp = [0, 4, 2, 7, 4, 9, 7, 4][(b * 5 + bar) % 8];
      if (hash1(b * 1.7 + bar) < m.pluck) this.tone(hz(chord + arp, 2), { at: t, life: 0.5, gain: 0.10, wave: 'sine', out, wet: true });
      if (m.drums) {
        if (b % 4 === 0) this.tone(120, { at: t, to: 42, life: 0.2, gain: 0.5 * m.drums, wave: 'sine', out });
        if (b % 8 === 4) this.hiss(1700, { at: t, life: 0.14, gain: 0.26 * m.drums, out }); this.hiss(7500, { at: t, life: 0.04, gain: b % 2 ? 0.05 : 0.09, type: 'highpass', out });
      }
      this.nextBeat += step;
    }
  }
  padFilter() { if (!this.pad) { this.pad = this.ctx.createBiquadFilter(); this.pad.type = 'lowpass'; this.pad.frequency.value = 620; this.pad.connect(this.music); this.pad.connect(this.hall); } return this.pad; }
}
function hash1(v) { const s = Math.sin(v * 127.1) * 43758.5453; return s - Math.floor(s); }

const SOUNDS = {
  swing: (s, v) => s.hiss(900 * v, { to: 2600 * v, life: 0.13, gain: 0.16, q: 1.4 }),
  hit: (s) => { s.hiss(1400, { to: 500, life: 0.09, gain: 0.3 }); s.tone(210, { to: 90, life: 0.1, gain: 0.26, wave: 'square' }); },
  crit: (s) => { s.hiss(2600, { to: 600, life: 0.16, gain: 0.36 }); s.tone(320, { to: 80, life: 0.18, gain: 0.3, wave: 'sawtooth' }); s.chime([12, 19], { gain: 0.1, life: 0.25 }); },
  clink: (s) => { s.tone(1900, { life: 0.09, gain: 0.1, wave: 'square' }); s.tone(2750, { life: 0.14, gain: 0.07, wave: 'sine' }); },
  refract: (s, hop) => s.chime([[0, 7, 12], [3, 10, 15], [5, 12, 17], [7, 14, 19], [10, 17, 22]][Math.min(4, hop)], { gap: 0.03, gain: 0.15, life: 0.7 }),
  slam: (s) => { s.tone(95, { to: 30, life: 0.38, gain: 0.6, wave: 'sine' }); s.hiss(420, { to: 90, life: 0.3, gain: 0.45, type: 'lowpass' }); },
  nova: (s) => { s.tone(180, { to: 900, life: 0.28, gain: 0.2, wave: 'sawtooth', wet: true }); s.hiss(600, { to: 5200, life: 0.42, gain: 0.3, wet: true }); s.chime([0, 7, 12, 16, 19], { gap: 0.025 }); },
  comet: (s) => s.tone(1300, { to: 170, life: 0.42, gain: 0.17, wave: 'sawtooth', wet: true }),
  spectrum: (s) => { [0, 4, 7, 11, 14].forEach((n, i) => s.tone(220 * Math.pow(2, n / 12), { life: 1.2, attack: 0.06 + i * 0.03, gain: 0.09, wave: 'sawtooth', wet: true })); s.hiss(3000, { life: 1.1, gain: 0.14, wet: true }); },
  dash: (s) => s.hiss(700, { to: 3400, life: 0.18, gain: 0.2, q: 0.8 }), step: (s) => s.hiss(320, { life: 0.05, gain: 0.05, type: 'lowpass' }),
  hop: (s, v) => s.tone(190 * v, { to: 420 * v, life: 0.13, gain: 0.1, wave: 'sine' }), arrow: (s) => { s.hiss(3200, { to: 900, life: 0.16, gain: 0.2 }); s.tone(520, { to: 200, life: 0.09, gain: 0.1 }); },
  creak: (s) => s.tone(150, { to: 260, life: 0.35, gain: 0.05, wave: 'sawtooth' }), hex: (s) => s.tone(330, { to: 660, life: 0.4, gain: 0.1, wave: 'square', wet: true }), blink: (s) => s.tone(1400, { to: 300, life: 0.2, gain: 0.1, wave: 'sine', wet: true }),
  flame: (s) => s.hiss(500, { to: 1400, life: 0.5, gain: 0.26, type: 'lowpass' }), chomp: (s) => { s.hiss(900, { life: 0.07, gain: 0.35 }); s.tone(140, { to: 60, life: 0.12, gain: 0.3, wave: 'square' }); },
  roar: (s, v) => { for (const d of [1, 1.07, 1.52]) s.tone(110 * v * d, { to: 48 * v, life: 0.9, attack: 0.06, gain: 0.16, wave: 'sawtooth', wet: true }); s.hiss(480 * v, { to: 160, life: 0.9, gain: 0.3, type: 'lowpass', wet: true }); },
  slay: (s, v) => { s.tone(420 / v, { to: 60, life: 0.26, gain: 0.2, wave: 'square' }); s.hiss(2400, { to: 300, life: 0.24, gain: 0.26 }); }, crack: (s) => { s.hiss(3800, { to: 700, life: 0.3, gain: 0.4, wet: true }); s.chime([24, 19, 15], { gap: 0.02, gain: 0.1 }); },
  hurt: (s) => { s.tone(240, { to: 85, life: 0.24, gain: 0.3, wave: 'sawtooth' }); s.hiss(800, { life: 0.12, gain: 0.22 }); }, deny: (s) => s.tone(170, { to: 130, life: 0.13, gain: 0.12, wave: 'square' }),
  drink: (s) => [0, 1, 2].forEach((i) => s.tone(320 + i * 90, { to: 540 + i * 90, life: 0.09, delay: i * 0.09, gain: 0.14, wave: 'sine' })), shard: (s) => s.chime([19 + Math.floor(Math.random() * 3) * 5], { gain: 0.07, life: 0.2 }), pick: (s) => s.chime([7, 12], { gain: 0.1, life: 0.25 }),
  key: (s) => s.chime([12, 16, 19, 24], { gap: 0.08 }), treasure: (s) => s.chime([0, 4, 7, 12, 16, 19, 24], { gap: 0.055 }), chest: (s) => { s.tone(120, { to: 210, life: 0.25, gain: 0.12, wave: 'sawtooth' }); s.chime([7, 12, 19], { delay: 0.2 }); },
  equip: (s) => { s.hiss(3600, { life: 0.09, gain: 0.18 }); s.chime([5, 12], { gain: 0.1 }); }, level: (s) => s.chime([0, 7, 12, 19, 24, 31], { gap: 0.06, life: 0.9 }), click: (s) => s.tone(720, { life: 0.05, gain: 0.08, wave: 'sine' }),
  seal: (s) => { s.tone(80, { to: 50, life: 0.5, gain: 0.4, wave: 'sine' }); s.chime([-12, -9, -5], { gap: 0.03, gain: 0.12 }); }, unlock: (s) => { s.hiss(2800, { life: 0.12, gain: 0.25 }); s.chime([0, 5, 12, 17], { gap: 0.06 }); },
  cleared: (s) => s.chime([0, 4, 7, 12], { gap: 0.1, life: 1.1 }), portal: (s) => { s.tone(90, { to: 700, life: 1.1, gain: 0.2, wave: 'sawtooth', wet: true }); s.chime([0, 7, 14, 21], { gap: 0.12 }); },
  win: (s) => s.chime([0, 4, 7, 12, 11, 12, 16, 19, 24], { gap: 0.15, life: 1.6, gain: 0.16 }), lose: (s) => s.chime([0, -4, -7, -12], { gap: 0.28, life: 1.8, gain: 0.16 }),
};
