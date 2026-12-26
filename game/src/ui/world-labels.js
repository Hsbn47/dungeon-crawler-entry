// Text pinned to the world: leaping damage numbers, monster health bars, door signs, loot names, prompts.
'use strict';

const LABEL_FONT = '"Inter Display", "Segoe UI", Inter, Roboto, "Helvetica Neue", Arial, sans-serif';

class WorldLabels {
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d'); this.floats = []; }
  damage(m, amount, critical, o) {
    const color = o.blocked ? '#a9b4d8' : critical ? '#ffd12e' : o.kind === 'beam' ? '#7df3ff' : o.kind === 'magic' ? '#dca0ff' : '#ffffff';
    this.floats.push({ x: m.x + (Math.random() - 0.5) * m.r, y: Math.min(m.height, 4.2) + 0.15, z: m.z, vx: (Math.random() - 0.5) * 70, vy: critical ? -165 : -130, px: 0, py: 0, age: 0, life: critical ? 1.05 : 0.75, text: `${amount}`, color, size: critical ? 46 : o.blocked ? 20 : 28, critical, tag: critical ? 'CRITICAL' : o.blocked ? 'blocked' : '' });
    if (this.floats.length > 70) this.floats.shift();
  }
  float(x, y, z, text, color, scale = 1) { this.floats.push({ x, y, z, vx: 0, vy: -52, px: 0, py: 0, age: 0, life: 1.1 + scale * 0.25, text, color, size: 21 * scale, critical: false, tag: '' }); }
  update(dt) { this.floats = this.floats.filter((f) => { f.age += dt; f.px += f.vx * dt; f.py += f.vy * dt; f.vy += (f.critical ? 260 : 210) * dt * (f.vx ? 1 : 0.35); return f.age < f.life; }); }

