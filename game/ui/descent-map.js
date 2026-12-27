// The map of the whole descent, on key M: all four floors in their own colours, what has been walked, where the hero stands and what is left.
'use strict';

const CHART = { w: 1280, h: 800, foot: 142, gap: 12, stretch: 1.2 };

class DescentMap {
  constructor(game) { this.game = game; this.canvas = document.getElementById('map-canvas'); this.open = false; addEventListener('resize', () => { if (this.open) this.draw(); }); }
  toggle(open = !this.open) { this.open = open; document.getElementById('floor-map').hidden = !open; if (open) this.draw(); }

  draw() {
    const c = this.canvas, g = this.g = c.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), { gap, foot } = CHART;
    c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr; const k = Math.min(c.width / CHART.w, c.height / CHART.h);
    g.setTransform(k, 0, 0, k, (c.width - CHART.w * k) / 2, (c.height - CHART.h * k) / 2);
    const w = (CHART.w - gap * 3) / 2, h = (CHART.h - foot - gap * 3) / 2;
    this.game.atlas.forEach((floor, i) => this.drawFloor(floor, gap + (i % 2) * (w + gap), gap + (i > 1 ? h + gap : 0), w, h));
    this.drawTotals(CHART.h - foot, foot);
  }
  text(str, x, y, size, color, align = 'left', ink = '#08090b') {
    const g = this.g; g.font = `900 ${size}px ${LABEL_FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = ink; g.lineWidth = size * 0.2; g.strokeText(str, x, y); g.fillStyle = color; g.fillText(str, x, y);
  }

  drawFloor(floor, x, y, w, h) {
    const g = this.g, { game } = this, here = floor === game.floor, ink = FLOOR_INKS[floor.index], seen = floor.rooms.filter((r) => r.seen).length;
    const back = g.createLinearGradient(0, y, 0, y + h); back.addColorStop(0, ink.deep); back.addColorStop(1, '#0b0c0f');
    g.fillStyle = back; g.fillRect(x, y, w, h); g.lineWidth = here ? 7 : 3; g.strokeStyle = here ? '#ffffff' : ink.line; g.strokeRect(x + g.lineWidth / 2, y + g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
    g.fillStyle = ink.bright; g.fillRect(x + 12, y + 12, 52, 52); this.text(`${floor.index + 1}`, x + 38, y + 40, 44, '#ffffff', 'center');
    this.text(FLOOR_NAMES[floor.index], x + 76, y + 40, 35, ink.bright); this.text(`${seen}/${floor.rooms.length}`, x + w - 16, y + 42, 50, '#ffffff', 'right');
    this.drawRooms(floor, ink, x + 14, y + 74, w - 28, h - 96);
  }
  // Every room of the plan the hero walks, drawn a little larger than life: bright once seen, dark until then.
  drawRooms(floor, ink, x, y, w, h) {
    const g = this.g, { game } = this, { rooms } = floor, k = CHART.stretch, side = (r) => Math.min(r.w, 22) * k / 2, deep = (r) => Math.min(r.d, 15) * k / 2;
    const x0 = Math.min(...rooms.map((r) => r.cx - side(r))), x1 = Math.max(...rooms.map((r) => r.cx + side(r))), z0 = Math.min(...rooms.map((r) => r.cz - deep(r))), z1 = Math.max(...rooms.map((r) => r.cz + deep(r)));
    const sx = Math.min(w / (x1 - x0), 4.4), sz = Math.min(h / (z1 - z0), 4.4), px = (v) => x + w / 2 + (v - (x0 + x1) / 2) * sx, pz = (v) => y + h / 2 + (v - (z0 + z1) / 2) * sz;
    for (const l of floor.links) {
      const a = rooms[l.a], b = rooms[l.b]; g.lineWidth = 13; g.strokeStyle = a.seen && b.seen ? ink.line : ink.dim; g.beginPath(); g.moveTo(px(a.cx), pz(a.cz)); g.lineTo(px(b.cx), pz(b.cz)); g.stroke();
    }
    for (const r of rooms) {
      const rw = side(r) * 2 * sx, rh = deep(r) * 2 * sz, rx = px(r.cx) - rw / 2, ry = pz(r.cz) - rh / 2, kind = ROOM_KINDS[r.kind], goal = r.kind === 'portal' || r.kind === 'boss', at = (vx, vz) => [px(r.cx + (vx - r.cx) * k), pz(r.cz + (vz - r.cz) * k)];
      g.fillStyle = r.seen ? ink.mark : '#0b0c0f'; g.fillRect(rx - 2, ry + 9, rw + 4, rh); g.fillStyle = r.seen ? ink.bright : ink.dim; g.fillRect(rx, ry, rw, rh);
      if (r.seen) {
        g.save(); g.beginPath(); g.rect(rx, ry, rw, rh); g.clip(); g.fillStyle = ink.pool;
        for (const p of r.pools) { const [ax, az] = at(p.x0, p.z0), [bx, bz] = at(p.x1, p.z1); g.fillRect(ax, az, bx - ax, bz - az); }
        if (r.kind === 'battle') { g.fillStyle = ink.mark; for (const p of r.pillars) { const [ax, az] = at(p.x, p.z); g.fillRect(ax - 4, az - 4, 8, 8); }
        g.lineWidth = 2.5; g.strokeStyle = ink.mark; for (const q of r.crystals) { const [ax, az] = at(q.x, q.z); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(ax, az - 10); g.lineTo(ax + 7, az); g.lineTo(ax, az + 10); g.lineTo(ax - 7, az); g.closePath(); g.stroke(); g.fill(); } }
        g.restore();
      }
      g.lineWidth = 4; g.strokeStyle = goal ? kind.color : r.seen ? '#ffffff' : ink.line; if (!r.seen && !goal) g.setLineDash([7, 6]); g.strokeRect(rx, ry, rw, rh); g.setLineDash([]);
      const size = Math.min(rw, rh) * (goal ? 0.98 : 0.8);
      if (goal || r.kind !== 'battle' && r.seen) g.drawImage(iconCanvas(kind.icon, goal || !r.seen ? kind.color : ink.mark), px(r.cx) - size / 2, pz(r.cz) - size / 2, size, size);
      else if (!r.seen) this.text('?', px(r.cx), pz(r.cz) + 2, size * 0.8, ink.line, 'center');
      if (r.kind === 'boss') this.text(KORUNDRAX.name.split(',')[0].toUpperCase(), px(r.cx) - rw / 2 - 12, pz(r.cz) + 2, 42, '#ff5a52', 'right');
    }
    for (const l of floor.links) if (l.lock) { const a = rooms[l.a], b = rooms[l.b], q = 34; g.drawImage(iconCanvas('shut', l.lock === 'gold' ? '#ffcf3a' : '#cb6bff'), (px(a.cx) + px(b.cx)) / 2 - q / 2, (pz(a.cz) + pz(b.cz)) / 2 - q / 2, q, q); }
    if (floor === game.floor) this.drawHero(px(game.hero.x), pz(game.hero.z));
  }
  drawHero(x, y) {
    const g = this.g, q = 33; g.save(); g.translate(x, y); g.shadowColor = '#ffffff'; g.shadowBlur = 26; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, q + 5, 0, TAU); g.fill(); g.shadowBlur = 0;
    g.beginPath(); g.arc(0, 0, q, 0, TAU); g.clip(); g.drawImage(document.getElementById('portrait'), -q, -q, q * 2, q * 2); g.restore();
  }

  drawTotals(y, h) {
    const t = this.game.tally(), list = [[`${t.seen}/${t.rooms}`, 'Rooms', 1.2], [`${t.floor}/${t.floors}`, 'Floors', 0.92], [`${t.met}/${t.species}`, 'Species', 0.92], [`${RARITIES.length}`, 'Rarities', 0.86], [`${Object.keys(KORUNDRAX.attacks).length}`, 'Boss phases', 1.1]];
    const unit = CHART.w / list.reduce((sum, [, , k]) => sum + k, 0); let x = 0;
    for (const [n, word, k] of list) { this.text(n, x + unit * k / 2, y + h * 0.36, 88, '#ffd24a', 'center'); this.text(word, x + unit * k / 2, y + h * 0.83, 34, '#ffffff', 'center'); x += unit * k; }
  }
}
