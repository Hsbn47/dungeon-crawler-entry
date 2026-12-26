// Plans a floor: which rooms exist, how doors join them, what each holds, and which locks need which key.
'use strict';

const CELL_W = 30, CELL_D = 22, GRID_W = 5, GRID_D = 4, GATE_HALF = 2;
const TILE = { rock: 0, floor: 1, gate: 2, pool: 3 };
const SIDES = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
const OPPOSITE = { n: 's', s: 'n', e: 'w', w: 'e' };

function planFloor(index, seed) {
  for (let attempt = 0; ; attempt++) {
    const rng = new Rng(seed * 131 + index * 977 + attempt * 7919 + 5);
    const plan = index === FLOOR_THEMES.length - 1 ? planThrone(rng) : planMaze(FLOOR_THEMES[index].rooms, rng);
    if (plan) return furnishFloor({ index, theme: FLOOR_THEMES[index], rng, rooms: plan.rooms, links: plan.links, keys: { gold: 0, violet: 0 } });
  }
}

function newRoom(id, gx, gz) { return { id, gx, gz, kind: 'battle', gates: {}, neighbors: [], depth: 0 }; }
function joinRooms(rooms, links, a, side, b) {
  const link = { a, b, side, lock: null };
  links.push(link);
  rooms[a].gates[side] = { room: a, to: b, side, link, shut: 0 };
  rooms[b].gates[OPPOSITE[side]] = { room: b, to: a, side: OPPOSITE[side], link, shut: 0 };
  rooms[a].neighbors.push(b); rooms[b].neighbors.push(a);
}

// Grows a branching maze, then hands the dead ends to the rooms worth a detour.
function planMaze(count, rng) {
  const taken = new Map(), rooms = [], links = [];
  const add = (gx, gz) => { const r = newRoom(rooms.length, gx, gz); rooms.push(r); taken.set(`${gx},${gz}`, r); return r; };
  add(rng.int(0, GRID_W - 1), GRID_D - 1);
  for (let guard = 0; rooms.length < count && guard < 400; guard++) {
    const from = rng.pick(rooms), side = rng.pick(Object.keys(SIDES)), gx = from.gx + SIDES[side][0], gz = from.gz + SIDES[side][1];
    if (gx < 0 || gz < 0 || gx >= GRID_W || gz >= GRID_D || taken.has(`${gx},${gz}`) || from.neighbors.length > 2) continue;
    joinRooms(rooms, links, from.id, side, add(gx, gz).id);
  }
  if (rooms.length < count) return null;
  const queue = [0], seen = new Set([0]);
  while (queue.length) { const r = rooms[queue.shift()]; for (const n of r.neighbors) if (!seen.has(n)) { seen.add(n); rooms[n].depth = r.depth + 1; queue.push(n); } }
  const leaves = rooms.filter((r) => r.id !== 0 && r.neighbors.length === 1).sort((a, b) => b.depth - a.depth);
  const portal = leaves[0];
  if (leaves.length < 3 || portal.depth < 3) return null;
  rooms[0].kind = 'start'; portal.kind = 'portal';
  const spare = leaves.slice(1);
  spare.shift().kind = 'vault'; spare.shift().kind = 'shrine';
  if (spare.length) spare.shift().kind = 'market';
  const inner = rng.shuffle(rooms.filter((r) => r.kind === 'battle' && r.depth > 1));
  if (inner.length < 3) return null;
  inner.shift().kind = 'elite';
  const quiet = inner.filter((r) => r.kind === 'battle');
  if (quiet.length > 2) quiet[0].kind = 'spring';
  if (count > 8 && quiet.length > 3 && !rooms.some((r) => r.kind === 'market')) quiet[1].kind = 'market';
  const fights = rooms.filter((r) => r.kind === 'battle');
  if (fights.length < 2) return null;
  rng.pick(fights).holdsKey = 'gold';
  rooms.find((r) => r.kind === 'elite').holdsKey = 'violet';
  for (const l of links) {
    if (rooms[l.b].kind === 'portal' || rooms[l.a].kind === 'portal') l.lock = 'violet';
    if (rooms[l.b].kind === 'vault' || rooms[l.a].kind === 'vault') l.lock = 'gold';
  }
  // A loop or two between open rooms, so a cleared floor is quick to cross.
  for (const r of rooms) for (const side of ['e', 's']) {
    const o = taken.get(`${r.gx + SIDES[side][0]},${r.gz + SIDES[side][1]}`);
    if (o && !r.gates[side] && !['portal', 'vault'].includes(r.kind) && !['portal', 'vault'].includes(o.kind) && rng.chance(0.3)) joinRooms(rooms, links, r.id, side, o.id);
  }
  return { rooms, links };
}

