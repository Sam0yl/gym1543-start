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

async function goTab(page, label) {
  await page.locator('.tabbar .tab', { hasText: label }).click();
  await page.waitForTimeout(250);
}

async function openMockGroups(page) {
  const groups = page.locator('details.mock-group');
  const n = await groups.count();
  for (let i = 0; i < n; i += 1) {
    const det = groups.nth(i);
    if ((await det.getAttribute('open')) === null) {
      await det.locator('summary').click();
    }
  }
}

// Базовая проверка доступности экрана: язык, skip-link, h1, имена интерактивных элементов, alt у картинок
async function checkA11y(page, label) {
  const issues = await page.evaluate(() => {
    const out = [];
    if (document.documentElement.lang !== 'ru') out.push('html lang != ru');
    if (!document.querySelector('.a11y-skip-link')) out.push('skip-link missing');
    if (!document.querySelector('h1')) out.push('h1 missing');
    const textOf = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim();
    const nameOf = (el) => {
      const aria = el.getAttribute('aria-label');
      if (aria && aria.trim()) return aria.trim();
      const labelledby = el.getAttribute('aria-labelledby');
      if (labelledby) {
        const t = labelledby
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent || '')
          .join(' ')
          .trim();
        if (t) return t;
      }
      if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') {
        const id = el.getAttribute('id');
        if (id) {
          const lab = document.querySelector(`label[for="${id}"]`);
          if (lab && textOf(lab)) return textOf(lab);
        }
        const wrap = el.closest('label');
        if (wrap && textOf(wrap)) return textOf(wrap);
        const ph = el.getAttribute('placeholder') || el.getAttribute('title') || '';
        if (ph.trim()) return ph.trim();
        return '';
      }
      const t = textOf(el) || el.getAttribute('title') || '';
      return t.trim();
    };
    const nodes = document.querySelectorAll('button, a[href], input, select, textarea');
    for (const el of nodes) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0 && !el.classList.contains('visually-hidden')) continue;
      if (!nameOf(el)) {
        out.push(`${el.tagName.toLowerCase()} без имени: ${el.outerHTML.slice(0, 80)}`);
      }
    }
    for (const img of document.querySelectorAll('img')) {
      if (!img.getAttribute('alt')) out.push('img без alt');
    }
    return out;
  });
  for (const issue of issues.slice(0, 6)) {
    check(false, `a11y [${label}]: ${issue}`);
  }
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
  // Онбординг проверяется отдельно в конце; в остальных сценариях считаем его пройденным
  await page.addInitScript(() => {
    try {
      if (!localStorage.getItem('gym1543-start:onboarded-cleared')) {
        localStorage.setItem('gym1543-start:onboarded', '1');
      }
    } catch {
      // ignore
    }
  });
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
check(/версия 1\.17/.test(cleanText), 'app version should be shown in footer');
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
await mobile.waitForTimeout(300);
await mobile.waitForSelector('.today-steps');
await mobile.screenshot({ path: path.join(outDir, '08-dashboard-mobile.png'), fullPage: true });

// ── Свободный тренажёр аналогов ──────────────────────────────────────────────
await goTab(mobile, 'Учиться');
await mobile.waitForSelector('.hub-grid');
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

await mobile.getByRole('button', { name: /К учёбе/ }).click();
await mobile.waitForSelector('.hub-grid');
const learnHubText = await mobile.locator('body').innerText();
check(learnHubText.includes('2 из 85'), 'learn hub should show practice progress 2/85');
await goTab(mobile, 'Сегодня');
await mobile.waitForSelector('.today-steps');

// ── Режим репетитора ─────────────────────────────────────────────────────────
await goTab(mobile, 'Учиться');
await mobile.waitForSelector('.hub-grid');
await mobile.getByRole('button', { name: /Открыть мой план/ }).click();
await mobile.waitForSelector('.tutor-modules');
await mobile.screenshot({ path: path.join(outDir, '19-tutor-mobile.png'), fullPage: true });

const tutorText = await mobile.locator('body').innerText();
for (const needle of ['Проценты и остатки', 'Углы: считаем по цепочке', 'Рабочая тетрадь для печати']) {
  check(tutorText.includes(needle), `tutor missing: ${needle}`);
}
check(tutorText.includes('Тепловые явления') && tutorText.includes('Работа, мощность'), 'tutor plan should include F5/F6 physics modules');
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
await mobile.getByRole('button', { name: /Следующая задача/ }).click();
await mobile.waitForSelector('#practice-answer');
await mobile.locator('#practice-answer').fill('8');
await mobile.getByRole('button', { name: 'Проверить ответ' }).click();
await mobile.waitForSelector('.feedback-correct');
await mobile.getByRole('button', { name: /Следующая задача/ }).click();
await mobile.waitForSelector('#practice-answer');
await mobile.locator('#practice-answer').fill('720');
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
await desktop.waitForSelector('.today-steps');
await desktop.screenshot({ path: path.join(outDir, '10-dashboard-desktop.png'), fullPage: true });

await goTab(desktop, 'Прогресс');
await desktop.waitForSelector('.hub-grid');
await desktop.getByRole('button', { name: /Результаты диагностики/ }).click();
await desktop.waitForSelector('.results-top');
await desktop.screenshot({ path: path.join(outDir, '10b-results-desktop.png'), fullPage: true });

await desktop.getByRole('button', { name: /На главную/ }).first().click();
await desktop.waitForSelector('.today-steps');
await goTab(desktop, 'Учиться');
await desktop.waitForSelector('.hub-grid');
await desktop.getByRole('button', { name: /Открыть мой план/ }).click();
await desktop.waitForSelector('.tutor-modules');
await desktop.screenshot({ path: path.join(outDir, '25-tutor-desktop.png'), fullPage: true });

await desktop
  .locator('.tutor-module', { hasText: 'Проценты и остатки' })
  .click();
await desktop.waitForSelector('.module-lesson');
await desktop.screenshot({ path: path.join(outDir, '27-module-desktop.png'), fullPage: true });

// Разбор ошибки → похожие задачи → назад в разбор (проверка связки)
await desktop.getByRole('button', { name: /К плану/ }).first().click();
await desktop.waitForSelector('.tutor-modules');
await desktop.getByRole('button', { name: /К учёбе/ }).first().click();
await desktop.waitForSelector('.hub-grid');
await goTab(desktop, 'Прогресс');
await desktop.getByRole('button', { name: /Разобрать задачи/ }).click();
await desktop.waitForSelector('.review-list');
await desktop.getByRole('button', { name: /Решить похожие задачи/ }).first().click();
await desktop.waitForSelector('.practice-skill-banner');
const skillBanner = await desktop.locator('.practice-skill-banner').innerText();
check(skillBanner.includes('Проценты'), 'skill practice banner mismatch: ' + skillBanner.slice(0, 80));
await desktop.screenshot({ path: path.join(outDir, '17-practice-skill-desktop.png'), fullPage: true });
await desktop.getByRole('button', { name: /К разбору/ }).click();
await desktop.waitForSelector('.review-list');

// ───────────────────────────── v0.4: повторение, журнал, пробники, устный ─────────────────────────────
const hub = await newPage({ width: 390, height: 844 });
await hub.goto(base, { waitUntil: 'networkidle' });
const hubStateRaw = await mobile.evaluate(() => localStorage.getItem('gym1543-start:v1'));
await hub.evaluate((s) => {
  const st = JSON.parse(s);
  // одну задачу повторения делаем «просроченной», чтобы проверить очередь
  if (st.review?.items?.['an-A1-1']) {
    st.review.items['an-A1-1'].dueAt = Date.now() - 3600_000;
    st.review.items['an-A1-1'].mastered = false;
  }
  if (st.journal?.entries?.['an-A1-1']) {
    st.journal.entries['an-A1-1'].resolvedAt = null;
  }
  localStorage.setItem('gym1543-start:v1', JSON.stringify(st));
}, hubStateRaw);
await hub.reload({ waitUntil: 'networkidle' });
await hub.waitForSelector('.today-steps');
await hub.screenshot({ path: path.join(outDir, '29-dashboard-v04-mobile.png'), fullPage: true });

// ── Очередь повторения ──
await goTab(hub, 'Прогресс');
await hub.waitForSelector('.hub-grid');
const progDue = await hub.locator('body').innerText();
check(progDue.includes('Повторить · 1 на сегодня'), 'progress should show 1 due review item: ' + progDue.slice(0, 300));
await hub.getByRole('button', { name: /Повторение: интервалы/ }).click();
await hub.waitForSelector('.review-due-card');
let qText = await hub.locator('body').innerText();
check(qText.includes('1 задача на сегодня'), 'review queue should show 1 due task');
check(qText.includes('Порядок действий с дробями'), 'review queue due task missing');
await hub.screenshot({ path: path.join(outDir, '30-review-queue-mobile.png'), fullPage: true });
await hub.getByRole('button', { name: /Начать повторение/ }).click();
await hub.waitForSelector('#practice-answer');
await hub.locator('#practice-answer').fill('-9,3');
await hub.getByRole('button', { name: 'Проверить ответ' }).click();
await hub.waitForSelector('.feedback-correct');
await hub.getByRole('button', { name: /Все задачи раздела решены/ }).click();
await hub.waitForSelector('.note-success');
qText = await hub.locator('body').innerText();
check(/На сегодня всё повторено/i.test(qText), 'review queue should be empty after review');
check(qText.includes('Порядок действий с дробями'), 'reviewed task should appear in upcoming');
const afterReview = await hub.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:v1')));
check(afterReview.review.items['an-A1-1'].intervalIndex === 1, 'review interval should advance to 1');
check(afterReview.review.items['an-A1-1'].lastResult === 'correct', 'review lastResult should be correct');
check(Boolean(afterReview.journal.entries['an-A1-1'].resolvedAt), 'practice error should be auto-resolved after correct answer');

