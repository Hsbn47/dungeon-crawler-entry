// The Lumewright: movement, dash, health and mana, experience, worn gear, and the armoured figure you steer.
'use strict';

const HERO_BASE = { maxHp: 120, maxMp: 70, speed: 6.1, crit: 0.07, critPower: 1.85, dashes: 1 };
// Figures lean back from the high camera, so faces show and not only the tops of heads.
const CAMERA_LEAN = -0.34;
const DASH = { time: 0.2, speed: 21, rest: 0.95 };

class Hero {
  constructor(rng) {
    Object.assign(this, { x: 0, z: 0, r: 0.42, vx: 0, vz: 0, face: 0, aim: 0, alive: true, level: 1, xp: 0, shards: 0, kills: 0, strikes: 0 });
    Object.assign(this, { cooldown: 0, swing: 9, swingTime: 0.3, sinceSwing: 9, combo: 0, lungeTime: 0, lungeDir: 0, dashTime: 0, dashDir: 0, dashCharges: 1, dashRest: 0, safe: 0, flash: 0, walk: 0, channel: 0, channelTick: 0, castPose: 0, aegis: 0, poolTick: 0 });
    this.skillRest = { nova: 0, comet: 0, spectrum: 0 };
    this.potions = { hp: 2, mp: 2 };
    this.boons = {}; this.bag = [];
    this.gear = { weapon: rollItem(rng, 1, 0, { slot: 'weapon', kind: 'blade', rarity: 0 }), helm: null, armor: null, boots: null, charm: null };
    this.recount(); this.hp = this.stats.maxHp; this.mp = this.stats.maxMp;
  }
  // Rebuilds the stat sheet from level, boons and everything worn.
  recount() {
    const lv = this.level - 1;
    const s = { maxHp: HERO_BASE.maxHp + lv * 6, maxMp: HERO_BASE.maxMp + lv * 4, base: 4 + lv * 1.2, might: 1, haste: 1, crit: HERO_BASE.crit, critPower: HERO_BASE.critPower, speed: HERO_BASE.speed, guard: 0, leech: 0, luck: 0, manaFlow: 1, beamSplit: 2, beamHops: 3, beamPower: 1.25, crystalRest: 1, nova: 1, comets: 1, dashes: HERO_BASE.dashes };
    for (const k in this.boons) for (let i = 0; i < this.boons[k]; i++) BOONS[k].apply(s);
    for (const slot of GEAR_SLOTS) {
      const it = this.gear[slot];
      if (!it) continue;
      const g = it.stats;
      s.base += (it.power || 0) + (g.power || 0); s.maxHp += g.health || 0; s.maxMp += g.mana || 0; s.crit += (g.crit || 0) / 100; s.haste *= 1 + (g.haste || 0) / 100;
      s.speed *= 1 + (g.speed || 0) / 100; s.beamPower *= 1 + (g.beam || 0) / 100; s.guard = 1 - (1 - s.guard) * (1 - Math.min(40, g.guard || 0) / 100);
    }
    if (this.perk('chorus')) s.crystalRest *= 0.5;
    this.stats = s;
    if (this.hp !== undefined) { this.hp = Math.min(this.hp, s.maxHp); this.mp = Math.min(this.mp, s.maxMp); }
  }
  power() { return this.stats.base * this.stats.might; }
  perk(name) { return GEAR_SLOTS.some((s) => this.gear[s] && this.gear[s].perk === name); }
  weaponKind() { return this.gear.weapon.kind; }
  weaponColor() { const r = this.gear.weapon.rarity; return r === 0 ? rgb('#8fe6ff') : RARITIES[r].rgb; }
  xpNeeded() { return Math.round(26 + 19 * (this.level - 1) + 3.2 * (this.level - 1) ** 2); }
  heal(n) { this.hp = Math.min(this.stats.maxHp, this.hp + n); }

  equip(item) {
    const old = this.gear[item.slot], share = this.hp / this.stats.maxHp;
    const at = this.bag.indexOf(item);
    if (at >= 0) this.bag.splice(at, 1);
    this.gear[item.slot] = item;
    if (old) this.bag.push(old);
    this.recount(); this.hp = Math.max(1, Math.round(this.stats.maxHp * share));
  }

