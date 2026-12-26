// The four floors: their names, stone, glass colours, light and what lives on each.
'use strict';

const FLOOR_NAMES = ['The Glass Cloister', 'The Ember Kilns', 'The Drowned Choir', 'Throne of the Unlight'];

const FLOOR_THEMES = [
  {
    rooms: 8, pool: 'water', budget: 6.5, level: 1, kinds: [['wobblet', 5], ['snikkit', 4], ['rattlebow', 2.5], ['hexwick', 0.8]],
    stone: ['#5c63a0', '#a59fce'], moss: '#3f9f83', glass: ['#1fc8ff', '#8a45ff', '#ffa93a'],
    sun: ['#ffeccc', 1.02], sky: ['#8ea2e8', 0.44], bounce: ['#5a4a86', 0.42], tint: '#dfe2ff', banner: '#7a35e0', flame: '#ff9a3c',
  },
  {
    rooms: 9, pool: 'lava', budget: 10, level: 3, kinds: [['snikkit', 4], ['grumblok', 3], ['cindrake', 3], ['hexwick', 2], ['wobblet', 2], ['rattlebow', 2]],
    stone: ['#7c4c7e', '#c08c98'], moss: '#a8502f', glass: ['#ff4fb4', '#7a3dff', '#ff8a2b'],
    sun: ['#ffe0c0', 1.0], sky: ['#c08fd0', 0.42], bounce: ['#8a3a4a', 0.48], tint: '#ffe2dc', banner: '#d8322f', flame: '#ff7a2a',
  },
  {
    rooms: 10, pool: 'water', budget: 13, level: 5, kinds: [['rattlebow', 3], ['cairnback', 3], ['hexwick', 3], ['grumblok', 2.5], ['cindrake', 2], ['wobblet', 2]],
    stone: ['#37707f', '#7fb8ac'], moss: '#2a8a4e', glass: ['#2affc6', '#3a7dff', '#ffdc5e'],
    sun: ['#e6fff0', 1.0], sky: ['#79c4d8', 0.42], bounce: ['#2c5a70', 0.5], tint: '#dcfff4', banner: '#0f8f9a', flame: '#ffb14a',
  },
  {
    rooms: 4, pool: 'lava', budget: 14.5, level: 7, kinds: [['cairnback', 2], ['cindrake', 3], ['grumblok', 3], ['hexwick', 2], ['snikkit', 3]],
    stone: ['#4a4384', '#8779c2'], moss: '#7a2f8a', glass: ['#ff3d72', '#8a45ff', '#2fd8ff'],
    sun: ['#f2e2ff', 1.05], sky: ['#9a86e8', 0.46], bounce: ['#6a2a6a', 0.5], tint: '#ece0ff', banner: '#b01f5a', flame: '#ff5a8a',
  },
].map((t) => {
  const scaled = ([hex, k]) => rgb(hex).map((v) => v * k);
  const lean = [-0.42, 0.80, 0.43], l = Math.hypot(...lean);
  return Object.assign({}, t, {
    stone: t.stone.map(rgb), moss: rgb(t.moss), glass: t.glass.map(rgb), glassHex: t.glass, sun: scaled(t.sun), sky: scaled(t.sky), bounce: scaled(t.bounce),
    tint: rgb(t.tint), banner: rgb(t.banner), flame: rgb(t.flame), sunDir: lean.map((v) => v / l), bloom: 0.42, exposure: 0.86,
  });
});

// What a room is for: its map colour, icon, and the promise shown above the door that leads to it.
const ROOM_KINDS = {
  start: { label: 'Landing', color: '#9fe8ff', icon: 'home' },
  battle: { label: 'Monster den', color: '#ff8a5c', icon: 'sword' },
  elite: { label: 'Elite lair', color: '#ff4f7a', icon: 'skull' },
  vault: { label: 'Treasure vault', color: '#ffd24a', icon: 'chest' },
  shrine: { label: 'Boon shrine', color: '#c07bff', icon: 'star' },
  spring: { label: 'Healing spring', color: '#5cf0a8', icon: 'cup' },
  market: { label: 'Shard market', color: '#5cc8ff', icon: 'shard' },
  portal: { label: 'Portal hall', color: '#7df7ff', icon: 'portal' },
  boss: { label: 'The Unlight throne', color: '#ff3d72', icon: 'crown' },
};
