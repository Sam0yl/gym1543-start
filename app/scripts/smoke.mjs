// Сквозной дымовой прогон PWA через Playwright (использует установленный Chrome).
// Запуск: node scripts/smoke.mjs [baseURL]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const base = process.argv[2] || 'http://127.0.0.1:4173/';
const outDir = path.resolve('screenshots');
fs.mkdirSync(outDir, { recursive: true });

const executablePath =
  process.env.CHROME_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const browser = await chromium.launch({ executablePath, headless: true });
const errors = [];
const log = (...a) => console.log(...a);

function check(cond, msg) {
  if (!cond) errors.push(msg);
}

async function newPage(viewport) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    isMobile: viewport.width < 600,
    hasTouch: viewport.width < 600,
    locale: 'ru-RU',
    acceptDownloads: true,
  });
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return page;
}

// ───────────────────────────── Мобильный сценарий ─────────────────────────────
const mobile = await newPage({ width: 390, height: 844 });
await mobile.goto(base, { waitUntil: 'networkidle' });
await mobile.screenshot({ path: path.join(outDir, '01-welcome-mobile.png'), fullPage: true });

// ── Проверка выхода на главную из начатого теста и сброса прогресса ─────────
await mobile.getByRole('button', { name: /Начать диагностику/ }).click();
await mobile.waitForSelector('.task-card');
await mobile.locator('#answer-input').fill('0');
await mobile.getByRole('button', { name: /^Ответить/ }).click();
await mobile.waitForSelector('.task-card');
check(
  (await mobile.locator('.progress-title').innerText()).includes('Задача 2'),
  'after first answer should be task 2',
);

// Выходим из теста: должна открыться главная страница с карточкой «приостановлена»
await mobile.getByRole('button', { name: /Выйти/ }).click();
await mobile.waitForSelector('.resume-next');
let pausedText = await mobile.locator('body').innerText();
check(/Диагностика приостановлена/i.test(pausedText), 'paused hero missing');
check(/Как устроена диагностика/i.test(pausedText), 'landing info should be visible on paused main page');
check(/Сбросить тест и вернуться на главную/i.test(pausedText), 'reset link missing');
await mobile.screenshot({ path: path.join(outDir, '01b-paused-mobile.png'), fullPage: true });

// Перезагрузка страницы: главная с карточкой «приостановлена» остаётся доступной
await mobile.reload({ waitUntil: 'networkidle' });
await mobile.waitForSelector('.resume-next');
pausedText = await mobile.locator('body').innerText();
check(/Диагностика приостановлена/i.test(pausedText), 'paused state lost after reload');
check(/Как устроена диагностика/i.test(pausedText), 'landing info lost after reload');

// «Продолжить» возвращает на ту же задачу (2 из 17)
await mobile.getByRole('button', { name: /^Продолжить/ }).click();
await mobile.waitForSelector('.task-card');
check(
  (await mobile.locator('.progress-title').innerText()).includes('Задача 2'),
  'continue should resume at task 2',
);

// Выходим и сбрасываем тест: возвращается чистая главная страница
await mobile.getByRole('button', { name: /Выйти/ }).click();
await mobile.waitForSelector('.resume-reset');
await mobile.getByRole('button', { name: /Сбросить тест и вернуться на главную/ }).click();
await mobile.getByRole('button', { name: /Да, сбросить и выйти на главную/ }).click();
await mobile.waitForSelector('.welcome-setup');
const cleanText = await mobile.locator('body').innerText();
check(cleanText.includes('Начать диагностику'), 'clean landing should show start button');
check(!cleanText.includes('Продолжим с того же места'), 'setup card should not show resume after reset');
check(/версия 0\.3/.test(cleanText), 'app version should be shown in footer');
await mobile.screenshot({ path: path.join(outDir, '01c-clean-landing-mobile.png'), fullPage: true });

