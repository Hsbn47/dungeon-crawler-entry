// The rules of a fight: damage both ways, telegraphed blows, projectiles, blasts, hit-stop and delayed events.
'use strict';

class Combat {
  resetCombat() {
    this.monsters = []; this.shots = []; this.telegraphs = []; this.timers = []; this.waves = []; this.spikes = []; this.falling = []; this.rocks = []; this.glass = [];
    this.freeze = 0; this.hurtGlow = 0; this.whiteFlash = 0;
  }
  after(delay, run) { this.timers.push({ delay, run }); }
  hitStop(seconds) { this.freeze = Math.max(this.freeze, seconds); }

  // Every hit on a monster goes through here: critical, armour, ward, numbers, sparks, stagger, death.
  hurtMonster(m, amount, o) {
    if (!m.alive) return;
    const s = this.hero.stats, critical = Math.random() < s.crit + (o.crit || 0), color = o.color || [1, 1, 1];
    let dealt = amount * (critical ? s.critPower : 1) * (0.92 + Math.random() * 0.16);
    o.blocked = false;
    if (m.spec.soften) dealt = m.spec.soften(m, dealt, o);
    if (m.ward > 0) { const soak = Math.min(m.ward, dealt * 0.8); m.ward -= soak; dealt -= soak; if (m.ward <= 0) this.effects.shatter(m.x, m.height * 0.5, m.z, rgb('#4fb4ff'), 18); }
    if (this.room) this.room.quiet = 0;
    dealt = Math.max(1, Math.round(dealt)); m.hp -= dealt; m.flash = 0.16; m.hurtAge = 0; m.squash = Math.max(m.squash, 0.45);
    const heavy = m.spec.heavy === undefined ? 1 : m.spec.heavy, y = Math.min(m.height * 0.6, 2.4);
    if (o.push && o.dir !== undefined) { m.kx += Math.sin(o.dir) * o.push * heavy * 1.6; m.kz += Math.cos(o.dir) * o.push * heavy * 1.6; }
    if (o.stun && !m.spec.boss) m.stun = Math.max(m.stun, o.stun * (m.elite ? 0.5 : 1));
    this.effects.hitSpark(m.x - Math.sin(o.dir || 0) * m.r * 0.5, y, m.z - Math.cos(o.dir || 0) * m.r * 0.5 + 0.2, color, o.dir || 0, critical);
    this.labels.damage(m, dealt, critical, o);
    this.audio.play(o.blocked ? 'clink' : critical ? 'crit' : 'hit');
    if (critical) { this.camera.shake(0.14); if (this.hero.perk('thirst')) this.hero.heal(3); }
    if (s.leech) this.hero.heal(dealt * s.leech);
    if (m.hp <= 0) this.slay(m, o);
  }
  slay(m, o) {
    m.alive = false; this.hero.kills++;
    const e = this.effects, hue = rgb(m.spec.hue || '#ffffff');
    e.shatter(m.x, m.height * 0.45, m.z, hue, m.elite || m.spec.boss ? 46 : 20); e.puff(m.x, 0.3, m.z, mixRgb(hue, [0.2, 0.15, 0.3], 0.6), 7, 0.5 * m.scale);
    e.lay('scorch', m.x, m.z, m.r * 2.2, hue, 5, { y: 0.028, sweep: true, solid: 0.45, span: Math.random() });
    this.audio.play('slay', m.scale);
    if (m.spec.onDeath) m.spec.onDeath(m, this);
    if (m.volatile) this.telegraph({ shape: 'circle', x: m.x, z: m.z, size: 2.8, delay: 0.8, damage: m.damage, owner: m, color: rgb('#ff7a2a'), boom: true, orphan: true });
    this.dropFrom(m); this.gainXp(m.xp);
    if (m.elite) { this.hitStop(0.1); this.camera.shake(0.5); }
    if (m.spec.boss) this.bossFell(m);
  }
  blast(x, z, radius, damage, o) {
    for (const m of [...this.monsters]) if (m.alive && m.spawning <= 0 && dist2d(m.x, m.z, x, z) < radius + m.r) this.hurtMonster(m, damage, Object.assign({}, o, { dir: Math.atan2(m.x - x, m.z - z) }));
  }

