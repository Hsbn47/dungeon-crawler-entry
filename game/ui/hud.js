// The heads-up display: health, mana, skills with cooldowns, quest list, worn gear and bag, loot and boss panels.
'use strict';

const byId = (id) => document.getElementById(id);

class Hud {
  constructor(game) {
    this.game = game; this.root = byId('hud'); this.bannerLeft = 0; this.lootLeft = 0; this.slow = 0; this.wasHurt = null; this.cache = {};
    this.buildSkillBar(); this.buildInventory();
  }
  setText(el, value) { if (el.textContent !== value) el.textContent = value; }
  setBar(id, value, max) {
    const el = byId(id), w = `${clamp(value / max, 0, 1) * 100}%`, [ghost, fill, text] = el.children;
    if (this.cache[id] !== w) { this.cache[id] = w; ghost.style.width = w; fill.style.width = w; }
    this.setText(text, `${Math.max(0, Math.ceil(value))} / ${Math.round(max)}`);
  }

  buildSkillBar() {
    const slots = [['attack', 'LMB', 'blade'], ['comet', 'RMB', 'comet'], ['nova', 'Q', 'nova'], ['spectrum', 'R', 'spectrum'], ['dash', 'SPACE', 'dash'], ['hp', '1', 'potionHp'], ['mp', '2', 'potionMp']];
    const tint = { comet: '#b45cff', nova: '#38d8ff', spectrum: '#ff6ad0', dash: '#6dffb8' };
    byId('skill-bar').innerHTML = slots.map(([id, key, icon]) => `<div class="skill ${id === 'spectrum' ? 'ultimate' : ''}" data-id="${id}"><img src="${iconUrl(icon, tint[id])}" alt=""><u></u><b>${key}</b><em></em></div>`).join('');
    this.skills = Object.fromEntries([...byId('skill-bar').children].map((el) => [el.dataset.id, el]));
  }
  // Cooldown shows as a dark sweep over the icon with the seconds left on top.
  setSkill(id, left, total, badge, ready) {
    const el = this.skills[id], u = el.children[1], share = clamp(left / total, 0, 1);
    u.style.background = share > 0.01 ? `conic-gradient(rgba(8,3,26,.82) ${share * 360}deg, transparent 0)` : ''; this.setText(u, left > 0.9 ? `${Math.ceil(left)}` : '');
    this.setText(el.children[3], badge); el.classList.toggle('ready', ready && share <= 0.01); el.classList.toggle('poor', !ready);
  }

  buildInventory() {
    for (const id of ['worn-gear', 'bag-cells']) {
      const n = id === 'worn-gear' ? GEAR_SLOTS.length : BAG_SIZE; byId(id).innerHTML = '<div class="cell empty"></div>'.repeat(n);
      [...byId(id).children].forEach((el, i) => {
        const item = () => id === 'worn-gear' ? this.game.hero.gear[GEAR_SLOTS[i]] : this.game.hero.bag[i];
        el.addEventListener('mouseenter', () => { if (item()) this.showTip(item(), el); }); el.addEventListener('mouseleave', () => { byId('item-tip').hidden = true; });
        el.addEventListener('mousedown', (ev) => { ev.preventDefault(); if (id === 'bag-cells' && item()) { if (ev.button === 2) this.salvage(item()); else this.equip(item()); } });
      });
    }
  }
  equip(item) { this.game.hero.equip(item); this.game.audio.play('equip'); this.refreshGear(); byId('item-tip').hidden = true; }
  salvage(item) { const h = this.game.hero; h.bag.splice(h.bag.indexOf(item), 1); h.shards += salvageValue(item); this.game.audio.play('shard'); this.refreshGear(); byId('item-tip').hidden = true; }
  refreshGear() {
    const h = this.game.hero, fill = (el, item, extra, blank) => { el.className = `cell ${item ? extra : 'empty'}`; el.style.setProperty('--tint', item ? RARITIES[item.rarity].hex : '#4a3a86'); el.innerHTML = item ? `<img src="${itemIcon(item)}" alt="${item.name}">` : blank ? `<img src="${iconUrl(blank, '#6a5ab0')}" alt="" style="opacity:.25">` : ''; };
    [...byId('worn-gear').children].forEach((el, i) => fill(el, h.gear[GEAR_SLOTS[i]], '', GEAR_SLOTS[i] === 'weapon' ? 'blade' : GEAR_SLOTS[i]));
    [...byId('bag-cells').children].forEach((el, i) => { const it = h.bag[i]; fill(el, it, it && itemScore(it) > itemScore(h.gear[it.slot]) ? 'better' : ''); });
    this.skills.attack.children[0].src = itemIcon(h.gear.weapon);
  }
  itemCard(item, compare, brief) {
    const worn = this.game.hero.gear[item.slot], delta = compare && worn && worn !== item ? itemScore(item) - itemScore(worn) : 0;
    return `<div class="item" style="--tint:${RARITIES[item.rarity].hex}"><img src="${itemIcon(item)}" alt=""><div><h4>${item.name}</h4><small>${RARITIES[item.rarity].name} ${item.slot === 'weapon' ? WEAPONS[item.kind].noun.toLowerCase() : item.slot}, level ${item.level}</small>${itemLines(item, brief).map((l) => `<p>${l}</p>`).join('')}${delta ? `<p class="${delta > 0 ? 'gain' : 'loss'}">${delta > 0 ? '\u25B2 Better' : '\u25BC Weaker'} than worn (${delta > 0 ? '+' : ''}${delta})</p>` : ''}</div></div>`;
  }
  showTip(item, near) { const tip = byId('item-tip'), box = near.getBoundingClientRect(); tip.innerHTML = this.itemCard(item, true); tip.hidden = false; tip.style.left = `${Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, box.left - tip.offsetWidth - 10))}px`; tip.style.top = `${Math.max(8, Math.min(innerHeight - tip.offsetHeight - 8, box.top - tip.offsetHeight / 2))}px`; }
  showLoot(item) { const el = byId('loot-panel'); el.innerHTML = `<h3>${item.rarity > 2 ? 'Rare find' : 'Loot'}</h3>${this.itemCard(item, true, true)}`; el.classList.add('shown'); this.lootLeft = 5; this.refreshGear(); }
  showBanner(title, sub, seconds) { const el = byId('banner'); el.children[0].textContent = title; el.children[1].textContent = sub; el.classList.add('shown'); this.bannerLeft = seconds; }

