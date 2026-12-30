// Дымовой прогон PWA через Playwright (использует установленный Chrome).
// Запуск: node scripts/smoke.mjs [baseURL]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const base = process.argv[2] || 'http://127.0.0.1:4173/';
const outDir = path.resolve('screenshots');
fs.mkdirSync(outDir, { recursive: true });

const executablePath =
  process.env.CHROME_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const browser = await chromium.launch({ executablePath, headless: true });
const errors = [];

async function newPage(viewport) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    isMobile: viewport.width < 600,
    hasTouch: viewport.width < 600,
    locale: 'ru-RU',
  });
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return page;
}

const mobile = await newPage({ width: 390, height: 844 });
await mobile.goto(base, { waitUntil: 'networkidle' });
await mobile.screenshot({ path: path.join(outDir, '01-welcome-mobile.png'), fullPage: true });

await mobile.locator('input.input').fill('Миша');
await mobile.getByRole('button', { name: /Начать диагностику/ }).click();
await mobile.waitForSelector('.task-card');
await mobile.screenshot({ path: path.join(outDir, '02-task-mobile.png'), fullPage: true });

const answers = [
  ['0'],
  ['-5'],
  ['choice', 0],
  ['2,5'],
  ['-54,3'],
  ['4'],
  ['24'],
  ['10,5'],
  ['90'],
  ['109'],
  ['open', 'Пусть M — пересечение KY и XL. Треугольники XMY и XMK равны по стороне XM и двум прилежащим углам, поэтому MY = MK. Значит XL — серединный перпендикуляр к YK, и LK = LY.'],
  ['43'],
  ['choice', 1],
];

let shotBreak = false;
for (let i = 0; i < answers.length; i++) {
  const a = answers[i];
  if (a[0] === 'choice') {
    await mobile.locator('.option').nth(a[1]).click();
    await mobile.getByRole('button', { name: /^Ответить/ }).click();
  } else if (a[0] === 'open') {
    await mobile.locator('textarea').fill(a[1]);
    await mobile.getByRole('button', { name: /Сохранить ответ/ }).click();
  } else {
    await mobile.locator('#answer-input').fill(a[0]);
    await mobile.getByRole('button', { name: /^Ответить/ }).click();
  }
  if (i === answers.length - 1) {
    await mobile.waitForSelector('.break-card');
    shotBreak = true;
  }
}
if (shotBreak) {
  await mobile.screenshot({ path: path.join(outDir, '03-break-mobile.png'), fullPage: true });
  await mobile.getByRole('button', { name: /Продолжить с физики/ }).click();
}

const physics = [
  ['open', 'Общее — притяжение молекул. При сварке идёт диффузия, при пайке — диффузия с припоем, при слипании — сближение поверхностей.'],
  ['3,6'],
  ['0,96'],
  ['42'],
];
for (const a of physics) {
  await mobile.waitForSelector('.task-card');
  if (a[0] === 'open') {
    await mobile.locator('textarea').fill(a[1]);
    await mobile.getByRole('button', { name: /Сохранить ответ/ }).click();
  } else {
    await mobile.locator('#answer-input').fill(a[0]);
    await mobile.getByRole('button', { name: /^Ответить/ }).click();
  }
}

await mobile.waitForSelector('.selfcheck-card');
await mobile.screenshot({ path: path.join(outDir, '04-selfcheck-mobile.png'), fullPage: true });

// Оцениваем развёрнутые ответы: m11 — частично, p1 — полностью
const cards = mobile.locator('.selfcheck-card');
await cards.nth(0).getByRole('button', { name: /Частично/ }).click();
await cards.nth(1).getByRole('button', { name: /Решил полностью/ }).click();
await mobile.getByRole('button', { name: /Показать результаты/ }).click();

await mobile.waitForSelector('.results-top');
await mobile.screenshot({ path: path.join(outDir, '05-results-mobile.png'), fullPage: true });

// Проверяем, что ключевые тексты на месте
const bodyText = await mobile.locator('body').innerText();
for (const needle of ['Математический класс', 'Физико-химический класс', 'С чего начать', 'План на 2 недели']) {
  if (!bodyText.includes(needle)) errors.push(`not found on results: ${needle}`);
}

await mobile.getByRole('button', { name: /Разобрать все задачи/ }).click();
await mobile.waitForSelector('.review-list');
await mobile.screenshot({ path: path.join(outDir, '06-review-mobile.png'), fullPage: true });

await mobile.getByRole('button', { name: /План на 2 недели/ }).click();
await mobile.waitForSelector('.plan-grid');
await mobile.screenshot({ path: path.join(outDir, '07-plan-mobile.png'), fullPage: true });

// Возврат на главную и проверка сохранения
await mobile.getByRole('button', { name: /К результатам/ }).first().click();
await mobile.getByRole('button', { name: /На главную/ }).first().click();
await mobile.waitForSelector('.dash-grid');
await mobile.screenshot({ path: path.join(outDir, '08-dashboard-mobile.png'), fullPage: true });

await mobile.reload({ waitUntil: 'networkidle' });
await mobile.waitForSelector('.dash-grid');

