// ModelPen: a turtle with a matrix stack that stamps coloured mesh instances into one batch per mesh.
'use strict';

const PEN_FLOATS = 20;

class ModelPen {
  constructor(meshNames) {
    this.batches = {};
    for (const name of meshNames) this.batches[name] = { data: new Float32Array(PEN_FLOATS * 64), count: 0 };
    this.m = new Float32Array(12);
    this.stack = [];
    this.resetFrame();
  }
  resetFrame() {
    for (const k in this.batches) this.batches[k].count = 0;
    this.stack.length = 0;
    this.home();
    this.style();
  }
  // Shared look of the parts that follow: hit flash, rim light and ink width.
  style(flash = 0, rim = 0, ink = 0) { this.flash = flash; this.rim = rim; this.ink = ink; this.material = 0; return this; }
  home() { const m = this.m; m.fill(0); m[0] = m[5] = m[10] = 1; return this; }
  save() { this.stack.push(this.m.slice()); return this; }
  back() { this.m = this.stack.pop(); return this; }
  move(x, y, z) {
    const m = this.m;
    for (let r = 0; r < 12; r += 4) m[r + 3] += m[r] * x + m[r + 1] * y + m[r + 2] * z;
    return this;
  }
  size(x, y = x, z = x) {
    const m = this.m;
    for (let r = 0; r < 12; r += 4) { m[r] *= x; m[r + 1] *= y; m[r + 2] *= z; }
    return this;
  }
  // Turns: yaw about Y, pitch about X, roll about Z.
  yaw(a) { return this.turn(2, 0, a); }
  pitch(a) { return this.turn(1, 2, a); }
  roll(a) { return this.turn(0, 1, a); }
  turn(i, j, a) {
    const m = this.m, c = Math.cos(a), s = Math.sin(a);
    for (let r = 0; r < 12; r += 4) { const p = m[r + i], q = m[r + j]; m[r + i] = p * c + q * s; m[r + j] = q * c - p * s; }
    return this;
  }
  mat(name) { this.material = MATERIAL[name]; return this; }
  // Stamp `mesh` at an offset with a size, a colour and a glow, leaving the pen where it was.
  put(mesh, x, y, z, sx, sy, sz, color, glow = 0) {
    const b = this.batches[mesh];
    if ((b.count + 1) * PEN_FLOATS > b.data.length) { const bigger = new Float32Array(b.data.length * 2); bigger.set(b.data); b.data = bigger; }
    // A single negative size would turn the mesh inside out; pair it so it becomes a half turn instead.
    if (sx * sy * sz < 0) { if (sy < 0) sz = -sz; else sx = -sx; }
    const d = b.data, m = this.m;
    let o = b.count++ * PEN_FLOATS;
    for (let r = 0; r < 12; r += 4) {
      d[o++] = m[r] * sx; d[o++] = m[r + 1] * sy; d[o++] = m[r + 2] * sz;
      d[o++] = m[r + 3] + m[r] * x + m[r + 1] * y + m[r + 2] * z;
    }
    d[o++] = color[0]; d[o++] = color[1]; d[o++] = color[2]; d[o++] = glow;
    d[o++] = this.flash; d[o++] = this.material; d[o++] = this.rim; d[o] = this.ink;
    return this;
  }
  // World position of a point in the pen's current frame.
  where(x = 0, y = 0, z = 0) {
    const m = this.m;
    return [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];
  }
}
