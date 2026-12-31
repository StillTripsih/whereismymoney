// After npm run build with VITE_BASE_PATH=/whereismymoney/:
// ENGINE=webkit (or chromium) node scripts/review-chart.mjs build 402
import { webkit, chromium } from 'playwright';
import assert from 'node:assert/strict';
import { resolve, sep } from 'node:path';
const engine = process.env.ENGINE || 'webkit',
  url = 'http://127.0.0.1:8211/whereismymoney/';
const [mode = 'build', width = '402', scenario = 'normal'] =
  process.argv.slice(2);
const folder = resolve(mode),
  w = +width,
  h = { 390: 844, 402: 874, 430: 932 }[w];
const day = '2027-01-03';
const shift = (n) =>
  new Date(Date.parse(day + 'T12:00:00Z') + n * 86400000)
    .toISOString()
    .slice(0, 10);
const rates = { THB: 1, USD: 34, UAH: 0.8, date: day, source: 'manual' },
  budget = {
    currency: 'THB',
    start: shift(-29),
    end: shift(6),
    amount: 25500,
    policy: 'spread',
    quick: [],
  };
const item = { kind: 'expense', category: 'cat-0', rates, note: 'test' };
const row = (n, amount, other = false) => ({
  ...item,
  id: 'd' + n + other,
  group: 'g' + n + other,
  date: shift(n),
  created: new Date(shift(n) + 'T00:03:15+07:00').toISOString(),
  amount,
  budgetId: other ? 'travel' : 'main',
  currency: other ? 'USD' : 'THB',
});
const seed = {
  schema: 1,
  revision: 17,
  categories: [
    { id: 'cat-0', name: 'Продукты', icon: 0, archived: false },
    { id: 'cat-unknown', name: 'Другое', icon: 1, archived: false },
  ],
  entries: [
    row(-29, 77),
    row(-18, 273),
    row(-6, 120),
    row(-4, 270),
    row(-3, 1040),
    row(-2, 620),
    row(0, 82),
    row(0, 4.25, true),
    {
      ...row(-1, 10, true),
      kind: 'income',
      budgetTopUp: true,
      budgetDelta: -10,
      budgetAdjustment: 'subtract',
    },
  ],
  rates: scenario === 'missing' ? { ...rates, USD: null } : rates,
  savings: { THB: 3400, USD: 90, UAH: 510 },
  savingsDate: '',
  display: 'THB',
  rateProvider: 'manual',
  language: 'ru',
  budget,
  categoryBudgets: [
    {
      ...budget,
      id: 'travel',
      currency: 'USD',
      amount: 300,
      name: 'Travel',
      categories: [],
    },
  ],
  dailyBudgetPlans: [
    { date: day, budgetId: 'main', amount: 850, currency: 'THB' },
    { date: day, budgetId: 'travel', amount: 42.85, currency: 'USD' },
  ],
};
const read = (page, key = 'state') =>
  page.evaluate(
    (key) =>
      new Promise((ok, fail) => {
        const req = indexedDB.open('where-is-my-money', 1);
        req.onerror = () => fail(req.error);
        req.onsuccess = () => {
          const db = req.result,
            r = db.transaction('ledger').objectStore('ledger').get(key);
          r.onsuccess = () => {
            db.close();
            ok(r.result);
          };
          r.onerror = () => fail(r.error);
        };
      }),
    key,
  );
