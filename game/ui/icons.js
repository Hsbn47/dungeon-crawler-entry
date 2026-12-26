// Hand-plotted vector icons for skills, gear, potions, keys and room signs, inked once and reused as images.
'use strict';

// Each icon is a list of [fill, path] in a 64 by 64 box; '*' takes the tint asked for.
const ICON_ART = {
  blade: [['#e9f1ff', 'M50 6L58 6L58 14L28 46L18 36Z'], ['*', 'M50 10L54 10L54 14L27 41L23 37Z'], ['#ffc34d', 'M12 34L30 52L26 56L8 38Z'], ['#7a3d4f', 'M14 44L20 50L10 60L4 54Z']],
  lance: [['#7a3d4f', 'M8 52L36 24L40 28L12 56Z'], ['#ffc34d', 'M30 22L42 34L38 38L26 26Z'], ['#e9f1ff', 'M60 4L54 32L32 10Z'], ['*', 'M55 9L50 25L39 14Z']],
  maul: [['#7a3d4f', 'M8 56L34 28L40 34L14 60Z'], ['#b9c3e6', 'M24 14L38 4L60 26L50 40Z'], ['#ffc34d', 'M31 12L37 8L56 27L52 33Z'], ['*', 'M38 14L50 26L46 30L34 18Z']],
  fangs: [['#e9f1ff', 'M8 6L16 6L46 44L38 50Z'], ['#e9f1ff', 'M56 6L48 6L18 44L26 50Z'], ['*', 'M54 9L50 9L23 43L27 46Z'], ['#ffc34d', 'M34 48L48 38L52 44L38 54Z'], ['#ffc34d', 'M30 48L16 38L12 44L26 54Z']],
  wand: [['#7a3d4f', 'M8 54L34 28L38 32L12 58Z'], ['#ffc34d', 'M28 12L34 30L52 36L46 42L28 36L22 18Z'], ['*', 'M46 4L60 18L46 32L32 18Z'], ['#ffffff', 'M46 9L52 17L46 20L40 17Z']],
  helm: [['#eef1ff', 'M12 34C12 14 22 8 32 8C42 8 52 14 52 34L52 54L40 58L40 40L24 40L24 58L12 54Z'], ['*', 'M28 6L36 6L36 34L28 34Z'], ['#ffc34d', 'M10 32L54 32L54 38L10 38Z']],
  armor: [['#dfe5fa', 'M10 14L24 8L32 16L40 8L54 14L50 32L48 56L16 56L14 32Z'], ['*', 'M32 22L42 32L32 46L22 32Z'], ['#ffc34d', 'M16 50L48 50L48 56L16 56Z']],
  boots: [['#dfe5fa', 'M20 6L38 6L38 36L56 44L56 56L18 56Z'], ['*', 'M20 14L38 14L38 22L20 22Z'], ['#ffc34d', 'M18 50L56 50L56 58L18 58Z']],
  charm: [['#ffc34d', 'M32 4C46 4 54 14 50 26L46 25C48 16 42 9 32 9C22 9 16 16 18 25L14 26C10 14 18 4 32 4Z'], ['*', 'M32 20L48 38L32 60L16 38Z'], ['#ffffff', 'M32 26L40 37L32 40L24 37Z']],
  nova: [['*', 'M32 2L37 22L54 10L42 27L62 32L42 37L54 54L37 42L32 62L27 42L10 54L22 37L2 32L22 27L10 10L27 22Z'], ['#ffffff', 'M32 22L42 32L32 42L22 32Z']],
  comet: [['#ffb14a', 'M60 4L34 20L24 34L42 44L50 30Z'], ['*', 'M28 26L42 40L30 58L10 56L8 38Z'], ['#ffffff', 'M26 34L34 41L26 46L18 42Z']],
  spectrum: [['#ff4f7a', 'M4 50L56 6L60 10L8 54Z'], ['#ffd23d', 'M10 54L60 14L62 20L14 58Z'], ['#3ec8ff', 'M2 44L50 4L56 5L4 49Z'], ['#4dff9d', 'M4 52L58 8L60 12L8 56Z'], ['*', 'M4 36L24 60L2 62Z']],
  dash: [['*', 'M30 10L58 32L30 54L38 32Z'], ['#ffffff', 'M8 16L26 16L30 22L12 22Z'], ['#ffffff', 'M2 30L26 30L26 36L2 36Z'], ['#ffffff', 'M8 44L30 44L26 50L8 50Z']],
  potionHp: [['#ffd98a', 'M24 4L40 4L40 12L24 12Z'], ['#dfe9ff', 'M26 12L38 12L38 22C52 28 56 40 52 50C48 60 16 60 12 50C8 40 12 28 26 22Z'], ['#ff3355', 'M14 38L50 38C52 54 46 57 32 57C18 57 12 54 14 38Z'], ['#ffb3c0', 'M20 42L28 42L26 50L20 50Z']],
  potionMp: [['#ffd98a', 'M24 4L40 4L40 12L24 12Z'], ['#dfe9ff', 'M26 12L38 12L38 22C52 28 56 40 52 50C48 60 16 60 12 50C8 40 12 28 26 22Z'], ['#2f7dff', 'M14 38L50 38C52 54 46 57 32 57C18 57 12 54 14 38Z'], ['#b3d4ff', 'M20 42L28 42L26 50L20 50Z']],
  key: [['*', 'M20 6C32 6 36 16 34 24L58 48L58 58L48 58L48 50L40 50L40 42L28 32C16 34 6 28 6 18C6 10 12 6 20 6ZM18 12A6 6 0 1 0 18.1 12Z']],
  shard: [['*', 'M32 2L48 22L38 62L26 62L16 22Z'], ['#ffffff', 'M32 8L38 22L32 50L26 22Z']],
  sword: [['#ffffff', 'M50 6L58 6L58 14L28 46L18 36Z'], ['*', 'M12 32L32 52L28 56L8 36Z'], ['*', 'M14 44L20 50L10 60L4 54Z'], ['#ffffff', 'M14 6L6 6L6 14L18 26L24 20Z'], ['*', 'M44 40L50 34L60 54L54 60Z']],
  skull: [['#ffffff', 'M32 4C50 4 58 16 56 32C55 40 48 42 48 46L48 58L16 58L16 46C16 42 9 40 8 32C6 16 14 4 32 4Z'], ['*', 'M14 28C18 20 28 24 27 32C26 40 14 38 14 28ZM50 28C46 20 36 24 37 32C38 40 50 38 50 28Z'], ['*', 'M32 36L36 44L28 44Z'], ['*', 'M23 50L27 50L27 58L23 58ZM30 50L34 50L34 58L30 58ZM37 50L41 50L41 58L37 58Z']],
  chest: [['#a5562f', 'M6 28C6 14 14 10 32 10C50 10 58 14 58 28Z'], ['#8a4424', 'M6 30L58 30L58 54L6 54Z'], ['*', 'M4 26L60 26L60 34L4 34ZM26 22L38 22L38 42L26 42Z'], ['*', 'M10 12L16 11L16 54L10 54ZM48 11L54 12L54 54L48 54Z']],
  star: [['*', 'M32 2L40 23L62 24L45 38L51 60L32 47L13 60L19 38L2 24L24 23Z'], ['#ffffff', 'M32 14L37 27L32 40L27 27Z']],
  cup: [['*', 'M12 8L52 8C52 28 44 36 36 38L36 48L46 54L46 58L18 58L18 54L28 48L28 38C20 36 12 28 12 8Z'], ['#ffffff', 'M18 14L46 14L44 22L20 22Z']],
  portal: [['*', 'M32 2C50 2 58 18 58 34L58 60L46 60L46 34C46 22 40 14 32 14C24 14 18 22 18 34L18 60L6 60L6 34C6 18 14 2 32 2Z'], ['#ffffff', 'M32 20C40 20 42 30 42 38L42 60L22 60L22 38C22 30 24 20 32 20Z'], ['*', 'M32 28L38 42L32 56L26 42Z']],
  crown: [['*', 'M4 14L18 30L32 6L46 30L60 14L54 54L10 54Z'], ['#ffffff', 'M12 44L52 44L51 50L13 50Z']],
  home: [['*', 'M32 4L60 30L52 30L52 58L12 58L12 30L4 30Z'], ['#ffffff', 'M26 38L38 38L38 58L26 58Z']],
  heart: [['*', 'M32 58C10 42 4 30 6 20C9 6 26 4 32 18C38 4 55 6 58 20C60 30 54 42 32 58Z'], ['#ffffff', 'M14 20C16 13 22 13 25 17C20 18 18 22 18 28C14 26 13 24 14 20Z']],
  mana: [['*', 'M32 2C44 20 54 30 54 42C54 54 44 62 32 62C20 62 10 54 10 42C10 30 20 20 32 2Z'], ['#ffffff', 'M22 36C18 44 22 52 28 54C24 48 22 44 22 36Z']],
  facet: [['*', 'M32 2L58 17L58 47L32 62L6 47L6 17Z'], ['#ffffff', 'M32 9L48 19L32 29L16 19Z'], ['#7a0a1c', 'M32 35L50 25L50 44L32 55Z']],
  prism: [['*', 'M32 6L56 50L8 50Z'], ['#ffffff', 'M32 16L38 46L18 46Z'], ['#ffd23d', 'M44 28L62 22L62 28L46 32Z'], ['#ff4f7a', 'M46 32L62 32L62 38L49 37Z']],
  shut: [['#ffffff', 'M20 26L20 18C20 6 44 6 44 18L44 26L38 26L38 19C38 13 26 13 26 19L26 26Z'], ['*', 'M10 26L54 26L54 58L10 58Z'], ['#1a1030', 'M29 36L35 36L37 50L27 50Z']],
};
const iconCache = new Map();