// ── Журнал ошибок ──
await hub.getByRole('button', { name: /К прогрессу/ }).first().click();
await hub.waitForSelector('.hub-grid');
await hub.getByRole('button', { name: /Журнал ошибок/ }).click();
await hub.waitForSelector('.journal-list');
const jText = await hub.locator('body').innerText();
check(/Журнал ошибок/i.test(jText), 'journal hero missing');
check(jText.includes('В магазин привезли апельсины'), 'journal should contain diagnostic mistake m7');
await hub.screenshot({ path: path.join(outDir, '31-journal-mobile.png'), fullPage: true });
const firstCard = hub.locator('.journal-card').first();
const activeBefore = await hub.locator('.journal-card').count();
check(activeBefore === 4, 'journal should have 4 active diagnostic mistakes, got ' + activeBefore);
await firstCard.getByRole('button', { name: 'Вычислительная ошибка' }).click();
check((await firstCard.locator('.reason-chip.selected').count()) === 1, 'reason chip should be selected');
await firstCard.getByRole('button', { name: /Отметить «разобрался/ }).click();
await hub.waitForTimeout(250);
const activeAfter = await hub.locator('.journal-card').count();
check(activeAfter === activeBefore - 1, `journal active count should decrease: ${activeBefore} -> ${activeAfter}`);
await hub.getByRole('tab', { name: /Исправлено/ }).click();
const resolvedText = await hub.locator('body').innerText();
check(resolvedText.includes('Исправлено'), 'resolved tab should show resolved entries');
await hub.getByRole('tab', { name: /В работе/ }).click();
await hub.locator('.journal-card').first().getByRole('button', { name: /Открыть разбор/ }).click();
await hub.waitForSelector('.review-list');
check((await hub.locator('.review-body').count()) === 1, 'journal -> review should open exactly one task');
await hub.screenshot({ path: path.join(outDir, '32-journal-to-review-mobile.png') });
await hub.getByRole('button', { name: /К результатам/ }).first().click();
await hub.waitForSelector('.results-top');
await hub.getByRole('button', { name: /На главную/ }).first().click();
await hub.waitForTimeout(300);
await hub.waitForSelector('.today-steps');
await goTab(hub, 'Экзамен');
await hub.waitForSelector('.hub-grid');

// ── Пробник № 1 (сборный, 8 задач с автопроверкой) ──
await hub.getByRole('button', { name: /Пробник с таймером/ }).click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);
let mText = await hub.locator('body').innerText();
check(
  mText.includes('Пробник № 1 · сборный') &&
    mText.includes('Пробник · вариант 2023 года') &&
    mText.includes('Пробник № 2 · по задачам 2019–2021') &&
    mText.includes('Пробник № 3 · по задачам 2017–2020') &&
    mText.includes('Пробник № 4 · по задачам 2021–2022') &&
    mText.includes('Пробник № 5 · по задачам 2020–2021') &&
    mText.includes('Физический пробник') &&
    mText.includes('Физический пробник № 2 · демо и расчётные') &&
    mText.includes('Физический пробник № 3 · расчётный') &&
    mText.includes('Физический пробник № 4 · работа, мощность, теплота') &&
    mText.includes('Демоверсия маткласса · с сайта школы') &&
    mText.includes('Пробник · вариант 2019 года') &&
    mText.includes('Пробник · вариант 2022 года') &&
    mText.includes('Демоверсия физ-хим · математика') &&
    mText.includes('Физический пробник № 5 · объясни явление') &&
    mText.includes('Физический пробник № 6 · физ-хим: явления и законы'),
  'mocks list cards missing',
);
check((await hub.locator('.mock-card').count()) === 16, 'mocks list should contain 16 cards');
check(mText.includes('Критерии оценивания'), 'mocks criteria block missing');
await hub.screenshot({ path: path.join(outDir, '33-mocks-mobile.png'), fullPage: true });

await hub.locator('.mock-card', { hasText: 'Пробник № 1' }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
const timerText0 = await hub.locator('.mock-timer').innerText();
check(/\d{1,3}:\d{2}/.test(timerText0), 'mock timer should show countdown: ' + timerText0);
await hub.screenshot({ path: path.join(outDir, '34-mock-exam-mobile.png'), fullPage: true });
const mock1 = [
  ['numeric', '0'], ['numeric', '-5'], ['numeric', '-54,3'], ['numeric', '4'],
  ['numeric', '24'], ['numeric', '109'], ['numeric', '43'], ['choice', 1],
];
for (const [kind, val] of mock1) {
  if (kind === 'numeric') {
    await hub.locator('#mock-answer').fill(val);
  } else {
    await hub.locator('.option').nth(Number(val)).click();
  }
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
}
await hub.waitForSelector('.mock-result-card');
const res1 = await hub.locator('body').innerText();
check(res1.includes('Отличный результат!'), 'mock 1 result title expected "Отличный результат!"');
check(/8\s*из\s*8/.test(res1.replace(/\s+/g, ' ')), 'mock 1 result should show 8 из 8');
await hub.screenshot({ path: path.join(outDir, '35-mock-result-mobile.png'), fullPage: true });
await hub.locator('.task-review .review-head').first().click();
await hub.waitForSelector('.task-review .review-body');
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);
mText = await hub.locator('body').innerText();
check(mText.includes('Лучший результат: 8 из 8'), 'mock list should show best result 8 из 8');

// ── Пробник 2023 (с развёрнутыми задачами) ──
await hub.locator('.mock-card', { hasText: 'вариант 2023 года' }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
const mock2023 = [
  ['numeric', '2,5'], // m4 — вычисление со степенями
  ['numeric', '-1'],
  ['open', 'Пусть M — пересечение KY и XL; треугольники XMY и XMK равны.'],
  ['choice', 0],
  ['choice', 1],
  ['open', 'Пары (1,24),...,(12,13): из каждой пары ровно одно число, в паре (9,16) оба квадраты.'],
  ['numeric', '70'],
  ['numeric', '13,5'],
];
for (const [kind, val] of mock2023) {
  if (kind === 'numeric') {
    await hub.locator('#mock-answer').fill(val);
  } else if (kind === 'choice') {
    await hub.locator('.option').nth(Number(val)).click();
  } else {
    await hub.locator('#mock-open').fill(val);
  }
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
}
await hub.waitForSelector('.selfcheck-card');
const scCards = hub.locator('.selfcheck-card');
check((await scCards.count()) === 2, 'mock 2023 selfcheck should have 2 open tasks');
await scCards.nth(0).getByRole('button', { name: /Решил\(а\) полностью/ }).click();
await scCards.nth(1).getByRole('button', { name: /Частично/ }).click();
await hub.screenshot({ path: path.join(outDir, '36-mock-selfcheck-mobile.png'), fullPage: true });
await hub.getByRole('button', { name: /Показать результат/ }).click();
await hub.waitForSelector('.mock-result-card');
const res2023 = await hub.locator('body').innerText();
check(/7,5\s*из\s*8/.test(res2023.replace(/\s+/g, ' ')), 'mock 2023 score should be 7,5 из 8');
check(res2023.includes('Отличный результат!'), 'mock 2023 level should be high');
await hub.screenshot({ path: path.join(outDir, '37-mock-2023-result-mobile.png'), fullPage: true });
// первая задача с ошибкой/частичным результатом раскрыта по умолчанию
await hub.waitForSelector('.task-review.status-partial .review-body');
check((await hub.locator('.task-review.status-partial .criteria-list').count()) > 0, 'mock review should show criteria for open task');
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);

// ── Физический пробник (6 задач, 45 минут) ──
await hub.locator('.mock-card', { hasText: /Физический пробник(?! № [23456])/ }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
const physMock = [
  ['3,6'], // p2
  ['5,2'], // an-F2-2
  ['2'], // an-F3-2
  ['0,96'], // p3
  ['5000'], // an-F4-1
  ['160'], // an-F4-2
];
for (const [val] of physMock) {
  await hub.locator('#mock-answer').fill(val);
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
}
await hub.waitForSelector('.mock-result-card');
const resPhys = await hub.locator('body').innerText();
check(/6\s*из\s*6/.test(resPhys.replace(/\s+/g, ' ')), 'physics mock result should show 6 из 6');
check(resPhys.includes('Отличный результат!'), 'physics mock level should be high');
await hub.screenshot({ path: path.join(outDir, '47-mock-physics-result-mobile.png'), fullPage: true });
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);
mText = await hub.locator('body').innerText();
check(mText.includes('Лучший результат: 6 из 6'), 'mock list should show physics best result 6 из 6');

// ── Пробник № 3 (2017–2020): 8 задач, автопроверка ──
await hub.locator('.mock-card', { hasText: 'Пробник № 3 · по задачам' }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
const mock3 = [
  ['numeric', '2'], // m3-dist
  ['numeric', '12'], // m3-girls
  ['choice', 0], // m3-digits: да, возможно
  ['numeric', '550'], // m3-cake
  ['numeric', '334'], // m3-digitsum
  ['numeric', '159580'], // m3-calc
  ['numeric', '30'], // m3-dog
  ['numeric', '258'], // m3-sparrows
];
for (const [kind, val] of mock3) {
  if (kind === 'numeric') {
    await hub.locator('#mock-answer').fill(val);
  } else {
    await hub.locator('.option').nth(Number(val)).click();
  }
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
}
await hub.waitForSelector('.mock-result-card');
const resMock3 = await hub.locator('body').innerText();
check(/8\s*из\s*8/.test(resMock3.replace(/\s+/g, ' ')), 'mock 3 result should show 8 из 8');
check(resMock3.includes('Отличный результат!'), 'mock 3 level should be high');
await hub.screenshot({ path: path.join(outDir, '48-mock-3-result-mobile.png'), fullPage: true });
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);

// ── Пробник № 4 (2021–2022): 7 автозадач + 1 развёрнутая ──
await hub.locator('.mock-card', { hasText: 'Пробник № 4 · по задачам' }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
const mock4 = [
  ['numeric', '425'], // mk4-onion
  ['numeric', '66'], // mk4-bisector
  ['numeric', '350'], // mk4-trams
  ['choice', 0], // mk4-earrings
  ['choice', 1], // mk4-divisors
  ['choice', 0], // mk4-simplify
  ['open', 'Обозначим ∠CBE = θ; CE = 2a sin(θ/2), DH = a sin(θ/2) = CE/2.'],
  ['numeric', '1,25'], // mk4-tourist
];
for (const [kind, val] of mock4) {
  if (kind === 'numeric') {
    await hub.locator('#mock-answer').fill(val);
  } else if (kind === 'choice') {
    await hub.locator('.option').nth(Number(val)).click();
  } else {
    await hub.locator('#mock-open').fill(val);
  }
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
}
await hub.waitForSelector('.selfcheck-card');
check((await hub.locator('.selfcheck-card').count()) === 1, 'mock 4 selfcheck should have 1 open task');
await hub.locator('.selfcheck-card').first().getByRole('button', { name: /Решил\(а\) полностью/ }).click();
await hub.getByRole('button', { name: /Показать результат/ }).click();
await hub.waitForSelector('.mock-result-card');
const resMock4 = await hub.locator('body').innerText();
check(/8\s*из\s*8/.test(resMock4.replace(/\s+/g, ' ')), 'mock 4 result should show 8 из 8');
check(resMock4.includes('Отличный результат!'), 'mock 4 level should be high');
await hub.screenshot({ path: path.join(outDir, '49-mock-4-result-mobile.png'), fullPage: true });
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);

