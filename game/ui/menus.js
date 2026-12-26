// Full-screen moments: title and controls, boon choice, character sheet, pause, victory and defeat.
'use strict';

const CONTROLS = [['W A S D', 'move'], ['Mouse', 'aim'], ['Left click', 'attack'], ['Right click', 'Comet Shard'], ['Q', 'Prism Nova'], ['R', 'Spectrum Lance (level 4)'], ['Space', 'dash through danger'], ['1 2', 'potions'], ['E', 'open, buy, use'], ['I', 'gear'], ['M', 'map'], ['H', 'compact view'], ['Esc', 'pause']];
const controlsGrid = () => `<div class="cut controls">${CONTROLS.map(([k, v]) => `<span>${k.split(' ').length > 1 && k.length < 8 ? k.split(' ').map((q) => `<kbd>${q}</kbd>`).join(' ') : `<kbd>${k}</kbd>`}</span><span>${v}</span>`).join('')}</div>`;

class Menus {
  constructor(game) { this.game = game; this.choice = null; }
  open(id, html) { for (const el of document.querySelectorAll('.sheet')) el.hidden = true; const el = byId(id); if (html) el.innerHTML = html; el.hidden = false; return el; }
  close(id) { byId(id).hidden = true; }
  wire(root, map) { for (const sel in map) { const el = root.querySelector(sel); if (el) el.addEventListener('click', () => { this.game.audio.wake(); this.game.audio.play('click'); map[sel](); }); } }

  // Keys that steer menus rather than the hero.
  onAction(action) {
    const g = this.game; g.audio.wake();
    if (this.choice) { if (action === 'drinkHp') this.choice(0); if (action === 'drinkMp') this.choice(1); return; }
    if (action === 'compact') { g.hud.setCompact(); return; }
    if (action === 'map' && (g.state === 'play' || g.minimap.open)) { g.minimap.toggle(); g.state = g.minimap.open ? 'map' : 'play'; }
    else if (action === 'inventory' && (g.state === 'play' || g.state === 'gear')) { if (g.state === 'gear') this.resume('character-sheet'); else this.showGear(); }
    else if (action === 'pause') { if (g.state === 'play') this.showPause(); else if (g.state === 'paused') this.resume('pause-screen'); else if (g.state === 'gear') this.resume('character-sheet'); else if (g.state === 'map') { g.minimap.toggle(false); g.state = 'play'; } }
  }
  resume(id) { this.close(id); this.game.state = 'play'; this.game.input.presses = {}; }