  hurtHero(amount, from) {
    const h = this.hero;
    if (!h.alive || h.safe > 0 || this.over) return false;
    if (h.perk('aegis') && h.aegis <= 0) { h.aegis = 7; h.safe = 0.5; this.audio.play('clink'); this.effects.shatter(h.x, 1, h.z, RARITIES[4].rgb, 16); this.labels.float(h.x, 2.3, h.z, 'Turned aside', '#ffcf5a', 1); return false; }
    const n = Math.max(1, Math.round(amount * (1 - h.stats.guard) * (0.9 + Math.random() * 0.2)));
    h.hp -= n; h.safe = 0.45; h.flash = 0.2; this.hurtGlow = Math.min(1, this.hurtGlow + 0.55);
    this.camera.shake(0.42); this.hitStop(0.05); this.audio.play('hurt');
    this.labels.float(h.x, 2.2, h.z, `-${n}`, '#ff5470', 1.25); this.effects.spray(9, h.x, 1, h.z, rgb('#ff3355'), 5);
    if (h.hp <= 0) { h.hp = 0; h.alive = false; this.heroFell(from); }
    return true;
  }

  // A marked patch of floor that strikes after `delay`: the player can always see it coming.
  telegraph(t) { this.telegraphs.push(Object.assign({ age: 0 }, t)); }
  shoot(s) { this.shots.push(Object.assign({ age: 0, hits: new Set(), y: 0.85 }, s)); }
  lobRock(x, y, z, tx, tz, life) { this.rocks.push({ x, y, z, tx, tz, life, age: 0 }); }
  ringWave(x, z, reach, damage, owner) { this.waves.push({ x, z, reach, damage, owner, age: 0, life: 1.1, hit: false }); }
  raiseSpike(x, z, damage, owner) {
    if (tileAt(this.floor, x, z) === TILE.rock) return;
    this.spikes.push({ x, z, age: 0, life: 1.1, turn: Math.random() * TAU, hue: Math.random() < 0.5 ? 0 : 1 }); this.effects.spray(5, x, 0.3, z, rgb('#ff5a8a'), 4);
    if (dist2d(x, z, this.hero.x, this.hero.z) < 0.95 + this.hero.r) this.hurtHero(damage, owner);
  }
  leaveGlass(x, z, damage) { const last = this.glass[this.glass.length - 1]; if (!last || dist2d(last.x, last.z, x, z) > 0.8) this.glass.push({ x, z, damage, age: 0, tick: 0 }); }

