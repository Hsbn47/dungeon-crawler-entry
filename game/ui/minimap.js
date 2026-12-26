// The floor as a map: explored rooms, what waits next door, locks and keys, in a corner panel or full screen.
'use strict';

class Minimap {
  constructor(game) { this.game = game; this.small = document.getElementById('minimap'); this.big = document.getElementById('map-canvas'); this.rest = 0; this.open = false; }
  toggle(open = !this.open) { this.open = open; document.getElementById('floor-map').hidden = !open; if (open) this.drawBig(); }
  update(dt) { this.rest -= dt; if (this.rest > 0 || this.game.state === 'title') return; this.rest = 0.08; this.drawRooms(this.small, 0, 0, this.small.width, this.small.height, false); if (this.open) this.drawBig(); }

  // A room is known once seen, and rumoured once a neighbour of it has been seen.
  known(r) { return r.seen ? 2 : r.neighbors.some((n) => this.game.floor.rooms[n].seen) ? 1 : 0; }

  drawRooms(canvas, ox, oy, w, h, large) {
    const g = canvas.getContext('2d'), { floor, hero, monsters, drops, time } = this.game; if (!large) g.clearRect(0, 0, canvas.width, canvas.height);
    const shown = floor.rooms.filter((r) => large || this.known(r)), pad = large ? 6 : 5;
    const x0 = Math.min(...shown.map((r) => r.x0)) - pad, x1 = Math.max(...shown.map((r) => r.x1)) + pad, z0 = Math.min(...shown.map((r) => r.z0)) - pad, z1 = Math.max(...shown.map((r) => r.z1)) + pad;
    const s = Math.min(w / (x1 - x0), h / (z1 - z0), large ? 99 : 6.2), px = (x) => ox + w / 2 + (x - (x0 + x1) / 2) * s, pz = (z) => oy + h / 2 + (z - (z0 + z1) / 2) * s;
    for (const hall of floor.halls) {
      const a = floor.rooms[hall.link.a], b = floor.rooms[hall.link.b];
      if (!a.seen && !b.seen) continue;
      g.fillStyle = hall.link.lock ? (hall.link.lock === 'gold' ? '#c99a1e' : '#9a3fe0') : '#9d8fd8'; g.fillRect(px(hall.x0) - 1, pz(hall.z0) - 1, (hall.x1 - hall.x0) * s + 2, (hall.z1 - hall.z0) * s + 2);
    }
    for (const r of floor.rooms) {
      const k = this.known(r), here = r === this.game.room, kind = ROOM_KINDS[r.kind], x = px(r.x0), y = pz(r.z0), rw = r.w * s, rh = r.d * s;
      if (!k && !large) continue;
      if (!k) { g.strokeStyle = 'rgba(160,140,230,.25)'; g.setLineDash([6, 6]); g.lineWidth = 2; g.strokeRect(x, y, rw, rh); g.setLineDash([]); continue; }
      const fill = g.createLinearGradient(x, y, x, y + rh); fill.addColorStop(0, k === 2 ? (r.cleared ? '#7465c4' : '#b0486a') : '#33275f'); fill.addColorStop(1, k === 2 ? (r.cleared ? '#4d3f9a' : '#7a2a52') : '#241a48');
      g.fillStyle = fill; g.fillRect(x, y, rw, rh); g.lineWidth = here ? (large ? 6 : 5) : large ? 3.5 : 2.5; g.strokeStyle = here ? '#ffffff' : k === 2 ? kind.color : '#6a5ab0'; g.strokeRect(x, y, rw, rh);
      if (large && k === 2) { g.fillStyle = '#3ad6ff'; for (const c of r.crystals) { g.fillStyle = c.hue ? '#c07bff' : '#5ce4ff'; g.beginPath(); g.arc(px(c.x), pz(c.z), 0.45 * s, 0, TAU); g.fill(); } g.fillStyle = 'rgba(20,10,50,.5)'; for (const p of r.pillars) g.fillRect(px(p.x) - 0.5 * s, pz(p.z) - 0.5 * s, s, s); g.fillStyle = floor.theme.pool === 'lava' ? '#ff7a2a' : '#2fb8e0'; for (const p of r.pools) g.fillRect(px(p.x0), pz(p.z0), (p.x1 - p.x0) * s, (p.z1 - p.z0) * s); }
      const icon = Math.min(rw, rh) * (large ? 0.62 : 0.84);
      if (r.kind !== 'battle' || !r.cleared) { g.globalAlpha = k === 2 && r.cleared && r.kind !== 'portal' ? 0.75 : 1; g.drawImage(iconCanvas(kind.icon, kind.color), x + rw / 2 - icon / 2, y + rh / 2 - icon / 2 - (large ? rh * 0.08 : 0), icon, icon); g.globalAlpha = 1; }
      if (large) { g.font = `800 ${Math.round(1.45 * s)}px ${LABEL_FONT}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#120828'; g.strokeText(kind.label, x + rw / 2, y + rh - 0.7 * s); g.fillStyle = kind.color; g.fillText(kind.label, x + rw / 2, y + rh - 0.7 * s); }
    }
    for (const l of floor.halls) if (l.link.lock && (floor.rooms[l.link.a].seen || floor.rooms[l.link.b].seen)) { const q = large ? 3.4 * s : 26; g.drawImage(iconCanvas('shut', l.link.lock === 'gold' ? '#ffcf3a' : '#cb6bff'), px((l.x0 + l.x1) / 2) - q / 2, pz((l.z0 + l.z1) / 2) - q / 2, q, q); }
    for (const d of drops) if (d.kind.startsWith('key') || d.kind === 'gear') { const c = d.kind === 'gear' ? RARITIES[d.item.rarity].hex : d.kind === 'keyGold' ? '#ffcf3a' : '#cb6bff', q = d.kind === 'gear' ? (large ? 1.8 * s : 15) : large ? 3 * s : 26; if (d.kind === 'gear') { g.fillStyle = c; g.beginPath(); g.moveTo(px(d.x), pz(d.z) - q / 2); g.lineTo(px(d.x) + q / 2, pz(d.z)); g.lineTo(px(d.x), pz(d.z) + q / 2); g.lineTo(px(d.x) - q / 2, pz(d.z)); g.fill(); } else g.drawImage(iconCanvas('key', c), px(d.x) - q / 2, pz(d.z) - q / 2, q, q); }
    for (const m of monsters) { g.fillStyle = m.elite ? '#ffb02e' : '#ff4a5e'; g.beginPath(); g.arc(px(m.x), pz(m.z), (m.spec.boss ? 2.2 : m.elite ? 1.3 : 0.85) * Math.max(s, 5), 0, TAU); g.fill(); }
    const q = (large ? 1.5 : 1.7) * Math.max(s, 5); g.save(); g.translate(px(hero.x), pz(hero.z)); g.rotate(Math.PI - hero.face); g.fillStyle = '#ffffff'; g.strokeStyle = '#120828'; g.lineWidth = 3; g.shadowColor = '#5cf0ff'; g.shadowBlur = 14 + 6 * Math.sin(time * 5); g.beginPath(); g.moveTo(0, -q); g.lineTo(q * 0.72, q * 0.8); g.lineTo(0, q * 0.4); g.lineTo(-q * 0.72, q * 0.8); g.closePath(); g.stroke(); g.fill(); g.restore();
  }

  drawBig() {
    const c = this.big, floor = this.game.floor, dpr = Math.min(2, window.devicePixelRatio || 1); c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr;
    const g = c.getContext('2d'), u = c.width / 1152; g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = 'rgba(24,12,60,.94)'; g.strokeStyle = '#ffcf5a'; g.lineWidth = 4 * u; const cut = 26 * u, W = c.width - 6 * u, H = c.height - 6 * u, o = 3 * u;
    g.beginPath(); g.moveTo(o + cut, o); g.lineTo(W - cut, o); g.lineTo(W, o + cut); g.lineTo(W, H - cut); g.lineTo(W - cut, H); g.lineTo(o + cut, H); g.lineTo(o, H - cut); g.lineTo(o, o + cut); g.closePath(); g.fill(); g.stroke();
    g.textAlign = 'center'; g.fillStyle = '#ffe9b0'; g.font = `700 ${46 * u}px Cambria, Caladea, Georgia, serif`; g.fillText(FLOOR_NAMES[floor.index], c.width / 2, 58 * u);
    const seen = floor.rooms.filter((r) => r.seen).length; g.font = `700 ${21 * u}px ${LABEL_FONT}`; g.fillStyle = '#cbbcff'; g.fillText(`Floor ${floor.index + 1} of ${FLOOR_NAMES.length}   ${seen} of ${floor.rooms.length} rooms explored`, c.width / 2, 90 * u);
    this.drawRooms(c, 24 * u, 100 * u, c.width - 48 * u, c.height - 160 * u, true);
    const legend = [['vault', 'needs Gold Key'], ['portal', 'needs Violet Key'], ['elite', 'holds the Violet Key'], ['shrine', 'free upgrade'], ['spring', 'full heal']]; g.textAlign = 'left'; g.font = `700 ${18 * u}px ${LABEL_FONT}`;
    legend.forEach(([k, text], i) => { const x = (44 + i * 218) * u, y = c.height - 34 * u; g.drawImage(iconCanvas(ROOM_KINDS[k].icon, ROOM_KINDS[k].color), x, y - 17 * u, 30 * u, 30 * u); g.fillStyle = ROOM_KINDS[k].color; g.fillText(text, x + 36 * u, y + 5 * u); });
  }
}