// ── Пробник № 5 (2020–2021): 8 автозадач ──
await hub.locator('.mock-card', { hasText: 'Пробник № 5 · по задачам' }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
const mock5 = [
  ['numeric', '75'], // mk5-angle
  ['numeric', '25'], // mk5-rect
  ['numeric', '4'], // mk5-insert0
  ['numeric', '-3'], // mk5-cubic
  ['numeric', '-9800'], // mk5-var
  ['numeric', '24'], // mk5-cake
  ['numeric', '-20'], // mk5-arith
  ['choice', 0], // mk5-sms
];
for (const [kind, val] of mock5) {
  if (kind === 'numeric') {
    await hub.locator('#mock-answer').fill(val);
  } else {
    await hub.locator('.option').nth(Number(val)).click();
  }
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
}
await hub.waitForSelector('.mock-result-card');
const resMock5 = await hub.locator('body').innerText();
check(/8\s*из\s*8/.test(resMock5.replace(/\s+/g, ' ')), 'mock 5 result should show 8 из 8');
check(resMock5.includes('Отличный результат!'), 'mock 5 level should be high');
await hub.screenshot({ path: path.join(outDir, '50-mock-5-result-mobile.png'), fullPage: true });
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);

// ── Физический пробник № 2 (8 задач, 60 минут, 2 развёрнутых) ──
await hub.locator('.mock-card', { hasText: 'Физический пробник № 2' }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
const physMock2 = [
  ['choice', 0], // phys-molec
  ['numeric', '50'], // phys-speed
  ['numeric', '25'], // phys-press-solid
  ['numeric', '12'], // phys-avgpath
  ['numeric', '20'], // phys-arch
  ['numeric', '750'], // phys-float
  ['open', 'Обе гири на одну чашу, изюм на другую до равновесия — 2 кг; снять гири и разделить изюм поровну до равновесия — по 1 кг.'],
  ['open', 'Ось Земли наклонена к плоскости орбиты; полушария поочерёдно наклонены к Солнцу. Без наклона оси или без обращения вокруг Солнца времён года не будет.'],
];
for (const [kind, val] of physMock2) {
  if (kind === 'numeric') {
    await hub.locator('#mock-answer').fill(val);
  } else if (kind === 'choice') {
    await hub.locator('.option').nth(Number(val)).click();
  } else {
    await hub.locator('#mock-open').fill(val);
  }
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
}
await hub.waitForSelector('.selfcheck-card');
check((await hub.locator('.selfcheck-card').count()) === 2, 'physics mock 2 selfcheck should have 2 open tasks');
for (let i = 0; i < 2; i++) {
  await hub.locator('.selfcheck-card').nth(i).getByRole('button', { name: /Решил\(а\) полностью/ }).click();
}
await hub.getByRole('button', { name: /Показать результат/ }).click();
await hub.waitForSelector('.mock-result-card');
const resPhys2 = await hub.locator('body').innerText();
check(/8\s*из\s*8/.test(resPhys2.replace(/\s+/g, ' ')), 'physics mock 2 result should show 8 из 8');
check(resPhys2.includes('Отличный результат!'), 'physics mock 2 level should be high');
await hub.screenshot({ path: path.join(outDir, '51-mock-physics2-result-mobile.png'), fullPage: true });
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);

// ── Физический пробник № 3 (8 расчётных задач, 45 минут) ──
await hub.locator('.mock-card', { hasText: 'Физический пробник № 3' }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
const physMock3 = ['50', '20', '80', '1000', '800', '8,1', '40', '600'];
for (const val of physMock3) {
  await hub.locator('#mock-answer').fill(val);
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
}
await hub.waitForSelector('.mock-result-card');
const resPhys3 = await hub.locator('body').innerText();
check(/8\s*из\s*8/.test(resPhys3.replace(/\s+/g, ' ')), 'physics mock 3 result should show 8 из 8');
check(resPhys3.includes('Отличный результат!'), 'physics mock 3 level should be high');
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);

// ── Физический пробник № 4 (работа, мощность, теплота — 8 задач, 45 минут) ──
await hub.locator('.mock-card', { hasText: 'Физический пробник № 4' }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
const physMock4 = ['200', '100', '30', '60', '252', '2', '680', '44'];
for (const val of physMock4) {
  await hub.locator('#mock-answer').fill(val);
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
}
await hub.waitForSelector('.mock-result-card');
const resPhys4 = await hub.locator('body').innerText();
check(/8\s*из\s*8/.test(resPhys4.replace(/\s+/g, ' ')), 'physics mock 4 result should show 8 из 8');
check(resPhys4.includes('Отличный результат!'), 'physics mock 4 level should be high');
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);

// ── Официальная демоверсия маткласса с сайта школы (8 задач, 2 развёрнутых) ──
await hub.locator('.mock-card', { hasText: 'Демоверсия маткласса' }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
const demoMat = [
  ['numeric', '5'],
  ['numeric', '310,34'],
  ['numeric', '36'],
  ['open', 'Первая 56/3 ч, вторая 14 ч, третья 24 ч'],
  ['numeric', '28'],
  ['numeric', '11'],
  ['choice', 0],
  ['open', 'n — степень двойки'],
];
for (const [kind, val] of demoMat) {
  if (kind === 'numeric') {
    await hub.locator('#mock-answer').fill(val);
  } else if (kind === 'choice') {
    await hub.locator('.option').nth(Number(val)).click();
  } else {
    await hub.locator('#mock-open').fill(val);
  }
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
}
await hub.waitForSelector('.selfcheck-card');
check((await hub.locator('.selfcheck-card').count()) === 2, 'demo mat selfcheck should have 2 open tasks');
for (let i = 0; i < 2; i++) {
  await hub.locator('.selfcheck-card').nth(i).getByRole('button', { name: /Решил\(а\) полностью/ }).click();
}
await hub.getByRole('button', { name: /Показать результат/ }).click();
await hub.waitForSelector('.mock-result-card');
const resDemo = await hub.locator('body').innerText();
check(/8\s*из\s*8/.test(resDemo.replace(/\s+/g, ' ')), 'demo mat result should show 8 из 8');
check(resDemo.includes('Ориентир по школьной шкале') && /32\s*из\s*32/.test(resDemo.replace(/\s+/g, ' ')), 'school-style estimate missing');
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);

// ── Официальный вариант 2019 года (8 задач, 1 развёрнутая) ──
await hub.locator('.mock-card', { hasText: 'вариант 2019 года' }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
const mock2019 = [
  ['numeric', '1,44'], // сумма кубов
  ['numeric', '0,6'], // степени
  ['numeric', '-25'], // уравнение с модулем
  ['numeric', '60'], // средние массы
  ['numeric', '60'], // пароход и яхта
  ['numeric', '550'], // торт
  ['open', 'Треугольники AEB и CED равны по двум сторонам и углу между ними.'],
  ['choice', 1], // рёбра куба: нельзя
];
for (const [kind, val] of mock2019) {
  if (kind === 'numeric') await hub.locator('#mock-answer').fill(val);
  else if (kind === 'choice') await hub.locator('.option').nth(Number(val)).click();
  else await hub.locator('#mock-open').fill(val);
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
  await hub.waitForTimeout(120);
}
await hub.waitForSelector('.selfcheck-card');
await hub.locator('.selfcheck-card').nth(0).getByRole('button', { name: /Решил\(а\) полностью/ }).click();
await hub.getByRole('button', { name: /Показать результат/ }).click();
await hub.waitForSelector('.mock-result-card');
let resNew = await hub.locator('body').innerText();
check(/8\s*из\s*8/.test(resNew.replace(/\s+/g, ' ')), 'mock 2019 result should show 8 из 8');
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);

// ── Официальный вариант 2022 года (9 задач, 1 развёрнутая) ──
await hub.locator('.mock-card', { hasText: 'вариант 2022 года' }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
const mock2022 = [
  ['numeric', '4'], // кубическое уравнение
  ['choice', 0], // упрощение выражения
  ['numeric', '425'], // лук на семена
  ['numeric', '5/7'], // длинное выражение
  ['numeric', '66'], // биссектрисы
  ['numeric', '90'], // средние оценки
  ['open', 'Высота DH вдвое короче CE: DH = CE/2.'],
  ['numeric', '7'], // разрезание 5×6
  ['choice', 1], // делители 100500
];
for (const [kind, val] of mock2022) {
  if (kind === 'numeric') await hub.locator('#mock-answer').fill(val);
  else if (kind === 'choice') await hub.locator('.option').nth(Number(val)).click();
  else await hub.locator('#mock-open').fill(val);
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
}
await hub.waitForSelector('.selfcheck-card');
await hub.locator('.selfcheck-card').nth(0).getByRole('button', { name: /Решил\(а\) полностью/ }).click();
await hub.getByRole('button', { name: /Показать результат/ }).click();
await hub.waitForSelector('.mock-result-card');
resNew = await hub.locator('body').innerText();
check(/9\s*из\s*9/.test(resNew.replace(/\s+/g, ' ')), 'mock 2022 result should show 9 из 9');
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);

// ── Демоверсия физ-хим класса по математике (8 задач) ──
await hub.locator('.mock-card', { hasText: 'Демоверсия физ-хим' }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
const demoPhysChem = [
  ['numeric', '-9800'],
  ['numeric', '1000000'],
  ['choice', 0],
  ['numeric', '75'],
  ['numeric', '10,5'],
  ['numeric', '25'],
  ['choice', 0],
  ['numeric', '4'],
];
for (const [kind, val] of demoPhysChem) {
  if (kind === 'numeric') await hub.locator('#mock-answer').fill(val);
  else await hub.locator('.option').nth(Number(val)).click();
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
}
await hub.waitForSelector('.mock-result-card');
resNew = await hub.locator('body').innerText();
check(/8\s*из\s*8/.test(resNew.replace(/\s+/g, ' ')), 'demo physchem result should show 8 из 8');
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);

// ── Физический пробник № 5: 8 качественных задач с развёрнутыми ответами ──
await hub.locator('.mock-card', { hasText: 'Физический пробник № 5' }).getByRole('button', { name: /Начать пробник/ }).click();
await hub.waitForSelector('.mock-chips');
for (let i = 0; i < 8; i++) {
  await hub.locator('#mock-open').fill('Ответ с объяснением явления и формулой.');
  await hub.getByRole('button', { name: /^Ответить и далее|^Завершить пробник/ }).click();
  await hub.waitForTimeout(100);
}
await hub.waitForSelector('.selfcheck-card');
check((await hub.locator('.selfcheck-card').count()) === 8, 'physics mock 5 selfcheck should have 8 open tasks');
for (let i = 0; i < 8; i++) {
  await hub.locator('.selfcheck-card').nth(i).getByRole('button', { name: /Решил\(а\) полностью/ }).click();
}
await hub.getByRole('button', { name: /Показать результат/ }).click();
await hub.waitForSelector('.mock-result-card');
resNew = await hub.locator('body').innerText();
check(/8\s*из\s*8/.test(resNew.replace(/\s+/g, ' ')), 'physics mock 5 result should show 8 из 8');
await hub.getByRole('button', { name: /^К пробникам/ }).first().click();
await hub.waitForSelector('.mock-list');
await openMockGroups(hub);

