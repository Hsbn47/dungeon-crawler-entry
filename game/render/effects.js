// Particles, floor shapes and light beams, plus the named bursts the fight calls: hit, slash, nova, death.
'use strict';

const SPRITE = { glow: 0, streak: 1, star: 2, smoke: 3, ring: 4, flame: 5, splinter: 6, plus: 7 };
const DECAL = { disc: 0, ring: 1, circle: 2, cone: 3, lane: 4, rune: 5, shade: 6, slash: 7, shock: 8, scorch: 9, portal: 10, burst: 11 };

class QuadList {
  constructor(floats, max) { this.data = new Float32Array(floats * max); this.floats = floats; this.max = max; this.count = 0; }
  push(...v) { if (this.count < this.max) this.data.set(v, this.count++ * this.floats); }
}

class Effects {
  constructor() {
    this.sprites = new QuadList(12, 5000); this.decals = new QuadList(16, 700); this.beams = new QuadList(12, 160);
    this.particles = []; this.timed = []; this.rays = []; this.flashes = [];
  }
  clear() { this.particles.length = this.timed.length = this.rays.length = this.flashes.length = 0; }
  beginFrame() { this.sprites.count = this.decals.count = this.beams.count = 0; }

  // Immediate shapes, redrawn by their owner every frame.
  sprite(kind, x, y, z, size, color, power = 1, turn = 0, stretch = 1, seed = 0, solid = 0) {
    this.sprites.push(x, y, z, size, color[0] * power, color[1] * power, color[2] * power, solid, SPRITE[kind], turn, stretch, seed);
  }
  decal(kind, x, y, z, size, color, o = {}) {
    const p = o.power === undefined ? 1 : o.power;
    this.decals.push(x, y, z, size, color[0], color[1], color[2], o.solid || 0, DECAL[kind], o.turn || 0, o.t || 0, o.span || 0, o.upright ? 1 : 0, o.long || 1, p, 0);
  }
  beam(a, b, width, color, power = 1, wild = 0) { this.beams.push(a[0], a[1], a[2], width, b[0], b[1], b[2], wild, color[0], color[1], color[2], power); }

  // Lasting effects.
  spawn(p) {
    if (this.particles.length > 3600) return;
    this.particles.push(Object.assign({ kind: 'glow', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0.5, age: 0, size: 0.2, grow: 0, gravity: 0, drag: 1.5, turn: 0, spin: 0, stretch: 1, power: 1, solid: 0, color: [1, 1, 1] }, p));
  }
  lay(kind, x, z, size, color, life, o = {}) { this.timed.push({ kind, x, z, y: o.y || 0.05, size, grow: o.grow || 0, color, life, age: 0, o: Object.assign({}, o), power: o.power || 1, sweep: !!o.sweep }); }
  // A ray that runs has a head that races from a to b and a tail that follows it out.
  ray(a, b, width, color, life, wild = 0, runs = false) { this.rays.push({ a, b, width, color, life, age: 0, wild, runs }); }
  flashLight(x, y, z, color, power, radius, life) { this.flashes.push({ x, y, z, color, power, radius, life, age: 0 }); }