// Десктопные скриншоты
const desktop = await newPage({ width: 1280, height: 900 });
await desktop.goto(base, { waitUntil: 'networkidle' });
await desktop.screenshot({ path: path.join(outDir, '09-welcome-desktop.png'), fullPage: true });
// восстановим состояние из localStorage мобильного (тот же origin)
await desktop.evaluate((state) => {
  localStorage.setItem('gym1543-start:v1', state);
}, await mobile.evaluate(() => localStorage.getItem('gym1543-start:v1')));
await desktop.reload({ waitUntil: 'networkidle' });
await desktop.waitForSelector('.dash-grid');
await desktop.getByRole('button', { name: /Результаты и треки/ }).click();
await desktop.waitForSelector('.results-top');
await desktop.screenshot({ path: path.join(outDir, '10-results-desktop.png'), fullPage: true });
await desktop.getByRole('button', { name: /Разобрать все задачи/ }).click();
await desktop.waitForSelector('.review-list');
await desktop.screenshot({ path: path.join(outDir, '11-review-desktop.png'), fullPage: true });

// ── Тренажёр аналогов (мобильный) ────────────────────────────────────────────
await mobile.getByRole('button', { name: /Тренажёр: похожие задачи/ }).click();
await mobile.waitForSelector('.practice-groups');
await mobile.screenshot({ path: path.join(outDir, '12-practice-list-mobile.png'), fullPage: true });

// 1) Числовая задача: подсказка → неверно → показать решение → следующая
await mobile.locator('.practice-task', { hasText: 'Порядок действий с дробями' }).click();
await mobile.waitForSelector('.practice-runner');
await mobile.screenshot({ path: path.join(outDir, '13-practice-task-mobile.png'), fullPage: true });

await mobile.getByRole('button', { name: /Нужна подсказка/ }).click();
await mobile.getByRole('button', { name: /Ещё подсказка/ }).click();
await mobile.locator('#practice-answer').fill('0');
await mobile.getByRole('button', { name: 'Проверить ответ' }).click();
await mobile.waitForSelector('.feedback-wrong');

await mobile.getByRole('button', { name: 'Показать решение' }).click();
await mobile.waitForSelector('.solution-card');
await mobile.screenshot({ path: path.join(outDir, '14-practice-solution-mobile.png'), fullPage: true });

await mobile.getByRole('button', { name: /Следующая задача/ }).click();
await mobile.waitForSelector('#practice-answer');
await mobile.locator('#practice-answer').fill('1,25');
await mobile.getByRole('button', { name: 'Проверить ответ' }).click();
await mobile.waitForSelector('.feedback-correct');
await mobile.getByRole('button', { name: 'К списку задач' }).first().click();
await mobile.waitForSelector('.practice-groups');

// 2) Задача с выбором: верный ответ с первой попытки
await mobile
  .locator('.practice-task', { hasText: 'Группировка с разностью квадратов' })
  .click();
await mobile.waitForSelector('.options');
await mobile.locator('.option').nth(0).click();
await mobile.getByRole('button', { name: 'Проверить ответ' }).click();
await mobile.waitForSelector('.feedback-correct');
if (!(await mobile.locator('.option-correct').count())) errors.push('option-correct not shown');
await mobile.getByRole('button', { name: 'К списку задач' }).first().click();
await mobile.waitForSelector('.practice-groups');
await mobile.screenshot({ path: path.join(outDir, '15-practice-list-after-mobile.png'), fullPage: true });

// 3) Возврат на главную и проверка, что прогресс тренажёра виден
await mobile.getByRole('button', { name: /На главную/ }).click();
await mobile.waitForSelector('.dash-grid');
const dashText = await mobile.locator('body').innerText();
if (!dashText.includes('2/41')) errors.push('dashboard does not show practice progress 2/41');

// Десктоп: тренажёр
await desktop.evaluate((state) => {
  localStorage.setItem('gym1543-start:v1', state);
}, await mobile.evaluate(() => localStorage.getItem('gym1543-start:v1')));
await desktop.reload({ waitUntil: 'networkidle' });
await desktop.waitForSelector('.dash-grid');
await desktop.getByRole('button', { name: /Тренажёр: похожие задачи/ }).click();
await desktop.waitForSelector('.practice-groups');
await desktop.screenshot({ path: path.join(outDir, '16-practice-desktop.png'), fullPage: true });

// Проверка, что состояние тренажёра сохранилось после перезагрузки
await desktop.reload({ waitUntil: 'networkidle' });
const saved = await desktop.evaluate(() => localStorage.getItem('gym1543-start:v1'));
if (!saved || !saved.includes('an-A1-2')) errors.push('practice attempts not saved');

// Переход «разбор ошибки → похожие задачи по навыку → назад в разбор»
await desktop.waitForSelector('.dash-grid');
await desktop.getByRole('button', { name: /^Разобрать задачи/ }).click();
await desktop.waitForSelector('.review-list');
await desktop.getByRole('button', { name: /Решить похожие задачи/ }).first().click();
await desktop.waitForSelector('.practice-skill-banner');
const skillBanner = await desktop.locator('.practice-skill-banner').innerText();
if (!skillBanner.includes('Равенство треугольников')) {
  errors.push('skill practice banner mismatch: ' + skillBanner.slice(0, 80));
}
await desktop.screenshot({ path: path.join(outDir, '17-practice-skill-desktop.png'), fullPage: true });
await desktop.getByRole('button', { name: /К разбору/ }).click();
await desktop.waitForSelector('.review-list');

await browser.close();

if (errors.length) {
  console.error('ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('OK: smoke passed, screenshots in', outDir);