  questLines() {
    const { floor, boss } = this.game, rooms = floor.rooms, seen = rooms.filter((r) => r.seen).length, elite = rooms.find((r) => r.kind === 'elite'), portal = rooms.find((r) => r.kind === 'portal'), vault = rooms.find((r) => r.kind === 'vault'), last = rooms.find((r) => r.kind === 'boss');
    const lines = [['Beat the elite: Violet Key', !!(elite && elite.cleared)]];
    if (last) lines.push([boss ? 'Crack its shell: strike crystals' : 'Slay Korundrax on its throne', last.cleared]);
    else { lines.push(['Fell the portal guardian', portal.cleared]); const open = vault && !floor.halls.some((h) => h.link.lock === 'gold'); lines.push(['Gold Key opens the vault', open]); }
    lines.push([`Rooms explored ${seen} / ${rooms.length}`, seen === rooms.length]);
    return lines;
  }

  update(dt) {
    const { hero: h, state, boss, floor } = this.game; this.root.hidden = state === 'title';
    if (state === 'title') return;
    if ((this.bannerLeft -= dt) < 0) byId('banner').classList.remove('shown');
    if ((this.lootLeft -= dt) < 0) byId('loot-panel').classList.remove('shown');
    this.setBar('health-bar', h.hp, h.stats.maxHp); this.setBar('mana-bar', h.mp, h.stats.maxMp);
    const w = WEAPONS[h.weaponKind()]; this.setSkill('attack', h.cooldown, w.rate / h.stats.haste, '', true);
    for (const id in SKILLS) { const s = SKILLS[id], open = h.level >= s.level; this.setSkill(id, open ? h.skillRest[id] : 0, s.rest, open ? '' : `Lv${s.level}`, open && h.mp >= s.mana); }
    this.setSkill('dash', h.dashCharges > 0 ? 0 : h.dashRest, DASH.rest, h.stats.dashes > 1 ? `${h.dashCharges}` : '', h.dashCharges > 0);
    this.setSkill('hp', 0, 1, `${h.potions.hp}`, h.potions.hp > 0); this.setSkill('mp', 0, 1, `${h.potions.mp}`, h.potions.mp > 0);
    byId('boss-bar').style.display = boss ? 'block' : 'none';
    if (boss) { this.setText(byId('boss-bar').children[0], boss.name); const bar = byId('boss-bar').children[1], share = `${clamp(boss.hp / boss.maxHp, 0, 1) * 100}%`; bar.children[0].style.width = share; bar.children[1].style.width = share; this.setText(bar.children[2], `${Math.max(0, Math.ceil(boss.hp))} / ${Math.round(boss.maxHp)}   Phase ${boss.phase} of 3`); }
    if ((this.slow -= dt) > 0) return;
    this.slow = 0.15;
    const hurt = h.hp < h.stats.maxHp * 0.3; if (hurt !== this.wasHurt) { this.wasHurt = hurt; drawPortrait(byId('portrait'), hurt); }
    this.setText(byId('level-badge'), `${h.level}`); const need = h.xpNeeded(); byId('xp-bar').children[0].style.width = `${h.xp / need * 100}%`; this.setText(byId('xp-bar').children[1], `Level ${h.level}   ${Math.floor(h.xp)} / ${need} EXP`);
    this.setHtml('purse', `<span><img src="${iconUrl('shard', '#58d8ff')}" alt="">${h.shards}</span><span><img src="${iconUrl('skull', '#8a3a5a')}" alt="">${h.kills}</span>`);
    this.setHtml('keyring', ['gold', 'violet'].map((k) => `<span class="${floor.keys[k] ? 'held' : ''}"><img src="${iconUrl('key', k === 'gold' ? '#ffcf3a' : '#cb6bff')}" alt=""> ${floor.keys[k]}</span>`).join(''));
    this.setText(byId('minimap-panel').children[0], `${floor.index + 1}F  ${FLOOR_NAMES[floor.index]}`); this.setText(byId('quest-panel').children[0], floor.index === 3 ? 'End the Unlight' : 'Find the way down');
    this.setHtml('quest-panel', null, this.questLines().map(([t, done]) => `<li class="${done ? 'done' : ''}">${t}</li>`).join(''));
    if (boss) this.setHtml('boss-shell', boss.shell > 0 ? `<img src="${iconUrl('prism', '#5ce4ff')}" alt="">`.repeat(boss.shell) + '<span>Shell up: strike the crystals</span>' : boss.stun > 0 ? '<span>Staggered: strike now</span>' : '');
  }
  setHtml(id, html, list) { const el = list === undefined ? byId(id) : byId(id).children[1], v = list === undefined ? html : list; if (this.cache[`h-${id}`] !== v) { this.cache[`h-${id}`] = v; el.innerHTML = v; } }
}