// Основной сценарий: имя и старт диагностики с нуля
await mobile.locator('input.input').fill('Миша');
await mobile.getByRole('button', { name: /Начать диагностику/ }).click();
await mobile.waitForSelector('.task-card');
await mobile.screenshot({ path: path.join(outDir, '02-task-mobile.png'), fullPage: true });

// 13 задач математики. Намеренно ошибаемся в m7 (B1), m10 (C1) и частично в m11 (C2),
// чтобы план репетитора получился из нескольких модулей.
const answers = [
  ['0'], // m1 A1
  ['-5'], // m2 A6
  ['choice', 0], // m3 A4
  ['2,5'], // m4 A2
  ['-54,3'], // m5 A5
  ['4'], // m6 A7
  ['20'], // m7 B1 — неверно (правильно 24)
  ['10,5'], // m8 B2
  ['90'], // m9 B5
  ['100'], // m10 C1 — неверно (правильно 109)
  [
    'open',
    'Пусть M — пересечение KY и XL. Треугольники XMY и XMK равны по стороне XM и двум прилежащим углам, поэтому MY = MK. Значит XL — серединный перпендикуляр к YK, и LK = LY.',
  ], // m11 C2
  ['43'], // m12 D2
  ['choice', 1], // m13 D1
];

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
    await mobile.screenshot({ path: path.join(outDir, '03-break-mobile.png'), fullPage: true });
    await mobile.getByRole('button', { name: /Продолжить с физики/ }).click();
  }
}

