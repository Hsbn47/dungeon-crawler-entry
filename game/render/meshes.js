// Procedural solids every model is assembled from: balls, blocks, gems, blades, horns, wings, capes.
'use strict';

// Collects triangles; normals are given (smooth) or taken from the face (faceted).
class MeshBuilder {
  constructor() { this.pos = []; this.nrm = []; }
  tri(a, b, c, na, nb, nc) {
    if (!na) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const l = Math.hypot(n[0], n[1], n[2]);
      if (l < 1e-9) return;
      na = nb = nc = [n[0] / l, n[1] / l, n[2] / l];
    }
    this.pos.push(...a, ...b, ...c);
    this.nrm.push(...na, ...nb, ...nc);
  }
  quad(a, b, c, d, na, nb, nc, nd) { this.tri(a, b, c, na, nb, nc); this.tri(a, c, d, na, nc, nd); }
  // Hull normals average every corner that shares a position, so ink outlines never crack open.
  finish() {
    const sums = new Map();
    const key = (i) => `${Math.round(this.pos[i] * 500)},${Math.round(this.pos[i + 1] * 500)},${Math.round(this.pos[i + 2] * 500)}`;
    for (let i = 0; i < this.pos.length; i += 3) {
      const k = key(i), s = sums.get(k) || [0, 0, 0];
      s[0] += this.nrm[i]; s[1] += this.nrm[i + 1]; s[2] += this.nrm[i + 2];
      sums.set(k, s);
    }
    const data = new Float32Array(this.pos.length * 3);
    for (let i = 0, o = 0; i < this.pos.length; i += 3) {
      const s = sums.get(key(i)), l = Math.hypot(s[0], s[1], s[2]) || 1;
      data[o++] = this.pos[i]; data[o++] = this.pos[i + 1]; data[o++] = this.pos[i + 2];
      data[o++] = this.nrm[i]; data[o++] = this.nrm[i + 1]; data[o++] = this.nrm[i + 2];
      data[o++] = s[0] / l; data[o++] = s[1] / l; data[o++] = s[2] / l;
    }
    return { data, count: this.pos.length / 3 };
  }
}

// A sphere squared off by `power`: 1 is a ball, about 0.35 a soft-cornered block.
function buildBall(cols, rows, power, fromRow = 0) {
  const m = new MeshBuilder();
  const bend = (v) => Math.sign(v) * Math.pow(Math.abs(v), power);
  const at = (i, j) => {
    const v = (j / rows) * Math.PI, u = (i / cols) * TAU;
    const n = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)];
    const p = [bend(Math.sin(v)) * bend(Math.cos(u)), bend(Math.cos(v)), bend(Math.sin(v)) * bend(Math.sin(u))];
    const e = 2 - power;
    const q = [Math.sign(n[0]) * Math.pow(Math.abs(n[0]), e), Math.sign(n[1]) * Math.pow(Math.abs(n[1]), e), Math.sign(n[2]) * Math.pow(Math.abs(n[2]), e)];
    const l = Math.hypot(...q) || 1;
    return [p, [q[0] / l, q[1] / l, q[2] / l]];
  };
  for (let j = fromRow; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    if (j > 0) m.tri(a[0], b[0], c[0], a[1], b[1], c[1]);
    if (j < rows - 1) m.tri(a[0], c[0], d[0], a[1], c[1], d[1]);
  }
  return m.finish();
}

// Turns a [radius, height] profile around the Y axis; `faceted` keeps hard edges.
function buildLathe(profile, sides, faceted) {
  const m = new MeshBuilder();
  const at = (k, i) => { const u = (i / sides) * TAU; return [profile[k][0] * Math.cos(u), profile[k][1], profile[k][0] * Math.sin(u)]; };
  for (let k = 0; k < profile.length - 1; k++) {
    const dr = profile[k + 1][0] - profile[k][0], dy = profile[k + 1][1] - profile[k][1], l = Math.hypot(dr, dy) || 1;
    for (let i = 0; i < sides; i++) {
      const a = at(k, i), b = at(k, i + 1), c = at(k + 1, i + 1), d = at(k + 1, i);
      if (faceted) m.quad(a, d, c, b);
      else {
        const n = (q) => { const u = (q / sides) * TAU; return [Math.cos(u) * dy / l, -dr / l, Math.sin(u) * dy / l]; };
        m.quad(a, d, c, b, n(i), n(i), n(i + 1), n(i + 1));
      }
    }
  }
  return m.finish();
}

