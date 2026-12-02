// Offline browser audit of the hosted build with fixture API responses.
// Supply Playwright via NODE_PATH and a local browser via UI_BROWSER_PATH.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const vm = require('node:vm');
const ts = require('typescript');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
function load(name, mocks = {}) {
  const module = { exports: {} };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.join(root, 'src', name), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { module, exports: module.exports, require: id => mocks[id], crypto: require('node:crypto'), Date });
  return module.exports;
}
const fixture = load('domain.ts', { './data': load('data.ts') }).initial();
const pages = {
  BUYER: ['products', 'wishlist', 'cart', 'offers', 'orders', 'reviews', 'cases', 'profile', 'notification'],
  SELLER: ['overview', 'listings', 'offers', 'orders', 'delivery', 'cases', 'profile', 'notification'],
  ADMIN: ['overview', 'users', 'listings', 'categories', 'orders', 'delivery', 'cases', 'settings', 'profile', 'notification'],
};
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const file = pathname.startsWith('/assets/') ? path.join(root, 'dist', pathname) : path.join(root, 'dist/index.html');
  if (!file.startsWith(path.join(root, 'dist')) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.setHeader('Content-Type', file.endsWith('.js') ? 'application/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html');
  res.end(fs.readFileSync(file));
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true, executablePath: process.env.UI_BROWSER_PATH });
  const failures = []; let checked = 0;
  try {
    for (const width of (process.env.UI_AUDIT_QUICK ? [320] : [320, 390, 768, 1440])) {
      for (const [role, routes] of Object.entries(pages)) {
        const context = await browser.newContext({ viewport: { width, height: 900 } });
        await context.addInitScript(() => sessionStorage.setItem('secondlife-access-token:' + location.origin, 'offline-test'));
        const account = fixture.accounts.find(a => a.role === role);
        const data = { ...fixture, actor: account.id };
        await context.route('**/api/**', route => route.fulfill({ json: data }));
        const page = await context.newPage();
        page.on('pageerror', error => failures.push(`${role}/${width}: ${error.message}`));
        for (const route of routes.filter(route => !process.env.UI_AUDIT_QUICK || ['overview', 'orders'].includes(route))) {
          await page.goto(`${origin}/${role.toLowerCase()}/${route}`);
          await page.locator('main').waitFor();
          try { await page.locator('main h1, main h2').first().waitFor({timeout: 8000}); }
          catch (error) { throw new Error(`${role}/${route}/${width}: ${await page.locator('main').innerText()} | ${failures.join('; ')}`); }
          const result = await page.evaluate(() => ({
            overflow: document.documentElement.scrollWidth > innerWidth + 1,
            badIcons: [...document.querySelectorAll('svg path')].filter(p => !p.getAttribute('d')).length,
            emoji: /\p{Extended_Pictographic}|\p{Regional_Indicator}|\uFE0F|\u20E3/u.test(document.querySelector('main').innerText),
          }));
          for (const [issue, found] of Object.entries(result)) if (found) {
            failures.push(`${role}/${route}/${width}: ${issue}`);
            if(issue==='overflow') console.log(role,route,width,await page.evaluate(()=>({width:innerWidth,doc:document.documentElement.scrollWidth,items:[...document.querySelectorAll('body *')].filter(e=>{if(e.getBoundingClientRect().right<=innerWidth+1)return false;return true;}).slice(0,12).map(e=>({tag:e.tagName,cls:e.className,right:e.getBoundingClientRect().right,parent:e.parentElement.className,overflow:getComputedStyle(e.parentElement).overflowX}))})));
          }
          if (route === 'cart' && role === 'BUYER') {
            assert.equal((await page.getByRole('button', {name:'Decrease quantity'}).first().innerText()).trim(), '\u2212');
            assert.equal((await page.getByRole('button', {name:'Increase quantity'}).first().innerText()).trim(), '+');
          }
          if (route === 'orders' && role !== 'BUYER') {
            assert.equal((await page.locator('main').getByRole('button', {name:/^View /}).first().innerText()).trim(), '\u2192');
          }
          if (route === 'listings' && role === 'SELLER') {
            await page.getByRole('button', { name: 'New listing', exact: true }).click();
            const dialog = page.getByRole('dialog'); await dialog.waitFor();
            assert(await dialog.getByRole('button', { name: 'Publish listing' }).isDisabled());
            assert.equal(await dialog.locator('input[type=file]').count(), 1);
            assert.equal(await dialog.locator('img').count(), 0);
            const box = await dialog.boundingBox();
            if (box.x < 0 || box.x + box.width > width + 1) failures.push(`SELLER/modal/${width}: overflow`);
            await page.getByRole('button', { name: 'Close dialog' }).click();
          }
          checked++;
        }
        if (width < 1024) {
          await page.getByRole('button', { name: 'Toggle navigation' }).click();
          await page.getByRole('navigation', { name: 'Workplace navigation' }).getByRole('link').first().click();
          assert.equal(await page.getByRole('button', { name: 'Toggle navigation' }).getAttribute('aria-expanded'), 'false');
        }
        await context.close();
      }
    }
    assert.deepEqual(failures, []);
    console.log(`PASS ${checked} page/viewport checks: no page overflow, emoji, missing SVG paths or JS errors; upload dialog and mobile navigation work.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