  updateCombat(dt) {
    const hero = this.hero, e = this.effects;
    for (const t of [...this.timers]) { t.delay -= dt; if (t.delay <= 0) { this.timers.splice(this.timers.indexOf(t), 1); t.run(); } }
    this.telegraphs = this.telegraphs.filter((t) => {
      t.age += dt;
      if (t.owner && !t.orphan && (!t.owner.alive || (t.owner.stun > 0 && !t.owner.spec.boss))) return false;
      if (t.age < t.delay) return true;
      if (dist2d(t.x, t.z, hero.x, hero.z) < t.size + hero.r * 0.4) this.hurtHero(t.damage, t.owner);
      if (t.boom) { e.shockwave(t.x, t.z, t.size * 1.15, t.color); e.puff(t.x, 0.2, t.z, [0.4, 0.3, 0.35], 6, 0.6); this.camera.shake(0.32); this.audio.play('slam'); }
      if (t.fire) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; e.spawn({ kind: 'flame', x: t.x + Math.sin(a) * t.size * 0.6, y: 0.5, z: t.z + Math.cos(a) * t.size * 0.6, vy: 2.4, size: 0.6, life: 0.5, color: t.color, power: 2.2 }); } e.flashLight(t.x, 1, t.z, t.color, 7, 6, 0.3); this.audio.play('flame'); }
      return false;
    });
    this.shots = this.shots.filter((s) => this.stepShot(s, dt));
    this.waves = this.waves.filter((w) => {
      w.age += dt; const r = w.reach * easeOut(w.age / w.life) * 0.98;
      if (!w.hit && Math.abs(dist2d(w.x, w.z, hero.x, hero.z) - r) < 0.55 && hero.dashTime <= 0) { w.hit = this.hurtHero(w.damage, w.owner); }
      return w.age < w.life;
    });
    for (const list of ['spikes', 'falling', 'rocks']) this[list] = this[list].filter((q) => (q.age += dt) < q.life);
    this.glass = this.glass.filter((g) => {
      g.age += dt; g.tick -= dt;
      if (g.tick <= 0) { g.tick = 0.4; for (const m of [...this.monsters]) if (m.alive && m.spawning <= 0 && dist2d(m.x, m.z, g.x, g.z) < m.r + 0.8) this.hurtMonster(m, g.damage, { kind: 'magic', color: rgb('#ff9a2a') }); }
      return g.age < 2.2;
    });
    for (const m of [...this.monsters]) if (m.alive) m.update(this, dt);
    this.monsters = this.monsters.filter((m) => m.alive);
    this.hurtGlow = Math.max(0, this.hurtGlow - dt * 1.3); this.whiteFlash = Math.max(0, this.whiteFlash - dt * 2);
  }

  stepShot(s, dt) {
    const e = this.effects, steps = Math.max(1, Math.ceil(s.speed * dt / 0.35));
    s.age += dt;
    for (let i = 0; i < steps; i++) {
      s.x += Math.sin(s.dir) * s.speed * dt / steps; s.z += Math.cos(s.dir) * s.speed * dt / steps;
      if (isSolid(this.floor, s.x, s.z, false)) { e.hitSpark(s.x, s.y, s.z, s.color, s.dir + Math.PI, false); return false; }
      if (s.hostile) { if (dist2d(s.x, s.z, this.hero.x, this.hero.z) < s.radius + this.hero.r && this.hero.dashTime <= 0) { this.hurtHero(s.damage, s.from); return false; } }
      else for (const m of this.monsters) if (m.alive && m.spawning <= 0 && !s.hits.has(m) && dist2d(s.x, s.z, m.x, m.z) < s.radius + m.r) { this.hurtMonster(m, s.damage, Object.assign({}, s.fight, { dir: s.dir })); this.camera.shake(0.08); return false; }
      if (!this.room) continue;
      for (const b of this.room.blocks) {
        if (s.hits.has(b) || dist2d(s.x, s.z, b.x, b.z) > b.r + s.radius) continue;
        s.hits.add(b);
        if (!s.hostile && b.crystal) {
          strikeCrystal(this, this.room, b.crystal, 0.8);
          if (s.bend) for (const a of [-0.5, 0, 0.5]) this.shoot({ x: s.x, z: s.z, dir: s.dir + a, speed: s.speed, damage: s.damage * 0.8, radius: s.radius, color: CRYSTAL_COLORS[b.crystal.hue], look: 'bolt', life: 0.9, fight: s.fight, hits: new Set([b]) });
          return false;
        }
        e.hitSpark(s.x, s.y, s.z, s.color, s.dir + Math.PI, false); return false;
      }
      if (!s.hostile) for (const u of [...this.room.urns]) if (dist2d(s.x, s.z, u.x, u.z) < u.r + s.radius) { this.breakUrn(this.room, u); return false; }
    }
    if (s.look === 'bolt') e.spawn({ kind: 'glow', x: s.x, y: s.y, z: s.z, size: 0.26, life: 0.22, color: s.color, power: 1.3 });
    return s.age < s.life;
  }

  drawCombat(pen) {
    const e = this.effects, t = this.time;
    for (const g of this.telegraphs) { const k = g.age / g.delay; e.decal(g.rune ? 'rune' : 'circle', g.x, 0.055, g.z, g.size, g.color, { t: k, power: 1, turn: t }); if (g.rune) e.decal('circle', g.x, 0.05, g.z, g.size, g.color, { t: k, power: 0.8 }); }
    for (const s of this.shots) {
      this.lights.push({ x: s.x, y: s.y, z: s.z, radius: 4, color: s.color, power: 2.4 });
      if (s.look === 'arrow') { pen.save().move(s.x, s.y, s.z).yaw(s.dir).pitch(Math.PI / 2).style(0, 0, 0.02).put('tube', 0, -0.1, 0, 0.035, 0.42, 0.035, rgb('#ffe9c8')).put('cone', 0, 0.3, 0, 0.09, 0.28, 0.09, rgb('#ff5a7a'), 2.2).put('ear', 0, -0.5, 0, 0.14, 0.3, 0.3, rgb('#2156e8')).back(); e.sprite('glow', s.x, s.y, s.z, 0.6, s.color, 0.8); }
      else { pen.save().move(s.x, s.y, s.z).yaw(t * 12).style(0, 0, 0.02).mat('crystal').put('gem', 0, 0, 0, 0.17, 0.26, 0.17, s.color, 1.8).back(); pen.mat('matte'); e.sprite('glow', s.x, s.y, s.z, 0.85, s.color, 1.2); }
    }
    for (const w of this.waves) { const k = w.age / w.life; e.decal('shock', w.x, 0.1, w.z, w.reach * easeOut(k) / 0.86, rgb('#ff3d72'), { t: k * 0.6, power: 3 }); }
    for (const s of this.spikes) { const k = s.age / s.life, up = k < 0.15 ? easeBack(k / 0.15) : 1 - smooth01((k - 0.7) / 0.3); pen.save().move(s.x, 0, s.z).yaw(s.turn).style(0, 0, 0.03).mat('crystal').put('spire', 0, -0.1, 0, 0.42, 2.1 * up, 0.42, rgb(s.hue ? '#ff3d72' : '#b04bff'), 0.8).put('spire', 0.35, -0.1, 0.1, 0.26, 1.3 * up, 0.26, rgb('#ff3d72'), 0.8).back(); pen.mat('matte'); }
    for (const c of this.falling) { const k = c.age / c.life, y = 9 * (1 - k), x = c.x + 3 * (1 - k), z = c.z - 2 * (1 - k); pen.save().move(x, y + 0.6, z).yaw(k * 5).pitch(0.4).style(0, 0, 0.03).mat('crystal').put('gem', 0, 0, 0, 0.5, 0.95, 0.5, c.color, 1.6).back(); pen.mat('matte'); e.sprite('glow', x, y + 0.6, z, 1.7, c.color, 1.1); e.spawn({ kind: 'glow', x, y: y + 0.7, z, size: 0.6, life: 0.3, color: c.color, power: 1.2 }); this.lights.push({ x, y, z, radius: 7, color: c.color, power: 5, priority: 5 }); }
    for (const r of this.rocks) { const k = r.age / r.life; pen.save().move(lerp(r.x, r.tx, k), lerp(r.y, 0.3, k) + Math.sin(k * Math.PI) * 3, lerp(r.z, r.tz, k)).yaw(k * 9).pitch(k * 7).style(0, 0, 0.03).put('rock', 0, 0, 0, 0.48, 0.48, 0.48, rgb('#8f98cc')).back(); }
    for (const g of this.glass) { e.decal('disc', g.x, 0.05, g.z, 0.9, rgb('#ff8a2a'), { power: 1.3 * (1 - g.age / 2.2) }); if (Math.random() < 0.25) e.spawn({ kind: 'flame', x: g.x, y: 0.4, z: g.z, vy: 1.4, size: 0.4, life: 0.4, color: rgb('#ff7a1f'), power: 1.5 }); }
  }
}