// A flat outline given thickness along Z; `edge` narrows the rim to a cutting bevel.
function buildPlate(points, depth, edge) {
  const m = new MeshBuilder(), area = points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (area < 0) points = [...points].reverse();
  let cx = 0, cy = 0;
  for (const p of points) { cx += p[0] / points.length; cy += p[1] / points.length; }
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p = points[i], q = points[(i + 1) % n];
    if (edge) {
      m.tri([cx, cy, depth], [p[0], p[1], 0], [q[0], q[1], 0]);
      m.tri([cx, cy, -depth], [q[0], q[1], 0], [p[0], p[1], 0]);
    } else {
      m.tri([cx, cy, depth], [p[0], p[1], depth], [q[0], q[1], depth]);
      m.tri([cx, cy, -depth], [q[0], q[1], -depth], [p[0], p[1], -depth]);
      m.quad([p[0], p[1], depth], [p[0], p[1], -depth], [q[0], q[1], -depth], [q[0], q[1], depth]);
    }
  }
  return m.finish();
}

function buildBlock() {
  const m = new MeshBuilder(), b = 0.86;
  const face = (o, u, v) => {
    const at = (s, t, k) => [0, 1, 2].map((i) => o[i] * k + u[i] * s + v[i] * t);
    m.quad(at(-b, -b, 1), at(b, -b, 1), at(b, b, 1), at(-b, b, 1));
    m.quad(at(-b, b, 1), at(b, b, 1), at(b, 1, b), at(-b, 1, b));
  };
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], neg = (a) => a.map((q) => -q);
  face(Z, X, Y); face(neg(Z), neg(X), Y); face(X, neg(Z), Y); face(neg(X), Z, Y); face(Y, X, neg(Z)); face(neg(Y), X, Z);
  // Remaining bevel strips and corners.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = [[sx, -b, sz * b], [sx, b, sz * b], [sx * b, b, sz], [sx * b, -b, sz]];
    if (sx * sz > 0) m.quad(p[0], p[1], p[2], p[3]); else m.quad(p[3], p[2], p[1], p[0]);
    for (const sy of [-1, 1]) {
      const c = [[sx, sy * b, sz * b], [sx * b, sy, sz * b], [sx * b, sy * b, sz]];
      if (sx * sy * sz > 0) m.tri(c[0], c[1], c[2]); else m.tri(c[2], c[1], c[0]);
    }
  }
  return m.finish();
}

function buildRing(radius, tube, sides, segs) {
  const m = new MeshBuilder();
  const at = (i, j) => {
    const u = (i / sides) * TAU, v = (j / segs) * TAU;
    return [[(radius + tube * Math.cos(v)) * Math.cos(u), tube * Math.sin(v), (radius + tube * Math.cos(v)) * Math.sin(u)], [Math.cos(v) * Math.cos(u), Math.sin(v), Math.cos(v) * Math.sin(u)]];
  };
  for (let i = 0; i < sides; i++) for (let j = 0; j < segs; j++) {
    const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j + 1), d = at(i + 1, j);
    m.quad(a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1]);
  }
  return m.finish();
}

// A cone swept along a bend in the YZ plane: horns, claws, tails, hooks.
function buildHorn(bend, sides, segs) {
  const m = new MeshBuilder();
  const at = (k, i) => {
    const t = k / segs, a = t * bend, r = Math.pow(1 - t, 0.8), u = (i / sides) * TAU;
    const R = 1 / Math.max(bend, 0.001), cy = Math.sin(a) * R, cz = (1 - Math.cos(a)) * R;
    const ox = Math.cos(u), oz = Math.sin(u);
    const n = [ox, -Math.sin(a) * oz, Math.cos(a) * oz];
    return [[ox * r * 0.2, cy + n[1] * r * 0.2, cz + n[2] * r * 0.2], n];
  };
  for (let k = 0; k < segs; k++) for (let i = 0; i < sides; i++) {
    const a = at(k, i), b = at(k, i + 1), c = at(k + 1, i + 1), d = at(k + 1, i);
    m.quad(a[0], d[0], c[0], b[0], a[1], d[1], c[1], b[1]);
  }
  return m.finish();
}

function buildRock(seed) {
  const m = new MeshBuilder(), rng = new Rng(seed), t = (1 + Math.sqrt(5)) / 2;
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const cache = new Map();
  const place = (p) => {
    const l = Math.hypot(...p), n = p.map((q) => q / l), key = n.map((q) => q.toFixed(3)).join();
    if (!cache.has(key)) { const k = rng.range(0.82, 1.06); cache.set(key, n.map((q) => q * k)); }
    return cache.get(key);
  };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  for (const [a, b, c] of f) {
    const A = v[a], B = v[b], C = v[c], ab = mid(A, B), bc = mid(B, C), ca = mid(C, A);
    for (const [p, q, r] of [[A, ab, ca], [ab, B, bc], [ca, bc, C], [ab, bc, ca]]) m.tri(place(p), place(q), place(r));
  }
  return m.finish();
}