  update(game, dt, input) {
    const s = this.stats, tick = (k) => { this[k] = Math.max(0, this[k] - dt); };
    ['cooldown', 'safe', 'flash', 'castPose', 'lungeTime', 'aegis'].forEach(tick);
    for (const k in this.skillRest) this.skillRest[k] = Math.max(0, this.skillRest[k] - dt);
    this.sinceSwing += dt; this.swing += dt;
    this.mp = Math.min(s.maxMp, this.mp + (2.6 + s.maxMp * 0.018) * s.manaFlow * dt);
    if (this.dashCharges < s.dashes) { this.dashRest -= dt; if (this.dashRest <= 0) { this.dashCharges++; this.dashRest = DASH.rest; } }
    this.aim = Math.atan2(game.aimPoint.x - this.x, game.aimPoint.z - this.z);
    let mx = input.moveX, mz = input.moveZ; const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    if (input.taken('dash')) this.dash(game, len > 0.1 ? Math.atan2(mx, mz) : this.aim);
    if (this.dashTime > 0) {
      this.dashTime -= dt; this.vx = Math.sin(this.dashDir) * DASH.speed; this.vz = Math.cos(this.dashDir) * DASH.speed;
      game.effects.spawn({ kind: 'glow', x: this.x, y: 0.7, z: this.z, size: 0.75, life: 0.28, color: this.weaponColor(), power: 0.8 });
      if (this.perk('trail')) game.leaveGlass(this.x, this.z, this.power() * 0.5);
    } else {
      const slow = this.channel > 0 ? 0.35 : this.swing < this.swingTime ? 0.68 : 1, speed = s.speed * slow;
      this.vx = damp(this.vx, mx * speed, 16, dt); this.vz = damp(this.vz, mz * speed, 16, dt);
      if (this.lungeTime > 0) { this.vx += Math.sin(this.lungeDir) * 26 * dt * 4; this.vz += Math.cos(this.lungeDir) * 26 * dt * 4; }
    }
    moveBody(game.floor, game.room, this, this.vx * dt, this.vz * dt, false);
    const pace = Math.hypot(this.vx, this.vz);
    this.walk += pace * dt * 2.1;
    if (pace > 3 && Math.floor(this.walk / Math.PI) !== Math.floor((this.walk - pace * dt * 2.1) / Math.PI)) { game.audio.play('step'); game.effects.puff(this.x, 0.1, this.z, [0.4, 0.38, 0.5], 1, 0.22); }
    const fighting = this.swing < this.swingTime + 0.35 || this.castPose > 0 || this.channel > 0;
    this.face = turnToward(this.face, fighting || pace < 0.6 ? this.aim : Math.atan2(this.vx, this.vz), dt * (fighting ? 26 : 13));
    if (tileAt(game.floor, this.x, this.z) === TILE.pool && this.dashTime <= 0) this.wade(game, dt);
    if (this.channel > 0) channelSpectrum(game, this, dt);
    else if (input.held.attack && this.cooldown <= 0 && this.dashTime <= 0) swingWeapon(game, this);
    for (const id in SKILLS) if (input.taken(id)) castSkill(game, this, id);
    if (input.taken('drinkHp')) this.drink(game, 'hp');
    if (input.taken('drinkMp')) this.drink(game, 'mp');
  }
  dash(game, dir) {
    if (this.dashCharges <= 0 || this.dashTime > 0) return;
    if (this.dashCharges === this.stats.dashes) this.dashRest = DASH.rest;
    this.dashCharges--; this.dashTime = DASH.time; this.dashDir = dir; this.safe = Math.max(this.safe, DASH.time + 0.1);
    game.audio.play('dash'); game.effects.puff(this.x, 0.3, this.z, [0.5, 0.6, 0.8], 5);
  }
  wade(game, dt) {
    this.poolTick -= dt;
    if (this.poolTick > 0) return;
    this.poolTick = 0.5;
    if (game.floor.theme.pool === 'lava') game.hurtHero(6 + game.floor.theme.level, { name: game.floor.theme.hazard, x: this.x, z: this.z });
    else { this.vx *= 0.4; this.vz *= 0.4; game.effects.puff(this.x, 0.2, this.z, [0.3, 0.7, 0.8], 3, 0.25); }
  }
  drink(game, kind) {
    if (this.potions[kind] <= 0 || (kind === 'hp' ? this.hp >= this.stats.maxHp : this.mp >= this.stats.maxMp)) { game.audio.play('deny'); return; }
    this.potions[kind]--; game.audio.play('drink');
    if (kind === 'hp') { const n = Math.round(this.stats.maxHp * 0.45); this.heal(n); game.labels.float(this.x, 2.2, this.z, `+${n}`, '#5cf08a', 1.2); game.effects.healMotes(this.x, this.z, rgb('#5cf08a')); }
    else { this.mp = Math.min(this.stats.maxMp, this.mp + this.stats.maxMp * 0.6); game.effects.healMotes(this.x, this.z, rgb('#4aa8ff'), 'star'); }
  }