// The last floor is a short climb: landing, a spring and a lair on the way, then the throne.
function planThrone() {
  const rooms = [newRoom(0, 2, 3), newRoom(1, 2, 2), newRoom(2, 1, 2), newRoom(3, 2, 1)], links = [];
  joinRooms(rooms, links, 0, 'n', 1); joinRooms(rooms, links, 1, 'w', 2); joinRooms(rooms, links, 1, 'n', 3);
  rooms[0].kind = 'start'; rooms[1].kind = 'elite'; rooms[2].kind = 'spring'; rooms[3].kind = 'boss';
  rooms[1].holdsKey = 'violet'; links[2].lock = 'violet';
  return { rooms, links };
}

// Sizes every room, stamps the tile map, and sets out pillars, pools, crystals, torches and urns.
function furnishFloor(floor) {
  const { rng, rooms, links } = floor;
  floor.w = GRID_W * CELL_W; floor.d = GRID_D * CELL_D;
  floor.tiles = new Uint8Array(floor.w * floor.d);
  const stamp = (x0, z0, x1, z1, t) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) floor.tiles[z * floor.w + x] = t; };
  for (const r of rooms) {
    const small = ['vault', 'shrine', 'spring', 'market', 'start'].includes(r.kind);
    r.w = r.kind === 'boss' ? 26 : small ? rng.pick([14, 16]) : rng.pick([18, 20, 22]);
    r.d = r.kind === 'boss' ? 18 : small ? 12 : rng.pick([12, 14, 14]);
    r.cx = r.gx * CELL_W + CELL_W / 2; r.cz = r.gz * CELL_D + CELL_D / 2 + (r.kind === 'boss' ? -1 : 0);
    r.x0 = r.cx - r.w / 2; r.x1 = r.cx + r.w / 2; r.z0 = r.cz - r.d / 2; r.z1 = r.cz + r.d / 2;
    Object.assign(r, { seen: false, cleared: small, fighting: false, wave: 0, reveal: 0, blocks: [], pillars: [], pools: [], crystals: [], torches: [], urns: [], decor: [], things: [] });
    stamp(r.x0, r.z0, r.x1, r.z1, TILE.floor);
  }
  floor.halls = links.map((l) => {
    const a = rooms[l.a], b = rooms[l.b], across = l.side === 'e' || l.side === 'w';
    const [lo, hi] = l.side === 'e' || l.side === 's' ? [a, b] : [b, a];
    const h = across ? { x0: lo.x1, x1: hi.x0, z0: lo.gz * CELL_D + CELL_D / 2 - GATE_HALF, z1: lo.gz * CELL_D + CELL_D / 2 + GATE_HALF } : { x0: lo.cx - GATE_HALF, x1: lo.cx + GATE_HALF, z0: lo.z1, z1: hi.z0 };
    stamp(h.x0, h.z0, h.x1, h.z1, TILE.floor);
    return Object.assign(h, { across, link: l, reveal: 0 });
  });
  for (const r of rooms) {
    for (const side in r.gates) {
      const g = r.gates[side], [sx, sz] = SIDES[side];
      g.across = sx !== 0;
      g.x = sx ? (sx > 0 ? r.x1 + 0.5 : r.x0 - 0.5) : r.cx; g.z = sz ? (sz > 0 ? r.z1 + 0.5 : r.z0 - 0.5) : r.gz * CELL_D + CELL_D / 2;
      const tx = Math.floor(g.x), tz = Math.floor(g.z);
      if (sx) stamp(tx, g.z - GATE_HALF, tx + 1, g.z + GATE_HALF, TILE.gate); else stamp(g.x - GATE_HALF, tz, g.x + GATE_HALF, tz + 1, TILE.gate);
    }
    furnishRoom(floor, r, stamp);
  }
  return floor;
}

