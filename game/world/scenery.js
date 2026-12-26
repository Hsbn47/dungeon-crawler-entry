// Draws what furnishes a room: pillars, torches, banners, urns, bones, fungus, and the gates between rooms.
'use strict';

function drawRoomScenery(pen, room, game) {
  const { theme } = game.floor, t = game.time, e = game.effects, stone = theme.stone[1], deep = theme.stone[0], [ga, gb] = theme.glass;
  pen.style(0, 0, 0.03);
  for (const p of room.pillars) {
    pen.save().move(p.x, 0, p.z).put('block', 0, 0.2, 0, 0.72, 0.22, 0.72, deep).put('tube', 0, 1.15, 0, 0.46, 0.85, 0.46, stone).put('block', 0, 2.05, 0, 0.62, 0.16, 0.62, deep).mat('metal').put('ring', 0, 0.62, 0, 0.47, 0.6, 0.47, rgb('#ffbf4a')).put('ring', 0, 1.7, 0, 0.47, 0.6, 0.47, rgb('#ffbf4a'));
    pen.mat('crystal').save().move(0, 2.62 + Math.sin(t * 1.7 + p.x) * 0.06, 0).yaw(t * 0.6 + p.x).put('gem', 0, 0, 0, 0.2, 0.36, 0.2, ga, 0.9).back().back(); pen.mat('matte');
    e.sprite('glow', p.x, 2.6, p.z, 0.85, ga, 0.45); e.decal('shade', p.x, 0.02, p.z, 1.15, [0, 0, 0], { solid: 0.5 });
  }
  for (const q of room.torches) drawTorch(pen, q, game, theme.flame);
  for (const d of room.decor) {
    pen.save().move(d.x, 0, d.z);
    if (d.kind === 'banner') {
      pen.style(0, 0, 0.02).mat('metal').save().move(0, 2.62, 0.06).roll(Math.PI / 2).put('tube', 0, 0, 0, 0.045, 0.72, 0.045, rgb('#ffbf4a')).back().mat('matte').put('drape', 0, 2.6, 0.17, 0.62, 1.55, -0.45, theme.banner).mat('crystal').put('gem', 0, 1.95, 0.24, 0.2, 0.3, 0.05, gb, 0.9);
    } else {
      pen.yaw(d.turn).size(d.size).style(0, 0, 0.025);
      if (d.kind === 'rubble') pen.put('rock', 0, 0.14, 0, 0.3, 0.2, 0.26, deep).put('rock', 0.34, 0.09, 0.14, 0.17, 0.13, 0.17, stone).put('rock', -0.26, 0.08, 0.2, 0.14, 0.1, 0.13, stone);
      if (d.kind === 'fungus') for (const [x, z, h] of [[0, 0, 0.42], [0.22, 0.12, 0.28], [-0.18, 0.16, 0.22]]) pen.put('tube', x, h * 0.45, z, 0.045, h * 0.5, 0.045, rgb('#efe6ff')).put('dome', x, h * 0.85, z, h * 0.5, h * 0.42, h * 0.5, gb, 0.9);
      if (d.kind === 'bones') pen.put('ball', 0, 0.13, 0, 0.15, 0.14, 0.17, rgb('#efe9d8')).put('pebble', -0.05, 0.14, 0.14, 0.035, 0.045, 0.03, rgb('#1a1030')).put('pebble', 0.06, 0.14, 0.14, 0.035, 0.045, 0.03, rgb('#1a1030')).save().move(0.26, 0.05, 0.05).pitch(1.5).roll(0.7).put('tube', 0, 0, 0, 0.035, 0.22, 0.035, rgb('#e2dac6')).back();
    }
    pen.back(); pen.mat('matte');
  }
  pen.style(0, 0.25, 0.03);
  for (const u of room.urns) {
    pen.save().move(u.x, 0, u.z).yaw(u.turn).size(u.size);
    if (u.style) pen.put('ball', 0, 0.36, 0, 0.36, 0.38, 0.36, rgb('#d06a4a')).put('tube', 0, 0.74, 0, 0.17, 0.1, 0.17, rgb('#b4503a')).put('ring', 0, 0.84, 0, 0.18, 0.5, 0.18, rgb('#f0a060')).put('ring', 0, 0.42, 0, 0.35, 0.45, 0.35, rgb('#ffd28a'));
    else pen.put('block', 0, 0.34, 0, 0.36, 0.34, 0.36, rgb('#a8683a')).put('block', 0, 0.62, 0, 0.39, 0.06, 0.39, rgb('#7a4426')).put('block', 0, 0.08, 0, 0.39, 0.06, 0.39, rgb('#7a4426')).put('block', 0, 0.34, 0, 0.07, 0.3, 0.385, rgb('#c98a50'));
    pen.back(); e.decal('shade', u.x, 0.021, u.z, 0.6, [0, 0, 0], { solid: 0.45 });
  }
  pen.style();
}

