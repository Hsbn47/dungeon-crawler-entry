// Text pinned to the world: damage numbers, monster health bars, door signs, loot names, prompts. Kept few and kept whole.
'use strict';

const LABEL_FONT = '"Inter Display", "Segoe UI", Inter, Roboto, "Helvetica Neue", Arial, sans-serif';
const LABEL_LIMITS = { numbers: 7, criticals: 2, lootNames: 3, merge: 0.32 };

class WorldLabels {
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d'); this.floats = []; this.panels = []; this.panelRest = 0; }
  // Blows that land on one monster in quick succession add up in one number, and only a handful are shown at a time.
  damage(m, amount, critical, o) {
    const last = this.floats.find((f) => f.of === m && f.age < LABEL_LIMITS.merge && !f.blocked === !o.blocked);
    if (last) { last.sum += amount; last.text = `${last.sum}`; last.age = Math.min(last.age, 0.06); if (critical) { this.makeCritical(last); this.thinOut(); } return; }
    const color = o.blocked ? '#c2c6cc' : o.kind === 'beam' ? toHex(mixRgb(o.color || [1, 1, 1], [1, 1, 1], 0.35)) : o.kind === 'magic' ? '#ffd9a0' : '#ffffff';
    const f = { of: m, sum: amount, x: m.x + (Math.random() - 0.5) * m.r * 0.6, y: m.spec.boss ? 4.3 : m.height * LOOM + (m.elite ? 1.95 : 0.75), z: m.z, vx: (Math.random() - 0.5) * 34, vy: -118, px: 0, py: 0, age: 0, life: 0.8, text: `${amount}`, color, size: o.blocked ? 20 : 29, critical: false, blocked: o.blocked, tag: '' };
    if (critical) this.makeCritical(f);
    this.floats.push(f); this.thinOut();
  }
  makeCritical(f) { Object.assign(f, { critical: true, size: 44, color: '#ffcf3a', life: 1.05, vx: f.vx * 0.4 }); }
  // Past the limit the oldest numbers leave, and older criticals step down to plain gold numbers.
  thinOut() {
    const numbers = this.floats.filter((f) => f.of), gold = numbers.filter((f) => f.critical);
    for (const f of gold.slice(0, Math.max(0, gold.length - LABEL_LIMITS.criticals))) Object.assign(f, { critical: false, size: 31, color: '#ffe27a' });
    for (const f of numbers.slice(0, Math.max(0, numbers.length - LABEL_LIMITS.numbers))) this.floats.splice(this.floats.indexOf(f), 1);
  }
  float(x, y, z, text, color, scale = 1) { this.floats.push({ x, y, z, vx: 0, vy: -52, px: 0, py: 0, age: 0, life: 1.1 + scale * 0.25, text, color, size: 21 * scale, critical: false, tag: '' }); }
  update(dt) { this.floats = this.floats.filter((f) => { f.age += dt; f.px += f.vx * dt; f.py += f.vy * dt; f.vy += (f.critical ? 260 : 210) * dt * (f.vx ? 1 : 0.35); return f.age < f.life; }); }

  text(str, x, y, size, color, o = {}) {
    const g = this.g; g.font = `${o.weight || 900} ${size}px ${LABEL_FONT}`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = o.ink || '#101114'; g.lineWidth = Math.max(3, size * 0.2); g.strokeText(str, x, y); g.fillStyle = color; g.fillText(str, x, y);
  }
  plate(x, y, w, h, cut, fill, line) {
    const g = this.g; g.beginPath(); g.moveTo(x - w / 2 + cut, y - h / 2); g.lineTo(x + w / 2 - cut, y - h / 2); g.lineTo(x + w / 2, y); g.lineTo(x + w / 2 - cut, y + h / 2); g.lineTo(x - w / 2 + cut, y + h / 2); g.lineTo(x - w / 2, y); g.closePath();
    g.fillStyle = fill; g.fill(); g.lineWidth = 2; g.strokeStyle = line; g.stroke();
  }

