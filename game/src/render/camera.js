// The tilted overhead camera: follows the hero, leans toward the aim, shakes on impact, maps screen to floor.
'use strict';

class ChaseCamera {
  constructor() {
    this.focus = [0, 0, 0]; this.eye = [0, 0, 0]; this.right = [1, 0, 0]; this.up = [0, 1, 0];
    this.pitch = 0.94; this.distance = 19; this.wantDistance = 19; this.fov = 0.62; this.shadowHalf = 17;
    this.trauma = 0; this.seed = 0; this.matrix = new Float32Array(16); this.w = 1; this.h = 1;
  }
  snapTo(x, z) { this.focus[0] = x; this.focus[2] = z; }
  shake(amount) { this.trauma = Math.min(1, this.trauma + amount); }
  update(dt, targetX, targetZ, w, h) {
    this.focus[0] = damp(this.focus[0], targetX, 7, dt);
    this.focus[2] = damp(this.focus[2], targetZ, 7, dt);
    this.distance = damp(this.distance, this.wantDistance, 3, dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.9); this.seed += dt * 34;
    this.w = w; this.h = h;
    const s = this.trauma * this.trauma * 0.55, ox = Math.sin(this.seed * 1.1) * s, oz = Math.sin(this.seed * 1.7 + 2) * s;
    // A wide window sees more, a tall one is pulled back so the room still fits.
    const d = this.distance * Math.max(1, 1.5 / (w / h)), at = [this.focus[0] + ox, 0.6, this.focus[2] + oz];
    this.eye = [at[0], at[1] + Math.sin(this.pitch) * d, at[2] + Math.cos(this.pitch) * d];
    const look = matLookAt(this.eye, at, [0, 1, 0]);
    this.right = [look[0], look[4], look[8]]; this.up = [look[1], look[5], look[9]];
    this.matrix = matMultiply(matPerspective(this.fov, w / h, 1, 120), look);
    this.shadowHalf = Math.max(17, d * 0.95);
  }
  // World point to pixels; `behind` guards labels for points past the near plane.
  project(x, y, z) {
    const m = this.matrix, cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    return { x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / cw * 0.5 + 0.5) * this.w, y: (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / cw * 0.5) * this.h, behind: cw < 1 };
  }
  // Pixel to the point where its ray meets the plane at `height`.
  groundPoint(px, py, height = 0.7) {
    const t = Math.tan(this.fov / 2), nx = (px / this.w * 2 - 1) * t * (this.w / this.h), ny = (1 - py / this.h * 2) * t;
    const back = [this.right[1] * this.up[2] - this.right[2] * this.up[1], this.right[2] * this.up[0] - this.right[0] * this.up[2], this.right[0] * this.up[1] - this.right[1] * this.up[0]];
    const d = [0, 1, 2].map((i) => this.right[i] * nx + this.up[i] * ny - back[i]);
    const k = (height - this.eye[1]) / (d[1] || -1e-4);
    return { x: this.eye[0] + d[0] * k, z: this.eye[2] + d[2] * k };
  }
}