const afterMocks = await hub.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:v1')));
check(afterMocks.mocks.attempts['mock-1']?.phase === 'done', 'mock-1 attempt not saved');
check(afterMocks.mocks.attempts['mock-2023']?.phase === 'done', 'mock-2023 attempt not saved');
check(afterMocks.mocks.attempts['mock-phys']?.phase === 'done', 'mock-phys attempt not saved');
check(afterMocks.mocks.attempts['mock-3']?.phase === 'done', 'mock-3 attempt not saved');
check(afterMocks.mocks.attempts['mock-4']?.phase === 'done', 'mock-4 attempt not saved');
check(afterMocks.mocks.attempts['mock-5']?.phase === 'done', 'mock-5 attempt not saved');
check(afterMocks.mocks.attempts['mock-phys2']?.phase === 'done', 'mock-phys2 attempt not saved');
check(afterMocks.mocks.attempts['mock-phys3']?.phase === 'done', 'mock-phys3 attempt not saved');
check(afterMocks.mocks.attempts['mock-phys4']?.phase === 'done', 'mock-phys4 attempt not saved');
check(afterMocks.mocks.attempts['mock-demo-mat']?.phase === 'done', 'mock-demo-mat attempt not saved');
check(afterMocks.mocks.attempts['mock-2019']?.phase === 'done', 'mock-2019 attempt not saved');
check(afterMocks.mocks.attempts['mock-2022']?.phase === 'done', 'mock-2022 attempt not saved');
check(afterMocks.mocks.attempts['mock-demo-physchem']?.phase === 'done', 'mock-demo-physchem attempt not saved');
check(afterMocks.mocks.attempts['mock-phys5']?.phase === 'done', 'mock-phys5 attempt not saved');
check(afterMocks.journal.entries['mk-2023-6']?.context === 'mock', 'partial open mock task should be in journal');

// ── Устный экзамен с записью (fake media) ──
const oralBrowser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
});
const oralCtx = await oralBrowser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' });
await oralCtx.grantPermissions(['microphone']).catch(() => {});
const oral = await oralCtx.newPage();
await oral.addInitScript(() => {
  try {
    localStorage.setItem('gym1543-start:onboarded', '1');
  } catch {
    // ignore
  }
});
const oralErrors = [];
oral.on('pageerror', (e) => oralErrors.push(e.message));
await oral.goto(base, { waitUntil: 'networkidle' });
const hubState2 = await hub.evaluate(() => localStorage.getItem('gym1543-start:v1'));
await oral.evaluate((s) => localStorage.setItem('gym1543-start:v1', s), hubState2);
await oral.reload({ waitUntil: 'networkidle' });
await oral.waitForSelector('.today-steps');
await goTab(oral, 'Экзамен');
await oral.waitForSelector('.hub-grid');
await oral.getByRole('button', { name: 'Устный экзамен с записью' }).click();
await oral.waitForSelector('.oral-tickets');
let oText = await oral.locator('body').innerText();
const oralAll = await oral.evaluate(
  () => document.querySelector('.oral-tickets')?.textContent || '',
);
check(
  ['Билет 1', 'Билет 2', 'Билет 3', 'Билет 7', 'Билет 8', 'Билет 9', 'Билет 10', 'Билет 11', 'Билет 12', 'Билет 13', 'Билет 14', 'Билет 15', 'Билет 16', 'Билет 17', 'Билет 18', 'Билет 19', 'Билет 20'].every((x) =>
    oralAll.includes(x),
  ),
  'oral tickets missing',
);
check((await oral.locator('.oral-ticket').count()) === 20, 'oral should have 20 tickets');
check((await oral.locator('.oral-next').count()) === 1, 'oral recommended ticket card missing');
await oral.screenshot({ path: path.join(outDir, '38-oral-tickets-mobile.png'), fullPage: true });

await oral.locator('details.oral-group').first().locator('summary').click();
await oral.locator('.oral-ticket').first().getByRole('button', { name: /Взять билет/ }).click();
await oral.waitForSelector('.oral-task-prep');
oText = await oral.locator('body').innerText();
check(/Осталось: \d{2}:\d{2}/.test(oText), 'oral prep timer missing');
check(oText.includes('Докажите, что'), 'oral prep task prompt missing');
await oral.screenshot({ path: path.join(outDir, '39-oral-prep-mobile.png'), fullPage: true });
await oral.getByRole('button', { name: /Я готов\(а\) отвечать/ }).click();
await oral.waitForSelector('.oral-recorder');

await oral.getByRole('button', { name: /Начать запись/ }).click();
await oral.waitForSelector('.rec-indicator', { timeout: 15000 });
await oral.waitForTimeout(1300);
await oral.screenshot({ path: path.join(outDir, '40-oral-defend-recording-mobile.png'), fullPage: true });
await oral.getByRole('button', { name: /Остановить запись/ }).click();
await oral.waitForSelector('audio', { timeout: 15000 });
check((await oral.locator('audio').count()) === 1, 'oral audio playback not shown');
const audioSrc = await oral.locator('audio').getAttribute('src');
check(Boolean(audioSrc && audioSrc.startsWith('blob:')), 'oral audio src should be blob url');
await oral.getByRole('button', { name: /Показать эталон/ }).click();
check((await oral.locator('.solution-step').count()) >= 3, 'oral reference solution not revealed');
oText = await oral.locator('body').innerText();
check(/вопросы комиссии/i.test(oText), 'committee questions missing');
await oral.getByRole('button', { name: /Рассказал\(а\) полностью/ }).click();
await oral.getByRole('button', { name: /Следующая задача/ }).click();
await oral.waitForSelector('.oral-recorder');
await oral.getByRole('button', { name: /С подсказками/ }).click();
await oral.getByRole('button', { name: /Завершить экзамен/ }).click();
await oral.waitForSelector('.oral-result-card');
oText = await oral.locator('body').innerText();
check(oText.includes('Экзамен сдан'), 'oral result should be passed (1.5 из 2)');
check(/1,5\s*\/\s*2/.test(oText.replace(/\s+/g, ' ')), 'oral score should be 1,5 из 2');
await oral.screenshot({ path: path.join(outDir, '41-oral-result-mobile.png'), fullPage: true });
await oral.getByRole('button', { name: /^К билетам/ }).first().click();
await oral.waitForSelector('.oral-tickets');
oText = await oral.locator('body').innerText();
check(oText.includes('Прошлые попытки') && oText.includes('Сдано'), 'oral history not shown');
const oralState = await oral.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:v1')));
check(oralState.oral.history.length === 1 && oralState.oral.history[0].passed === true, 'oral attempt not saved');
check(oralState.oral.history[0].ratings['m11'] === 1 && oralState.oral.history[0].ratings['an-C1-2'] === 0.5, 'oral ratings wrong');
check(oralErrors.length === 0, 'oral page errors: ' + oralErrors.join('; '));
await oralBrowser.close();
log('v0.4 checks done: review queue, journal, mocks 1 & 2023, oral exam with recording');

// ───────────────────────────── v0.5: «Сегодня», мастерство, бэкап ─────────────────────────────
const v5 = await newPage({ width: 390, height: 844 });
await v5.goto(base, { waitUntil: 'networkidle' });
await v5.evaluate((s) => localStorage.setItem('gym1543-start:v1', s), hubState2);
await v5.reload({ waitUntil: 'networkidle' });
await v5.waitForSelector('.today-steps');
const dash5 = await v5.locator('body').innerText();
check(dash5.includes('план на сегодня'), 'today hero missing after diagnostic');
check(dash5.includes('до экзамена:'), 'today should show exam countdown chip');
await v5.screenshot({ path: path.join(outDir, '42-dashboard-v05-mobile.png'), fullPage: true });
let todayText = await v5.locator('body').innerText();
check(/серия: \d+/.test(todayText), 'today streak chip missing: ' + todayText.slice(0, 200));
check(todayText.includes('Шаги на сегодня'), 'today progress missing');
const stepCount = await v5.locator('.today-step').count();
check(stepCount >= 5, 'today should have at least 5 steps, got ' + stepCount);
for (const needle of ['Повторение', 'Обучение', 'Закрепление', 'Работа над ошибками', 'Недельная цель']) {
  check(todayText.toLowerCase().includes(needle.toLowerCase()), `today step label missing: ${needle}`);
}
check(todayText.includes('Открыть урок'), 'today should suggest next tutor lesson');
check(todayText.includes('Разобрать ошибки'), 'today should suggest journal');
check(todayText.includes('Сдать билет'), 'today should suggest oral exam (mock done, oral not passed)');
await v5.screenshot({ path: path.join(outDir, '43-today-mobile.png'), fullPage: true });

// Шаг «Одна задача для закрепления» → задача из самого слабого навыка
const extraStep = v5.locator('.today-step', { hasText: 'Одна задача для закрепления' });
check((await extraStep.count()) === 1, 'today extra step missing');
const extraDetail = await extraStep.locator('.today-step-body p').innerText();
await extraStep.getByRole('button', { name: /Решить задачу/ }).click();
await v5.waitForSelector('#practice-answer, .options');
await v5.screenshot({ path: path.join(outDir, '44-today-task-mobile.png'), fullPage: true });
// отвечаем на задачу: C1 (an-C1-1, 105) или F3 (an-F3-1, 0.5) — определяем по подсказке ввода/вариантам
const todayTaskWasChoice = (await v5.locator('.options').count()) > 0;
if (todayTaskWasChoice) {
  await v5.locator('.option').nth(0).click();
  await v5.getByRole('button', { name: 'Проверить ответ' }).click();
  await v5.waitForSelector('.feedback');
} else {
  const ph = await v5.locator('#practice-answer').getAttribute('placeholder');
  if (ph && ph.toLowerCase().includes('градус')) {
    await v5.locator('#practice-answer').fill('105');
  } else {
    await v5.locator('#practice-answer').fill('0,5');
  }
  await v5.getByRole('button', { name: 'Проверить ответ' }).click();
  await v5.waitForSelector('.feedback');
}
// если не угадали ответ — просто выходим «К сегодня» (важно проверить связку экранов)
await v5.getByRole('button', { name: /К сегодня/ }).first().click();
await v5.waitForSelector('.today-steps');
todayText = await v5.locator('body').innerText();
check(/план на сегодня/i.test(todayText), 'today task should return to Today');