function drawTorch(pen, q, game, flame) {
  const t = game.time + q.seed * 3, e = game.effects, flick = 0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 7.3);
  if (q.wall) pen.mat('metal').put('block', q.x, q.y - 0.32, q.z, 0.09, 0.2, 0.09, rgb('#7a5a3a')).save().move(q.x, q.y - 0.12, q.z + 0.2).put('cone', 0, 0, 0, 0.2, -0.38, 0.2, rgb('#ffb84a')).put('ring', 0, 0.02, 0, 0.19, 0.5, 0.19, rgb('#ffd98a')).back().mat('matte');
  else { pen.mat('metal').put('tube', q.x, 0.45, q.z, 0.07, 0.45, 0.07, rgb('#5a4a78')).put('cone', q.x, 0, q.z, 0.34, 0.3, 0.34, rgb('#5a4a78')).save().move(q.x, 1.0, q.z).pitch(Math.PI).put('dome', 0, 0, 0, 0.38, 0.3, 0.38, rgb('#ffb84a')).back().mat('matte'); }
  const z = q.z + (q.wall ? 0.2 : 0), k = q.wall ? 0.5 : 0.62;
  e.sprite('flame', q.x, q.y + k * 0.75, z, k * flick, flame, 1.9, 0, 0.75, t); e.sprite('flame', q.x, q.y + k * 0.5, z, k * 0.6, rgb('#fff0a0'), 1.7, 0, 0.7, t * 1.2);
  e.sprite('glow', q.x, q.y + 0.35, z, 1.5, flame, 0.34 * flick);
  if (Math.random() < 0.05) e.spawn({ kind: 'glow', x: q.x, y: q.y + 0.6, z, vx: Math.random() - 0.5, vy: 1.4, vz: 0.3, life: 1.1, size: 0.05, color: flame, power: 3, drag: 0.4 });
  game.lights.push({ x: q.x, y: q.y + 0.5, z: z + 0.5, radius: 8, color: flame, power: 3.3 * flick });
}

// A gate: carved posts, a lintel on the back wall, and bars of light while it is shut or locked.
function drawGate(pen, g, game) {
  const theme = game.floor.theme, stone = theme.stone[0], lock = g.link.lock, e = game.effects, t = game.time;
  const color = lock === 'gold' ? rgb('#ffc62e') : lock === 'violet' ? rgb('#c04bff') : rgb('#ff3d62');
  pen.save().move(g.x, 0, g.z).yaw(g.across ? Math.PI / 2 : 0).style(0, 0, 0.03);
  const tall = g.side === 's' ? 0.55 : 1;
  for (const s of [-1, 1]) {
    pen.put('block', s * 2.05, 1.35 * tall, 0, 0.34, 1.4 * tall, 0.62, stone).put('block', s * 2.05, 0.16, 0, 0.46, 0.2, 0.74, theme.stone[1]).mat('metal').put('block', s * 2.05, 2.75 * tall, 0, 0.42, 0.1, 0.7, rgb('#ffbf4a')).mat('crystal').put('spire', s * 2.05, 2.8 * tall, 0, 0.2, 0.75, 0.2, g.shut > 0.3 ? color : rgb('#3dffc0'), 1.1).mat('matte');
  }
  if (g.shut > 0.02) {
    pen.mat('crystal');
    for (let i = -3; i <= 3; i++) pen.put('spire', i * 0.5, -0.1, 0, 0.17, (1.95 - Math.abs(i) * 0.16) * g.shut * (g.side === 's' ? 0.75 : 1), 0.17, color, 0.9 + 0.25 * Math.sin(t * 3 + i));
    pen.mat('matte');
    if (lock) { pen.save().move(0, 1.15, g.side === 'n' || g.across ? 0.36 : -0.36).mat('metal').put('soft', 0, 0, 0, 0.42, 0.42, 0.13, color, 0.35).put('soft', 0, -0.04, 0.1, 0.09, 0.15, 0.08, rgb('#1a1030')).save().move(0, 0.42, 0).pitch(Math.PI / 2).put('ring', 0, 0, 0, 0.24, 0.45, 0.24, rgb('#e8ecff')).back().back().mat('matte'); }
    e.decal('disc', g.x, 0.05, g.z, 2.4, color, { power: 0.6 * g.shut }); game.lights.push({ x: g.x, y: 1.2, z: g.z, radius: 6, color, power: 2.6 * g.shut });
  }
  pen.back(); pen.style();
}