function iconCanvas(name, tint = '#8fe6ff') {
  const key = name + tint;
  if (iconCache.has(key)) return iconCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 104;
  const g = c.getContext('2d'); g.scale(104 / 76, 104 / 76); g.translate(6, 6); g.lineJoin = 'round';
  const art = (ICON_ART[name] || ICON_ART.star).map(([fill, d]) => [fill === '*' ? tint : fill, new Path2D(d)]);
  g.strokeStyle = '#0f1013'; g.lineWidth = 7; for (const [, p] of art) g.stroke(p);
  for (const [fill, p] of art) {
    g.fillStyle = fill; g.fill(p, 'evenodd'); g.save(); g.clip(p, 'evenodd');
    const sheen = g.createLinearGradient(0, 0, 40, 64); sheen.addColorStop(0, 'rgba(255,255,255,.45)'); sheen.addColorStop(0.45, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(20,5,60,.42)');
    g.fillStyle = sheen; g.fillRect(0, 0, 64, 64); g.restore();
  }
  iconCache.set(key, c);
  return c;
}
function iconUrl(name, tint) { const c = iconCanvas(name, tint); return c.url || (c.url = c.toDataURL()); }
function itemIcon(item) { return iconUrl(item.slot === 'weapon' ? item.kind : item.slot, RARITIES[item.rarity].hex); }

// The hero's portrait for the health panel: white helm, lit visor, red plume.
function drawPortrait(canvas, hurt) {
  const g = canvas.getContext('2d'), w = canvas.width; g.setTransform(w / 100, 0, 0, w / 100, 0, 0); g.clearRect(0, 0, 100, 100); g.lineJoin = 'round';
  const back = g.createRadialGradient(50, 40, 5, 50, 50, 70); back.addColorStop(0, hurt ? '#ff5a78' : '#7d93a3'); back.addColorStop(1, '#1c2228'); g.fillStyle = back; g.fillRect(0, 0, 100, 100);
  const part = (fill, d, line = 3.5) => { const p = new Path2D(d); g.strokeStyle = '#121316'; g.lineWidth = line; g.stroke(p); g.fillStyle = fill; g.fill(p); };
  part('#ee2747', 'M52 14C70 -2 98 8 96 34C90 22 80 22 66 28Z'); part('#ff5a4d', 'M50 16C62 4 82 6 86 20C76 16 66 20 60 28Z');
  part('#c71d3f', 'M8 100C10 82 24 76 50 76C76 76 90 82 92 100Z'); part('#dfe3fb', 'M14 88C20 74 34 74 40 84L36 100L10 100ZM86 88C80 74 66 74 60 84L64 100L90 100Z'); part('#ffbf3f', 'M36 82L64 82L58 96L42 96Z');
  part('#f4f4ff', 'M20 52C18 24 34 14 50 14C66 14 82 24 80 52L76 76L60 84L40 84L24 76Z'); part('#cfd4f4', 'M62 18C76 24 82 36 80 52L76 76L64 82C70 60 70 36 62 18Z', 0.01);
  part('#1b1436', 'M26 48C40 42 60 42 74 48L72 62C60 58 40 58 28 62Z'); part('#ffbf3f', 'M46 12L54 12L56 46L50 52L44 46Z');
  g.shadowColor = '#4fe8ff'; g.shadowBlur = 14; part('#8ff6ff', 'M32 51L43 50L42 57L33 58ZM68 51L57 50L58 57L67 58Z', 0.01); g.shadowBlur = 0;
  part('#ffbf3f', 'M20 44L6 26L10 52L22 60ZM80 44L94 26L90 52L78 60Z');
}