// Шаг «Обучение»: урок C1 → отметить → назад в Today → «Решать задачи»
const learnStep = v5.locator('.today-step', { hasText: 'Обучение' });
check((await learnStep.innerText()).includes('Углы: считаем по цепочке'), 'today learn step should point to C1 lesson');
await learnStep.getByRole('button', { name: /Открыть урок/ }).click();
await v5.waitForSelector('.module-lesson');
check((await v5.locator('h1').first().innerText()).includes('Углы: считаем по цепочке'), 'today lesson should open C1 module');
await v5.getByRole('button', { name: /Урок разобран\(а\) — к практике/ }).click();
await v5.waitForTimeout(600);
await v5.getByRole('button', { name: /К плану/ }).first().click();
await v5.waitForSelector('.tutor-modules');
await v5.getByRole('button', { name: /К сегодня/ }).first().click();
await v5.waitForSelector('.today-steps');
todayText = await v5.locator('body').innerText();
check(todayText.includes('Модуль 2: практика'), 'today learn step should switch to practice after lesson done');

// Карта мастерства
await goTab(v5, 'Прогресс');
await v5.waitForSelector('.hub-grid');
await v5.getByRole('button', { name: /Открыть карту навыков/ }).click();
await v5.waitForSelector('.mastery-summary-card');
let mastText = await v5.locator('body').innerText();
check(/карта мастерства/i.test(mastText), 'mastery hero missing');
check(mastText.includes('Проценты, доли, смеси'), 'mastery should list skills');
check(mastText.includes('среднее мастерство'), 'mastery summary missing');
check(mastText.includes('Практика 4/4'), 'mastery should show solved practice for B1');
await v5.screenshot({ path: path.join(outDir, '45-mastery-mobile.png'), fullPage: true });
// «Тренировать» из карты мастерства → список тренажёра по навыку → назад
await v5.locator('.mastery-skill', { hasText: 'Проценты, доли, смеси' }).getByRole('button', { name: /Тренировать/ }).click();
await v5.waitForSelector('.practice-skill-banner');
check((await v5.locator('.practice-skill-banner').innerText()).includes('Проценты'), 'mastery -> practice skill filter mismatch');
await v5.getByRole('button', { name: /К карте навыков/ }).click();
await v5.waitForSelector('.mastery-summary-card');
await v5.getByRole('button', { name: /К прогрессу/ }).first().click();
await v5.waitForSelector('.hub-grid');

// Динамика за 7 дней
await v5.getByRole('button', { name: /Открыть динамику/ }).click();
await v5.waitForSelector('.dynamics');
const dynText = await v5.locator('body').innerText();
check(/динамика/i.test(dynText) && /активность по дням/i.test(dynText), 'dynamics chart section missing');
check(/решено без подсказок/i.test(dynText) && /пробники в динамике/i.test(dynText), 'dynamics KPI/mock sections missing');
check(/фокус на следующую неделю/i.test(dynText), 'dynamics focus block missing');
check((await v5.locator('.dyn-chart .dyn-day').count()) === 7, 'dynamics week should have 7 days');
await v5.screenshot({ path: path.join(outDir, '45b-dynamics-mobile.png'), fullPage: true });
await v5.getByRole('button', { name: /К прогрессу/ }).first().click();
await v5.waitForSelector('.hub-grid');
await goTab(v5, 'Ещё');
await v5.waitForSelector('.data-tools');
await v5.locator('details.data-disclosure', { hasText: 'Резервная копия и напоминания' }).locator('summary').click();
await v5.waitForTimeout(150);

// Резервная копия: экспорт
const [dlJson] = await Promise.all([
  v5.waitForEvent('download'),
  v5.getByRole('button', { name: 'Экспортировать прогресс' }).click(),
]);
const jsonPath = await dlJson.path();
check(/^1543-progress-\d{4}-\d{2}-\d{2}\.json$/.test(dlJson.suggestedFilename()), 'backup filename unexpected: ' + dlJson.suggestedFilename());
const backupObj = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
check(backupObj.app === 'gym1543-start' && backupObj.state?.diagnostic?.completed === true, 'backup JSON invalid');
check(backupObj.state.review?.items && backupObj.state.journal?.entries && backupObj.state.activity, 'backup misses sections');
check(Boolean(backupObj.extras?.profiles?.list?.length) && Boolean(backupObj.extras?.profiles?.states?.default), 'backup extras (profiles) missing');
check(Boolean(backupObj.extras?.history), 'backup extras (history) missing');
const exportedState = backupObj.state;
check(exportedState.activity.streak >= 1, 'exported activity streak missing');
check(Boolean(exportedState.tutor.lessonDone['C1']), 'exported state misses C1 lesson done');

// Резервная копия: напоминание .ics
const [dlIcs] = await Promise.all([
  v5.waitForEvent('download'),
  v5.getByRole('button', { name: /Напоминание в календарь/ }).click(),
]);
const icsPath = await dlIcs.path();
const icsText = fs.readFileSync(icsPath, 'utf8');
check(dlIcs.suggestedFilename() === '1543-reminder.ics', 'ics filename unexpected: ' + dlIcs.suggestedFilename());
check(icsText.includes('BEGIN:VCALENDAR') && icsText.includes('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR,SA;COUNT=16'), 'ics content invalid');
check((await v5.locator('.today-data-msg').innerText()).includes('Напоминание скачано'), 'ics confirmation message missing');
await v5.screenshot({ path: path.join(outDir, '46-today-data-mobile.png'), fullPage: true });

// Резервная копия: импорт изменённого файла
const modified = JSON.parse(JSON.stringify(backupObj));
modified.state.profile.name = 'Импорт';
modified.state.activity.streak = 7;
modified.state.activity.bestStreak = 9;
modified.extras = modified.extras || {};
modified.extras.russian = JSON.stringify({ solved: { 'gap-2': true }, dictations: {} });
const modPath = path.join(os.tmpdir(), '1543-backup-import-test.json');
fs.writeFileSync(modPath, JSON.stringify(modified));
await v5.locator('input[type=file]').setInputFiles(modPath);
await v5.waitForSelector('.confirm-box');
await v5.getByRole('button', { name: /Да, загрузить/ }).click();
await v5.waitForTimeout(300);
const statMsg = await v5.locator('.today-data-msg').innerText();
check(statMsg.includes('Прогресс восстановлен'), 'import success message missing: ' + statMsg);
const importedState = await v5.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:v1')));
check(importedState.profile.name === 'Импорт' && importedState.activity.streak === 7 && importedState.activity.bestStreak === 9, 'import did not replace state');
await goTab(v5, 'Сегодня');
await v5.waitForSelector('.today-steps');
check((await v5.locator('h1').first().innerText()).includes('Импорт'), 'imported name should update UI');
await goTab(v5, 'Ещё');
await v5.waitForSelector('.data-tools');
await v5.locator('details.data-disclosure', { hasText: 'Резервная копия и напоминания' }).locator('summary').click();
await v5.waitForTimeout(150);
const importedRussian = await v5.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:russian') || '{}'));
check(importedRussian.solved?.['gap-2'] === true, 'backup extras (russian) did not restore');
// повреждённый файл отклоняется
const badPath = path.join(os.tmpdir(), '1543-bad-backup.json');
fs.writeFileSync(badPath, '{"state":{"version":99}}');
await v5.locator('input[type=file]').setInputFiles(badPath);
await v5.waitForTimeout(300);
const badMsg = await v5.locator('.today-data-msg').innerText();
check(badMsg.includes('Не удалось прочитать файл'), 'invalid backup should be rejected: ' + badMsg);
check(importedState.activity.streak === 7, 'state should remain after invalid import');

// Сброс всего
await v5.getByRole('button', { name: 'Сбросить всё' }).click();
await v5.getByRole('button', { name: /Да, сбросить всё/ }).click();
await v5.waitForSelector('.welcome-setup');
const resetText = await v5.locator('body').innerText();
check(resetText.includes('Начать диагностику') && !resetText.includes('Продолжим с того же места'), 'reset all should return to clean landing');
const resetState = await v5.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:v1')));
check(resetState.diagnostic.completed === false && resetState.profile.name === '' && resetState.activity.streak === 0, 'reset all did not clear state');
log('v0.5 checks done: Today plan, streak, mastery map, export/import backup, ICS, reset');

// ───────────────────────────── v1.0: наставник, AI, генератор, отчёт, облако ─────────────────────────────
const v6 = await newPage({ width: 390, height: 844 });
await v6.goto(base, { waitUntil: 'networkidle' });
await v6.evaluate((s) => localStorage.setItem('gym1543-start:v1', s), hubState2);
await v6.reload({ waitUntil: 'networkidle' });
await v6.waitForSelector('.today-steps');
await goTab(v6, 'Ещё');
await v6.waitForSelector('.hub-grid');
await v6.getByRole('button', { name: 'Наставник: разбор по шагам' }).click();
await v6.waitForSelector('.mentor');
await checkA11y(v6, 'mentor');
let mentorText = await v6.locator('body').innerText();
check(/сократический разбор/i.test(mentorText), 'mentor hero missing');
check((await v6.locator('.mentor-bubble.mentor').count()) >= 1, 'mentor opening bubble missing');
await v6.screenshot({ path: path.join(outDir, '52-mentor-mobile.png'), fullPage: true });

// локальный разбор: выбираем числовую задачу, подсказка, шаг, разбор, проверка ответа
await v6.locator('.mentor-picker select').selectOption('an-A1-1');
await v6.waitForTimeout(150);
const bubblesBefore = await v6.locator('.mentor-bubble').count();
await v6.getByRole('button', { name: /Подсказка/ }).click();
check((await v6.locator('.mentor-bubble').count()) === bubblesBefore + 1, 'mentor hint should add bubble');
await v6.getByRole('button', { name: 'Показать следующий шаг' }).click();
check((await v6.locator('.mentor-bubble').last().innerText()).includes('Шаг 1'), 'mentor next step should show step 1');
await v6.getByRole('button', { name: 'Показать разбор' }).click();
await v6.waitForSelector('.mentor-solution');
check((await v6.locator('.mentor-solution').innerText()).includes('Эталонное решение'), 'mentor solution missing');
await v6.locator('.mentor-answer input').fill('-9,3');
await v6.getByRole('button', { name: 'Проверить ответ' }).click();
await v6.waitForSelector('.mentor-verdict.ok');
check((await v6.locator('.mentor-verdict.ok').innerText()).includes('Верно'), 'mentor correct verdict missing');
await v6.screenshot({ path: path.join(outDir, '53-mentor-solved-mobile.png'), fullPage: true });

