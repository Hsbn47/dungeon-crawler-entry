// Equipment: five rarities, five slots, rolled stats, named affixes and the legendary perks that bend the rules.
'use strict';

const RARITIES = [
  { name: 'Common', hex: '#cfd8e6', mult: 1, stats: 1 }, { name: 'Fine', hex: '#5df08a', mult: 1.12, stats: 2 }, { name: 'Rare', hex: '#45a6ff', mult: 1.28, stats: 2 },
  { name: 'Epic', hex: '#c065ff', mult: 1.46, stats: 3 }, { name: 'Legendary', hex: '#ffae2b', mult: 1.68, stats: 3 },
].map((r) => Object.assign(r, { rgb: rgb(r.hex) }));

const GEAR_SLOTS = ['weapon', 'helm', 'armor', 'boots', 'charm'];
const GEAR_NOUNS = { helm: ['Visor', 'Crown', 'Greathelm'], armor: ['Cuirass', 'Hauberk', 'Glassmail'], boots: ['Striders', 'Greaves', 'Treads'], charm: ['Pendant', 'Lens', 'Signet'] };

// Stats an item can roll: how big at level one, how much per level, how it reads in a tooltip.
const GEAR_STATS = {
  power: { base: 2.2, per: 0.6, text: (v) => `+${v} power` },
  health: { base: 12, per: 5, text: (v) => `+${v} health` },
  crit: { base: 4, per: 0.5, text: (v) => `+${v}% critical` },
  haste: { base: 5, per: 0.7, text: (v) => `+${v}% attack speed` },
  speed: { base: 4, per: 0.3, text: (v) => `+${v}% move speed` },
  mana: { base: 10, per: 3, text: (v) => `+${v} mana` },
  beam: { base: 10, per: 2, text: (v) => `+${v}% refraction` },
  guard: { base: 4, per: 0.6, text: (v) => `+${v}% guard` },
};
const SLOT_ROLLS = {
  weapon: ['crit', 'haste', 'beam', 'power'], helm: ['mana', 'crit', 'guard', 'beam'], armor: ['guard', 'power', 'mana'],
  boots: ['haste', 'guard', 'health'], charm: ['crit', 'beam', 'haste', 'mana', 'power'],
};
const SLOT_MAIN = { helm: 'health', armor: 'health', boots: 'speed', charm: 'power' };
const AFFIX_WORDS = { power: 'Kiln', health: 'Oaken', crit: 'Keen', haste: 'Quick', speed: 'Drifting', mana: 'Tidal', beam: 'Prismatic', guard: 'Bastion' };

const LEGENDARY_PERKS = {
  echo: { title: 'Fourfold Echo', text: 'Every 4th strike looses a beam of light.', slots: ['weapon'] },
  thirst: { title: 'Bright Thirst', text: 'Critical hits restore 3 health.', slots: ['weapon', 'charm'] },
  trail: { title: 'Molten Wake', text: 'Dashing leaves burning glass behind.', slots: ['boots'] },
  storm: { title: 'Shardstorm', text: 'Comet Shard calls down two more.', slots: ['helm', 'charm'] },
  aegis: { title: 'Mirror Aegis', text: 'Every 7 s the next blow is turned aside.', slots: ['armor'] },
  chorus: { title: 'Crystal Chorus', text: 'Crystals recover twice as fast.', slots: ['charm', 'helm'] },
};

function rollRarity(rng, luck) {
  const w = [58, 28, 11, 3.4, 0.9].map((v, i) => v * Math.pow(1 + luck, i));
  return rng.weighted(w.map((v, i) => [i, v]));
}

function rollItem(rng, level, luck = 0, o = {}) {
  const slot = o.slot || rng.weighted([['weapon', 3], ['helm', 2], ['armor', 2], ['boots', 2], ['charm', 2]]);
  const rarity = Math.max(o.least || 0, o.rarity === undefined ? rollRarity(rng, luck) : o.rarity), tier = RARITIES[rarity];
  const item = { slot, rarity, level, stats: {}, perk: null, id: Math.floor(rng.next() * 1e9) };
  const add = (stat, k = 1) => { const s = GEAR_STATS[stat]; item.stats[stat] = (item.stats[stat] || 0) + Math.max(1, Math.round((s.base + s.per * (level - 1)) * tier.mult * k * rng.range(0.85, 1.15))); };
  if (slot === 'weapon') { item.kind = o.kind || rng.pick(Object.keys(WEAPONS)); item.power = Math.round((9 + level * 2.2) * tier.mult * rng.range(0.94, 1.06)); }
  else add(SLOT_MAIN[slot], 1.2);
  const rolls = rng.shuffle([...SLOT_ROLLS[slot]]).slice(0, tier.stats - (slot === 'weapon' ? 0 : 1) + (rarity > 2 ? 1 : 0));
  for (const s of rolls) add(s);
  const word = AFFIX_WORDS[rolls[0] || SLOT_MAIN[slot] || 'power'], noun = slot === 'weapon' ? WEAPONS[item.kind].noun : rng.pick(GEAR_NOUNS[slot]);
  if (rarity === 4) {
    item.perk = rng.pick(Object.keys(LEGENDARY_PERKS).filter((k) => LEGENDARY_PERKS[k].slots.includes(slot)));
    item.name = `${rng.pick(['Dawnsplit', 'Vesperglass', 'Suncaller', 'Nightcut', 'Halowrought', 'Starvein'])} ${noun}`;
  } else item.name = rarity === 0 ? `Plain ${noun}` : `${word} ${noun}`;
  return item;
}

function itemLines(item, brief = false) {
  const lines = item.slot === 'weapon' ? [`${item.power} weapon power`, ...(brief ? [] : [WEAPONS[item.kind].hint])] : [];
  for (const s in item.stats) lines.push(GEAR_STATS[s].text(item.stats[s]));
  if (item.perk) lines.push(`${LEGENDARY_PERKS[item.perk].title}: ${LEGENDARY_PERKS[item.perk].text}`);
  return lines;
}
// A single number to compare two items for the same slot.
function itemScore(item) {
  if (!item) return 0;
  const worth = { power: 3, health: 0.45, crit: 1.6, haste: 1.5, speed: 1.4, mana: 0.35, beam: 0.6, guard: 1.6 };
  let s = (item.power || 0) * 3 + (item.perk ? 18 : 0);
  for (const k in item.stats) s += item.stats[k] * worth[k];
  return Math.round(s);
}
function salvageValue(item) { return Math.round((4 + item.level * 1.5) * (1 + item.rarity * 0.9)); }