  draw(game) {
    const c = this.canvas, g = this.g, dpr = Math.min(2, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    if (game.state === 'title') return;
    this.k = Math.min(w / 1280, h / 800); this.cam = game.camera;
    this.signFoot = 0; if (game.room) for (const side in game.room.gates) this.drawDoorSign(game, game.room.gates[side]);
    if (game.room && game.room.kind === 'portal') this.drawPortalSign(game);
    this.drawLootNames(game);
    for (const m of game.monsters) this.drawHealth(m);
    if (game.near) this.drawPrompt(game, game.near);
    this.drawFloats();
  }
  // The sign over a door says what waits behind it, or which key it wants.
  drawDoorSign(game, gate) {
    const to = game.floor.rooms[gate.to], kind = ROOM_KINDS[to.kind], p = this.cam.project(gate.x, gate.side === 's' ? 1.9 : 3.2, gate.z), k = this.k, g = this.g, s = 24 * k, W = this.canvas.clientWidth, H = this.canvas.clientHeight;
    if (p.behind || p.x < -40 || p.x > W + 40 || p.y < -90 * k || p.y > H + 60) return;
    // A sign near the edge slides in until all of it shows, and steps aside for the HUD.
    p.x = clamp(p.x, 62 * k, W - 62 * k); p.y = clamp(p.y, 44 * k, H - 120 * k); for (const b of this.hudBoxes()) if (p.x > b.x0 - 50 * k && p.x < b.x1 + 50 * k && p.y > b.y0 - 34 * k && p.y < b.y1 + 34 * k) p.y = p.y < H / 2 ? b.y1 + 36 * k : b.y0 - 58 * k;
    const lock = gate.link.lock, color = lock === 'gold' ? '#ffcf3a' : lock === 'violet' ? '#cb6bff' : kind.color;
    g.globalAlpha = to.cleared && to.seen && !lock ? 0.55 : 1; g.save(); g.translate(p.x, p.y);
    g.beginPath(); g.moveTo(0, -s * 1.25); g.lineTo(s * 1.25, 0); g.lineTo(0, s * 1.25); g.lineTo(-s * 1.25, 0); g.closePath(); g.shadowColor = color; g.shadowBlur = 16 * k; g.fillStyle = 'rgba(17,18,21,.9)'; g.fill(); g.shadowBlur = 0; g.lineWidth = 3 * k; g.strokeStyle = color; g.stroke();
    g.drawImage(iconCanvas(lock ? 'shut' : kind.icon, color), -s * 0.66, -s * 0.68, s * 1.32, s * 1.32); g.restore();
    this.text(lock ? `${kind.label} (locked)` : kind.label, p.x, p.y + s * 1.62, 15 * k, color, { weight: 800 }); g.globalAlpha = 1;
  }
  // Over the portal: where it leads.
  drawPortalSign(game) {
    const t = game.room.things.find((q) => q.kind === 'portal'), k = this.k, g = this.g, p = this.cam.project(t.x, 4.3, t.z); if (p.behind || game.near === t || game.hud.bannerLeft > 0) return;
    const y = Math.max(p.y, 112 * k); this.signFoot = y + 52 * k; this.signX = p.x; this.plate(p.x, y, 372 * k, 50 * k, 16 * k, 'rgba(14,16,20,.9)', ROOM_KINDS.portal.color); this.text(`Portal to floor ${game.floor.index + 2}`, p.x, y + 1, 32 * k, ROOM_KINDS.portal.color);
  }
  // Boxes of the HUD panels now on screen, in pixels, so names can keep clear of them.
  hudBoxes() {
    if (--this.panelRest > 0) return this.panels;
    this.panelRest = 12; this.panels = [];
    for (const id of ['hero-panel', 'progress', 'chain-call', 'quest-panel', 'minimap-panel', 'skill-bar', 'inventory-dock', 'loot-panel', 'boss-bar', 'wordmark']) {
      const el = document.getElementById(id); if (!el || (id === 'loot-panel' && !el.classList.contains('shown'))) continue;
      const b = id === 'loot-panel' ? { left: el.offsetLeft, top: el.offsetTop, right: el.offsetLeft + el.offsetWidth, bottom: el.offsetTop + el.offsetHeight, width: el.offsetWidth } : el.getBoundingClientRect(); if (b.width) this.panels.push({ x0: b.left - 8, y0: b.top - 8, x1: b.right + 8, y1: b.bottom + 8 });
    }
    return this.panels;
  }
  // Names only what matters: the finest and nearest pieces, moved clear of each other, of the HUD and of the screen's edge.
  drawLootNames(game) {
    const { hero } = game, k = this.k, g = this.g, W = this.canvas.clientWidth, H = this.canvas.clientHeight, taken = [...this.hudBoxes()];
    const near = game.drops.filter((d) => d.kind === 'gear' && dist2d(d.x, d.z, hero.x, hero.z) < 9).sort((a, b) => (dist2d(a.x, a.z, hero.x, hero.z) - a.item.rarity * 2) - (dist2d(b.x, b.z, hero.x, hero.z) - b.item.rarity * 2)).slice(0, LABEL_LIMITS.lootNames);
    for (const d of near) {
      const p = this.cam.project(d.x, d.y + 1.95, d.z), r = RARITIES[d.item.rarity]; if (p.behind || p.x < 0 || p.x > W || p.y < 0 || p.y > H) continue;
      g.font = `900 ${27 * k}px ${LABEL_FONT}`; const w = g.measureText(d.item.name).width + 52 * k, h = 58 * k; let x = clamp(p.x, w / 2 + 12, W - w / 2 - 12), y = clamp(p.y, h, H - h - 14);
      for (let tries = 0; tries < 8; tries++) { const hit = taken.find((b) => x - w / 2 < b.x1 && x + w / 2 > b.x0 && y - h / 2 < b.y1 && y + h / 2 > b.y0); if (!hit) break; if (hit.x0 > W * 0.6 && hit.x1 > W - 30) x = hit.x0 - w / 2 - 4; else if (hit.x1 < W * 0.4 && hit.x0 < 30) x = hit.x1 + w / 2 + 4; else y = y < H / 2 ? hit.y1 + h / 2 + 4 : hit.y0 - h / 2 - 4; }
      taken.push({ x0: x - w / 2 - 4, y0: y - h / 2 - 4, x1: x + w / 2 + 4, y1: y + h / 2 + 4 });
      this.plate(x, y, w, h, 14 * k, 'rgba(14,15,18,.92)', r.hex); this.text(d.item.name, x, y - 9 * k, 27 * k, r.hex); this.text(`${r.name} ${d.item.slot}`, x, y + 16 * k, 18 * k, '#ffffff', { weight: 800 });
    }
  }
  drawHealth(m) {
    if (m.spec.boss || !m.alive || m.spawning > 0.2 || (m.kind === 'snapchest' && m.state === 'enter')) return;
    const p = this.cam.project(m.x, m.y + m.height * LOOM + (m.elite ? 0.75 : 0.3), m.z), k = this.k, g = this.g, w = (m.elite ? 124 : 54 + Math.min(34, m.maxHp * 0.12)) * k, h = (m.elite ? 13 : 10) * k, x = p.x - w / 2;
    if (p.behind) return;
    // The keeper's name stays below the portal's sign.
    const y = m.elite && Math.abs(p.x - this.signX) < 260 * k ? Math.max(p.y, this.signFoot) : p.y;
    g.fillStyle = '#101114'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = '#3a2a28'; g.fillRect(x, y, w, h);
    g.fillStyle = '#ffe9c0'; g.fillRect(x, y, w * clamp(m.shown, 0, 1), h); const t = clamp(m.hp / m.maxHp, 0, 1);
    g.fillStyle = m.elite ? '#ffa02e' : '#f0443a'; g.fillRect(x, y, w * t, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y, w * t, h * 0.38);
    if (m.ward > 0) { g.fillStyle = '#5cc0ff'; g.fillRect(x, y - 5 * k, w * (m.ward / m.wardMax), 4 * k); }
    if (m.elite) this.text(m.name, p.x, y - 15 * k, 19 * k, ELITE_AFFIXES[m.elite].color, { weight: 800 });
    if (m.stun > 0.1 && !this.floats.some((f) => f.of === m)) this.text('dazed', p.x, y + h + 9 * k, 12 * k, '#ffe98a', { weight: 700 });
  }
  drawPrompt(game, t) {
    const p = this.cam.project(t.x, t.kind === 'portal' ? 4.3 : 2.5, t.z), k = this.k, g = this.g, str = thingPrompt(t);
    g.font = `800 ${18 * k}px ${LABEL_FONT}`; const w = g.measureText(str).width + 74 * k;
    this.plate(p.x, p.y, w, 34 * k, 12 * k, 'rgba(17,18,21,.92)', '#ffcf5a'); g.fillStyle = '#ffcf5a'; g.fillRect(p.x - w / 2 + 16 * k, p.y - 11 * k, 22 * k, 22 * k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1a1712'; g.fillText('E', p.x - w / 2 + 27 * k, p.y + 1);
    g.fillStyle = '#fff6df'; g.fillText(str, p.x + 14 * k, p.y + 1);
  }
  drawFloats() {
    const g = this.g, k = this.k;
    for (const f of this.floats) {
      const p = this.cam.project(f.x, f.y, f.z), t = f.age / f.life, pop = f.age < 0.12 ? easeBack(f.age / 0.12) : 1, size = f.size * k * (f.critical ? 1.25 - 0.25 * Math.min(1, f.age / 0.2) : 1) * Math.max(0.2, pop), x = p.x + f.px * k, y = p.y + f.py * k;
      if (p.behind) continue;
      g.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
      if (f.critical) this.drawCritical(f, x, y, size); else this.text(f.text, x, y, size, f.color);
      g.globalAlpha = 1;
    }
  }
  // A critical is a larger number cast in gold, underlined by one stroke of light, with a small word beneath.
  drawCritical(f, x, y, size) {
    y -= size * 0.42;
    const g = this.g, wide = size * (0.42 + f.text.length * 0.3), gold = g.createLinearGradient(0, y - size * 0.45, 0, y + size * 0.45);
    gold.addColorStop(0, '#fffbe6'); gold.addColorStop(0.5, '#ffd84a'); gold.addColorStop(1, '#f08a1c');
    this.text(f.text, x, y, size, gold);
    const line = g.createLinearGradient(x - wide, 0, x + wide, 0); line.addColorStop(0, 'rgba(255,216,74,0)'); line.addColorStop(0.5, '#fff1b8'); line.addColorStop(1, 'rgba(255,216,74,0)');
    g.fillStyle = line; g.fillRect(x - wide, y + size * 0.5, wide * 2, Math.max(2, size * 0.05));
    this.text('CRITICAL', x, y + size * 0.74, size * 0.3, '#ffe9a8', { weight: 800 });
  }
}