// проверка доказательства (локальная)
await v6.getByRole('tab', { name: 'Проверка доказательства' }).click();
await v6.waitForSelector('.mentor-proof, .mentor-panel textarea');
await v6.locator('.mentor-panel textarea').fill(
  'Так как по условию треугольники равны по двум сторонам и углу между ними, следовательно их элементы равны, поэтому AB = AC. Что и требовалось доказать.',
);
await v6.getByRole('button', { name: 'Проверить текст' }).click();
await v6.waitForSelector('.proof-result');
const proofText = await v6.locator('.proof-result').innerText();
check(proofText.includes('Хорошая структура') || proofText.includes('Есть за что зацепиться'), 'proof result label missing: ' + proofText.slice(0, 120));
check((await v6.locator('.proof-checks li').count()) >= 4, 'proof checks missing');
await v6.getByRole('button', { name: 'Показать эталон и критерии' }).click();
await v6.waitForSelector('.mentor-solution');

// AI-диалог с замоканным API
await v6.getByRole('tab', { name: 'AI-диалог' }).click();
await v6.locator('input[placeholder="https://api.openai.com/v1/chat/completions"]').fill('https://ai.example.test/v1/chat/completions');
await v6.locator('input[placeholder="gpt-4o-mini"]').fill('test-model');
await v6.locator('input[placeholder="sk-…"]').fill('sk-smoke');
await v6.getByRole('button', { name: 'Сохранить настройки AI' }).click();
await v6.waitForSelector('.mentor-ai-status');
let aiCalls = 0;
await v6.route('https://ai.example.test/v1/chat/completions', async (route) => {
  aiCalls += 1;
  const body = JSON.parse(route.request().postData() || '{}');
  if (aiCalls === 1) {
    check(body.messages?.[0]?.role === 'system' && String(body.messages[0].content).includes('сократически'), 'AI system prompt missing');
    check(String(body.messages?.[0]?.content).includes('сократически') && body.model === 'test-model', 'AI request malformed');
  }
  const reply =
    aiCalls === 1
      ? 'Какой первый шаг ты сделаешь? Не спеши с ответом.'
      : 'Хорошо, продолжай: чему равен числитель?';
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ choices: [{ message: { content: reply } }] }),
  });
});
await v6.getByRole('button', { name: /Начать диалог/ }).click();
await v6.waitForSelector('.mentor-bubble.mentor .mentor-bubble-text:has-text("Какой первый шаг")');
await v6.locator('.mentor-ai-input textarea').fill('Я думаю, надо вынести общий множитель.');
await v6.getByRole('button', { name: 'Спросить' }).click();
await v6.waitForSelector('.mentor-bubble.mentor .mentor-bubble-text:has-text("чему равен числитель")');
check(aiCalls === 2, 'AI should be called twice, got ' + aiCalls);
await v6.screenshot({ path: path.join(outDir, '54-mentor-ai-mobile.png'), fullPage: true });

// генератор аналогов
await v6.getByRole('tab', { name: 'Генератор аналогов' }).click();
await v6.locator('.mentor-gen-controls select').first().selectOption('B1');
await v6.getByRole('button', { name: /Сгенерировать задачу/ }).click();
await v6.waitForSelector('.mentor-gen-task');
check(/скидк/i.test(await v6.locator('.mentor-gen-task').innerText()), 'generator task prompt missing');
await v6.getByRole('button', { name: 'Показать разбор' }).click();
await v6.waitForSelector('.mentor-gen-task .mentor-solution');
check((await v6.locator('.mentor-gen-task .mentor-solution').innerText()).includes('Разбор'), 'generator solution missing');
// генератор: задача с выбором варианта (C7) должна проверяться кликом по варианту
await v6.locator('.mentor-gen-controls select').first().selectOption('C7');
await v6.getByRole('button', { name: /Сгенерировать задачу|Ещё задача/ }).click();
await v6.waitForSelector('.mentor-gen-task .options .option');
const genOpts = v6.locator('.mentor-gen-task .options .option');
const genOptCount = await genOpts.count();
check(genOptCount >= 2, 'generator choice task should render options');
let genChoiceOk = false;
for (let i = 0; i < genOptCount; i++) {
  await genOpts.nth(i).click();
  await v6.getByRole('button', { name: 'Проверить ответ' }).click();
  await v6.waitForTimeout(100);
  if ((await v6.locator('.mentor-gen-task .mentor-verdict.ok').count()) > 0) {
    genChoiceOk = true;
    break;
  }
}
check(genChoiceOk, 'generator choice task should be checkable');
await v6.screenshot({ path: path.join(outDir, '55-mentor-generator-mobile.png'), fullPage: true });

// назад в «Ещё» → недельный отчёт родителю (блок «Для родителей»)
await v6.getByRole('button', { name: /К меню/ }).first().click();
await v6.waitForSelector('.hub-grid');
await v6.getByRole('button', { name: 'Отчёт родителю' }).click();
await v6.waitForSelector('.report-kpis');
const reportText = await v6.locator('body').innerText();
check(reportText.includes('итоги недели'), 'report hero missing');
check(reportText.includes('Динамика недели'), 'report dynamics section missing');
check(reportText.includes('Пробники за неделю'), 'report mocks section missing');
check(reportText.includes('Что делать дальше'), 'report recommendations missing');
check(reportText.includes('Аудио-диктантов проверено') && reportText.includes('Карточек теории усвоено'), 'report should include russian/theory rows');
const [dlReport] = await Promise.all([
  v6.waitForEvent('download'),
  v6.getByRole('button', { name: 'Скачать отчёт (HTML)' }).click(),
]);
check(/^1543-report-\d{4}-\d{2}-\d{2}\.html$/.test(dlReport.suggestedFilename()), 'report filename unexpected: ' + dlReport.suggestedFilename());
const reportHtml = fs.readFileSync(await dlReport.path(), 'utf8');
check(reportHtml.includes('<!doctype html>') && reportHtml.includes('Недельный отчёт') && reportHtml.includes('@media print'), 'report HTML invalid');
check(reportHtml.includes('Динамика недели') && reportHtml.includes('Решений без подсказок'), 'report HTML should include dynamics section');
check((await v6.locator('.today-data-msg, .report .today-data-msg').count()) >= 1, 'report download confirmation missing');
await v6.screenshot({ path: path.join(outDir, '56-report-mobile.png'), fullPage: true });

// облачная синхронизация (GitHub Gist замокан) — в «Ещё»
await v6.getByRole('button', { name: /К меню/ }).first().click();
await v6.waitForSelector('.hub-grid');
await v6.waitForSelector('.today-cloud-card');
await v6.locator('.today-cloud-card summary').click();
await v6.waitForTimeout(150);
let cloudGistContent = null;
const cloudUpdated = '2026-12-30T12:00:00Z';
await v6.route(/^https:\/\/api\.github\.com\//, async (route) => {
  const req = route.request();
  const url = req.url();
  if (url.endsWith('/gists') && req.method() === 'POST') {
    const body = JSON.parse(req.postData() || '{}');
    cloudGistContent = body.files?.['gym1543-progress.json']?.content ?? null;
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ id: 'gist-smoke-123456', updated_at: cloudUpdated }),
    });
  } else if (url.includes('/gists/gist-smoke-123456') && req.method() === 'PATCH') {
    const body = JSON.parse(req.postData() || '{}');
    cloudGistContent = body.files?.['gym1543-progress.json']?.content ?? null;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 'gist-smoke-123456', updated_at: cloudUpdated }),
    });
  } else if (url.includes('/gists/gist-smoke-123456') && req.method() === 'GET') {
    const cloudState = JSON.parse(hubState2);
    cloudState.profile.name = 'Из облака';
    cloudState.activity.streak = 11;
    const content = JSON.stringify({ app: 'gym1543-start', exportedAt: new Date().toISOString(), state: cloudState });
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'gist-smoke-123456',
        updated_at: cloudUpdated,
        files: { 'gym1543-progress.json': { content } },
      }),
    });
  } else {
    await route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Not Found' }),
    });
  }
});
const cloudCard = v6.locator('.today-cloud-card');
await cloudCard.locator('input[placeholder^="ghp_"]').fill('ghp_smoke_token');
await cloudCard.getByRole('button', { name: 'Сохранить в облако' }).click();
await cloudCard.locator('.today-data-msg:has-text("Прогресс сохранён в облако")').waitFor();
check((await cloudCard.locator('input[placeholder^="например"]').inputValue()) === 'gist-smoke-123456', 'cloud should store gist id');
check(Boolean(cloudGistContent) && cloudGistContent.includes('gym1543-start'), 'cloud gist content invalid');
const syncSaved = await v6.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:sync') || '{}'));
check(syncSaved.gistId === 'gist-smoke-123456', 'sync config not saved locally');
await cloudCard.getByRole('button', { name: 'Загрузить из облака' }).click();
await cloudCard.locator('.confirm-box').waitFor();
await cloudCard.getByRole('button', { name: /Да, загрузить/ }).click();
await cloudCard.locator('.today-data-msg:has-text("Прогресс загружен из облака")').waitFor();
await goTab(v6, 'Сегодня');
await v6.waitForSelector('.today-steps');
check((await v6.locator('body').innerText()).includes('Из облака'), 'cloud pull should update profile name in UI');
const cloudPulled = await v6.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:v1') || '{}'));
check(cloudPulled.profile?.name === 'Из облака' && cloudPulled.activity?.streak === 11, 'cloud pull did not apply state');
await v6.screenshot({ path: path.join(outDir, '57-today-cloud-mobile.png'), fullPage: true });
await goTab(v6, 'Ещё');
await v6.waitForSelector('.data-tools');

// ── v1.1: единые настройки ключей и токенов + инструкции, где взять бесплатно ──
await v6.getByRole('button', { name: 'Открыть настройки' }).click();
await v6.waitForSelector('.settings');
let setText = await v6.locator('body').innerText();
check(/ключи и токены/i.test(setText), 'settings hero missing');
check(setText.includes('Где взять ключ бесплатно'), 'AI free-key instructions missing');
for (const p of ['OpenRouter', 'Groq Cloud', 'Google Gemini', 'Ollama', 'OpenAI']) {
  check(setText.includes(p), `AI provider missing: ${p}`);
}
check(setText.includes('Как получить токен GitHub бесплатно'), 'GitHub token instructions missing');
const gistTokenLink = await v6
  .locator('a[href*="github.com/settings/tokens/new"]')
  .first()
  .getAttribute('href');