  text(str, x, y, size, color, o = {}) {
    const g = this.g; g.font = `${o.weight || 900} ${size}px ${LABEL_FONT}`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = o.ink || '#0e0622'; g.lineWidth = Math.max(3, size * 0.2); g.strokeText(str, x, y); g.fillStyle = color; g.fillText(str, x, y);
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
    if (game.room) for (const side in game.room.gates) this.drawDoorSign(game, game.room.gates[side]);
    for (const d of game.drops) if (d.kind === 'gear') this.drawLootName(d);
    for (const m of game.monsters) this.drawHealth(m);
    if (game.near) this.drawPrompt(game, game.near);
    this.drawFloats();
  }
  // The sign over a door says what waits behind it, or which key it wants.
  drawDoorSign(game, gate) {
    const to = game.floor.rooms[gate.to], kind = ROOM_KINDS[to.kind], p = this.cam.project(gate.x, gate.side === 's' ? 1.9 : 3.75, gate.z), k = this.k, g = this.g;
    if (p.behind) return;
    const s = 27 * k, lock = gate.link.lock, color = lock === 'gold' ? '#ffcf3a' : lock === 'violet' ? '#cb6bff' : kind.color;
    g.globalAlpha = to.cleared && to.seen && !lock ? 0.55 : 1; g.save(); g.translate(p.x, p.y);
    g.beginPath(); g.moveTo(0, -s * 1.25); g.lineTo(s * 1.25, 0); g.lineTo(0, s * 1.25); g.lineTo(-s * 1.25, 0); g.closePath(); g.shadowColor = color; g.shadowBlur = 16 * k; g.fillStyle = 'rgba(20,11,48,.92)'; g.fill(); g.shadowBlur = 0; g.lineWidth = 3 * k; g.strokeStyle = color; g.stroke();
    g.drawImage(iconCanvas(lock ? 'shut' : kind.icon, color), -s * 0.66, -s * 0.68, s * 1.32, s * 1.32); g.restore();
    this.text(lock ? `${kind.label} (locked)` : kind.label, p.x, p.y + s * 1.62, 15 * k, color, { weight: 800 }); g.globalAlpha = 1;
  }
  drawLootName(d) {
    const p = this.cam.project(d.x, d.y + 1.75, d.z), r = RARITIES[d.item.rarity], k = this.k;
    if (p.behind) return;
    const g = this.g; g.font = `800 ${16 * k}px ${LABEL_FONT}`; const w = g.measureText(d.item.name).width + 34 * k;
    this.plate(p.x, p.y, w, 25 * k, 9 * k, 'rgba(16,8,40,.86)', r.hex); g.fillStyle = r.hex; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.item.name, p.x, p.y + 1);
  }
  drawHealth(m) {
    if (m.spec.boss || !m.alive || m.spawning > 0.2 || (m.kind === 'snapchest' && m.state === 'enter')) return;
    const p = this.cam.project(m.x, m.y + m.height + (m.elite ? 0.75 : 0.28), m.z), k = this.k, g = this.g, w = (m.elite ? 124 : 54 + Math.min(34, m.maxHp * 0.12)) * k, h = (m.elite ? 13 : 10) * k, x = p.x - w / 2, y = p.y;
    if (p.behind) return;
    g.fillStyle = '#0e0622'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = '#4a2140'; g.fillRect(x, y, w, h);
    g.fillStyle = '#ffe9c0'; g.fillRect(x, y, w * clamp(m.shown, 0, 1), h); const t = clamp(m.hp / m.maxHp, 0, 1);
    g.fillStyle = m.elite ? '#ff9a2e' : '#ff3d5e'; g.fillRect(x, y, w * t, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y, w * t, h * 0.38);
    if (m.ward > 0) { g.fillStyle = '#5cc0ff'; g.fillRect(x, y - 5 * k, w * (m.ward / m.wardMax), 4 * k); }
    if (m.elite) this.text(m.name, p.x, y - 15 * k, 19 * k, ELITE_AFFIXES[m.elite].color, { weight: 800 });
    if (m.stun > 0.1) this.text('dazed', p.x, y + h + 9 * k, 12 * k, '#ffe98a', { weight: 700 });
  }
  drawPrompt(game, t) {
    const p = this.cam.project(t.x, t.kind === 'portal' ? 4.3 : 2.5, t.z), k = this.k, g = this.g, str = thingPrompt(t);
    g.font = `800 ${18 * k}px ${LABEL_FONT}`; const w = g.measureText(str).width + 74 * k;
    this.plate(p.x, p.y, w, 34 * k, 12 * k, 'rgba(16,8,40,.92)', '#ffcf5a'); g.fillStyle = '#ffcf5a'; g.fillRect(p.x - w / 2 + 16 * k, p.y - 11 * k, 22 * k, 22 * k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1a0f38'; g.fillText('E', p.x - w / 2 + 27 * k, p.y + 1);
    g.fillStyle = '#fff6df'; g.fillText(str, p.x + 14 * k, p.y + 1);
  }
  drawFloats() {
    const g = this.g, k = this.k;
    for (const f of this.floats) {
      const p = this.cam.project(f.x, f.y, f.z), t = f.age / f.life, pop = f.age < 0.12 ? easeBack(f.age / 0.12) : 1, size = f.size * k * (f.critical ? 1.35 - 0.35 * Math.min(1, f.age / 0.2) : 1) * Math.max(0.2, pop), x = p.x + f.px * k, y = p.y + f.py * k;
      if (p.behind) continue;
      g.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
      if (f.critical) {
        g.save(); g.translate(x, y); g.rotate(-0.12 + f.px * 0.002); g.beginPath();
        for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, r = size * (i % 2 ? 0.75 : 1.28 + 0.2 * Math.sin(i * 7)); g.lineTo(Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.85); }
        g.closePath(); g.fillStyle = 'rgba(255,60,40,.82)'; g.fill(); g.lineWidth = 3 * k; g.strokeStyle = '#ffe27a'; g.stroke(); g.restore();
      }
      this.text(f.text, x, y, size, f.color);
      if (f.tag) this.text(f.tag, x, y - size * 0.78, size * (f.critical ? 0.36 : 0.55), f.critical ? '#fff2c0' : '#a9b4d8', { weight: 800 });
      g.globalAlpha = 1;
    }
  }
}
