// Who can stand where: walls, shut gates, pillars, pools, and the flow field monsters follow around them.
'use strict';

function tileAt(floor, x, z) {
  const tx = Math.floor(x), tz = Math.floor(z);
  return tx < 0 || tz < 0 || tx >= floor.w || tz >= floor.d ? TILE.rock : floor.tiles[tz * floor.w + tx];
}
function gateAt(floor, x, z) {
  for (const r of floor.rooms) for (const side in r.gates) { const g = r.gates[side]; if (g.across ? Math.abs(x - g.x) < 0.8 && Math.abs(z - g.z) < GATE_HALF + 0.5 : Math.abs(z - g.z) < 0.8 && Math.abs(x - g.x) < GATE_HALF + 0.5) return g; }
  return null;
}
function isSolid(floor, x, z, avoidPools) {
  const t = tileAt(floor, x, z);
  if (t === TILE.rock) return true;
  if (t === TILE.gate) { const g = gateAt(floor, x, z); return !!g && g.shut > 0.35; }
  return avoidPools && t === TILE.pool;
}

// Slides a circle through the floor: each axis alone against tiles, easing round door corners, then out of round obstacles.
function moveBody(floor, room, body, dx, dz, avoidPools) {
  const r = body.r * 0.8;
  const free = (x, z) => !isSolid(floor, x - r, z - r, avoidPools) && !isSolid(floor, x + r, z - r, avoidPools) && !isSolid(floor, x - r, z + r, avoidPools) && !isSolid(floor, x + r, z + r, avoidPools);
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.4));
  let hit = false;
  for (let i = 0; i < steps; i++) {
    const sx = dx / steps, sz = dz / steps, ease = Math.hypot(sx, sz) * 0.8;
    if (free(body.x + sx, body.z)) body.x += sx;
    else { hit = true; if (Math.abs(sx) > Math.abs(sz)) for (const e of [-1, 1]) if (free(body.x + sx, body.z + e * 0.5) && free(body.x, body.z + e * ease)) { body.z += e * ease; break; } }
    if (free(body.x, body.z + sz)) body.z += sz;
    else { hit = true; if (Math.abs(sz) > Math.abs(sx)) for (const e of [-1, 1]) if (free(body.x + e * 0.5, body.z + sz) && free(body.x + e * ease, body.z)) { body.x += e * ease; break; } }
  }
  if (room) for (const list of [room.blocks, room.urns]) for (const b of list) {
    const gap = b.r + body.r, ox = body.x - b.x, oz = body.z - b.z, d = Math.hypot(ox, oz);
    if (d < gap && d > 1e-4) { const nx = b.x + ox / d * gap, nz = b.z + oz / d * gap; if (free(nx, nz)) { body.x = nx; body.z = nz; } hit = true; }
  }
  return hit;
}

function lineIsClear(floor, room, ax, az, bx, bz, width = 0.3) {
  const d = dist2d(ax, az, bx, bz), n = Math.ceil(d / 0.5);
  for (let i = 1; i < n; i++) if (isSolid(floor, lerp(ax, bx, i / n), lerp(az, bz, i / n), true)) return false;
  return !room.blocks.some((b) => segmentDistance(b.x, b.z, ax, az, bx, bz) < b.r + width);
}

// Breadth-first distances to the hero over the room's tiles; monsters walk downhill.
class FlowField {
  rebuild(floor, room, tx, tz) {
    this.room = room;
    const w = room.w, d = room.d, dist = this.dist = new Int16Array(w * d).fill(-1);
    const blocked = new Uint8Array(w * d);
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
      const px = room.x0 + x + 0.5, pz = room.z0 + z + 0.5;
      if (isSolid(floor, px, pz, true) || room.blocks.some((b) => dist2d(b.x, b.z, px, pz) < b.r + 0.35)) blocked[z * w + x] = 1;
    }
    const sx = clamp(Math.floor(tx - room.x0), 0, w - 1), sz = clamp(Math.floor(tz - room.z0), 0, d - 1), queue = [sz * w + sx];
    dist[queue[0]] = 0;
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i], x = c % w, z = (c - x) / w;
      for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + ox, nz = z + oz, n = nz * w + nx;
        if (nx >= 0 && nz >= 0 && nx < w && nz < d && !blocked[n] && dist[n] < 0) { dist[n] = dist[c] + 1; queue.push(n); }
      }
    }
  }
  direction(x, z) {
    const r = this.room, w = r.w, d = r.d, cx = Math.floor(x - r.x0), cz = Math.floor(z - r.z0);
    let best = null, low = Infinity;
    for (let oz = -1; oz <= 1; oz++) for (let ox = -1; ox <= 1; ox++) {
      const nx = cx + ox, nz = cz + oz;
      if ((!ox && !oz) || nx < 0 || nz < 0 || nx >= w || nz >= d) continue;
      const v = this.dist[nz * w + nx];
      if (v >= 0 && v + (ox && oz ? 0.4 : 0) < low) { low = v + (ox && oz ? 0.4 : 0); best = [r.x0 + nx + 0.5 - x, r.z0 + nz + 0.5 - z]; }
    }
    return best;
  }
}
