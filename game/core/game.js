// The run itself: floors, the frame loop, rewards, and how a run is won or lost.
'use strict';

const SAVE_KEY = 'shatterlume.run';

class Game extends Combat {
  constructor(canvas, labelCanvas) {
    super();
    this.renderer = new Renderer(canvas); this.camera = new ChaseCamera(); this.effects = new Effects(); this.audio = new SoundBox();
    this.input = new Input(canvas); this.labels = new WorldLabels(labelCanvas); this.flow = new FlowField(); this.lights = [];
    this.hud = new Hud(this); this.minimap = new Minimap(this); this.chart = new DescentMap(this); this.menus = new Menus(this);
    this.time = 0; this.state = 'title'; this.aimPoint = { x: 0, z: 0 }; this.flowRest = 0; this.last = 0; this.fps = 60;
    this.input.onAction = (a) => this.menus.onAction(a);
    this.newRun(Math.floor(Math.random() * 1e9), true);
  }

  newRun(seed, idle = false) {
    this.seed = seed; this.rng = new Rng(seed); this.hero = new Hero(this.rng); this.elapsed = 0; this.pendingBoons = 0; this.over = false; this.boss = null;
    this.atlas = FLOOR_THEMES.map((theme, i) => planFloor(i, seed)); this.met = new Set(); this.chain = null;
    this.enterFloor(0);
    if (!idle) { this.state = 'play'; this.hud.refreshGear(); this.save(); }
  }
  enterFloor(index) {
    if (this.floor) for (const r of [...this.floor.rooms, ...this.floor.halls]) this.renderer.freeRoom(r.mesh);
    const floor = this.floor = this.atlas[index] = planFloor(index, this.seed); paintCrystals(floor.theme);
    for (const r of floor.rooms) { stockRoom(this, r); r.mesh = this.renderer.uploadRoom(buildRoomMesh(r, floor.theme)); }
    for (const h of floor.halls) { h.mesh = this.renderer.uploadRoom(buildHallMesh(h, floor.theme)); h.rect = new Float32Array([h.x0 - 9, h.z0 - 9, h.x1 + 9, h.z1 + 9]); h.rosette = new Float32Array(4); h.brook = new Float32Array(3); }
    this.resetCombat(); this.effects.clear(); this.drops = []; this.room = null; this.audio.mood = 'calm'; this.audio.root = [45, 43, 47, 40][index];
    const start = floor.rooms[0], h = this.hero;
    h.x = start.cx; h.z = start.cz + 1.5; h.vx = h.vz = 0; h.safe = 1; this.camera.snapTo(h.x, h.z);
    start.reveal = 1;
    this.banner(FLOOR_NAMES[index], `Floor ${index + 1} of ${FLOOR_NAMES.length}`, 2.6);
  }
  // How far the run has come: floors reached, rooms walked and species met, each out of all there are.
  tally() {
    const rooms = this.atlas.flatMap((f) => f.rooms), species = Object.values(BESTIARY).filter((s) => !s.boss);
    return { floor: this.floor.index + 1, floors: this.atlas.length, seen: rooms.filter((r) => r.seen).length, rooms: rooms.length, met: this.met.size, species: species.length };
  }
  descend() {
    if (this.leaving) return;
    this.leaving = true; this.audio.play('portal'); this.whiteFlash = 1.1; this.hero.safe = 2;
    this.after(0.55, () => { this.leaving = false; this.enterFloor(this.floor.index + 1); this.whiteFlash = 0.8; this.save(); });
  }
  enteredRoom(room) { if (room.kind !== 'start' && room.cleared) this.banner(ROOM_KINDS[room.kind].label, '', 1.3); }

