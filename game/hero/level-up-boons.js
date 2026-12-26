// Upgrades picked on level-up and at shrines; each one edits the hero's stat sheet.
'use strict';

const BOONS = {
  edge: { name: 'Honed Edge', icon: 'sword', text: '+16% damage', apply: (s) => { s.might *= 1.16; } },
  tempo: { name: 'Quickened Hands', icon: 'fangs', text: '+13% attack speed', apply: (s) => { s.haste *= 1.13; } },
  focus: { name: 'Fault Finder', icon: 'star', text: '+9% critical chance', apply: (s) => { s.crit += 0.09; } },
  ruin: { name: 'Ruinous Facet', icon: 'skull', text: 'Criticals deal +45%', apply: (s) => { s.critPower += 0.45; } },
  heart: { name: 'Lamplit Heart', icon: 'heart', text: '+35 health, heal 35', apply: (s) => { s.maxHp += 35; }, now: (h) => h.heal(35) },
  well: { name: 'Deep Well', icon: 'mana', text: '+25 mana, faster recovery', apply: (s) => { s.maxMp += 25; s.manaFlow *= 1.35; } },
  stride: { name: 'Long Stride', icon: 'boots', text: '+9% move speed', apply: (s) => { s.speed *= 1.09; } },
  hide: { name: 'Annealed Plate', icon: 'armor', text: 'Take 11% less damage', apply: (s) => { s.guard = 1 - (1 - s.guard) * 0.89; } },
  split: { name: 'Beam Splitter', icon: 'prism', text: 'Struck crystals fire one more beam', apply: (s) => { s.beamSplit += 1; } },
  chain: { name: 'Endless Mirror', icon: 'prism', text: 'Refraction leaps 2 crystals further', apply: (s) => { s.beamHops += 2; } },
  glare: { name: 'White Glare', icon: 'nova', text: 'Refraction deals +45%', apply: (s) => { s.beamPower *= 1.45; } },
  anneal: { name: 'Swift Anneal', icon: 'shard', text: 'Crystals recover 35% faster', apply: (s) => { s.crystalRest *= 0.65; } },
  nova: { name: 'Wide Nova', icon: 'nova', text: 'Prism Nova: +30% reach and damage', apply: (s) => { s.nova *= 1.3; } },
  comet: { name: 'Twin Comet', icon: 'comet', text: 'Comet Shard drops one more shard', apply: (s) => { s.comets += 1; } },
  dash: { name: 'Second Wind', icon: 'dash', text: '+1 dash charge', apply: (s) => { s.dashes += 1; } },
  leech: { name: 'Glass Leech', icon: 'heart', text: 'Heal 3% of damage dealt', apply: (s) => { s.leech += 0.03; } },
  luck: { name: 'Magpie Eye', icon: 'chest', text: 'Better loot rarity', apply: (s) => { s.luck += 0.35; } },
};
const BOON_LIMIT = { split: 2, chain: 2, dash: 2, comet: 2, leech: 3 };

function offerBoons(rng, taken, n = 3) {
  const open = Object.keys(BOONS).filter((k) => (taken[k] || 0) < (BOON_LIMIT[k] || 9));
  return rng.shuffle(open).slice(0, n);
}
