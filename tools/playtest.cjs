// Plays whole runs with a simple bot through the real input object and the real rules, without drawing.
// Usage: node tools/playtest.cjs [runs] [first seed] [clumsy|idle]
// "clumsy" sees only a third of the blows coming; "idle" stands still, to prove a run can be lost.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');

const BOT = require('./bot.cjs');

(async () => {
  const [runs = '3', first = '11', mode = ''] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  // Four runs at a time, so a small machine is not swamped.
  let next = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (next < +runs) await play(next++); }));
  async function play(i) {
    const page = await browser.newPage({ viewport: { width: 320, height: 200 } });
    page.on('pageerror', (e) => console.log('pageerror', e.stack.slice(0, 400)));
    await page.goto(pathToFileURL(join(__dirname, '..', 'game', 'index.html')).href); await page.waitForFunction('window.game');
    const seed = +first + i, kind = ['', 'lance', 'maul', 'fangs', 'wand'][i % 5];
    const r = await page.evaluate(`(${BOT})(${seed}, ${mode === 'idle'}, '${mode === 'idle' ? '' : kind}', ${mode === 'clumsy'})`);
    console.log(`seed ${seed} ${kind || 'any weapon'}: ${r.ended ? (r.ended.won ? 'WON' : `lost to ${r.ended.from}`) : 'timed out'} on floor ${r.floor} after ${Math.floor(r.time / 60)}m${Math.round(r.time % 60)}s, level ${r.level}, ${r.kills} slain ${r.boss || ''}`);
    for (const l of r.log) console.log('   ', l);
    await page.close();
  }
  await browser.close();
})();
