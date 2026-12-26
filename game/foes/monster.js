// What every monster shares: health, stagger, steering, elite affixes, the draw frame, and the list of species.
'use strict';

const ELITE_AFFIXES = {
  swift: { word: 'Swift', color: '#5dffb0', apply: (m) => { m.pace *= 1.45; } },
  volatile: { word: 'Volatile', color: '#ff7a2a', apply: (m) => { m.volatile = true; } },
  warded: { word: 'Warded', color: '#4fb4ff', apply: (m) => { m.ward = m.wardMax = m.maxHp * 0.35; } },
  savage: { word: 'Savage', color: '#ff3d6e', apply: (m) => { m.damage *= 1.4; } },
};

// How much bigger monsters are drawn than they fight, so their shapes read from the high camera.
const LOOM = 1.2;

class Monster {
  constructor(kind, x, z, level, o = {}) {
    const spec = BESTIARY[kind];
    Object.assign(this, { kind, spec, x, z, y: 0, level, vx: 0, vz: 0, kx: 0, kz: 0, face: Math.random() * TAU, state: 'enter', t: 0, alive: true, flash: 0, stun: 0, seed: Math.random() * 100, hurtAge: 9, elite: null, name: spec.name, spawning: 0.7, wait: Math.random() * 0.6, squash: 0, pace: 1, side: Math.random() < 0.5 ? -1 : 1, beamWeak: spec.beamWeak || 1, dying: 0 });
    const grow = 1.45 + (level - 1) * 0.68, scale = (o.scale || 1);
    this.scale = scale; this.maxHp = spec.hp * grow * (o.hp || 1); this.damage = spec.damage * (1.4 + (level - 1) * 0.27) * (o.damage || 1);
    this.r = spec.r * scale; this.height = spec.height * scale; this.xp = spec.xp * (o.xp || 1); this.worth = o.worth === undefined ? 1 : o.worth;
    if (o.elite) {
      const affix = ELITE_AFFIXES[o.elite];
      this.elite = o.elite; this.aura = rgb(affix.color); this.name = `${affix.word} ${spec.name}`; this.scale *= 1.42; this.r *= 1.35; this.height *= 1.4;
      this.maxHp *= 3.1; this.damage *= 1.25; this.xp *= 4; affix.apply(this);
    }
    this.hp = this.maxHp; this.shown = 1;
  }
  go(state) { this.state = state; this.t = 0; }
  gap(hero) { return dist2d(this.x, this.z, hero.x, hero.z); }
  toward(hero) { return Math.atan2(hero.x - this.x, hero.z - this.z); }
  drive(dir, speed) { this.vx = Math.sin(dir) * speed * this.pace; this.vz = Math.cos(dir) * speed * this.pace; }
  halt() { this.vx = this.vz = 0; }
  look(hero, dt, rate = 7) { this.face = turnToward(this.face, this.toward(hero), rate * dt); }
  // Straight at the hero when nothing is in the way, else downhill on the flow field.
  chase(game, speed, dt, veer = 0) {
    const hero = game.hero; let dir = this.toward(hero);
    if (!this.spec.flies && !lineIsClear(game.floor, game.room, this.x, this.z, hero.x, hero.z, this.r)) { const d = game.flow.direction(this.x, this.z); if (d) dir = Math.atan2(d[0], d[1]); }
    this.drive(dir + veer, speed); this.face = turnToward(this.face, dir, 9 * dt);
  }

  update(game, dt) {
    this.flash = Math.max(0, this.flash - dt); this.hurtAge += dt; this.shown = damp(this.shown, this.hp / this.maxHp, 6, dt); this.squash = damp(this.squash, 0, 9, dt);
    if (this.spawning > 0) { this.spawning -= dt; return; }
    this.t += dt; this.wait -= dt;
    if (this.stun > 0) { this.stun -= dt; this.vx = damp(this.vx, 0, 12, dt); this.vz = damp(this.vz, 0, 12, dt); }
    else this.spec.think(this, game, dt);
    this.kx = damp(this.kx, 0, 8, dt); this.kz = damp(this.kz, 0, 8, dt);
    for (const o of game.monsters) {
      if (o === this || !o.alive || o.spawning > 0) continue;
      const dx = this.x - o.x, dz = this.z - o.z, d = Math.hypot(dx, dz), gap = this.r + o.r;
      if (d < gap && d > 1e-3) { const k = (gap - d) / d * 4 * (o.r / gap); this.kx += dx * k * dt * 10; this.kz += dz * k * dt * 10; }
    }
    this.bumped = moveBody(game.floor, game.room, this, (this.vx + this.kx) * dt, (this.vz + this.kz) * dt, !this.spec.flies);
    if (this.wardMax && this.hurtAge > 4) this.ward = Math.min(this.wardMax, this.ward + this.wardMax * 0.25 * dt);
  }

