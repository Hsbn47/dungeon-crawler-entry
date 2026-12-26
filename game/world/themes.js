// Gathers the four floors in the order they are descended, turns their colours into light, and names every room kind.
'use strict';

const FLOOR_THEMES = [BLOOMGLASS_HOLLOW, THUNDERFROST_VAULT, GILDED_ABYSS, UNLIGHT_THRONE].map((t) => {
  const scaled = ([hex, k]) => rgb(hex).map((v) => v * k);
  const lean = [-0.42, 0.80, 0.43], l = Math.hypot(...lean);
  return Object.assign({}, t, {
    stone: t.stone.map(rgb), moss: rgb(t.moss), glass: t.glass.map(rgb), crystals: t.crystals.map(rgb), beam: rgb(t.beam), trim: rgb(t.trim), rock: rgb(t.rock), arch: t.arch.map(rgb), abyss: t.abyss.map(rgb),
    sun: scaled(t.sun), sky: scaled(t.sky), bounce: scaled(t.bounce), tint: rgb(t.tint), flame: rgb(t.flame), sunDir: lean.map((v) => v / l), bloom: 0.2, exposure: 0.86,
  });
});
const FLOOR_NAMES = FLOOR_THEMES.map((t) => t.name);

// What a room is for: its map colour, icon, and the promise shown above the door that leads to it.
const ROOM_KINDS = {
  start: { label: 'Landing', color: '#e8eef2', icon: 'home' },
  battle: { label: 'Monster den', color: '#ff9a6a', icon: 'sword' },
  elite: { label: 'Elite lair', color: '#ff5a5a', icon: 'skull' },
  vault: { label: 'Treasure vault', color: '#ffd24a', icon: 'chest' },
  shrine: { label: 'Boon shrine', color: '#e9d2ff', icon: 'star' },
  spring: { label: 'Healing spring', color: '#7df0a8', icon: 'cup' },
  market: { label: 'Shard market', color: '#a8d8ff', icon: 'shard' },
  portal: { label: 'Portal hall', color: '#8ff0e0', icon: 'portal' },
  boss: { label: 'The Unlight throne', color: '#ff4a4a', icon: 'crown' },
};