  showTitle() {
    const g = this.game, keep = g.loadSave(); g.state = 'title';
    const el = this.open('title-screen', `<div class="stack"><canvas id="title-logo" width="1392" height="300"></canvas><p class="lead">Strike the crystal, bend the light, bring down the Light-Eater.</p><div class="row"><button id="new-run">New descent</button>${keep ? `<button id="resume-run" class="quiet">Resume on floor ${keep.floor + 1}, level ${keep.hero.level}</button>` : ''}</div>${controlsGrid()}</div>`);
    drawLogo(byId('title-logo'));
    this.wire(el, { '#new-run': () => { this.close('title-screen'); g.newRun(Math.floor(Math.random() * 1e9)); }, '#resume-run': () => { this.close('title-screen'); g.resumeRun(keep); } });
  }
  showPause() {
    const g = this.game; g.state = 'paused';
    const el = this.open('pause-screen', `<div class="stack"><h1>Paused</h1>${controlsGrid()}<p>Volume <input type="range" id="volume" min="0" max="1" step="0.05" value="${g.audio.volume}"></p><div class="row"><button id="go-on">Back to the dungeon</button><button id="give-up" class="quiet">Leave this run</button></div></div>`);
    el.querySelector('#volume').addEventListener('input', (ev) => g.audio.setVolume(+ev.target.value)); this.wire(el, { '#go-on': () => this.resume('pause-screen'), '#give-up': () => this.showTitle() });
  }
  offerBoon(title, sub) {
    const g = this.game, h = g.hero, picks = offerBoons(g.rng, h.boons); g.state = 'boon'; g.input.held.attack = false;
    const el = this.open('boon-cards', `<div class="stack"><h1>${title}</h1><p>${sub}</p><div class="row">${picks.map((k, i) => `<div class="cut boon" tabindex="0"><kbd>${i + 1}</kbd><img src="${iconUrl(BOONS[k].icon, ['#7fd8ff', '#ffb93a', '#ff7a5c'][i])}" alt=""><h2>${BOONS[k].name}</h2><p>${BOONS[k].text}</p></div>`).join('')}</div></div>`);
    this.choice = (i) => { const b = BOONS[picks[i]]; this.choice = null; h.boons[picks[i]] = (h.boons[picks[i]] || 0) + 1; h.recount(); if (b.now) b.now(h); g.audio.play('equip'); this.resume('boon-cards'); g.effects.healMotes(h.x, h.z, rgb('#ffe2a0'), 'star'); };
    [...el.querySelectorAll('.boon')].forEach((card, i) => card.addEventListener('click', () => this.choice && this.choice(i)));
  }
  showGear() {
    const g = this.game, h = g.hero, s = h.stats, pct = (v) => `${Math.round(v * 100)}%`; g.state = 'gear';
    const rows = [['Power', Math.round(h.power())], ['Critical chance', pct(s.crit)], ['Critical damage', pct(s.critPower)], ['Attack speed', pct(s.haste)], ['Move speed', pct(s.speed / HERO_BASE.speed)], ['Guard', pct(s.guard)], ['Refraction damage', pct(s.beamPower)], ['Beams per crystal', s.beamSplit], ['Refraction leaps', s.beamHops], ['Dash charges', s.dashes]];
    const boons = Object.entries(h.boons).map(([k, n]) => `${BOONS[k].name}${n > 1 ? ` x${n}` : ''}`).join(', ');
    const el = this.open('character-sheet', `<div class="stack"><h1>The Lumewright, level ${h.level}</h1><div class="panes"><div class="cut"><h2>Strengths</h2><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><p>${boons ? `Boons: ${boons}` : 'No boons yet'}</p></div><div class="cut"><h2>Worn</h2><div class="list">${GEAR_SLOTS.filter((k) => h.gear[k]).map((k) => g.hud.itemCard(h.gear[k], false)).join('')}</div><h2>Bag: click to wear</h2><div class="list" id="sheet-bag">${h.bag.map((it) => g.hud.itemCard(it, true)).join('') || '<p>Empty</p>'}</div></div></div><button id="sheet-close">Close</button></div>`);
    [...el.querySelectorAll('#sheet-bag .item')].forEach((card, i) => card.addEventListener('click', () => { g.hud.equip(h.bag[i]); this.showGear(); })); this.wire(el, { '#sheet-close': () => this.resume('character-sheet') });
  }
  showEnd(won, from) {
    const g = this.game, h = g.hero, clock = `${Math.floor(g.elapsed / 60)}:${String(Math.floor(g.elapsed % 60)).padStart(2, '0')}`; g.state = 'over';
    const el = this.open('end-screen', `<div class="stack"><h1>${won ? 'The light returns' : 'Your lamp goes out'}</h1><p>${won ? 'Korundrax is glass and dust. Every crystal in the deep is shining.' : `Felled by ${from ? from.name : 'the dark'} in ${FLOOR_NAMES[g.floor.index]}.`}</p><div class="stats">${[['Floor', `${g.floor.index + 1} / ${FLOOR_NAMES.length}`], ['Level', h.level], ['Monsters slain', h.kills], ['Time', clock]].map(([k, v]) => `<div class="cut"><b>${v}</b>${k}</div>`).join('')}</div><div class="row"><button id="again">${won ? 'Descend again' : 'Try again'}</button><button id="to-title" class="quiet">Title</button></div></div>`);
    this.wire(el, { '#again': () => { this.close('end-screen'); g.newRun(Math.floor(Math.random() * 1e9)); }, '#to-title': () => { g.newRun(Math.floor(Math.random() * 1e9), true); this.showTitle(); } });
  }
}