check(
  Boolean(gistTokenLink) && gistTokenLink.includes('scopes=gist'),
  'GitHub token creation link with gist scope missing',
);
check((await v6.locator('a[href="https://openrouter.ai/keys"]').count()) >= 1, 'OpenRouter key link missing');
check((await v6.locator('a[href="https://console.groq.com/keys"]').count()) >= 1, 'Groq key link missing');
check((await v6.locator('a[href="https://aistudio.google.com/apikey"]').count()) >= 1, 'Gemini key link missing');
check((await v6.locator('a[href="https://ollama.com/download"]').count()) >= 1, 'Ollama download link missing');
// настройки синхронизации подтянулись из прошлого шага (токен и id гиста)
const settingsCard = v6.locator('.settings-section');
check(
  (await settingsCard.nth(1).locator('input[placeholder^="ghp_"]').inputValue()) === 'ghp_smoke_token',
  'settings should preload saved GitHub token',
);
check(
  (await settingsCard.nth(1).locator('input[placeholder^="например"]').inputValue()) === 'gist-smoke-123456',
  'settings should preload saved gist id',
);
// подставляем бесплатный пресет Groq и сохраняем свой ключ
await v6.locator('.provider-card', { hasText: 'Groq Cloud' }).getByRole('button', { name: /Подставить адрес и модель/ }).click();
check(
  (await v6.locator('.settings-form input').nth(0).inputValue()) === 'https://api.groq.com/openai/v1/chat/completions',
  'Groq preset should fill API URL',
);
check(
  (await v6.locator('.settings-form input').nth(1).inputValue()) === 'llama-3.3-70b-versatile',
  'Groq preset should fill model',
);
await v6.locator('.settings-form input').nth(2).fill('gsk_smoke_key');
await v6.getByRole('button', { name: 'Сохранить настройки AI' }).click();
await v6.waitForSelector('.settings-msg.ok:has-text("Настройки AI сохранены")');
const aiSaved = await v6.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:ai') || '{}'));
check(
  aiSaved.apiKey === 'gsk_smoke_key' &&
    aiSaved.apiUrl === 'https://api.groq.com/openai/v1/chat/completions' &&
    aiSaved.model === 'llama-3.3-70b-versatile',
  'AI settings not saved from settings screen',
);
// проверка токена GitHub (замоканный /user) и сохранение настроек облака
await v6.route('https://api.github.com/user', async (route) => {
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ login: 'smoke-user' }),
  });
});
await settingsCard.nth(1).getByRole('button', { name: 'Проверить токен' }).click();
await v6.waitForSelector('.settings-msg.ok:has-text("smoke-user")');
check(/подключено \(smoke-user\)/i.test(await v6.locator('body').innerText()), 'settings status should show GitHub login');
await settingsCard.nth(1).getByRole('button', { name: 'Сохранить настройки облака' }).click();
await v6.waitForSelector('.settings-msg.ok:has-text("сохранены")');
const syncSaved2 = await v6.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:sync') || '{}'));
check(syncSaved2.login === 'smoke-user' && syncSaved2.gistId === 'gist-smoke-123456', 'sync settings not saved from settings screen');
await v6.screenshot({ path: path.join(outDir, '58-settings-mobile.png'), fullPage: true });
// возврат в «Ещё»: настройки доступны и из шапки
await v6.getByRole('button', { name: /К меню/ }).first().click();
await v6.waitForSelector('.hub-grid');
await v6.locator('.topbar').getByRole('button', { name: 'Настройки' }).click();
await v6.waitForSelector('.settings');
await v6.getByRole('button', { name: /К меню/ }).first().click();
await v6.waitForSelector('.hub-grid');
// у нового пользователя (без ключей) настройки открываются с чистой главной
await v6.evaluate(() => {
  localStorage.removeItem('gym1543-start:ai');
  localStorage.removeItem('gym1543-start:sync');
});
await v6.reload({ waitUntil: 'networkidle' });
await v6.waitForSelector('.hub-grid');
await v6.getByRole('button', { name: 'Настройки' }).first().click();
await v6.waitForSelector('.settings');
setText = await v6.locator('body').innerText();
check(setText.includes('AI-диалог: не подключён') && setText.includes('Облако GitHub: не подключено'), 'fresh settings should show not connected status');
log('v1.0 checks done: mentor local + proof + AI mock + generator, weekly report HTML, cloud gist sync');
log('v1.1 checks done: unified settings, free key/token guides, presets, token test, persistence');

// ───────────────────────────── v1.2–1.3: P0 и P1 ─────────────────────────────
const v7 = await newPage({ width: 390, height: 844 });
await v7.goto(base, { waitUntil: 'networkidle' });
await v7.evaluate((s) => localStorage.setItem('gym1543-start:v1', s), hubState2);
await v7.reload({ waitUntil: 'networkidle' });
await v7.waitForSelector('.today-steps');
await checkA11y(v7, 'today');
const hashBeforeSkip = new URL(v7.url()).hash;
await v7.locator('.a11y-skip-link').focus();
await v7.keyboard.press('Enter');
await v7.waitForTimeout(100);
check(new URL(v7.url()).hash === hashBeforeSkip, 'skip-link must not change hash: ' + v7.url());
check(await v7.evaluate(() => document.activeElement?.tagName === 'MAIN'), 'skip-link should focus main');

// Онбординг первого запуска
await v7.evaluate(() => {
  localStorage.setItem('gym1543-start:onboarded-cleared', '1');
  localStorage.removeItem('gym1543-start:onboarded');
});
await v7.reload({ waitUntil: 'networkidle' });
await v7.waitForSelector('.onboarding-card');
check((await v7.locator('.onboarding-card').innerText()).includes('Диагностика без оценок'), 'onboarding first slide missing');
await v7.screenshot({ path: path.join(outDir, '59-onboarding-mobile.png'), fullPage: true });
for (let i = 0; i < 3; i++) {
  await v7.getByRole('button', { name: /Далее/ }).click();
}
await v7.getByRole('button', { name: /Понятно, начать/ }).click();
await v7.waitForSelector('.onboarding-card', { state: 'detached' });
check((await v7.evaluate(() => localStorage.getItem('gym1543-start:onboarded'))) === '1', 'onboarding flag not saved');

// Поступление в 1543: правила, ссылки, дисклеймер
await goTab(v7, 'Экзамен');
await v7.waitForSelector('.hub-grid');
await v7.getByRole('button', { name: 'Поступление в 1543: правила и ссылки' }).click();
await v7.waitForSelector('.admission');
await checkA11y(v7, 'admission');
const admText = await v7.locator('body').innerText();
check(/что сдают в 8 класс/i.test(admText) && /официальной поразрядной разбалловки/i.test(admText), 'admission facts missing');
check(admText.includes('nabor.1543.msk.ru') && /неофициальный/i.test(admText), 'admission disclaimer/cabinet info missing');
check((await v7.locator('.admission a[href*="gym1543.mskobr.ru"]').count()) >= 1, 'official school link missing');
check((await v7.locator('.admission a[href*="v_8_mat_pism_DEMO.pdf"]').count()) >= 1, 'official demo PDF link missing');
await v7.screenshot({ path: path.join(outDir, '65-admission-mobile.png'), fullPage: true });
await v7.getByRole('button', { name: /К экзамену/ }).first().click();
await v7.waitForSelector('.hub-grid');

// Русский язык: правила, пропуски, аудио-диктант
await goTab(v7, 'Учиться');
await v7.waitForSelector('.hub-grid');
await v7.getByRole('button', { name: 'Русский язык: правила и диктант' }).click();
await v7.waitForSelector('.russian');
await checkA11y(v7, 'russian');
let ruText = await v7.locator('body').innerText();
check(ruText.includes('-ТСЯ и -ТЬСЯ'), 'russian rules missing');
check((await v7.locator('.ru-rule').count()) >= 15, 'russian rules count too small');
await v7.getByRole('tab', { name: /Пропуски/ }).click();
await v7.waitForSelector('.ru-gap');
await v7.locator('.ru-gap .option', { has: v7.locator('.option-text', { hasText: /^ься$/ }) }).click();
await v7.getByRole('button', { name: 'Проверить' }).click();
await v7.waitForSelector('.ru-feedback.ok');
await v7.getByRole('button', { name: /Следующее задание/ }).click();
await v7.getByRole('tab', { name: /Аудио-диктант/ }).click();
await v7.waitForSelector('.ru-dict');
const audioAsset = await v7.evaluate(async () => {
  const r = await fetch('./audio/dict-winter.m4a');
  const b = await r.arrayBuffer();
  return { ok: r.ok, size: b.byteLength };
});
check(audioAsset.ok && audioAsset.size > 1000, 'offline dictation audio missing or empty: ' + JSON.stringify(audioAsset));
check(((await v7.locator('.ru-dict audio').getAttribute('src')) || '').includes('dict-winter.m4a'), 'dictation audio element src missing');
await v7.getByRole('button', { name: 'Слушать диктант' }).click();
await v7.waitForTimeout(250);
await v7.getByRole('button', { name: 'Остановить чтение' }).click();
check(await v7.evaluate(() => document.querySelector('.ru-dict audio')?.paused === true), 'dictation audio should pause on stop');
check(/встроенн|аудио|Озвучка/i.test(await v7.locator('.ru-dict').innerText()), 'dictation audio hint missing');
await v7.getByRole('button', { name: 'Показать эталон' }).click();
await v7.waitForSelector('.ru-dict-ref');
await v7.locator('.ru-dict textarea').fill('Утром мы отправились в зимний лес. Сонце освещало верхушки сосен.');
await v7.getByRole('button', { name: 'Проверить диктант' }).click();
await v7.waitForSelector('.ru-dict-result');
check((await v7.locator('.ru-criteria').count()) === 1, 'dictation criteria block missing');
check((await v7.locator('.ru-dict-spelling li').count()) >= 1, 'spelling error analysis missing');
const ruProgress = await v7.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:russian') || '{}'));
check(ruProgress.solved?.['gap-1'] === true && ruProgress.dictations?.['dict-winter']?.accuracy >= 0, 'russian progress not saved');
await v7.screenshot({ path: path.join(outDir, '60-russian-mobile.png'), fullPage: true });
await v7.getByRole('button', { name: /К учёбе/ }).first().click();
await v7.waitForSelector('.hub-grid');

// Устная теория: карточки
await v7.getByRole('button', { name: 'Устная теория: карточки' }).click();
await v7.waitForSelector('.theory-card');
await checkA11y(v7, 'theory');
await v7.getByRole('button', { name: 'Показать ответ' }).click();
await v7.waitForSelector('.theory-answer');
await v7.getByRole('button', { name: /Знаю — дальше/ }).click();
await v7.waitForTimeout(150);
const theorySaved = await v7.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:theory') || '{}'));
check(Object.keys(theorySaved).length >= 1, 'theory progress not saved');
await v7.screenshot({ path: path.join(outDir, '61-theory-mobile.png'), fullPage: true });
await v7.getByRole('button', { name: /К учёбе/ }).first().click();
await v7.waitForSelector('.hub-grid');

