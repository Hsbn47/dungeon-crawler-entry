// Sets out what furnishes a room, asking the floor's own file how each pillar, lamp, hanging, urn and oddment looks.
'use strict';

function drawRoomScenery(pen, room, game) {
  const { theme } = game.floor, e = game.effects, INK = 0.03;
  for (const p of room.pillars) { pen.style(0, 0.2, INK).save().move(p.x, 0, p.z); theme.drawPillar(pen, p, game); pen.back(); e.decal('shade', p.x, 0.02, p.z, 1.3, [0, 0, 0], { solid: 0.45 }); }
  for (const q of room.torches) {
    pen.style(0, 0, INK); theme.drawLamp(pen, q, game);
    game.lights.push({ x: q.x, y: q.y + 0.5, z: q.z + (q.wall ? 0.7 : 0.5), radius: 7.5, color: theme.flame, power: theme.lamp * (0.93 + 0.07 * Math.sin(game.time * 9 + q.seed * 5)) });
  }
  for (const d of room.decor) {
    pen.style(0, 0, 0.025).save().move(d.x, 0, d.z);
    if (d.kind === 'banner') theme.drawHanging(pen, d, game); else { pen.yaw(d.turn).size(d.size); theme.drawDecor(pen, d, game); }
    pen.back();
  }
  for (const u of room.urns) { pen.style(0, 0.25, INK).save().move(u.x, 0, u.z).yaw(u.turn).size(u.size); theme.drawUrn(pen, u); pen.back(); e.decal('shade', u.x, 0.021, u.z, 0.6, [0, 0, 0], { solid: 0.4 }); }
  pen.style();
}

// A gate: posts of the floor's own stone, and bars of light while it is shut or locked.
function drawGate(pen, g, game) {
  const { theme } = game.floor, stone = theme.stone[0], lock = g.link.lock, e = game.effects, t = game.time, tall = g.side === 's' ? 0.55 : 1;
  const color = lock === 'gold' ? rgb('#ffc62e') : lock === 'violet' ? rgb('#b45aff') : rgb('#ff6a3c');
  pen.save().move(g.x, 0, g.z).yaw(g.across ? Math.PI / 2 : 0).style(0, 0, 0.03);
  for (const s of [-1, 1]) {
    pen.put('block', s * 2.05, 1.35 * tall, 0, 0.34, 1.4 * tall, 0.62, stone).put('block', s * 2.05, 0.16, 0, 0.46, 0.2, 0.74, theme.stone[1]).mat('metal').put('block', s * 2.05, 2.75 * tall, 0, 0.42, 0.1, 0.7, theme.trim).mat('crystal').put('spire', s * 2.05, 2.8 * tall, 0, 0.16, 0.55, 0.16, g.shut > 0.3 ? color : theme.glass[0], 0.6).mat('matte');
  }
  if (g.shut > 0.02) {
    pen.mat('crystal');
    for (let i = -3; i <= 3; i++) pen.put('spire', i * 0.5, -0.1, 0, 0.13, (1.6 - Math.abs(i) * 0.16) * g.shut * (g.side === 's' ? 0.75 : 1), 0.13, color, 0.45 + 0.12 * Math.sin(t * 3 + i));
    pen.mat('matte');
    if (lock) pen.save().move(0, 1.15, g.side === 'n' || g.across ? 0.36 : -0.36).mat('metal').put('soft', 0, 0, 0, 0.42, 0.42, 0.13, color, 0.25).put('soft', 0, -0.04, 0.1, 0.09, 0.15, 0.08, rgb('#17181c')).save().move(0, 0.42, 0).pitch(Math.PI / 2).put('ring', 0, 0, 0, 0.24, 0.45, 0.24, rgb('#e8ecf0')).back().back().mat('matte');
    e.decal('disc', g.x, 0.05, g.z, 1.9, color, { power: 0.3 * g.shut, solid: 0 }); game.lights.push({ x: g.x, y: 1.2, z: g.z, radius: 4.5, color, power: 1.5 * g.shut });
  }
  pen.back(); pen.style();
}
