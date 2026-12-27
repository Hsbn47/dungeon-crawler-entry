// The floor in the corner: explored rooms, what waits next door, locks and keys, monsters, drops and the hero.
'use strict';

class Minimap {
  constructor(game) { this.game = game; this.canvas = document.getElementById('minimap'); this.rest = 0; }
  update(dt) { this.rest -= dt; if (this.rest > 0 || this.game.state === 'title') return; this.rest = 0.08; this.draw(); }

  // A room is known once seen, and rumoured once a neighbour of it has been seen.
  known(r) { return r.seen ? 2 : r.neighbors.some((n) => this.game.floor.rooms[n].seen) ? 1 : 0; }

  draw() {
    const g = this.canvas.getContext('2d'), { width: w, height: h } = this.canvas, { floor, hero, monsters, drops, time } = this.game, ink = FLOOR_INKS[floor.index]; g.clearRect(0, 0, w, h);
    const shown = floor.rooms.filter((r) => this.known(r)), pad = 2;
    const x0 = Math.min(...shown.map((r) => r.x0)) - pad, x1 = Math.max(...shown.map((r) => r.x1)) + pad, z0 = Math.min(...shown.map((r) => r.z0)) - pad, z1 = Math.max(...shown.map((r) => r.z1)) + pad;
    const s = Math.min(w / (x1 - x0), h / (z1 - z0), 9), px = (x) => w / 2 + (x - (x0 + x1) / 2) * s, pz = (z) => h / 2 + (z - (z0 + z1) / 2) * s;
    for (const hall of floor.halls) {
      const a = floor.rooms[hall.link.a], b = floor.rooms[hall.link.b];
      if (!a.seen && !b.seen) continue;
      g.fillStyle = hall.link.lock ? (hall.link.lock === 'gold' ? '#c99a1e' : '#9a3fe0') : ink.line; g.fillRect(px(hall.x0) - 1, pz(hall.z0) - 1, (hall.x1 - hall.x0) * s + 2, (hall.z1 - hall.z0) * s + 2);
    }
    for (const r of floor.rooms) {
      const k = this.known(r), here = r === this.game.room, kind = ROOM_KINDS[r.kind], x = px(r.x0), y = pz(r.z0), rw = r.w * s, rh = r.d * s;
      if (!k) continue;
      g.fillStyle = k < 2 ? '#22242a' : r.cleared ? ink.bright : '#a8483c'; g.fillRect(x, y, rw, rh); g.lineWidth = here ? 8 : 4; g.strokeStyle = here ? '#ffffff' : k === 2 ? ink.line : '#8b8e96'; g.strokeRect(x, y, rw, rh);
      const icon = Math.min(rw, rh) * 0.86;
      if (!here && (r.kind !== 'battle' || !r.cleared)) g.drawImage(iconCanvas(kind.icon, k === 2 && r.cleared && r.kind !== 'portal' ? ink.mark : kind.color), x + rw / 2 - icon / 2, y + rh / 2 - icon / 2, icon, icon);
    }
    for (const l of floor.halls) if (l.link.lock && (floor.rooms[l.link.a].seen || floor.rooms[l.link.b].seen)) { const q = 40; g.drawImage(iconCanvas('shut', l.link.lock === 'gold' ? '#ffcf3a' : '#cb6bff'), px((l.x0 + l.x1) / 2) - q / 2, pz((l.z0 + l.z1) / 2) - q / 2, q, q); }
    for (const d of drops) if (d.kind.startsWith('key') || d.kind === 'gear') { const c = d.kind === 'gear' ? RARITIES[d.item.rarity].hex : d.kind === 'keyGold' ? '#ffcf3a' : '#cb6bff', q = d.kind === 'gear' ? 24 : 40; if (d.kind === 'gear') { g.fillStyle = c; g.beginPath(); g.moveTo(px(d.x), pz(d.z) - q / 2); g.lineTo(px(d.x) + q / 2, pz(d.z)); g.lineTo(px(d.x), pz(d.z) + q / 2); g.lineTo(px(d.x) - q / 2, pz(d.z)); g.fill(); } else g.drawImage(iconCanvas('key', c), px(d.x) - q / 2, pz(d.z) - q / 2, q, q); }
    for (const m of monsters) { g.fillStyle = m.elite ? '#ffb02e' : '#ff4a5e'; g.beginPath(); g.arc(px(m.x), pz(m.z), (m.spec.boss ? 2.2 : m.elite ? 1.3 : 0.85) * s, 0, TAU); g.fill(); }
    const q = 2.1 * s; g.save(); g.translate(px(hero.x), pz(hero.z)); g.rotate(Math.PI - hero.face); g.fillStyle = '#ffffff'; g.strokeStyle = '#101114'; g.lineWidth = 3; g.shadowColor = '#fff2c8'; g.shadowBlur = 14 + 6 * Math.sin(time * 5); g.beginPath(); g.moveTo(0, -q); g.lineTo(q * 0.72, q * 0.8); g.lineTo(0, q * 0.4); g.lineTo(-q * 0.72, q * 0.8); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
}