  // Autosave at the top of each floor, so closing the tab costs a floor and not the run.
  save() {
    const h = this.hero, keep = { seed: this.seed, floor: this.floor.index, elapsed: this.elapsed, met: [...this.met], seen: this.atlas.map((f) => f.rooms.filter((r) => r.seen).map((r) => r.id)), hero: { level: h.level, xp: h.xp, hp: h.hp, mp: h.mp, shards: h.shards, kills: h.kills, potions: h.potions, boons: h.boons, bag: h.bag, gear: h.gear } };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(keep)); } catch { /* private windows may refuse storage */ }
  }
  loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; } }
  clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* nothing kept */ } }
  resumeRun(keep) {
    this.newRun(keep.seed, true); Object.assign(this.hero, keep.hero); this.elapsed = keep.elapsed; this.hero.recount();
    for (let i = 0; i < keep.floor; i++) for (const id of (keep.seen || [])[i] || []) this.atlas[i].rooms[id].seen = true;
    this.met = new Set(keep.met); this.enterFloor(keep.floor); this.state = 'play'; this.hud.refreshGear();
  }

  addMonster(kind, x, z, o = {}) { const m = new Monster(kind, x, z, o.level || this.floor.theme.level, o); this.monsters.push(m); if (!m.spec.boss) this.met.add(kind); this.effects.lay('rune', x, z, m.r * 2.2, rgb(m.spec.hue || '#ffffff'), 0.8, { y: 0.06, power: 1.5 }); this.effects.spray(8, x, 0.4, z, rgb(m.spec.hue || '#ffffff'), 3); return m; }
  breakUrn(room, u) {
    room.urns.splice(room.urns.indexOf(u), 1); this.audio.play('chomp');
    this.effects.spray(12, u.x, 0.5, u.z, rgb(u.style ? '#e0805a' : '#b47a48'), 4.5, { particle: { kind: 'splinter', size: 0.2, power: 0.9, solid: 1, life: 0.6 } }); this.effects.puff(u.x, 0.3, u.z, [0.4, 0.35, 0.4], 4, 0.4);
    const roll = this.rng.next();
    if (roll < 0.45) this.drops.push(makeDrop('shard', u.x, u.z)); else if (roll < 0.49) this.drops.push(makeDrop('potionHp', u.x, u.z)); else if (roll < 0.53) this.drops.push(makeDrop('potionMp', u.x, u.z));
  }
  dropFrom(m) { this.drops.push(...rollMonsterDrops(this, m)); }
  gainXp(n) {
    const h = this.hero; h.xp += n;
    while (h.xp >= h.xpNeeded()) {
      h.xp -= h.xpNeeded(); h.level++; this.pendingBoons++; h.recount(); h.heal(h.stats.maxHp * 0.2); h.mp = h.stats.maxMp;
      this.audio.play('level'); this.labels.float(h.x, 2.8, h.z, `LEVEL ${h.level}`, '#ffe27a', 1.7); this.effects.healMotes(h.x, h.z, rgb('#ffd95a'), 'star'); this.effects.lay('shock', h.x, h.z, 3.4, rgb('#ffd95a'), 0.7, { y: 0.1, grow: 1, sweep: true, power: 2.4 });
      this.effects.ray([h.x, 0, h.z], [h.x, 7, h.z], 1.1, rgb('#ffd95a'), 0.9);
    }
  }
  heroFell(from) { this.over = true; this.audio.play('lose'); this.audio.mood = 'calm'; this.effects.shatter(this.hero.x, 1, this.hero.z, rgb('#ff4a6a'), 40); this.clearSave(); this.after(1.4, () => this.menus.showEnd(false, from)); }
  bossFell(m) {
    this.over = true; this.boss = null; this.audio.play('win'); this.audio.mood = 'calm'; this.hitStop(0.35); this.camera.shake(1); this.whiteFlash = 0.8; this.clearSave();
    for (const o of this.monsters) if (o !== m && o.alive) { o.alive = false; this.effects.shatter(o.x, 0.8, o.z, rgb(o.spec.hue), 14); }
    for (let i = 0; i < 9; i++) this.after(i * 0.16, () => { this.effects.shatter(m.x + Math.random() * 5 - 2.5, 1 + Math.random() * 4, m.z + Math.random() * 3 - 1.5, CRYSTAL_COLORS[i % 2], 30); this.audio.play('crack'); this.camera.shake(0.4); });
    this.room.fighting = false; this.room.cleared = true; this.after(2.6, () => this.menus.showEnd(true));
  }
  banner(title, sub = '', seconds = 1.8) { this.hud.showBanner(title, sub, seconds); }

  // Advances the world by dt; rendering is separate so tests can run the rules alone.
  step(dt) {
    this.time += dt; this.input.update(dt);
    if (this.state !== 'play') return;
    if (this.freeze > 0) { this.freeze -= dt; dt *= 0.06; }
    this.elapsed += dt;
    const hero = this.hero;
    if (hero.alive) hero.update(this, dt, this.input);
    trackRooms(this, dt);
    if (this.room) {
      this.flowRest -= dt;
      if (this.flowRest <= 0 && this.monsters.length) { this.flowRest = 0.22; this.flow.rebuild(this.floor, this.room, hero.x, hero.z); }
      if (hero.alive) updateEncounter(this, this.room, dt);
      updateCrystals(this.room, dt);
    }
    this.updateCombat(dt); updateDrops(this, dt); this.effects.update(dt); this.labels.update(dt);
    this.near = hero.alive ? nearestThing(this) : null;
    if (this.near && this.input.taken('use')) THINGS[this.near.kind].use(this, this.near, this.room);
    if (this.pendingBoons > 0 && hero.alive && !this.over && !(this.room && this.room.fighting)) { this.pendingBoons--; this.menus.offerBoon(`Level ${hero.level - this.pendingBoons}`, 'Choose an upgrade'); }
  }

  frameCamera(dt) {
    const h = this.hero, r = this.room, k = r ? (r.kind === 'boss' ? 0.4 : 0.34) : 0;
    const lean = this.state === 'play' ? 0.07 : 0, x = h.x + (this.aimPoint.x - h.x) * lean, z = h.z + (this.aimPoint.z - h.z) * lean;
    this.camera.wantDistance = r && r.kind === 'boss' ? 25 : r && r.fighting ? 20.5 : 19;
    if (!this.shot) this.camera.update(dt, r ? lerp(x, r.cx, k) : x, r ? lerp(z, r.cz, k) : z, this.renderer.canvas.clientWidth, this.renderer.canvas.clientHeight);
    this.aimPoint = this.camera.groundPoint(this.input.mouse.x, this.input.mouse.y);
  }
  drawFrame() {
    const { floor, camera, effects } = this, pen = this.renderer.pen, f = camera.focus;
    pen.resetFrame(); this.renderer.glassPen.resetFrame(); effects.beginFrame(); this.lights.length = 0;
    const inSight = (r) => r.reveal > 0.02 && r.x1 > f[0] - 24 && r.x0 < f[0] + 24 && r.z1 > f[2] - 19 && r.z0 < f[2] + 15;
    const rooms = floor.rooms.filter(inSight), halls = floor.halls.filter(inSight);
    for (const r of rooms) {
      drawRoomScenery(pen, r, this);
      for (const side in r.gates) drawGate(pen, r.gates[side], this);
      for (const c of r.crystals) drawCrystal(pen, c, this);
      for (const t of r.things) drawThing(pen, t, this);
      if (r.mimic) { pen.save().move(r.mimic.x, 0, r.mimic.z).style(0, 0.3, 0.036).size(1.15); drawChest(pen, 0, 3); pen.back(); lightPillar(this, r.mimic.x, r.mimic.z, RARITIES[3].rgb, 0.7); effects.decal('rune', r.mimic.x, 0.045, r.mimic.z, 1.35, RARITIES[3].rgb, { power: 1.1, turn: this.time * 0.4 }); this.lights.push({ x: r.mimic.x, y: 1.3, z: r.mimic.z + 0.5, radius: 5, color: RARITIES[3].rgb, power: 3 }); }
    }
    for (const d of this.drops) drawDrop(pen, d, this);
    for (const m of this.monsters) m.draw(pen, this);
    if (this.hero.alive) this.hero.draw(pen, this);
    this.lights.push({ x: this.hero.x, y: 3.4, z: this.hero.z + 1.6, radius: 9, color: rgb('#ffdcae'), power: 1.5, priority: 8 });
    this.drawCombat(pen); effects.emit(this.lights);
    const low = clamp(1 - this.hero.hp / this.hero.stats.maxHp / 0.3, 0, 1) * (0.35 + 0.15 * Math.sin(this.time * 5));
    this.renderer.render({ camera, rooms: [...rooms, ...halls], theme: floor.theme, effects, lights: this.lights, time: this.time, hurt: Math.max(this.hurtGlow, this.state === 'play' ? low : 0), flash: this.whiteFlash * 0.7 });
    this.labels.draw(this);
  }
  frame(now) {
    const ms = Math.min(200, now - this.last); this.last = now; const dt = Math.min(0.05, ms / 1000);
    this.fps = lerp(this.fps, 1000 / Math.max(ms, 1), 0.06);
    this.step(dt); this.frameCamera(dt); this.drawFrame(); this.hud.update(dt); this.minimap.update(dt); this.audio.updateMusic();
    this.renderer.watchFrameRate(ms);
  }
  start() { const loop = (now) => { this.frame(now); requestAnimationFrame(loop); }; requestAnimationFrame((now) => { this.last = now; loop(now); }); }
}