  draw(pen, game) {
    const t = game.time, gear = this.gear, pace = clamp(Math.hypot(this.vx, this.vz) / 6, 0, 1.4), step = Math.sin(this.walk) * pace, bob = Math.abs(Math.cos(this.walk)) * 0.07 * pace;
    const plate = gear.armor ? mixRgb(rgb('#eceef2'), RARITIES[gear.armor.rarity].rgb, gear.armor.rarity * 0.11) : rgb('#eef0f4'), gold = rgb('#ffbf3f'), red = rgb('#e0142a'), dark = rgb('#2a2b33'), skin = rgb('#ffcf9f');
    const helm = gear.helm ? mixRgb(rgb('#eef0f5'), RARITIES[gear.helm.rarity].rgb, 0.1 + gear.helm.rarity * 0.08) : rgb('#e6e9f0'), kind = this.weaponKind();
    const s = clamp(this.swing / this.swingTime, 0, 1), swinging = this.swing < this.swingTime + 0.12;
    pen.save().move(this.x, bob, this.z).pitch(CAMERA_LEAN).yaw(this.face).size(1.28).style(this.flash * 5, 0.75, 0.034);
    if (this.dashTime > 0) pen.pitch(0.5);
    for (const side of [-1, 1]) {
      const swingLeg = step * side * 0.32;
      pen.put('soft', side * 0.16, 0.34, swingLeg * 0.5, 0.115, 0.2, 0.13, dark).mat('metal').put('soft', side * 0.17, 0.13, swingLeg + 0.05, 0.145, 0.14, 0.21, gear.boots ? mixRgb(gold, RARITIES[gear.boots.rarity].rgb, 0.45) : rgb('#cfd2da')).mat('matte');
    }
    pen.save().move(0, 0.5, 0).pitch(pace * 0.16).yaw(swinging ? lerp(0.45, -0.5, easeOut(s)) * (kind === 'lance' ? 0.6 : 1) : 0);
    pen.put('skirt', 0, -0.13, 0, 0.36, 0.3, 0.3, red);
    pen.mat('metal').put('soft', 0, 0.3, 0, 0.33, 0.31, 0.25, plate).put('soft', 0, 0.06, 0, 0.3, 0.06, 0.25, gold).put('gem', 0, 0.36, 0.25, 0.09, 0.13, 0.06, rgb('#26d8ff'), 1.6).mat('matte');
    this.drawCloak(pen, t, pace, red);
    // Head: a white helm with a gold crest, a lit visor and a red plume.
    pen.save().move(0, 0.93, 0.02).pitch(-0.16 - pace * 0.08);
    pen.put('soft', 0, -0.06, 0.05, 0.25, 0.2, 0.25, skin).mat('metal').put('dome', 0, 0.0, -0.01, 0.35, 0.36, 0.36, helm).put('soft', 0, -0.03, -0.09, 0.345, 0.2, 0.28, helm).put('ring', 0, 0.02, -0.01, 0.35, 0.36, 0.36, gold);
    pen.mat('matte').put('soft', 0, -0.06, 0.24, 0.21, 0.085, 0.08, rgb('#15161b'));
    for (const e of [-1, 1]) pen.put('pebble', e * 0.09, -0.055, 0.31, 0.042, 0.06, 0.03, rgb('#6ff2ff'), 3);
    pen.mat('metal'); for (const e of [-1, 1]) pen.save().move(e * 0.33, 0.1, -0.02).roll(e * 0.9).yaw(e > 0 ? 0.5 : Math.PI - 0.5).put('ear', 0, 0, 0, 0.32, 0.4, 0.5, gold).back();
    pen.mat('matte').save().move(0, 0.34, 0.12).pitch(-0.9 - pace * 0.25 + Math.sin(t * 6) * 0.04).put('horn', 0, 0, 0, 0.55, 0.62, 0.55, red).put('horn', 0, -0.02, -0.12, 0.45, 0.5, 0.45, rgb('#ff5a4d')).back();
    pen.back();
    pen.mat('metal'); for (const e of [-1, 1]) pen.put('ball', e * 0.39, 0.5, 0, 0.18, 0.16, 0.19, gold).put('ball', e * 0.41, 0.46, 0, 0.14, 0.13, 0.15, plate);
    pen.mat('matte');
    this.drawArms(pen, kind, s, swinging, step, t, plate, skin);
    pen.back().back();
    const shade = this.flash > 0 ? 0.4 : 0.55;
    game.effects.decal('shade', this.x, 0.025, this.z, 0.75, [0, 0, 0], { solid: shade });
    game.effects.decal('ring', this.x, 0.045, this.z, 0.95, rgb('#fff2d0'), { power: 0.4 });
    this.drawOrbit(pen, game);
    if (this.perk('aegis') && this.aegis <= 0) game.effects.sprite('ring', this.x, 0.95, this.z, 1.15, RARITIES[4].rgb, 0.5);
  }
  // The forked cloak: a collar and two long tails that split apart and stream behind.
  drawCloak(pen, t, pace, red) {
    const deep = rgb('#a00f22');
    pen.put('soft', 0, 0.58, -0.14, 0.37, 0.1, 0.17, red);
    for (const e of [-1, 1]) {
      const wave = Math.sin(t * 4.2 + this.walk + e) * 0.07;
      pen.save().move(e * 0.17, 0.6, -0.22).pitch(-0.62 - pace * 0.5 + wave).roll(e * (0.34 + pace * 0.1)).put('drape', 0, 0, 0, 0.31, 1.3, 0.5, red).move(0, -1.22, -0.16).pitch(-0.25 + wave).put('cone', 0, 0.06, -0.04, 0.3, -0.62, 0.07, deep).back();
    }
  }
  // Three crystals circle in an arc behind the shoulders; they flare when a skill is cast.
  drawOrbit(pen, game) {
    const t = game.time, aqua = rgb('#46dcff'), cast = this.castPose > 0 ? 0.7 : 0;
    pen.save().move(this.x, 0, this.z).pitch(CAMERA_LEAN).yaw(this.face).size(1.28).style(0, 0, 0.034).mat('crystal');
    for (let i = -1; i <= 1; i++) {
      const a = i * 0.72 + Math.sin(t * 1.3) * 0.16, y = 1.28 + Math.sin(t * 2.2 + i * 2) * 0.07 + (i ? 0 : 0.24);
      pen.save().move(Math.sin(a) * 0.98, y, -Math.cos(a) * 0.72).yaw(t * 1.5 + i).put('gem', 0, 0, 0, 0.165, 0.365, 0.165, aqua, 0.55 + cast).back();
    }
    pen.back(); pen.style(); game.lights.push({ x: this.x - Math.sin(this.face) * 0.8, y: 1.7, z: this.z - Math.cos(this.face) * 0.8, radius: 2.6, color: aqua, power: 0.5 + cast });
  }
  drawArms(pen, kind, s, swinging, step, t, plate, skin) {
    const right = this.gear.weapon.rarity, two = kind === 'fangs';
    for (const e of two ? [-1, 1] : [-1]) {
      pen.save().move(e * 0.4, 0.42, 0.02);
      if (swinging && kind === 'lance') pen.pitch(1.45).move(0, Math.sin(s * Math.PI) * 0.75, 0);
      else if (swinging && kind === 'maul') pen.pitch(s < 0.4 ? lerp(-0.6, -1.3, s / 0.4) : lerp(-1.3, 1.75, easeOut((s - 0.4) / 0.35)));
      else if (swinging && kind === 'wand') pen.pitch(1.0 - Math.sin(s * Math.PI) * 0.35);
      else if (swinging) { const k = easeOut(s * 1.3), flip = (this.combo === 1) !== (e > 0) ? -1 : 1; pen.yaw(flip * lerp(-1.5, 1.7, k)).pitch(1.32); }
      else if (this.castPose > 0) pen.pitch(2.6); else pen.pitch(kind === 'wand' ? 0.25 : 0.62 - step * 0.3).roll(e * 0.22);
      pen.put('tube', 0, 0.16, 0, 0.075, 0.17, 0.075, rgb('#3a3b45')).mat('metal').put('ball', 0, 0.36, 0, 0.115, 0.12, 0.115, plate).mat('matte');
      pen.save().move(0, 0.38, 0.03); if (!swinging) pen.pitch(kind === 'lance' ? -0.5 : 0.1); drawWeapon(pen, kind, right, t); pen.back();
      pen.back();
    }
    if (!two) pen.save().move(0.4, 0.42, 0.02).pitch(this.castPose > 0 ? 2.5 : -0.3 + step * 0.5).roll(0.25).put('tube', 0, -0.13, 0, 0.075, 0.16, 0.075, rgb('#3a3b45')).mat('metal').put('ball', 0, -0.32, 0.02, 0.115, 0.12, 0.115, plate).mat('matte').back();
  }
}