// A geode split into `sets` meshes: every facet stands alone with a bevelled rim, so a set can be missing.
function buildFacetSets(sets) {
  const t = (1 + Math.sqrt(5)) / 2, unit = (p) => { const l = Math.hypot(...p); return p.map((q) => q / l); }, mid = (a, b) => unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit);
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const builders = Array.from({ length: sets }, () => new MeshBuilder()), toward = (p, c, k, lift) => p.map((q, i) => (c[i] + (q - c[i]) * k) * lift);
  let n = 0;
  for (const [a, b, c] of f) {
    const A = v[a], B = v[b], C = v[c], ab = mid(A, B), bc = mid(B, C), ca = mid(C, A);
    for (const tri of [[A, ab, ca], [ab, B, bc], [ca, bc, C], [ab, bc, ca]]) {
      const heart = [0, 1, 2].map((i) => (tri[0][i] + tri[1][i] + tri[2][i]) / 3), rim = tri.map((p) => toward(p, heart, 0.96, 0.985)), top = tri.map((p) => toward(p, heart, 0.78, 1.035)), m = builders[(n++ * 7) % 11 % sets];
      m.tri(...top); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; m.quad(rim[i], rim[j], top[j], top[i]); }
    }
  }
  return builders.map((m) => m.finish());
}

// A cape or banner: a sheet that flares toward the hem and hangs from its top edge.
function buildDrape() {
  const m = new MeshBuilder(), W = 8, H = 6;
  const at = (i, j, side) => {
    const u = i / W * 2 - 1, v = j / H, flare = lerp(0.55, 1, v);
    return [u * flare, -v, -0.16 * v - 0.13 * (1 - u * u) * (0.4 + v) + Math.sin(u * 6) * 0.05 * v + side * 0.02];
  };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    m.quad(at(i, j + 1, 1), at(i + 1, j + 1, 1), at(i + 1, j, 1), at(i, j, 1));
    m.quad(at(i, j, -1), at(i + 1, j, -1), at(i + 1, j + 1, -1), at(i, j + 1, -1));
  }
  return m.finish();
}

function buildMeshLibrary() {
  const facets = buildFacetSets(4);
  return {
    facets0: facets[0], facets1: facets[1], facets2: facets[2], facets3: facets[3],
    ball: buildBall(20, 14, 1),
    soft: buildBall(24, 16, 0.42),
    pebble: buildBall(10, 7, 1),
    dome: buildLathe([[1, 0], [0.97, 0.26], [0.86, 0.52], [0.68, 0.74], [0.42, 0.91], [0.0001, 1]], 22, false),
    block: buildBlock(),
    tube: buildLathe([[0.0001, -1], [0.9, -1], [1, -0.94], [1, 0.94], [0.9, 1], [0.0001, 1]], 16, false),
    cone: buildLathe([[0.0001, 0], [1, 0], [0.0001, 1]], 16, false),
    skirt: buildLathe([[0.0001, 0], [1, 0], [0.93, 0.12], [0.62, 0.62], [0.45, 1], [0.0001, 1.02]], 18, false),
    spire: buildLathe([[0.0001, -0.1], [0.62, 0], [1, 0.22], [0.80, 0.72], [0.0001, 1]], 6, true),
    gem: buildLathe([[0.0001, -1], [0.75, -0.32], [0.75, 0.32], [0.0001, 1]], 6, true),
    coin: buildLathe([[0.0001, -0.12], [0.9, -0.12], [1, 0], [0.9, 0.12], [0.0001, 0.12]], 18, false),
    ring: buildRing(1, 0.13, 28, 10),
    horn: buildHorn(1.35, 9, 9),
    rock: buildRock(11),
    drape: buildDrape(),
    blade: buildPlate([[-0.5, 0], [0.5, 0], [0.56, 0.72], [0.0, 1], [-0.56, 0.72]], 0.22, true),
    wing: buildPlate([[0, 0], [0.18, 0.52], [0.98, 0.72], [0.86, 0.28], [0.66, 0.36], [0.56, -0.12], [0.34, 0.06], [0.16, -0.26]], 0.018, false),
    ear: buildPlate([[0, -0.3], [1, 0.12], [0.1, 0.34]], 0.09, true),
    star: buildPlate([0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i / 8 * TAU, r = i % 2 ? 0.4 : 1; return [Math.sin(a) * r, Math.cos(a) * r]; }), 0.2, true),
  };
}