const physics = [
  [
    'open',
    'Общее — притяжение молекул. При сварке идёт диффузия, при пайке — диффузия с припоем, при слипании — сближение поверхностей.',
  ], // p1 F1
  ['3,6'], // p2 F2
  ['1,9'], // p3 F3 — неверно (правильно ≈0,96)
  ['42'], // p4 F4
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
const cards = mobile.locator('.selfcheck-card');
await cards.nth(0).getByRole('button', { name: /Частично/ }).click();
await cards.nth(1).getByRole('button', { name: /Решил полностью/ }).click();
await mobile.getByRole('button', { name: /Показать результаты/ }).click();

await mobile.waitForSelector('.results-top');
await mobile.screenshot({ path: path.join(outDir, '05-results-mobile.png'), fullPage: true });

const bodyText = await mobile.locator('body').innerText();
for (const needle of ['Математический класс', 'Физико-химический класс', 'С чего начать']) {
  check(bodyText.includes(needle), `not found on results: ${needle}`);
}
check(bodyText.includes('2 задачи для роста') || bodyText.includes('задачи для роста') || bodyText.includes('для роста'), 'results growth count missing');

// Разбор
await mobile.getByRole('button', { name: /Разобрать все задачи/ }).click();
await mobile.waitForSelector('.review-list');
await mobile.screenshot({ path: path.join(outDir, '06-review-mobile.png'), fullPage: true });

// План на 2 недели
await mobile.getByRole('button', { name: /План на 2 недели/ }).click();
await mobile.waitForSelector('.plan-grid');
await mobile.screenshot({ path: path.join(outDir, '07-plan-mobile.png'), fullPage: true });

// Назад к результатам → на главную
await mobile.getByRole('button', { name: /К результатам/ }).first().click();
await mobile.getByRole('button', { name: /На главную/ }).first().click();
await mobile.waitForSelector('.dash-grid');
await mobile.screenshot({ path: path.join(outDir, '08-dashboard-mobile.png'), fullPage: true });

// ── Свободный тренажёр аналогов ──────────────────────────────────────────────
await mobile.getByRole('button', { name: /Тренажёр: похожие задачи/ }).click();
await mobile.waitForSelector('.practice-groups');
await mobile.screenshot({ path: path.join(outDir, '12-practice-list-mobile.png'), fullPage: true });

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
await mobile.getByRole('button', { name: 'К списку задач' }).click();
await mobile.waitForSelector('.practice-groups');

await mobile
  .locator('.practice-task', { hasText: 'Группировка с разностью квадратов' })
  .click();
await mobile.waitForSelector('.options');
await mobile.locator('.option').nth(0).click();
await mobile.getByRole('button', { name: 'Проверить ответ' }).click();
await mobile.waitForSelector('.feedback-correct');
check((await mobile.locator('.option-correct').count()) > 0, 'option-correct not shown');
await mobile.getByRole('button', { name: 'К списку задач' }).click();
await mobile.waitForSelector('.practice-groups');
await mobile.screenshot({ path: path.join(outDir, '15-practice-list-after-mobile.png'), fullPage: true });

await mobile.getByRole('button', { name: /На главную/ }).click();
await mobile.waitForSelector('.dash-grid');
const dashText = await mobile.locator('body').innerText();
check(dashText.includes('2/41'), 'dashboard does not show practice progress 2/41');

// ── Режим репетитора ─────────────────────────────────────────────────────────
await mobile.getByRole('button', { name: /Режим репетитора: мой план/ }).click();
await mobile.waitForSelector('.tutor-modules');
await mobile.screenshot({ path: path.join(outDir, '19-tutor-mobile.png'), fullPage: true });

const tutorText = await mobile.locator('body').innerText();
for (const needle of ['Проценты и остатки', 'Углы: считаем по цепочке', 'Рабочая тетрадь для печати']) {
  check(tutorText.includes(needle), `tutor missing: ${needle}`);
}
check(/следующий шаг/i.test(tutorText), 'tutor missing next step card');
check(/Пройдено 0 из [1-9]/.test(tutorText), 'tutor progress 0 should be shown');

// Текущий модуль — B1 «Проценты и остатки»: начинаем урок
await mobile.getByRole('button', { name: /Начать урок/ }).click();
await mobile.waitForSelector('.module-lesson');
await mobile.screenshot({ path: path.join(outDir, '20-module-mobile.png'), fullPage: true });
let modText = await mobile.locator('body').innerText();
check(/как узнать этот тип задач/i.test(modText), 'module lesson blocks missing');
check(/типичные ошибки/i.test(modText), 'module mistakes missing');
check(/вопросы для самопроверки/i.test(modText), 'module questions missing');

await mobile.getByRole('button', { name: /Урок разобран\(а\) — к практике/ }).click();
await mobile.waitForTimeout(800);
await mobile.screenshot({ path: path.join(outDir, '21-module-practice-mobile.png'), fullPage: false });

await mobile.getByRole('button', { name: /^Решать задачи/ }).click();
await mobile.waitForSelector('#practice-answer');
await mobile.screenshot({ path: path.join(outDir, '21b-module-task-mobile.png'), fullPage: true });
await mobile.locator('#practice-answer').fill('22,5');
await mobile.getByRole('button', { name: 'Проверить ответ' }).click();
await mobile.waitForSelector('.feedback-correct');
await mobile.getByRole('button', { name: /Следующая задача/ }).click();
await mobile.waitForSelector('#practice-answer');
await mobile.locator('#practice-answer').fill('4');
await mobile.getByRole('button', { name: 'Проверить ответ' }).click();
await mobile.waitForSelector('.feedback-correct');
await mobile.getByRole('button', { name: /Все задачи раздела решены/ }).click();
await mobile.waitForSelector('.module-done-banner');
modText = await mobile.locator('body').innerText();
check(modText.includes('Модуль пройден!'), 'module done banner missing');
await mobile.screenshot({ path: path.join(outDir, '22-module-done-mobile.png'), fullPage: true });

// Следующий модуль — C1
await mobile.getByRole('button', { name: /Следующий модуль/ }).click();
await mobile.waitForSelector('.module-hero');
const nextH1 = await mobile.locator('h1').first().innerText();
check(nextH1.includes('Углы: считаем по цепочке'), 'next module should be C1, got: ' + nextH1);

// Назад к плану: прогресс 1 из N, следующий шаг — C1
await mobile.getByRole('button', { name: /К плану/ }).first().click();
await mobile.waitForSelector('.tutor-modules');
const tutorAfter = await mobile.locator('body').innerText();
check(/Пройдено 1 из [1-9]/.test(tutorAfter), 'tutor progress should be 1');
check(tutorAfter.includes('Углы: считаем по цепочке'), 'tutor next module should be C1');
await mobile.screenshot({ path: path.join(outDir, '23-tutor-progress-mobile.png'), fullPage: true });

// Отметка устного ответа в первом модуле (повторно открываем B1)
await mobile.getByRole('button', { name: /Проценты и остатки/ }).click();
await mobile.waitForSelector('.module-oral');
await mobile.getByRole('button', { name: 'Я рассказал(а) вслух' }).click();
await mobile.waitForTimeout(200);
check((await mobile.getByRole('button', { name: /Устный ответ отмечен/ }).count()) > 0, 'oral done toggle failed');
await mobile.getByRole('button', { name: /К плану/ }).first().click();
await mobile.waitForSelector('.tutor-modules');

// ── Рабочая тетрадь для печати ───────────────────────────────────────────────
await mobile.getByRole('button', { name: /Открыть тетрадь для печати/ }).click();
await mobile.waitForSelector('.print-doc');
await mobile.waitForTimeout(500);
await mobile.screenshot({ path: path.join(outDir, '24-print-cover-mobile.png') });
const printText = await mobile.locator('.print-doc').innerText();
for (const needle of [
  'План подготовки в 8 класс',
  'Состав плана',
  'Расписание занятий',
  'Разбор ошибок диагностики',
  'Практика',
  'Приложение А. Ответы, подсказки и решения',
  'Итоговый срез',
]) {
  check(printText.includes(needle), `print doc missing: ${needle}`);
}
check(printText.includes('Модуль 1') && printText.includes('Углы: считаем по цепочке'), 'print modules incomplete');
check(/Проценты от остатка/i.test(printText) && /Углы: считаем по цепочке/i.test(printText), 'print appendix missing tasks');
const printPages = await mobile.locator('.print-doc .p-page').count();
log('print pages (sections):', printPages);
check(printPages >= 2 + 4 + 1, 'too few print sections: ' + printPages);

// PDF через печать браузера
const pdfPath = path.join(outDir, 'plan-print.pdf');
await mobile.pdf({
  path: pdfPath,
  format: 'A4',
  printBackground: true,
  margin: { top: '14mm', bottom: '14mm', left: '12mm', right: '12mm' },
});
const pdfSize = fs.statSync(pdfPath).size;
const pdfRaw = fs.readFileSync(pdfPath).toString('latin1');
const pdfPages = (pdfRaw.match(/\/Type\s*\/Page[^s]/g) || []).length;
log('PDF size:', Math.round(pdfSize / 1024), 'KB, pages:', pdfPages);
check(pdfSize > 100_000, 'PDF too small: ' + pdfSize);
check(pdfPages >= 10, 'PDF should contain at least 10 pages, got ' + pdfPages);

// Скачивание автономного HTML
const [download] = await Promise.all([
  mobile.waitForEvent('download'),
  mobile.getByRole('button', { name: 'Скачать HTML' }).click(),
]);
const dlPath = await download.path();
const htmlSize = fs.statSync(dlPath).size;
const htmlText = fs.readFileSync(dlPath, 'utf8');
log('HTML export:', download.suggestedFilename(), Math.round(htmlSize / 1024), 'KB');
check(download.suggestedFilename() === '1543-plan.html', 'unexpected download filename: ' + download.suggestedFilename());
check(htmlSize > 500_000, 'HTML export too small: ' + htmlSize);
check(htmlText.includes('<!doctype html>') && htmlText.includes('Приложение А') && htmlText.includes('data:font/'), 'HTML export content invalid');
check(!htmlText.includes('http://127.0.0.1') && !htmlText.includes('https://sam0yl.github.io'), 'HTML export contains external urls');
const tmpHtml = path.join(os.tmpdir(), '1543-plan-export-check.html');
fs.writeFileSync(tmpHtml, htmlText);
// открываем экспортированный файл без сети и проверяем, что формулы отрисованы
const offlineCtx = await browser.newContext({ viewport: { width: 900, height: 1200 } });
await offlineCtx.setOffline(true);
const offlinePage = await offlineCtx.newPage();
await offlinePage.goto('file://' + tmpHtml, { waitUntil: 'domcontentloaded' });
await offlinePage.waitForTimeout(500);
const expH1 = await offlinePage.locator('.p-cover-title').innerText();
const expKatex = await offlinePage.locator('.katex').count();
log('HTML export offline check: h1 =', expH1, '| katex nodes =', expKatex);
check(expH1.includes('План подготовки в 8 класс'), 'exported HTML does not render offline');
check(expKatex > 50, 'exported HTML has no rendered formulas: ' + expKatex);
await offlinePage.screenshot({ path: path.join(outDir, '26-print-export-offline.png') });
await offlineCtx.close();

// Возврат к плану
await mobile.getByRole('button', { name: /К плану/ }).first().click();
await mobile.waitForSelector('.tutor-modules');

// ───────────────────────────── Десктопные сценарии ─────────────────────────────
const desktop = await newPage({ width: 1280, height: 900 });
await desktop.goto(base, { waitUntil: 'networkidle' });
await desktop.screenshot({ path: path.join(outDir, '09-welcome-desktop.png'), fullPage: true });

const savedState = await mobile.evaluate(() => localStorage.getItem('gym1543-start:v1'));
check(Boolean(savedState) && savedState.includes('an-B1-1'), 'practice attempts not saved');
await desktop.evaluate((state) => {
  localStorage.setItem('gym1543-start:v1', state);
}, savedState);
await desktop.reload({ waitUntil: 'networkidle' });
await desktop.waitForSelector('.dash-grid');
await desktop.screenshot({ path: path.join(outDir, '10-dashboard-desktop.png'), fullPage: true });

await desktop.getByRole('button', { name: /Результаты и треки/ }).click();
await desktop.waitForSelector('.results-top');
await desktop.screenshot({ path: path.join(outDir, '10b-results-desktop.png'), fullPage: true });

await desktop.getByRole('button', { name: /Открыть план обучения/ }).click();
await desktop.waitForSelector('.tutor-modules');
await desktop.screenshot({ path: path.join(outDir, '25-tutor-desktop.png'), fullPage: true });

await desktop
  .locator('.tutor-module', { hasText: 'Проценты и остатки' })
  .click();
await desktop.waitForSelector('.module-lesson');
await desktop.screenshot({ path: path.join(outDir, '27-module-desktop.png'), fullPage: true });

// Разбор ошибки → похожие задачи → назад в разбор (проверка связки)
await desktop.getByRole('button', { name: /К плану/ }).first().click();
await desktop.getByRole('button', { name: /К результатам/ }).first().click();
await desktop.waitForSelector('.results-top');
await desktop.getByRole('button', { name: /На главную/ }).first().click();
await desktop.waitForSelector('.dash-grid');
await desktop.getByRole('button', { name: /Разобрать задачи диагностики/ }).click();
await desktop.waitForSelector('.review-list');
await desktop.getByRole('button', { name: /Решить похожие задачи/ }).first().click();
await desktop.waitForSelector('.practice-skill-banner');
const skillBanner = await desktop.locator('.practice-skill-banner').innerText();
check(skillBanner.includes('Проценты'), 'skill practice banner mismatch: ' + skillBanner.slice(0, 80));
await desktop.screenshot({ path: path.join(outDir, '17-practice-skill-desktop.png'), fullPage: true });
await desktop.getByRole('button', { name: /К разбору/ }).click();
await desktop.waitForSelector('.review-list');

await browser.close();

if (errors.length) {
  console.error('ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}
log('OK: smoke passed, screenshots in', outDir);