  spray(n, x, y, z, color, speed, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, e = Math.random() * 1.2 - 0.15, s = speed * (0.4 + Math.random() * 0.8);
      const lead = o.lead || 0, dirX = Math.sin(o.dir || 0) * lead, dirZ = Math.cos(o.dir || 0) * lead;
      this.spawn(Object.assign({ kind: 'glow', x, y, z, vx: Math.cos(a) * Math.cos(e) * s + dirX, vy: Math.sin(e) * s + (o.lift || 1.5), vz: Math.sin(a) * Math.cos(e) * s + dirZ, life: 0.3 + Math.random() * 0.4, size: 0.10 + Math.random() * 0.12, gravity: 9, spin: Math.random() * 12 - 6, turn: a, color, power: 2.2 }, o.particle || {}));
    }
  }
  hitSpark(x, y, z, color, dir, critical) {
    this.spawn({ kind: 'star', x, y, z, life: critical ? 0.26 : 0.17, size: critical ? 1.3 : 0.8, grow: critical ? 3 : 2, power: critical ? 2.2 : 1.5, color: mixRgb(color, [1, 1, 1], 0.5), turn: Math.random() * 3 });
    this.spray(critical ? 10 : 5, x, y, z, color, critical ? 7 : 5, { dir, lead: 3, particle: { kind: 'streak', size: 0.2, stretch: 0.28, power: 2.4, life: 0.24 } });
    this.spray(critical ? 6 : 3, x, y, z, color, 4, { dir, lead: 2, particle: { kind: 'splinter', size: 0.14, power: 1.6, solid: 0.8, life: 0.5 } });
    this.flashLight(x, y + 0.4, z, color, critical ? 1.6 : 0.9, 4, 0.16);
  }
  slashArc(x, z, dir, reach, span, color, life = 0.2, y = 0.75) { this.lay('slash', x, z, reach, color, life, { y, turn: dir, span, sweep: true, power: 1.9, solid: 0.9 }); }
  shockwave(x, z, size, color, life = 0.45) {
    this.lay('shock', x, z, size, color, life, { y: 0.09, grow: 1, sweep: true, power: 1.9, solid: 0.45 });
    this.lay('scorch', x, z, size * 0.75, color, 2.4, { y: 0.03, sweep: true, solid: 0.5, span: Math.random() });
  }
  shatter(x, y, z, color, n = 26) {
    this.spray(n, x, y, z, color, 7.5, { lift: 3, particle: { kind: 'splinter', size: 0.24, power: 1.9, solid: 0.7, life: 0.8 } });
    this.spray(Math.round(n * 0.6), x, y, z, color, 4, { particle: { kind: 'star', size: 0.34, power: 3, gravity: 2, life: 0.6 } });
    this.spawn({ kind: 'glow', x, y, z, size: 1.3, grow: 3, life: 0.25, power: 0.9, color });
    this.flashLight(x, y + 0.5, z, color, 3, 6, 0.35);
  }
  puff(x, y, z, color, n = 6, size = 0.5) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU; this.spawn({ kind: 'smoke', x: x + Math.cos(a) * 0.2, y, z: z + Math.sin(a) * 0.2, vx: Math.cos(a) * 1.6, vy: 0.8, vz: Math.sin(a) * 1.6, size, grow: 0.9, life: 0.5 + Math.random() * 0.3, power: 0.6, solid: 0.6, color, spin: 1 }); }
  }
  healMotes(x, z, color, kind = 'plus') { for (let i = 0; i < 14; i++) this.spawn({ kind, x: x + Math.random() * 1.4 - 0.7, y: Math.random() * 0.8, z: z + Math.random() * 1.4 - 0.7, vy: 2 + Math.random() * 1.6, size: 0.2, life: 0.8, color, power: 2.4, drag: 0.6 }); }

  update(dt) {
    const step = (list, fn) => { let n = 0; for (const e of list) { e.age += dt; if (e.age < e.life) { if (fn) fn(e); list[n++] = e; } } list.length = n; };
    step(this.particles, (p) => {
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.gravity * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.turn += p.spin * dt; p.size += p.grow * dt;
      if (p.y < 0.05 && p.vy < 0 && p.gravity > 0) { p.y = 0.05; p.vy *= -0.42; p.vx *= 0.6; p.vz *= 0.6; }
    });
    step(this.timed); step(this.rays); step(this.flashes);
  }
  // Turns the lasting effects into this frame's quads and lights.
  emit(lights) {
    for (const p of this.particles) {
      const t = p.age / p.life, fade = t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88;
      this.sprites.push(p.x, p.y, p.z, p.size * (0.4 + 0.6 * fade), p.color[0] * p.power * fade, p.color[1] * p.power * fade, p.color[2] * p.power * fade, p.solid * fade, SPRITE[p.kind], p.turn, p.stretch, p.life * 9);
    }
    for (const d of this.timed) {
      const t = d.age / d.life;
      const size = d.grow ? d.size * (0.25 + 0.75 * easeOut(t)) : d.size;
      this.decal(d.kind, d.x, d.y, d.z, size, d.color, { turn: d.o.turn, span: d.o.span, upright: d.o.upright, long: d.o.long, solid: d.o.solid, t: d.sweep ? (d.kind === 'slash' ? easeOut(t * 1.25) : t) : d.o.t || 0, power: d.power * (d.kind === 'slash' ? 1 - t * t : d.sweep ? 1 : 1 - t) });
    }
    for (const r of this.rays) {
      const t = r.age / r.life;
      if (!r.runs) { this.beam(r.a, r.b, r.width * (1 - t * 0.6), r.color, 1.6 * (1 - t), r.wild); continue; }
      const at = (k) => [lerp(r.a[0], r.b[0], k), lerp(r.a[1], r.b[1], k), lerp(r.a[2], r.b[2], k)], head = at(Math.min(1, t / 0.28)), tail = at(clamp((t - 0.55) / 0.45, 0, 0.98));
      this.beam(tail, head, r.width * (1 - t * 0.35), r.color, 1.5 * (1 - t * 0.5), r.wild);
      this.sprite('star', head[0], head[1], head[2], 0.9 * (1 - t * 0.5), r.color, 1.8 * (1 - t));
    }
    for (const f of this.flashes) lights.push({ x: f.x, y: f.y, z: f.z, radius: f.radius, color: f.color, power: f.power * (1 - f.age / f.life), priority: 6 });
  }
}