// План до экзамена
await goTab(v7, 'Экзамен');
await v7.waitForSelector('.hub-grid');
await v7.getByRole('button', { name: 'План до экзамена' }).click();
await v7.waitForSelector('.exam-plan');
await checkA11y(v7, 'exam-plan');
let examText = await v7.locator('body').innerText();
check(examText.includes('План по неделям') && examText.includes('План Б'), 'exam plan sections missing');
check(examText.includes('Чек-лист дня экзамена'), 'exam day checklist missing');
check((await v7.locator('.exam-week').count()) >= 1, 'exam weeks missing');
await v7.locator('.exam-date-edit input[type=date]').fill('2026-05-01');
await v7.waitForTimeout(150);
check((await v7.locator('.exam-date-edit input[type=date]').inputValue()) === '2026-05-01', 'exam date not editable');
await v7.screenshot({ path: path.join(outDir, '62-exam-plan-mobile.png'), fullPage: true });
await v7.getByRole('button', { name: /К экзамену/ }).first().click();
await v7.waitForSelector('.hub-grid');

// Напоминания о занятиях: дни, время, проверка баннера
await goTab(v7, 'Ещё');
await v7.waitForSelector('.hub-grid');
await v7.locator('details.reminders summary').click();
await v7.waitForSelector('.reminders .rem-days');
check((await v7.locator('.reminders .rem-day').count()) === 7, 'reminders should show 7 days');
await v7.locator('.rem-time input[type=time]').fill('17:00');
await v7.locator('.rem-check input[type=checkbox]').check();
await v7.waitForTimeout(150);
const remSaved = await v7.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:reminders') || '{}'));
check(remSaved.enabled === true && remSaved.time === '17:00' && Array.isArray(remSaved.days) && remSaved.days.length === 4, 'reminders config not saved');
await v7.screenshot({ path: path.join(outDir, '66-reminders-mobile.png'), fullPage: true });
await v7.getByRole('button', { name: 'Проверить напоминание' }).click();
await v7.waitForSelector('.reminder-banner');
const remBanner = await v7.locator('.reminder-banner').innerText();
check(remBanner.includes('Пора заниматься') && remBanner.includes('Так будет выглядеть'), 'reminder test banner missing');
await v7.screenshot({ path: path.join(outDir, '66b-reminder-banner-mobile.png'), fullPage: true });
await v7.locator('.reminder-close').click();
await v7.waitForSelector('.reminder-banner', { state: 'detached' });

// Поиск + deep link + черновик + кнопка «Назад» браузера
await v7.getByRole('button', { name: 'Поиск по задачам и урокам' }).click();
await v7.waitForSelector('.search-page');
await v7.locator('.search-box input').fill('Порядок действий');
await v7.waitForSelector('.search-result');
check((await v7.locator('.search-result').count()) >= 1, 'search results missing');
await v7.locator('.search-result', { hasText: 'Порядок действий с дробями' }).first().click();
await v7.waitForSelector('.practice-runner');
const taskPromptBefore = await v7.locator('.practice-runner .prompt').innerText();
check(v7.url().includes('#/task/'), 'deep link hash missing: ' + v7.url());
await v7.reload({ waitUntil: 'networkidle' });
await v7.waitForSelector('.practice-runner');
check((await v7.locator('.practice-runner .prompt').innerText()) === taskPromptBefore, 'deep link did not restore task after reload');
check((await v7.locator('.pill-verified').count()) >= 1, 'verified badge missing');
await v7.locator('#practice-answer').fill('черновик 42');
await v7.reload({ waitUntil: 'networkidle' });
await v7.waitForSelector('.practice-runner');
check((await v7.locator('#practice-answer').inputValue()) === 'черновик 42', 'draft answer did not survive reload');
await v7.screenshot({ path: path.join(outDir, '63-search-task-deeplink-mobile.png'), fullPage: true });
await v7.getByRole('button', { name: /К тренажёру/ }).first().click();
await v7.waitForSelector('.practice-groups');
check((await v7.locator('.adaptive-card').count()) === 1, 'adaptive pick card missing in practice list');
await v7.goBack();
await v7.waitForSelector('.practice-runner');
check(v7.url().includes('#/task/'), 'browser back should return to task deep link: ' + v7.url());
await v7.getByRole('button', { name: /К тренажёру/ }).first().click();
await v7.waitForSelector('.practice-groups');
await v7.getByRole('button', { name: /На главную/ }).first().click();
await v7.waitForSelector('.today-steps');

// Родительский режим: PIN, цель, заметка, профили детей
await goTab(v7, 'Ещё');
await v7.waitForSelector('.hub-grid');
await v7.getByRole('button', { name: 'Родительский режим' }).click();
await v7.waitForSelector('.parent');
await v7.locator('.parent-pin-card input').fill('1234');
await v7.getByRole('button', { name: /Сохранить PIN и войти/ }).click();
await v7.waitForSelector('.parent-today-card');
const parentStored = await v7.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:parent') || '{}'));
check(/^sha256:[0-9a-f]{64}$/.test(parentStored.pin || ''), 'parent PIN should be stored as sha256 hash');
await checkA11y(v7, 'parent');
let parentText = await v7.locator('body').innerText();
check(parentText.includes('Как идут занятия') && parentText.includes('Профили детей'), 'parent dashboard missing');
await v7.locator('textarea[placeholder^="Например: разобрать"]').fill('Написать пробник № 2 на 70%+');
await v7.getByRole('button', { name: 'Сохранить цель' }).click();
await v7.locator('textarea[placeholder^="Например: в среду"]').fill('Занимались 40 минут');
await v7.getByRole('button', { name: 'Добавить заметку' }).click();
await v7.waitForSelector('.parent-notes li');
await v7.locator('.parent-new-child input').fill('Второй');
await v7.getByRole('button', { name: 'Создать профиль' }).click();
await v7.waitForTimeout(300);
parentText = await v7.locator('body').innerText();
check(parentText.includes('Второй'), 'new child profile should become active');
const activeAfterCreate = await v7.evaluate(() => localStorage.getItem('gym1543-start:active-profile'));
check(activeAfterCreate && activeAfterCreate !== 'default', 'active profile id not switched');
const childState = await v7.evaluate((id) => JSON.parse(localStorage.getItem(`gym1543-start:v1:profile:${id}`) || '{}'), activeAfterCreate);
check(childState.profile?.name === 'Второй', 'child profile state not created');
await v7.locator('.parent-profiles li', { hasText: 'Основной профиль' }).getByRole('button', { name: /Переключиться/ }).click();
await v7.waitForTimeout(300);
check((await v7.evaluate(() => localStorage.getItem('gym1543-start:active-profile'))) === 'default', 'should switch back to default profile');
await v7.screenshot({ path: path.join(outDir, '64-parent-mobile.png'), fullPage: true });
await v7.getByRole('button', { name: /К меню/ }).first().click();
await v7.waitForSelector('.hub-grid');

// Настройки: тема, шрифт, установка, обучение
await v7.locator('.topbar').getByRole('button', { name: 'Настройки' }).click();
await v7.waitForSelector('.settings');
await checkA11y(v7, 'settings');
const setBody = await v7.locator('body').innerText();
check(setBody.includes('iPhone / iPad') && setBody.includes('Тёмная'), 'appearance/install settings missing');
await v7.getByRole('button', { name: 'Тёмная' }).click();
check((await v7.evaluate(() => document.documentElement.dataset.theme)) === 'dark', 'dark theme not applied');
await v7.getByRole('button', { name: 'Светлая' }).click();
await v7.getByRole('button', { name: 'Крупный' }).click();
check((await v7.evaluate(() => document.documentElement.dataset.font)) === 'large', 'large font not applied');
await v7.getByRole('button', { name: 'Обычный' }).click();
await v7.getByRole('button', { name: /Показать обучение по приложению/ }).click();
await v7.waitForSelector('.onboarding-card');
await v7.locator('.onboarding-close').click();
await v7.waitForSelector('.onboarding-card', { state: 'detached' });

// Session-only токен GitHub: настройка не должна теряться при сохранении в облако с экрана «Сегодня»
await v7.locator('.topbar').getByRole('button', { name: 'Настройки' }).click();
await v7.waitForSelector('.settings');
const ghSection = v7.locator('.settings-section').nth(1);
await ghSection.locator('input[placeholder^="ghp_"]').fill('ghp_session_only_token');
await ghSection.locator('.settings-check input').check();
await ghSection.getByRole('button', { name: 'Сохранить настройки облака' }).click();
await v7.waitForSelector('.settings-msg.ok:has-text("Токен сохранён")');
const syncLocalAfterSave = await v7.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:sync') || '{}'));
const syncSessionAfterSave = await v7.evaluate(() => JSON.parse(sessionStorage.getItem('gym1543-start:sync-session') || '{}'));
check(syncLocalAfterSave.token === '' && syncSessionAfterSave.token === 'ghp_session_only_token', 'session-only sync token should be stored only in sessionStorage');
await v7.getByRole('button', { name: /К меню/ }).first().click();
await v7.waitForSelector('.hub-grid');
await v7.waitForSelector('.today-cloud-card');
await v7.locator('.today-cloud-card summary').click();
await v7.waitForTimeout(150);
await v7.route(/^https:\/\/api\.github\.com\/gists$/, async (route) => {
  await route.fulfill({
    status: 201,
    contentType: 'application/json',
    body: JSON.stringify({ id: 'gist-session-123', updated_at: '2026-12-31T10:00:00Z' }),
  });
});
const cloudCard7 = v7.locator('.today-cloud-card');
await cloudCard7.getByRole('button', { name: 'Сохранить в облако' }).click();
await cloudCard7.locator('.today-data-msg:has-text("Прогресс сохранён в облако")').waitFor();
const syncLocalAfterPush = await v7.evaluate(() => JSON.parse(localStorage.getItem('gym1543-start:sync') || '{}'));
const syncSessionAfterPush = await v7.evaluate(() => JSON.parse(sessionStorage.getItem('gym1543-start:sync-session') || '{}'));
check(syncLocalAfterPush.token === '', 'Today cloud push must not persist session-only token to localStorage');
check(syncSessionAfterPush.token === 'ghp_session_only_token' && syncSessionAfterPush.gistId === 'gist-session-123', 'session-only sync config lost after cloud push');
await v7.unroute(/^https:\/\/api\.github\.com\/gists$/);
log('v1.2–1.3 checks done: onboarding, russian dictation, theory cards, exam plan, search, deep links, drafts, adaptive pick, parent mode with PIN and profiles, theme/font/install, a11y basics, generator choice, backup extras, session-only sync');

await browser.close();

if (errors.length) {
  console.error('ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}
log('OK: smoke passed, screenshots in', outDir);