const browser = await { chromium, webkit }[engine].launch({ headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
    timezoneId: 'Asia/Bangkok',
    locale: 'ru-RU',
    serviceWorkers: 'block',
  });
  await context.route('**/*', (r) => {
    const u = r.request().url();
    if (!u.startsWith(url) || r.request().method() !== 'GET') return r.abort();
    const f = resolve(
      folder,
      u.slice(url.length).split('?')[0] || 'index.html',
    );
    return f.startsWith(folder + sep) ? r.fulfill({ path: f }) : r.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(6500);
  await page.clock.setFixedTime(new Date(day + 'T00:03:21+07:00'));

  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const l = (s) => page.locator(s);
  const res = await page.goto(url, {
    waitUntil: 'domcontentloaded',
    timeout: 32000,
  });
  assert.equal(res.status(), 200);
  await l('.quick-expense .wimm-pad').waitFor();
  assert.equal(await l('.studio').count(), 0);
  assert.equal(await l('.home-transactions .entry').count(), 0);
  assert.equal((await read(page))?.entries?.length || 0, 0);
  await page.evaluate(async (state) => {
    localStorage.setItem('wimm-language', 'ru');

    await new Promise((ok, fail) => {
      const req = indexedDB.open('where-is-my-money', 1);
      req.onerror = () => fail(req.error);
      req.onsuccess = () => {
        const db = req.result,
          tx = db.transaction('ledger', 'readwrite');
        tx.objectStore('ledger').put(state, 'state');
        tx.oncomplete = () => {
          db.close();
          ok();
        };
        tx.onabort = () => fail(tx.error);
      };
    });
  }, seed);
  await page.reload();
  await page.locator('.budget-number').waitFor();
  assert.deepEqual(await read(page), seed);
  const rest = (n) => page.waitForTimeout(n),
    tabs = l('nav.bottom-nav button'),
    periods = l('.analysis-periods button'),
    cells = l('.studio [data-cell]'),
    q = (s) => l(s).first();
  const center = async (b, x = 0.5, y = 0.5) => {
    let r = await b.boundingBox();
    assert(r);
    return [Math.round(r.x + r.width * x), Math.round(r.y + r.height * y)];
  };
  const tap = async (b, x, y) => {
    let pt = await center(b, x, y);
    await page.touchscreen.tap(...pt);
    await rest(155);
  };
  await tap(tabs.nth(1));
  await q('.analysis-page').waitFor();
  await rest(330);
  // CDP supports a full touch stream. WebKit uses touch taps and pointer drags.
  const chart = q('.chart-navigation');
  const swipe = async (dx, dy, box = chart) => {
    let [x, y] = await center(box);
    if (engine === 'chromium') {
      const cdp = await context.newCDPSession(page);
      const send = async (type, pts) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
      await send('touchStart', [{ x, y }]);
      for (let i = 1; i <= 8; i++) {
        await send('touchMove', [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }]);
        await rest(18);
      }
      await send('touchEnd', []);
      await cdp.detach();
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y + dy, { steps: 8 });
      await page.mouse.up();
    }
    await rest(390);
  };
  const bounds = async (a, b) => {
    assert.equal(await cells.first().getAttribute('data-from'), shift(a));
    assert.equal(await cells.last().getAttribute('data-to'), shift(b));
  };
  const facts = async () =>
    (await q('.studio .facts').innerText()).replace(/\s/g, '');
  await bounds(-6, 0);
  assert.match(await facts(), /Потрачено2132฿/);
  const selectDate = async (i, step) => {
    await tap(l('.analysis-dates .date-trigger').nth(i));
    await q('.wheel-overlay').waitFor();
    await rest(380);
    const [x, y] = await center(q('.date-wheel'));
    await page.touchscreen.tap(x, y + 44 * step);
    await rest(690);
    const ok = q('.wheel-overlay .save-circle');
    assert(
      await ok.evaluate((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return el.contains(
          document.elementFromPoint(x + width / 2, y + height / 2),
        );
      }),
      'Calendar confirmation obscured',
    );
    await tap(ok);
    await rest(450);
    assert.equal(await l('.wheel-overlay').count(), 0);
  };
  await selectDate(0, 1);
  await bounds(-5, 0);
  await selectDate(1, -1);
  await bounds(-5, -1);
  await tap(periods.nth(1));
  await bounds(-6, 0);
  const checkHit = async () =>
    assert(
      await cells.evaluateAll((list) =>
        list.every((b) => {
          const r = b.getBoundingClientRect();
          return (
            r.width >= 40 &&
            [0.1, 0.5, 0.9].every((x) =>
              [0.1, 0.5, 0.9].every((y) =>
                b.contains(
                  document.elementFromPoint(
                    r.x + r.width * x,
                    r.y + r.height * y,
                  ),
                ),
              ),
            )
          );
        }),
      ),
    );
  await checkHit();
  await tap(cells.first());
  assert.match(await facts(), /Потрачено120฿/);
  await tap(cells.last());
  assert.match(await facts(), /Потрачено82฿/);
  await tap(cells.nth(1));
  assert.match(await facts(), /Потрачено0฿/);
  await tap(periods.nth(2));
  await bounds(-29, 0);
  await checkHit();
  assert.match(await facts(), /Потрачено2482฿/);
  assert(await q('.ladder').isVisible(), 'No plan must not hide spending');
  await tap(cells.first());
  await bounds(-29, -26);
  await tap(periods.nth(2));
  await tap(cells.last());
  await bounds(-4, 0);
  await tap(periods.nth(1));
  await swipe(6, 0);
  assert.equal(await periods.nth(1).getAttribute('aria-pressed'), 'true');
  await tap(periods.nth(1));
  await swipe(0, -125);
  assert.equal(await l('.studio [aria-pressed=true]').count(), 0);
  assert(await q('.analysis-records').evaluate((e) => e.scrollTop > 0));
  // Pan three days regardless of screen width.
  const pan = ((await chart.boundingBox()).width * 3) / 7;
  await swipe(pan, 0);
  await bounds(-9, -3);
  await swipe(-pan, 0);
  await bounds(-6, 0);
  await tap(periods.nth(1));
  await tap(q('.analysis-header .budget-picker-trigger'));
  await tap(
    l('.budget-select-options button').filter({ hasText: 'Все бюджеты' }),
  );
  await tap(q('.unified-confirm'));
  await tap(cells.last());
  const cat = (
    await q('.analysis-category-totals button b').innerText()
  ).replace(/\s/g, '');
  assert.match(
    await facts(),
    scenario === 'missing' ? /Неткурса/ : /Потрачено226,5฿/,
  );
  assert.equal(cat, scenario === 'missing' ? '—' : '226,5฿');
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  assert.deepEqual((await read(page)).entries, seed.entries);
  console.log('PASS', engine, w, scenario);
} finally {
  await browser.close();
}