function furnishRoom(floor, r, stamp) {
  const rng = floor.rng, hx = r.w / 2, hz = r.d / 2;
  const mirror = (list, x, z, o) => { for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) list.push(Object.assign({ x: r.cx + x * sx, z: r.cz + z * sz }, o)); };
  const crystal = (x, z, i, size = 1) => r.crystals.push({ x: r.cx + x, z: r.cz + z, hue: i % 2, size, cool: 0, lit: 0, turn: rng.next() * TAU });
  const fight = r.kind === 'battle' || r.kind === 'elite' || r.kind === 'portal';
  if (fight) {
    const layout = rng.pick([...floor.theme.layouts, floor.theme.layouts[0]]);
    if (layout === 'colonnade') { mirror(r.pillars, hx - 3, 2.6, {}); crystal(-hx + 6, 0, 0); crystal(hx - 6, 0, 1); crystal(-3.2, -hz + 1.8, 1); crystal(3.2, -hz + 1.8, 0); crystal(0, hz - 2.6, 1); }
    if (layout === 'channels') {
      for (const s of [-1, 1]) r.pools.push({ x0: r.cx + s * (hx - 4) - 1, x1: r.cx + s * (hx - 4) + 1, z0: r.cz - hz + 2, z1: r.cz - 2 }, { x0: r.cx + s * (hx - 4) - 1, x1: r.cx + s * (hx - 4) + 1, z0: r.cz + 2, z1: r.cz + hz - 2 });
      for (const [i, [x, z]] of [[-3.8, -3.6], [3.8, -3.6], [-3.8, 3.6], [3.8, 3.6]].entries()) crystal(x, z, i + (z > 0 ? 1 : 0));
    }
    if (layout === 'cloister') { mirror(r.pillars, 5, hz - 2.2, {}); mirror(r.pillars, hx - 2.2, hz - 2.2, {}); crystal(-hx + 3.6, 0, 0, 1.15); crystal(hx - 3.6, 0, 1, 1.15); crystal(-2.6, -hz + 1.6, 1); crystal(2.6, hz - 1.6, 0); }
    if (layout === 'orchard') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.52; crystal(Math.sin(a) * (hx - 4.4), Math.cos(a) * (hz - 2), i, 0.95 + 0.15 * (i % 2)); } mirror(r.pillars, hx - 1.6, hz - 1.6, {}); }
  } else if (r.kind === 'boss') {
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.52; crystal(Math.sin(a) * (hx - 3.4), Math.cos(a) * (hz - 2.4) + 1, i, 1.25); }
    mirror(r.pillars, hx - 1.4, hz - 1.4, {});
  } else { mirror(r.pillars, hx - 1.8, hz - 1.8, {}); if (r.kind !== 'start') { crystal(-hx + 3.4, -hz + 1.6, 0, 0.8); crystal(hx - 3.4, -hz + 1.6, 1, 0.8); } }

  const nearGate = (x, z, d) => Object.values(r.gates).some((g) => dist2d(x, z, g.x, g.z) < d);
  // The portal stands against the back wall, or in its left corner when a door is there.
  r.portalSpot = r.kind === 'portal' ? { x: r.gates.n ? r.cx - hx + 5 : r.cx, z: r.z0 + 2.4 } : null;
  const nearPortal = (x, z) => r.portalSpot && dist2d(x, z, r.portalSpot.x, r.portalSpot.z) < 3;
  r.crystals = r.crystals.filter((c) => !nearGate(c.x, c.z, 3.4) && !nearPortal(c.x, c.z));
  r.pillars = r.pillars.filter((p) => !nearGate(p.x, p.z, 3.2) && !nearPortal(p.x, p.z) && !r.crystals.some((c) => dist2d(c.x, c.z, p.x, p.z) < 1.8));
  for (const p of r.pools) stamp(p.x0, p.z0, p.x1, p.z1, TILE.pool);
  // Torches along the back wall, standing braziers at the front.
  for (let x = r.x0 + 2.5; x < r.x1 - 1; x += 4.5) if (!r.gates.n || Math.abs(x - r.cx) > 3) r.torches.push({ x, z: r.z0 + 0.22, y: 1.9, wall: true, seed: rng.next() * 9 });
  for (const s of [-1, 1]) { const x = r.cx + s * (hx - 0.9), z = r.z1 - 0.9; if (!nearGate(x, z, 3)) { r.torches.push({ x, z, y: 1.25, wall: false, seed: rng.next() * 9 }); r.blocks.push({ x, z, r: 0.42 }); } }
  // On the frost floor two standing generators guard the back wall, either side of its door.
  if (floor.theme.generators) for (const s of [-1, 1]) { const x = r.cx + s * floor.theme.generators, z = r.z0 + 0.95; if (!nearPortal(x, z) && !r.crystals.some((c) => dist2d(c.x, c.z, x, z) < 1.3)) { r.torches.push({ x, z, y: 1.6, wall: false, seed: 4.3 + s * 2.1 }); r.blocks.push({ x, z, r: 0.42 }); } }
  for (let x = r.x0 + 4.7; x < r.x1 - 2; x += 4.5) if (!r.gates.n || Math.abs(x - r.cx) > 3.4) r.decor.push({ kind: 'banner', x, z: r.z0 + 0.1 });
  for (let i = 0; i < 9; i++) {
    const side = rng.int(0, 3), x = side < 2 ? rng.range(r.x0 + 1, r.x1 - 1) : side === 2 ? r.x0 + 0.7 : r.x1 - 0.7, z = side === 0 ? r.z0 + 0.7 : side === 1 ? r.z1 - 0.6 : rng.range(r.z0 + 1, r.z1 - 1);
    if (nearGate(x, z, 3.2) || nearPortal(x, z)) continue;
    if (i < 5 && r.kind !== 'boss') r.urns.push({ x, z, hp: 1, r: 0.42, size: rng.range(0.85, 1.15), turn: rng.next() * TAU, style: rng.int(0, 1) });
    else r.decor.push({ kind: rng.pick(['rubble', 'fungus', 'bones']), x, z, size: rng.range(0.8, 1.3), turn: rng.next() * TAU });
  }
  for (const p of r.pillars) r.blocks.push({ x: p.x, z: p.z, r: 0.72 });
  for (const c of r.crystals) r.blocks.push({ x: c.x, z: c.z, r: 0.55 * c.size, crystal: c });
  // Only the first shrine keeps a glass rosette, and only the throne a rune circle; brooks run where no channel was dug.
  const ring = r.kind === 'boss' ? 6.2 : r.kind === 'shrine' && floor.index === 0 ? 3.4 : 0;
  r.rect = new Float32Array([r.x0, r.z0, r.x1, r.z1]);
  r.rosette = new Float32Array([r.cx, r.cz, ring, 0.1]);
  r.brook = new Float32Array(floor.theme.brook && !r.pools.length && !ring ? [Math.sin(r.cx) * 1.2 + 1.4, r.cz, 1.05] : [0, 0, 0]);
}
