// Минимальный кросс-браузерный smoke в WebKit (Safari-движок).
// Запуск: npx playwright-core install webkit (один раз), затем node scripts/smoke-webkit.mjs [baseURL]
// Если WebKit не установлен — скрипт мягко пропускается (exit 0).
import { webkit } from 'playwright-core';

const base = process.argv[2] || 'http://127.0.0.1:4173/';
const errors = [];
const check = (cond, msg) => {
  if (!cond) errors.push(msg);
};

let browser;
try {
  browser = await webkit.launch({ headless: true });
} catch {
  console.log('SKIP: WebKit не установлен. Установи: npx playwright-core install webkit');
  process.exit(0);
}

try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await page.addInitScript(() => {
    try {
      localStorage.setItem('gym1543-start:onboarded', '1');
    } catch {
      // ignore
    }
  });
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForSelector('.welcome-setup');
  check((await page.locator('h1').first().innerText()).includes('Сначала'), 'welcome h1 missing');

  // Deep link на русский язык
  await page.goto(`${base}#/russian`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.russian');
  check((await page.locator('.ru-rule').count()) >= 10, 'russian rules missing in WebKit');

  // Настройки: тёмная тема
  await page.goto(`${base}#/settings`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.settings');
  await page.getByRole('button', { name: 'Тёмная' }).click();
  check((await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark', 'dark theme not applied in WebKit');
  await page.getByRole('button', { name: 'Светлая' }).click();

  // Офлайн-перезагрузка
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ctx.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
  await page.waitForTimeout(500);
  check((await page.locator('h1').count()) >= 1, 'offline reload failed in WebKit');
} catch (e) {
  errors.push(`webkit: ${e instanceof Error ? e.message : String(e)}`);
} finally {
  await browser.close();
}

if (errors.length) {
  console.error('WebKit ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('OK: WebKit smoke passed');