  draw(pen, game) {
    const enter = this.spawning > 0 ? easeBack(1 - this.spawning / 0.7) : 1, s = this.scale * enter * (this.spec.boss ? 1 : LOOM), e = game.effects, sq = this.squash;
    const wobble = this.stun > 0 ? Math.sin(this.t * 40) * 0.05 : 0;
    pen.save().move(this.x, this.y, this.z).pitch(this.spec.boss ? -0.12 : CAMERA_LEAN).yaw(this.face + wobble).size(s * (1 + sq * 0.35), s * (1 - sq * 0.4), s * (1 + sq * 0.35)).style(this.flash * (this.spec.boss ? 1.6 : 2.6), 0.75, this.elite ? 0.075 : 0.045);
    this.spec.draw(pen, this, game);
    pen.back();
    e.decal('shade', this.x, 0.022, this.z, this.r * LOOM * (1.75 - Math.min(0.6, this.y * 0.25)), [0, 0, 0], { solid: 0.62 });
    if (this.elite) {
      const t = game.time;
      e.decal('rune', this.x, 0.05, this.z, this.r * 2.1, this.aura, { power: 0.6, turn: t * 0.6 });
      e.sprite('glow', this.x, this.height * 0.5, this.z, this.height * 1.05, this.aura, 0.12);
      game.lights.push({ x: this.x, y: 1.4, z: this.z, radius: 5.5, color: this.aura, power: 1.1, priority: 2 });
      if (Math.random() < 0.3) e.spawn({ kind: 'star', x: this.x + Math.random() * 2 * this.r - this.r, y: 0.2, z: this.z + Math.random() * 2 * this.r - this.r, vy: 1.8, life: 0.8, size: 0.16, color: this.aura, power: 2.4, drag: 0.4 });
      pen.save().move(this.x, this.y + this.height * LOOM + 0.1 + Math.sin(t * 3) * 0.05, this.z).yaw(t * 1.4).style(0, 0, 0.03).mat('crystal');
      for (let i = 0; i < 5; i++) pen.save().yaw(i / 5 * TAU).put('spire', 0, 0, 0.26, 0.075, 0.34, 0.075, this.aura, 1.1).back();
      pen.back(); pen.mat('matte');
    }
    if (this.ward > 0) e.sprite('ring', this.x, this.height * 0.5, this.z, this.height * 0.75, ELITE_AFFIXES.warded.color ? rgb(ELITE_AFFIXES.warded.color) : this.aura, 0.6 * this.ward / this.wardMax + 0.2);
  }
}

// Shared body bits.
function drawEyes(pen, x, y, z, size, color, glow = 1.6, slant = 0) {
  for (const e of [-1, 1]) pen.save().move(e * x, y, z).roll(e * slant).put('pebble', 0, 0, 0, size, size * 1.25, size * 0.6, color, glow).back();
}
function drawLegs(pen, m, gap, hip, size, color, foot, stride = 1) {
  const step = Math.sin(m.t * 9 * m.pace + m.seed) * clamp(Math.hypot(m.vx, m.vz) / 3, 0, 1) * 0.3 * stride;
  for (const e of [-1, 1]) pen.put('soft', e * gap, hip * 0.55, step * e * 0.5, size * 0.75, hip * 0.55, size * 0.75, color).put('soft', e * gap, size * 0.55, step * e + size * 0.25, size, size * 0.55, size * 1.35, foot);
}

const BESTIARY = { wobblet: WOBBLET, snikkit: SNIKKIT, rattlebow: RATTLEBOW, grumblok: GRUMBLOK, cairnback: CAIRNBACK, hexwick: HEXWICK, cindrake: CINDRAKE, snapchest: SNAPCHEST, korundrax: KORUNDRAX };