// The title, cut from glass: each letter is straight strokes split into bright and dark facets.
const LOGO_STROKES = {
  S: [[0.9, 0.12, 0.2, 0.12], [0.2, 0.12, 0.1, 0.42], [0.1, 0.42, 0.9, 0.58], [0.9, 0.58, 0.8, 0.88], [0.8, 0.88, 0.08, 0.88]], H: [[0.12, 0, 0.12, 1], [0.88, 0, 0.88, 1], [0.12, 0.52, 0.88, 0.48]], A: [[0.5, 0, 0.04, 1], [0.5, 0, 0.96, 1], [0.22, 0.68, 0.78, 0.68]],
  T: [[0.02, 0.1, 0.98, 0.1], [0.5, 0.1, 0.5, 1]], E: [[0.12, 0, 0.12, 1], [0.12, 0.1, 0.9, 0.1], [0.12, 0.5, 0.74, 0.5], [0.12, 0.9, 0.9, 0.9]], R: [[0.12, 0, 0.12, 1], [0.12, 0.1, 0.84, 0.16], [0.84, 0.16, 0.8, 0.5], [0.8, 0.5, 0.12, 0.56], [0.42, 0.54, 0.92, 1]],
  L: [[0.14, 0, 0.14, 1], [0.14, 0.9, 0.9, 0.9]], U: [[0.12, 0, 0.14, 0.72], [0.14, 0.72, 0.5, 0.94], [0.5, 0.94, 0.86, 0.72], [0.86, 0.72, 0.88, 0]], M: [[0.08, 1, 0.12, 0], [0.12, 0, 0.5, 0.6], [0.5, 0.6, 0.88, 0], [0.88, 0, 0.92, 1]],
};
function drawLogo(canvas) {
  const g = canvas.getContext('2d'), word = 'SHATTERLUME', cell = 118, tall = 178, top = 60, left = (canvas.width - word.length * cell) / 2, thick = 17; g.clearRect(0, 0, canvas.width, canvas.height); g.lineJoin = 'round';
  const bars = []; [...word].forEach((ch, i) => { for (const [x0, y0, x1, y1] of LOGO_STROKES[ch]) { const ax = left + i * cell + 12 + x0 * (cell - 26), ay = top + y0 * tall, bx = left + i * cell + 12 + x1 * (cell - 26), by = top + y1 * tall, l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l; bars.push({ i, ax: ax - ux * 5, ay: ay - uy * 5, bx: bx + ux * 5, by: by + uy * 5, nx: -uy * thick, ny: ux * thick, ux: ux * 13, uy: uy * 13 }); } });
  const shape = (b, half) => { g.beginPath(); if (!half) { g.moveTo(b.ax, b.ay); g.lineTo(b.ax + b.nx + b.ux, b.ay + b.ny + b.uy); g.lineTo(b.bx + b.nx - b.ux, b.by + b.ny - b.uy); g.lineTo(b.bx, b.by); g.lineTo(b.bx - b.nx - b.ux, b.by - b.ny - b.uy); g.lineTo(b.ax - b.nx + b.ux, b.ay - b.ny + b.uy); } else { const s = half; g.moveTo(b.ax, b.ay); g.lineTo(b.ax + s * b.nx + b.ux, b.ay + s * b.ny + b.uy); g.lineTo(b.bx + s * b.nx - b.ux, b.by + s * b.ny - b.uy); g.lineTo(b.bx, b.by); } g.closePath(); };
  g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 26; g.strokeStyle = '#17120c'; g.lineWidth = 16; for (const b of bars) { shape(b); g.stroke(); } g.shadowBlur = 0;
  for (const b of bars) { const t = b.i / (word.length - 1), hue = 48 - t * 44, up = b.ny < 0 || (b.ny === 0 && b.nx < 0) ? 1 : -1; shape(b, up); g.fillStyle = `hsl(${hue} 100% 84%)`; g.fill(); shape(b, -up); g.fillStyle = `hsl(${hue} 88% 54%)`; g.fill(); }
}
