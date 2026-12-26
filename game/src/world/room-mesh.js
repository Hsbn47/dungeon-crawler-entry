// Turns a planned room or hall into stone: paved floor, brick walls with openings, caps and sunken pools.
'use strict';

const WALL_TALL = 3.1, WALL_LOW = 0.5, WALL_DEEP = -3.4;

class StoneMason {
  constructor() { this.v = []; }
  quad(a, b, c, d, n, tone, mat) { for (const p of [a, b, c, a, c, d]) this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], tone[0], tone[1], tone[2], mat); }
  floor(x0, z0, x1, z1, y, mat, tone = [1, 1, 1]) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], tone, mat); }
  // An upright block; faces are named so hidden ones can be skipped.
  box(x0, y0, z0, x1, y1, z1, faces, tone = [1, 1, 1], cap = [1.18, 1.14, 1.2]) {
    const B = MATERIAL.brick;
    if (faces.includes('s')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], tone, B);
    if (faces.includes('n')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], tone, B);
    if (faces.includes('e')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], tone, B);
    if (faces.includes('w')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], tone, B);
    if (faces.includes('t')) this.floor(x0, z0, x1, z1, y1, MATERIAL.cap, cap);
  }
  finish() { return new Float32Array(this.v); }
}

function buildRoomMesh(room, theme) {
  const m = new StoneMason(), { x0, x1, z0, z1, gates } = room, H = room.kind === 'boss' ? 4.4 : WALL_TALL;
  m.floor(x0, z0, x1, z1, 0, MATERIAL.flagstone);
  const gz = gates.e || gates.w ? (gates.e || gates.w).z : 0;
  const run = (lo, hi, gate, at, put) => { if (!gate) return put(lo, hi); put(lo, at - GATE_HALF); put(at + GATE_HALF, hi); };
  run(x0 - 1, x1 + 1, gates.n, room.cx, (a, b) => { m.box(a, WALL_DEEP, z0 - 1, b, H, z0, 'sewt'); m.box(a, H, z0 - 1.12, b, H + 0.22, z0 + 0.12, 'sewt', [1.25, 1.2, 1.3], [1.35, 1.3, 1.4]); m.box(a, 0, z0, b, 0.34, z0 + 0.16, 'sewt', [0.9, 0.85, 0.95]); });
  if (gates.n) m.box(room.cx - GATE_HALF, 2.75, z0 - 1, room.cx + GATE_HALF, H + 0.22, z0 + 0.12, 'st', [1.2, 1.15, 1.25]);
  if (gates.n) m.floor(room.cx - GATE_HALF, z0 - 1, room.cx + GATE_HALF, z0, 0, MATERIAL.flagstone);
  run(z0, z1, gates.w, gz, (a, b) => { m.box(x0 - 1, WALL_DEEP, a, x0, H * 0.74, b, 'snewt'); });
  run(z0, z1, gates.e, gz, (a, b) => { m.box(x1, WALL_DEEP, a, x1 + 1, H * 0.74, b, 'snewt'); });
  for (const g of [gates.w, gates.e]) if (g) m.floor(g.x - 0.5, g.z - GATE_HALF, g.x + 0.5, g.z + GATE_HALF, 0, MATERIAL.flagstone);
  run(x0 - 1, x1 + 1, gates.s, room.cx, (a, b) => { m.box(a, WALL_DEEP, z1, b, WALL_LOW, z1 + 0.8, 'snewt'); });
  if (gates.s) m.floor(room.cx - GATE_HALF, z1, room.cx + GATE_HALF, z1 + 1, 0, MATERIAL.flagstone);
  const liquid = MATERIAL[theme.pool];
  for (const p of room.pools) {
    m.floor(p.x0, p.z0, p.x1, p.z1, 0.06, liquid);
    const rim = 0.16, y = 0.17, tone = [1.1, 1.05, 1.15];
    m.box(p.x0 - rim, 0, p.z0 - rim, p.x1 + rim, y, p.z0, 'snewt', tone); m.box(p.x0 - rim, 0, p.z1, p.x1 + rim, y, p.z1 + rim, 'snewt', tone);
    m.box(p.x0 - rim, 0, p.z0, p.x0, y, p.z1, 'ewt', tone); m.box(p.x1, 0, p.z0, p.x1 + rim, y, p.z1, 'ewt', tone);
  }
  return m.finish();
}

function buildHallMesh(hall) {
  const m = new StoneMason(), { x0, x1, z0, z1, across } = hall;
  if (across) {
    m.floor(x0 + 1, z0, x1 - 1, z1, 0, MATERIAL.flagstone);
    m.box(x0 + 1, WALL_DEEP, z0 - 0.7, x1 - 1, 1.3, z0, 'st'); m.box(x0 + 1, WALL_DEEP, z1, x1 - 1, WALL_LOW, z1 + 0.7, 'snt');
  } else {
    m.floor(x0, z0 + 1, x1, z1 - 1, 0, MATERIAL.flagstone);
    m.box(x0 - 0.7, WALL_DEEP, z0 + 1, x0, 0.9, z1 - 1, 'ewst'); m.box(x1, WALL_DEEP, z0 + 1, x1 + 0.7, 0.9, z1 - 1, 'ewst');
  }
  return m.finish();
}
