// Shared maths: scalars, angles, a seeded random stream, colours and 4x4 matrices.
'use strict';

const TAU = Math.PI * 2;

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function damp(a, b, rate, dt) { return a + (b - a) * (1 - Math.exp(-rate * dt)); }
function smooth01(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function easeOut(t) { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t) * (1 - t); }
function easeBack(t) { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
function dist2d(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }

function angleDelta(from, to) {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
function turnToward(from, to, step) {
  const d = angleDelta(from, to);
  return Math.abs(d) <= step ? to : from + Math.sign(d) * step;
}
// Distance from point P to the segment AB on the ground plane.
function segmentDistance(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const len = dx * dx + dz * dz || 1e-6;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / len, 0, 1);
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}

class Rng {
  constructor(seed) { this.state = (seed >>> 0) || 1; }
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  chance(p) { return this.next() < p; }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  weighted(entries) {
    let total = 0;
    for (const e of entries) total += e[1];
    let roll = this.next() * total;
    for (const e of entries) { roll -= e[1]; if (roll <= 0) return e[0]; }
    return entries[entries.length - 1][0];
  }
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
}

// '#rrggbb' to linear-light [r, g, b], cached because models ask for the same few colours every frame.
const colorCache = new Map();
function rgb(hex) {
  let c = colorCache.get(hex);
  if (c === undefined) {
    const n = parseInt(hex.slice(1), 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2));
    colorCache.set(hex, c);
  }
  return c;
}
// Back from light to a CSS colour, for the canvases that draw labels and maps.
function toHex(c) { return `#${c.map((v) => Math.round(clamp(Math.pow(v, 1 / 2.2), 0, 1) * 255).toString(16).padStart(2, '0')).join('')}`; }
function mixRgb(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }

function matMultiply(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
function matPerspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2);
  const o = new Float32Array(16);
  o[0] = f / aspect; o[5] = f; o[10] = (far + near) / (near - far); o[11] = -1; o[14] = (2 * far * near) / (near - far);
  return o;
}
function matOrtho(half, near, far) {
  const o = new Float32Array(16);
  o[0] = 1 / half; o[5] = 1 / half; o[10] = -2 / (far - near); o[14] = -(far + near) / (far - near); o[15] = 1;
  return o;
}
function matLookAt(eye, at, up) {
  let zx = eye[0] - at[0], zy = eye[1] - at[1], zz = eye[2] - at[2];
  let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
  let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
  l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]), -(yx * eye[0] + yy * eye[1] + yz * eye[2]), -(zx * eye[0] + zy * eye[1] + zz * eye[2]), 1,
  ]);
}
