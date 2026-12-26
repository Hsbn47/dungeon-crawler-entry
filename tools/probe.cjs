// Opens game/index.html straight from disk with the network off, reports console errors, and takes a picture.
// Usage: node tools/probe.cjs <out.png> [javascript to run in the page] [settle seconds]
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');

(async () => {
  const [out = '/tmp/probe.png', script = '', settle = '2'] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, offline: true });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.stack}`));
  page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) problems.push(`network: ${r.url()}`); });
  await page.goto(pathToFileURL(join(__dirname, '..', 'game', 'index.html')).href);
  await page.waitForTimeout(1200);
  if (script) { const value = await page.evaluate(script); if (value !== undefined) console.log('result:', JSON.stringify(value)); }
  await page.waitForTimeout(+settle * 1000);
  await page.screenshot({ path: out });
  console.log(problems.length ? [...new Set(problems)].slice(0, 12).join('\n') : 'no console errors, no network requests');
  await browser.close();
})();
