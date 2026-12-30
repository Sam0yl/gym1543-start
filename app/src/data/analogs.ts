import type { BlockId, Task } from './types';

/**
 * Задачи-аналоги (тренажёр).
 *
 * Их не было на реальных экзаменах 1543 — они составлены по мотивам экзаменационных
 * прототипов, чтобы ребёнок учился узнавать метод в незнакомой формулировке.
 * У каждой задачи: 3 подсказки по шагам, полное решение с «почему» и «ловушками»,
 * автоматическая проверка ответа.
 */
export const ANALOG_TASKS: Task[] = [
  // ───────────────────────────── A1 · Арифметика ─────────────────────────────
  {
    id: 'an-A1-1',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A1',
    title: 'Порядок действий с дробями',
    source: String.raw`Аналог · к 2025 № 1(б)`,
    difficulty: 1,
    kind: 'numeric',
    prompt: String.raw`Вычислите: $(2{,}4 : 0{,}12 - 1{,}75 \cdot 0{,}8)\cdot(-0{,}5)$`,
    inputHint: String.raw`Число или дробь`,
    answerDisplay: String.raw`$-9{,}3$`,
    numeric: { value: -9.3, tolerance: 1e-9 },
    hints: [
      String.raw`Сначала действия в скобках: деление и умножение, потом вычитание.`,
      String.raw`$2{,}4 : 0{,}12 = 20$, а $1{,}75\cdot 0{,}8 = 1{,}4$.`,
      String.raw`В скобках получится $20 - 1{,}4 = 18{,}6$. Осталось умножить на $-0{,}5$.`,
    ],
    solution: [
      {
        action: String.raw`$2{,}4 : 0{,}12 = 20$`,
        why: String.raw`Делим на $0{,}12$: переносим запятую на два знака — $240 : 12 = 20$.`,
        trap: String.raw`Не перепутай с умножением: $2{,}4\cdot0{,}12$ было бы намного меньше единицы.`,
      },
      {
        action: String.raw`$1{,}75\cdot 0{,}8 = 1{,}4$`,
        why: String.raw`Умножаем $175$ на $8$ и отделяем три цифры после запятой.`,
      },
      {
        action: String.raw`$20 - 1{,}4 = 18{,}6$`,
        why: String.raw`Вычитание в скобках.`,
      },
      {
        action: String.raw`$18{,}6\cdot(-0{,}5) = -9{,}3$`,
        why: String.raw`Умножение на $-0{,}5$ то же самое, что деление на $-2$.`,
        trap: String.raw`Минус не теряется: положительное число умножаем на отрицательное.`,
      },
    ],
    takeaway: String.raw`Порядок действий и перевод десятичных дробей: сначала скобки, внутри — деление и умножение, затем вычитание.`,
  },
  {
    id: 'an-A1-2',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A1',
    title: 'Смешанные числа и дроби',
    source: String.raw`Аналог · к 2022 № 4`,
    difficulty: 1,
    kind: 'numeric',
    prompt: String.raw`Вычислите: $\left(2\dfrac{1}{3} - 1\dfrac{1}{2}\right)\cdot\left(1\dfrac{1}{5} + \dfrac{3}{10}\right)$`,
    inputHint: String.raw`Число или дробь`,
    answerDisplay: String.raw`$\dfrac{5}{4} = 1{,}25$`,
    numeric: { value: 1.25, tolerance: 1e-9 },
    hints: [
      String.raw`Переведи смешанные числа в неправильные дроби.`,
      String.raw`$2\dfrac13 - 1\dfrac12 = \dfrac73 - \dfrac32 = \dfrac56$; во второй скобке $\dfrac65 + \dfrac3{10} = \dfrac32$.`,
      String.raw`Осталось умножить $\dfrac56 \cdot \dfrac32$.`,
    ],
    solution: [
      {
        action: String.raw`$2\dfrac13 - 1\dfrac12 = \dfrac73 - \dfrac32 = \dfrac{14-9}{6} = \dfrac56$`,
        why: String.raw`Перевели в неправильные дроби и привели к знаменателю 6.`,
        trap: String.raw`Не вычитай отдельно целые и дробные части: $\frac13 < \frac12$, нужен «заём» единицы.`,
      },
      {
        action: String.raw`$1\dfrac15 + \dfrac3{10} = \dfrac65 + \dfrac3{10} = \dfrac{12+3}{10} = \dfrac{15}{10} = \dfrac32$`,
        why: String.raw`Общий знаменатель 10, затем сократили дробь.`,
      },
      {
        action: String.raw`$\dfrac56\cdot\dfrac32 = \dfrac{5}{4} = 1{,}25$`,
        why: String.raw`Умножаем числители и знаменатели; тройка сокращается.`,
      },
    ],
    takeaway: String.raw`Смешанные числа — только в неправильные дроби; ответ можно записать обыкновенной дробью или десятичной.`,
  },

  // ───────────────────────────── A2 · Степени ─────────────────────────────
  {
    id: 'an-A2-1',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A2',
    title: 'Степени: общий множитель',
    source: String.raw`Аналог · к 2023 № 1`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Вычислите: $\dfrac{\left(3^{7} + 2\cdot 3^{6}\right)^{2}}{9^{5}\cdot 3^{2}}$`,
    inputHint: String.raw`Число`,
    answerDisplay: String.raw`$25$`,
    numeric: { value: 25, tolerance: 1e-9 },
    hints: [
      String.raw`Вынеси $3^6$ за скобки в числителе.`,
      String.raw`$3^7 + 2\cdot3^6 = 3^6(3+2) = 5\cdot3^6$.`,
      String.raw`Квадрат числителя: $25\cdot3^{12}$; знаменатель: $9^5\cdot3^2 = 3^{10}\cdot3^2 = 3^{12}$.`,
    ],
    solution: [
      {
        action: String.raw`$3^7 + 2\cdot3^6 = 3^6(3 + 2) = 5\cdot3^6$`,
        why: String.raw`Выносим общий множитель $3^6$ за скобки.`,
        trap: String.raw`Не складывай показатели: $3^7$ и $2\cdot3^6$ — не подобные слагаемые, пока не вынесен общий множитель.`,
      },
      {
        action: String.raw`$(5\cdot3^6)^2 = 25\cdot3^{12}$`,
        why: String.raw`Квадрат произведения равен произведению квадратов.`,
      },
      {
        action: String.raw`$9^5\cdot3^2 = (3^2)^5\cdot3^2 = 3^{10}\cdot3^2 = 3^{12}$`,
        why: String.raw`Представили $9$ как $3^2$.`,
      },
      {
        action: String.raw`$\dfrac{25\cdot3^{12}}{3^{12}} = 25$`,
        why: String.raw`Сократили числитель и знаменатель на $3^{12}$.`,
      },
    ],
    takeaway: String.raw`Одинаковые основания — выноси общий множитель и приводи всё к простым основаниям.`,
  },
  {
    id: 'an-A2-2',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A2',
    title: 'Сокращение дробей со степенями',
    source: String.raw`Аналог · к 2019 № 2`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Сократите дробь: $\dfrac{2^{10}\cdot 3^{8}}{6^{7}\cdot 9^{2}}$`,
    inputHint: String.raw`Обыкновенная дробь, например 8/27`,
    answerDisplay: String.raw`$\dfrac{8}{27}$`,
    numeric: { value: 8 / 27, tolerance: 1e-9 },
    hints: [
      String.raw`Разложи $6$ и $9$ на простые множители.`,
      String.raw`$6^7 = 2^7\cdot3^7$, $9^2 = 3^4$; в знаменателе $2^7\cdot3^{11}$.`,
      String.raw`Сократи степени с одинаковыми основаниями: $2^{10-7}$ и $3^{8-11}$.`,
    ],
    solution: [
      {
        action: String.raw`$6^7 = (2\cdot3)^7 = 2^7\cdot3^7$, \quad $9^2 = (3^2)^2 = 3^4$`,
        why: String.raw`Раскладываем составные основания на простые множители.`,
      },
      {
        action: String.raw`$\dfrac{2^{10}\cdot3^8}{2^7\cdot3^{7}\cdot3^4} = \dfrac{2^{10}\cdot3^8}{2^7\cdot3^{11}}$`,
        why: String.raw`Собрали степени тройки в знаменателе: $3^7\cdot3^4 = 3^{11}$.`,
      },
      {
        action: String.raw`$2^{10-7}\cdot3^{8-11} = \dfrac{2^3}{3^3} = \dfrac{8}{27}$`,
        why: String.raw`При делении степеней показатели вычитаются; «лишние» тройки уходят в знаменатель.`,
        trap: String.raw`Не оставляй ответ в виде $2^3/3^3$: просят сократить дробь.`,
      },
    ],
    takeaway: String.raw`Составные основания (6, 9, 10, 12…) сначала раскладывай на простые.`,
  },

  // ───────────────────────────── A4 · Разложение на множители ─────────────────────────────
  {
    id: 'an-A4-1',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A4',
    title: 'Группировка с разностью квадратов',
    source: String.raw`Аналог · к 2020 (в2) № 3`,
    difficulty: 2,
    kind: 'choice',
    prompt: String.raw`Разложите на множители: $a^{2} - 4b^{2} - 6a + 12b$`,
    options: [
      String.raw`$(a - 2b)(a + 2b - 6)$`,
      String.raw`$(a + 2b)(a - 2b - 6)$`,
      String.raw`$(a - 2b)(a + 2b + 6)$`,
      String.raw`$(a - 2b)(a - 2b - 6)$`,
    ],
    correctIndex: 0,
    answerDisplay: String.raw`$(a - 2b)(a + 2b - 6)$`,
    hints: [
      String.raw`Сгруппируй разность квадратов и слагаемые с шестёркой.`,
      String.raw`$a^2 - 4b^2 = (a-2b)(a+2b)$, а $-6a+12b = -6(a-2b)$.`,
      String.raw`Вынеси общую скобку $(a-2b)$ за скобки.`,
    ],
    solution: [
      {
        action: String.raw`$a^2 - 4b^2 - 6a + 12b = (a^2 - 4b^2) - (6a - 12b)$`,
        why: String.raw`Группируем пары и выносим минус за скобку.`,
        trap: String.raw`$-6a+12b = -6(a-2b)$: минус перед скобкой меняет знаки обоих слагаемых.`,
      },
      {
        action: String.raw`$= (a-2b)(a+2b) - 6(a-2b)$`,
        why: String.raw`Разность квадратов и вынесение общего множителя $6$.`,
      },
      {
        action: String.raw`$= (a-2b)(a+2b-6)$`,
        why: String.raw`Вынесли общий множитель $(a-2b)$.`,
        trap: String.raw`Проверь ответ раскрытием скобок — должно получиться исходное выражение.`,
      },
    ],
    takeaway: String.raw`Группировка + разность квадратов: ищи общую скобку в двух группах и следи за знаком минус.`,
  },
  {
    id: 'an-A4-2',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A4',
    title: 'Сумма и разность кубов',
    source: String.raw`Аналог · к 2025 № 5`,
    difficulty: 2,
    kind: 'choice',
    prompt: String.raw`Разложите на множители: $2x^{3} - 16$`,
    options: [
      String.raw`$2(x - 2)(x^{2} + 2x + 4)$`,
      String.raw`$2(x - 2)(x^{2} - 2x + 4)$`,
      String.raw`$(2x - 4)(x^{2} + 2x + 4)$`,
      String.raw`$2(x + 2)(x^{2} - 2x + 4)$`,
    ],
    correctIndex: 0,
    answerDisplay: String.raw`$2(x - 2)(x^{2} + 2x + 4)$`,
    hints: [
      String.raw`Сначала вынеси общий множитель $2$.`,
      String.raw`$x^3 - 8 = x^3 - 2^3$ — это разность кубов.`,
      String.raw`Формула: $a^3 - b^3 = (a-b)(a^2+ab+b^2)$; в неполном квадрате все знаки «плюс».`,
    ],
    solution: [
      {
        action: String.raw`$2x^3 - 16 = 2(x^3 - 8) = 2(x^3 - 2^3)$`,
        why: String.raw`Выносим общий множитель $2$ и представляем $8$ как $2^3$.`,
      },
      {
        action: String.raw`$= 2(x-2)(x^2 + 2x + 4)$`,
        why: String.raw`Разность кубов с $a=x$, $b=2$: неполный квадрат суммы $x^2 + 2x + 4$.`,
        trap: String.raw`В неполном квадрате суммы средний член с плюсом. Формула с минусом $(a^2 - ab + b^2)$ — у суммы кубов.`,
      },
      {
        action: String.raw`Проверка: $(x-2)(x^2+2x+4) = x^3 - 8$`,
        why: String.raw`Раскрытие скобок подтверждает разложение.`,
      },
    ],
    takeaway: String.raw`Разность кубов: «минус» в первой скобке и все «плюсы» в неполном квадрате.`,
  },

  // ───────────────────────────── A5 · Упрощение выражений ─────────────────────────────
  {
    id: 'an-A5-1',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A5',
    title: 'Упрости и подставь',
    source: String.raw`Аналог · к 2025 № 2`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Упростите выражение $(3x + 4)^{2} + (4x - 3)^{2} - 25x(x + 1)$ и найдите его значение при $x = 2{,}37$.`,
    inputHint: String.raw`Значение выражения — число`,
    answerDisplay: String.raw`$-34{,}25$`,
    numeric: { value: -34.25, tolerance: 1e-6 },
    hints: [
      String.raw`Раскрой квадраты суммы и разности по формулам.`,
      String.raw`$9x^2+24x+16 + 16x^2-24x+9 = 25x^2+25$.`,
      String.raw`После вычитания $25x(x+1)$ останется $25 - 25x$. Подставь $x = 2{,}37$.`,
    ],
    solution: [
      {
        action: String.raw`$(3x+4)^2 = 9x^2+24x+16$, \quad $(4x-3)^2 = 16x^2-24x+9$`,
        why: String.raw`Формулы квадрата суммы и квадрата разности.`,
        trap: String.raw`Свободный член $(4x-3)^2$ равен $+9$, а не $-9$: минус в квадрате исчезает.`,
      },
      {
        action: String.raw`$9x^2+24x+16+16x^2-24x+9 = 25x^2 + 25$`,
        why: String.raw`Линейные члены $+24x$ и $-24x$ взаимно уничтожаются.`,
      },
      {
        action: String.raw`$25x^2+25 - 25x(x+1) = 25x^2+25-25x^2-25x = 25 - 25x$`,
        why: String.raw`Раскрыли скобки и привели подобные.`,
        trap: String.raw`$25x(x+1) = 25x^2 + 25x$: перед вторым слагаемым после вычитания стоит минус.`,
      },
      {
        action: String.raw`$25 - 25\cdot2{,}37 = 25 - 59{,}25 = -34{,}25$`,
        why: String.raw`Подставляем значение только в упрощённое выражение.`,
      },
    ],
    takeaway: String.raw`Сначала упрости, потом подставляй: сокращение слагаемых — главная подсказка.`,
  },
  {
    id: 'an-A5-2',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A5',
    title: 'Разность квадратов и квадрат разности',
    source: String.raw`Аналог · к 2022 № 2`,
    difficulty: 1,
    kind: 'numeric',
    prompt: String.raw`Упростите выражение $(a - 3)(a + 3) - (a - 2)^{2}$ и найдите его значение при $a = 7{,}25$.`,
    inputHint: String.raw`Значение выражения — число`,
    answerDisplay: String.raw`$16$`,
    numeric: { value: 16, tolerance: 1e-6 },
    hints: [
      String.raw`$(a-3)(a+3) = a^2 - 9$; \quad $(a-2)^2 = a^2 - 4a + 4$.`,
      String.raw`Раскрой скобки с минусом перед квадратом: $-a^2+4a-4$.`,
      String.raw`После упрощения останется $4a - 13$. Подставь $a = 7{,}25$.`,
    ],
    solution: [
      {
        action: String.raw`$(a-3)(a+3) = a^2 - 9$`,
        why: String.raw`Формула разности квадратов.`,
      },
      {
        action: String.raw`$(a-2)^2 = a^2 - 4a + 4$`,
        why: String.raw`Квадрат разности.`,
        trap: String.raw`Минус перед скобкой меняет знаки всех слагаемых: $-(a^2-4a+4) = -a^2+4a-4$.`,
      },
      {
        action: String.raw`$a^2 - 9 - a^2 + 4a - 4 = 4a - 13$`,
        why: String.raw`Привели подобные слагаемые.`,
      },
      {
        action: String.raw`$4\cdot7{,}25 - 13 = 29 - 13 = 16$`,
        why: String.raw`Подстановка значения $a$.`,
      },
    ],
    takeaway: String.raw`Следи за знаком минус перед скобкой: он меняет знак каждого слагаемого.`,
  },

  // ───────────────────────────── A6 · Линейные уравнения ─────────────────────────────
  {
    id: 'an-A6-1',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A6',
    title: 'Уравнение с дробями',
    source: String.raw`Аналог · к 2025 № 3`,
    difficulty: 1,
    kind: 'numeric',
    prompt: String.raw`Решите уравнение: $2 - \dfrac{x}{4} - \dfrac{x - 3}{6} = 5$`,
    inputHint: String.raw`Значение x — число или дробь`,
    answerDisplay: String.raw`$x = -6$`,
    numeric: { value: -6, tolerance: 1e-9 },
    hints: [
      String.raw`Умножь обе части на общий знаменатель 12.`,
      String.raw`$24 - 3x - 2(x-3) = 60$.`,
      String.raw`Раскрой скобки: $24-3x-2x+6 = 60$, то есть $30-5x = 60$.`,
    ],
    solution: [
      {
        action: String.raw`$24 - 3x - 2(x - 3) = 60$`,
        why: String.raw`Умножаем каждое слагаемое на 12.`,
        trap: String.raw`Правая часть: $5\cdot12 = 60$; двойка тоже умножается: $2\cdot12 = 24$.`,
      },
      {
        action: String.raw`$24 - 3x - 2x + 6 = 60$`,
        why: String.raw`Раскрыли скобки.`,
        trap: String.raw`$-2(x-3) = -2x + 6$: минус перед дробью меняет знак каждого слагаемого.`,
      },
      {
        action: String.raw`$30 - 5x = 60 \;\Rightarrow\; -5x = 30 \;\Rightarrow\; x = -6$`,
        why: String.raw`Привели подобные и разделили обе части на $-5$.`,
      },
    ],
    takeaway: String.raw`Дроби в уравнении: умножь всё уравнение на общий знаменатель и не потеряй знак перед дробью.`,
  },
  {
    id: 'an-A6-2',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A6',
    title: 'Уравнение: две дроби',
    source: String.raw`Аналог · к 2023 № 2`,
    difficulty: 1,
    kind: 'numeric',
    prompt: String.raw`Решите уравнение: $\dfrac{x + 1}{2} - \dfrac{2x - 3}{5} = 1$`,
    inputHint: String.raw`Значение x — число или дробь`,
    answerDisplay: String.raw`$x = -1$`,
    numeric: { value: -1, tolerance: 1e-9 },
    hints: [
      String.raw`Общий знаменатель 10: умножь обе части на 10.`,
      String.raw`$5(x+1) - 2(2x-3) = 10$.`,
      String.raw`$5x+5-4x+6 = 10 \;\Rightarrow\; x + 11 = 10$.`,
    ],
    solution: [
      {
        action: String.raw`$5(x+1) - 2(2x-3) = 10$`,
        why: String.raw`Умножили на 10: первая дробь даёт множитель 5, вторая — 2.`,
        trap: String.raw`Вторая дробь вычитается, поэтому множитель $-2$ относится ко всей скобке $(2x-3)$.`,
      },
      {
        action: String.raw`$5x + 5 - 4x + 6 = 10$`,
        why: String.raw`Раскрыли скобки: $-2\cdot(-3) = +6$.`,
      },
      {
        action: String.raw`$x + 11 = 10 \;\Rightarrow\; x = -1$`,
        why: String.raw`Привели подобные и перенесли 11 вправо.`,
      },
    ],
    takeaway: String.raw`Минус перед дробью относится ко всему числителю — бери его в скобки.`,
  },

  // ───────────────────────────── A7 · Уравнения степени ≥ 2 ─────────────────────────────
  {
    id: 'an-A7-1',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A7',
    title: 'Кубическое уравнение: группировка',
    source: String.raw`Аналог · к 2022 № 1`,
    difficulty: 3,
    kind: 'numeric',
    prompt: String.raw`Найдите сумму всех действительных корней уравнения: $x^{3} + 2x^{2} - 9x - 18 = 0$`,
    inputHint: String.raw`Число — сумма корней`,
    answerDisplay: String.raw`$-2$ (корни $-3$, $-2$, $3$)`,
    numeric: { value: -2, tolerance: 1e-9 },
    hints: [
      String.raw`Четыре слагаемых — группируй: $x^2(x+2) - 9(x+2)$.`,
      String.raw`Получится $(x+2)(x^2-9) = 0$, а $x^2-9$ — разность квадратов.`,
      String.raw`Корни: $-2$, $3$, $-3$. Найди их сумму.`,
    ],
    solution: [
      {
        action: String.raw`$x^3 + 2x^2 - 9x - 18 = x^2(x+2) - 9(x+2)$`,
        why: String.raw`Группировка: из первой пары выносим $x^2$, из второй — 9.`,
        trap: String.raw`$-9x - 18 = -9(x+2)$: минус перед 9 меняет знаки обоих слагаемых.`,
      },
      {
        action: String.raw`$= (x+2)(x^2-9) = (x+2)(x-3)(x+3)$`,
        why: String.raw`Вынесли общий множитель $(x+2)$ и разложили разность квадратов.`,
      },
      {
        action: String.raw`$x = -2$, \quad $x = 3$, \quad $x = -3$`,
        why: String.raw`Произведение равно нулю, когда хотя бы один множитель равен нулю.`,
      },
      {
        action: String.raw`$-2 + 3 + (-3) = -2$`,
        why: String.raw`Сумма всех действительных корней.`,
      },
    ],
    takeaway: String.raw`Четыре слагаемых — группировка; не забудь найти все корни, прежде чем считать их сумму.`,
  },
  {
    id: 'an-A7-2',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A7',
    title: 'Кубическое уравнение с дробным корнем',
    source: String.raw`Аналог · к 2021 (30.03) № 2`,
    difficulty: 3,
    kind: 'numeric',
    prompt: String.raw`Найдите сумму всех действительных корней уравнения: $2x^{3} + 3x^{2} - 8x - 12 = 0$`,
    inputHint: String.raw`Число или дробь`,
    answerDisplay: String.raw`$-\dfrac{3}{2} = -1{,}5$ (корни $-\frac32$, $2$, $-2$)`,
    numeric: { value: -1.5, tolerance: 1e-9 },
    hints: [
      String.raw`Сгруппируй: $x^2(2x+3) - 4(2x+3)$.`,
      String.raw`Получится $(2x+3)(x^2-4) = 0$.`,
      String.raw`Корни: $-\frac32$, $2$, $-2$. Найди их сумму.`,
    ],
    solution: [
      {
        action: String.raw`$2x^3+3x^2-8x-12 = x^2(2x+3) - 4(2x+3)$`,
        why: String.raw`Группировка по парам: $x^2$ из первой, $4$ из второй.`,
        trap: String.raw`Проверь знаки: $-4(2x+3) = -8x - 12$ — совпадает со второй парой.`,
      },
      {
        action: String.raw`$= (2x+3)(x^2-4) = (2x+3)(x-2)(x+2)$`,
        why: String.raw`Общий множитель $(2x+3)$ и разность квадратов.`,
      },
      {
        action: String.raw`$x = -\dfrac32$, \quad $x = 2$, \quad $x = -2$`,
        why: String.raw`Приравниваем каждый множитель к нулю.`,
      },
      {
        action: String.raw`$-\dfrac32 + 2 + (-2) = -\dfrac32 = -1{,}5$`,
        why: String.raw`Сумма корней: $2$ и $-2$ взаимно уничтожаются.`,
      },
    ],
    takeaway: String.raw`Корень может быть дробным: приравнивай к нулю линейный множитель, а не только «красивые» числа.`,
  },

  // ───────────────────────────── A8 · Модуль, ОДЗ ─────────────────────────────
  {
    id: 'an-A8-1',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A8',
    title: 'Модуль, ОДЗ и произведение',
    source: String.raw`Аналог · к 2019 № 3`,
    difficulty: 3,
    kind: 'numeric',
    prompt: String.raw`Найдите сумму корней уравнения: $\left(\dfrac{1}{|x| - 2} - 2\right)(x^{2} - 10x + 25) = 0$`,
    inputHint: String.raw`Число — сумма корней`,
    answerDisplay: String.raw`$5$ (корни $-2{,}5$, $2{,}5$, $5$)`,
    numeric: { value: 5, tolerance: 1e-9 },
    hints: [
      String.raw`Произведение равно нулю: приравнивай к нулю каждый множитель по отдельности.`,
      String.raw`Первый множитель: $\frac{1}{|x|-2} = 2 \Rightarrow |x|-2 = \frac12 \Rightarrow |x| = 2{,}5$.`,
      String.raw`Второй множитель: $(x-5)^2 = 0 \Rightarrow x=5$. Проверь ОДЗ $|x|\ne2$ и сложи корни.`,
    ],
    solution: [
      {
        action: String.raw`$\dfrac{1}{|x|-2} = 2 \;\Rightarrow\; 1 = 2(|x|-2) \;\Rightarrow\; |x| - 2 = \dfrac12$`,
        why: String.raw`Переносим 2 вправо и умножаем обе части на знаменатель $|x|-2$ (по ОДЗ он не равен нулю).`,
        trap: String.raw`Выражение $\frac{1}{|x|-2}-2$ — не дробь, равная нулю: сначала уравнение $\frac{1}{|x|-2}=2$.`,
      },
      {
        action: String.raw`$|x| = 2{,}5 \;\Rightarrow\; x = 2{,}5$ или $x = -2{,}5$`,
        why: String.raw`Модуль числа равен $2{,}5$ — два решения.`,
      },
      {
        action: String.raw`$x^2 - 10x + 25 = (x-5)^2 = 0 \;\Rightarrow\; x = 5$`,
        why: String.raw`Квадрат разности; корень один (кратности 2).`,
      },
      {
        action: String.raw`ОДЗ: $|x| \ne 2$ — все три корня подходят. Сумма: $2{,}5 + (-2{,}5) + 5 = 5$.`,
        why: String.raw`Проверяем ОДЗ и складываем все найденные корни.`,
        trap: String.raw`Корень $x=2$ или $x=-2$ не подошёл бы, если бы получился, — знаменатель обращается в нуль.`,
      },
    ],
    takeaway: String.raw`Произведение = 0: каждый множитель отдельно; модуль даёт два корня; ОДЗ проверяем обязательно.`,
  },

  // ───────────────────────────── B1 · Проценты ─────────────────────────────
  {
    id: 'an-B1-1',
    origin: 'analog',
    subject: 'math',
    block: 'word',
    skill: 'B1',
    title: 'Проценты от остатка',
    source: String.raw`Аналог · к 2021 (30.03) № 5`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`В первый день турист прошёл $25\%$ маршрута, во второй — $40\%$ остатка, в третий — $50\%$ нового остатка. Сколько процентов маршрута осталось пройти после трёх дней?`,
    inputHint: String.raw`Только число — сколько процентов`,
    answerDisplay: String.raw`$22{,}5\%$`,
    numeric: { value: 22.5, tolerance: 1e-9 },
    hints: [
      String.raw`После первого дня осталось $75\%$.`,
      String.raw`После второго: $75\%\cdot(1-0{,}4) = 45\%$.`,
      String.raw`После третьего: $45\%\cdot(1-0{,}5) = 22{,}5\%$.`,
    ],
    solution: [
      {
        action: String.raw`$100\% - 25\% = 75\%$`,
        why: String.raw`Остаток после первого дня.`,
      },
      {
        action: String.raw`$75\%\cdot(1-0{,}4) = 75\%\cdot0{,}6 = 45\%$`,
        why: String.raw`$40\%$ берутся от остатка, поэтому умножаем на $0{,}6$.`,
        trap: String.raw`Проценты берутся от остатка, а не от всего маршрута: нельзя вычесть $40$ из $75$.`,
      },
      {
        action: String.raw`$45\%\cdot(1-0{,}5) = 22{,}5\%$`,
        why: String.raw`$50\%$ от нового остатка — половина.`,
      },
    ],
    takeaway: String.raw`Последовательные проценты от остатка перемножаются: $0{,}75\cdot0{,}6\cdot0{,}5 = 0{,}225$.`,
  },
  {
    id: 'an-B1-2',
    origin: 'analog',
    subject: 'math',
    block: 'word',
    skill: 'B1',
    title: 'Цену повысили и снизили',
    source: String.raw`Аналог · к 2025 № 8`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Цену товара сначала увеличили на $20\%$, а затем новую цену снизили на $20\%$. На сколько процентов уменьшилась итоговая цена по сравнению с первоначальной?`,
    inputHint: String.raw`Только число — на сколько процентов`,
    answerDisplay: String.raw`на $4\%$`,
    numeric: { value: 4, tolerance: 1e-9 },
    hints: [
      String.raw`Возьми первоначальную цену за 1 (или за 100%).`,
      String.raw`После повышения: $1{,}2$; после снижения: $1{,}2\cdot0{,}8$.`,
      String.raw`$1{,}2\cdot0{,}8 = 0{,}96$ — это на $4\%$ меньше 1.`,
    ],
    solution: [
      {
        action: String.raw`Пусть начальная цена равна $1$. После повышения: $1\cdot1{,}2 = 1{,}2$.`,
        why: String.raw`Увеличить на $20\%$ — умножить на $1{,}2$.`,
      },
      {
        action: String.raw`$1{,}2\cdot(1-0{,}2) = 1{,}2\cdot0{,}8 = 0{,}96$`,
        why: String.raw`Снижаем на $20\%$ уже новую цену.`,
        trap: String.raw`Цена не вернётся к исходной: $20\%$ от большей цены больше, чем $20\%$ от первоначальной.`,
      },
      {
        action: String.raw`$1 - 0{,}96 = 0{,}04 = 4\%$`,
        why: String.raw`Итоговая цена составляет $96\%$ первоначальной, значит, уменьшилась на $4\%$.`,
      },
    ],
    takeaway: String.raw`Последовательные изменения цены — это умножение на коэффициенты: $1{,}2\cdot0{,}8 = 0{,}96$.`,
  },

  // ───────────────────────────── B2 · Движение ─────────────────────────────
  {
    id: 'an-B2-1',
    origin: 'analog',
    subject: 'math',
    block: 'word',
    skill: 'B2',
    title: 'Средняя скорость на равных долях пути',
    source: String.raw`Аналог · к 2021 (30.03) № 6`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Велосипедист проехал первую половину пути со скоростью $12$ км/ч, а вторую — со скоростью $18$ км/ч. Найдите среднюю скорость велосипедиста на всём пути (в км/ч).`,
    inputHint: String.raw`Число — скорость в км/ч`,
    answerDisplay: String.raw`$14{,}4$ км/ч`,
    numeric: { value: 14.4, tolerance: 1e-9 },
    hints: [
      String.raw`Пусть половина пути равна $S$ км; тогда весь путь — $2S$.`,
      String.raw`Время: $t_1 = S/12$, $t_2 = S/18$; общее время $S/12 + S/18 = 5S/36$.`,
      String.raw`Средняя скорость: $2S : \dfrac{5S}{36} = \dfrac{72}{5}$.`,
    ],
    solution: [
      {
        action: String.raw`Пусть половина пути — $S$ км. Тогда $t_1 = \dfrac{S}{12}$, $t_2 = \dfrac{S}{18}$.`,
        why: String.raw`Обозначаем половину пути, чтобы не тащить весь путь.`,
      },
      {
        action: String.raw`$t = \dfrac{S}{12} + \dfrac{S}{18} = \dfrac{3S + 2S}{36} = \dfrac{5S}{36}$ ч`,
        why: String.raw`Общий знаменатель 36.`,
      },
      {
        action: String.raw`$v_{\text{ср}} = \dfrac{2S}{5S/36} = \dfrac{72}{5} = 14{,}4$ км/ч`,
        why: String.raw`Средняя скорость — весь путь ($2S$) делить на всё время.`,
        trap: String.raw`Среднее арифметическое скоростей $(12+18)/2 = 15$ не подходит: на медленном участке велосипедист ехал дольше.`,
      },
    ],
    takeaway: String.raw`Средняя скорость = весь путь / всё время. Среднее арифметическое скоростей — только при равных временах.`,
  },
  {
    id: 'an-B2-2',
    origin: 'analog',
    subject: 'math',
    block: 'word',
    skill: 'B2',
    title: 'Опоздание и ранний приход',
    source: String.raw`Аналог · к 2020 (в2) № 5`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Турист вышел из дома на станцию. Если он будет идти со скоростью $4$ км/ч, то опоздает на поезд на $15$ минут; если пойдёт со скоростью $5$ км/ч, то придёт за $6$ минут до отправления. Каково расстояние от дома до станции (в км)?`,
    inputHint: String.raw`Расстояние в километрах`,
    answerDisplay: String.raw`$7$ км`,
    numeric: { value: 7, tolerance: 1e-9 },
    hints: [
      String.raw`Переведи времена в часы: $15$ минут $= 0{,}25$ ч, $6$ минут $= 0{,}1$ ч.`,
      String.raw`Разница времён при двух скоростях: $0{,}25 + 0{,}1 = 0{,}35$ ч.`,
      String.raw`Уравнение: $\dfrac{S}{4} - \dfrac{S}{5} = 0{,}35$.`,
    ],
    solution: [
      {
        action: String.raw`$15$ мин $= 0{,}25$ ч, \quad $6$ мин $= 0{,}1$ ч, \quad разница $= 0{,}35$ ч.`,
        why: String.raw`От «опоздал на 15 минут» до «пришёл за 6 минут» — 21 минута.`,
        trap: String.raw`Это сумма отклонений от времени отправления: $0{,}25 + 0{,}1$, а не разность.`,
      },
      {
        action: String.raw`$\dfrac{S}{4} - \dfrac{S}{5} = 0{,}35$`,
        why: String.raw`При скорости $4$ км/ч турист находится в пути дольше.`,
      },
      {
        action: String.raw`$\dfrac{S}{20} = 0{,}35 \;\Rightarrow\; S = 7$ км`,
        why: String.raw`Общий знаменатель 20; умножаем обе части на 20.`,
      },
    ],
    takeaway: String.raw`«Опоздал на…» и «пришёл за…» — отклонения в разные стороны: разница времён равна их сумме.`,
  },

  // ───────────────────────────── B3 · Работа ─────────────────────────────
  {
    id: 'an-B3-1',
    origin: 'analog',
    subject: 'math',
    block: 'word',
    skill: 'B3',
    title: 'Совместная работа',
    source: String.raw`Аналог · к 2020 (в1) № 2`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Двое рабочих, работая вместе, могут выполнить заказ за $6$ часов. Первый рабочий, работая один, выполняет заказ за $10$ часов. За сколько часов выполнит заказ второй рабочий, работая один?`,
    inputHint: String.raw`Число часов`,
    answerDisplay: String.raw`$15$ часов`,
    numeric: { value: 15, tolerance: 1e-9 },
    hints: [
      String.raw`Всю работу примем за 1.`,
      String.raw`Производительность вместе: $\frac16$; первого: $\frac1{10}$.`,
      String.raw`Производительность второго: $\frac16 - \frac1{10} = \frac1{15}$.`,
    ],
    solution: [
      {
        action: String.raw`Производительность вместе: $\dfrac16$ заказа в час, первого: $\dfrac1{10}$.`,
        why: String.raw`Работа = 1; производительность = работа / время.`,
      },
      {
        action: String.raw`$\dfrac16 - \dfrac1{10} = \dfrac{5-3}{30} = \dfrac{2}{30} = \dfrac1{15}$`,
        why: String.raw`Вычитаем производительность первого из совместной производительности.`,
      },
      {
        action: String.raw`$1 : \dfrac1{15} = 15$ часов`,
        why: String.raw`Время = работа / производительность.`,
        trap: String.raw`Нельзя вычитать время из времени: $6$ и $10$ — это время, а складывать и вычитать нужно производительности.`,
      },
    ],
    takeaway: String.raw`Задачи на работу решаем через производительность: $1/t$ заказа в час.`,
  },

  // ───────────────────────────── B5 · Средние и отношения ─────────────────────────────
  {
    id: 'an-B5-1',
    origin: 'analog',
    subject: 'math',
    block: 'word',
    skill: 'B5',
    title: 'Средний рост: отношение групп',
    source: String.raw`Аналог · к 2022 № 6`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Средний рост мальчиков в классе — $162$ см, девочек — $150$ см, а всех учеников — $154$ см. Во сколько раз девочек в классе больше, чем мальчиков?`,
    inputHint: String.raw`Во сколько раз — число`,
    answerDisplay: String.raw`в $2$ раза`,
    numeric: { value: 2, tolerance: 1e-9 },
    hints: [
      String.raw`Пусть $m$ — мальчики, $d$ — девочки.`,
      String.raw`$162m + 150d = 154(m+d)$.`,
      String.raw`$8m = 4d \;\Rightarrow\; d = 2m$.`,
    ],
    solution: [
      {
        action: String.raw`$162m + 150d = 154(m+d)$`,
        why: String.raw`Сумма ростов = средний рост × количество.`,
      },
      {
        action: String.raw`$162m - 154m = 154d - 150d \;\Rightarrow\; 8m = 4d$`,
        why: String.raw`Собрали $m$ и $d$ по разные стороны.`,
      },
      {
        action: String.raw`$d = 2m$`,
        why: String.raw`Девочек вдвое больше, чем мальчиков.`,
        trap: String.raw`Средняя величина не означает, что группы равны: «перевес» в сторону более низких ростом девочек компенсируется их количеством.`,
      },
    ],
    takeaway: String.raw`Средние по группам → уравнение с долями; из него находим отношение количеств.`,
  },
  {
    id: 'an-B5-2',
    origin: 'analog',
    subject: 'math',
    block: 'word',
    skill: 'B5',
    title: 'Среднее после удаления числа',
    source: String.raw`Аналог · к 2019 № 4`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`На доске написано несколько натуральных чисел. Их среднее арифметическое равно $12$. Если стереть одно число, равное $30$, то среднее арифметическое оставшихся станет равно $9$. Сколько чисел было на доске?`,
    inputHint: String.raw`Количество чисел`,
    answerDisplay: String.raw`$7$ чисел`,
    numeric: { value: 7, tolerance: 1e-9 },
    hints: [
      String.raw`Пусть было $n$ чисел; их сумма равна $12n$.`,
      String.raw`После стирания осталось $n-1$ чисел с суммой $12n - 30$.`,
      String.raw`Уравнение: $\dfrac{12n - 30}{n - 1} = 9$.`,
    ],
    solution: [
      {
        action: String.raw`Сумма всех чисел: $12n$.`,
        why: String.raw`Среднее умножаем на количество.`,
      },
      {
        action: String.raw`$\dfrac{12n - 30}{n - 1} = 9$`,
        why: String.raw`Сумма оставшихся, делённая на их количество, равна 9.`,
      },
      {
        action: String.raw`$12n - 30 = 9n - 9 \;\Rightarrow\; 3n = 21 \;\Rightarrow\; n = 7$`,
        why: String.raw`Решаем линейное уравнение.`,
        trap: String.raw`Проверка: $(84-30)/6 = 9$ — верно; не забудь, что после стирания чисел стало $n-1$.`,
      },
    ],
    takeaway: String.raw`Среднее = сумма / количество: выражай сумму через $n$ и составляй уравнение.`,
  },

  // ───────────────────────────── B7 · Цифры и делимость ─────────────────────────────
  {
    id: 'an-B7-1',
    origin: 'analog',
    subject: 'math',
    block: 'word',
    skill: 'B7',
    title: 'Приписали цифру справа',
    source: String.raw`Аналог · к 2020 (в2) № 8`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`К двузначному числу справа приписали цифру $6$, и оно увеличилось в $10{,}5$ раза. Найдите это число.`,
    inputHint: String.raw`Двузначное число`,
    answerDisplay: String.raw`$12$`,
    numeric: { value: 12, tolerance: 1e-9 },
    hints: [
      String.raw`Пусть число равно $N$. Приписали $6$ — получилось $10N + 6$.`,
      String.raw`Уравнение: $10N + 6 = 10{,}5N$.`,
      String.raw`$0{,}5N = 6 \;\Rightarrow\; N = 12$.`,
    ],
    solution: [
      {
        action: String.raw`$10N + 6 = 10{,}5N$`,
        why: String.raw`Приписывание цифры справа — умножение на 10 плюс эта цифра.`,
      },
      {
        action: String.raw`$0{,}5N = 6$`,
        why: String.raw`Перенесли $N$ в одну сторону.`,
      },
      {
        action: String.raw`$N = 12$`,
        why: String.raw`Проверка: $126 : 12 = 10{,}5$.`,
        trap: String.raw`Приписывание цифры слева — другая задача: там число увеличивается на $d\cdot10^k$, а не умножается на 10.`,
      },
    ],
    takeaway: String.raw`Приписали цифру $d$ справа к числу $N$ — получили $10N + d$; это и есть уравнение.`,
  },

  // ───────────────────────────── C1 · Углы и равнобедренный треугольник ─────────────────────────────
  {
    id: 'an-C1-1',
    origin: 'analog',
    subject: 'math',
    block: 'geometry',
    skill: 'C1',
    title: 'Равнобедренный и точка на стороне',
    source: String.raw`Аналог · к 2025 № 7`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`В треугольнике $ABC$ на стороне $BC$ отметили точку $K$ так, что $AB = AK$. Найдите угол $BAC$, если $\angle KAC = 25^{\circ}$, а $\angle AKB = 50^{\circ}$.`,
    inputHint: String.raw`Градусная мера угла BAC — только число`,
    answerDisplay: String.raw`$105^{\circ}$`,
    numeric: { value: 105, tolerance: 1e-9 },
    hints: [
      String.raw`Треугольник $ABK$ равнобедренный: $AB = AK$. Какие углы в нём равны?`,
      String.raw`$\angle ABK = \angle AKB = 50^{\circ}$; найдите $\angle BAK$ из суммы углов.`,
      String.raw`$\angle BAC = \angle BAK + \angle KAC$.`,
    ],
    solution: [
      {
        action: String.raw`$\angle ABK = \angle AKB = 50^{\circ}$`,
        why: String.raw`Углы при основании $BK$ равнобедренного треугольника $ABK$.`,
      },
      {
        action: String.raw`$\angle BAK = 180^{\circ} - 50^{\circ} - 50^{\circ} = 80^{\circ}$`,
        why: String.raw`Сумма углов треугольника равна $180^{\circ}$.`,
      },
      {
        action: String.raw`$\angle BAC = 80^{\circ} + 25^{\circ} = 105^{\circ}$`,
        why: String.raw`Луч $AK$ делит угол $BAC$ на две части.`,
        trap: String.raw`$\angle AKB$ — угол при вершине $K$; он равен углу $B$ именно потому, что $AB=AK$, а не по совпадению.`,
      },
    ],
    takeaway: String.raw`Равнобедренный треугольник + разбиение угла: подписывай известные углы и двигайся по цепочке.`,
  },
  {
    id: 'an-C1-2',
    origin: 'analog',
    subject: 'math',
    block: 'geometry',
    skill: 'C1',
    title: 'Цепочка равнобедренных треугольников',
    source: String.raw`Аналог · к 2017 № 5`,
    difficulty: 3,
    kind: 'numeric',
    prompt: String.raw`В треугольнике $ABC$ известно, что $AB = BC$. На стороне $BC$ отметили точку $D$ так, что $AD = AC$. Найдите угол $ABC$, если $\angle BAD = 30^{\circ}$.`,
    inputHint: String.raw`Градусная мера угла ABC — только число`,
    answerDisplay: String.raw`$40^{\circ}$`,
    numeric: { value: 40, tolerance: 1e-9 },
    hints: [
      String.raw`Пусть $\angle BAC = \angle BCA = \alpha$ — углы при основании $AC$ равнобедренного треугольника $ABC$.`,
      String.raw`$AD = AC$: треугольник $ADC$ равнобедренный с основанием $DC$, значит $\angle ADC = \angle ACD = \alpha$.`,
      String.raw`В треугольнике $ADC$: $\angle DAC = 180^{\circ} - 2\alpha$. Тогда $\angle BAD = \alpha - (180^{\circ} - 2\alpha) = 30^{\circ}$.`,
    ],
    solution: [
      {
        action: String.raw`Пусть $\angle BAC = \angle BCA = \alpha$ (так как $AB = BC$).`,
        why: String.raw`Углы при основании $AC$ равнобедренного треугольника $ABC$.`,
      },
      {
        action: String.raw`$AD = AC \;\Rightarrow\; \angle ADC = \angle ACD = \alpha$`,
        why: String.raw`Треугольник $ADC$ равнобедренный, основание $DC$; точка $D$ лежит на $BC$, поэтому $\angle ACD = \angle BCA = \alpha$.`,
        trap: String.raw`Равные стороны $AD$ и $AC$ сходятся в точке $A$, поэтому равны углы при $D$ и $C$, а не при $A$.`,
      },
      {
        action: String.raw`$\angle DAC = 180^{\circ} - 2\alpha$; \quad $\angle BAD = \alpha - (180^{\circ} - 2\alpha) = 3\alpha - 180^{\circ} = 30^{\circ}$`,
        why: String.raw`Угол $BAC$ состоит из $\angle BAD$ и $\angle DAC$.`,
      },
      {
        action: String.raw`$\alpha = 70^{\circ} \;\Rightarrow\; \angle ABC = 180^{\circ} - 2\alpha = 40^{\circ}$`,
        why: String.raw`Нашли $\alpha$ из уравнения и угол при вершине равнобедренного треугольника.`,
      },
    ],
    takeaway: String.raw`Обозначь буквой равные углы при основании — и выражай через неё все остальные углы.`,
  },

  // ───────────────────────────── C2 · Равенство треугольников ─────────────────────────────
  {
    id: 'an-C2-1',
    origin: 'analog',
    subject: 'math',
    block: 'geometry',
    skill: 'C2',
    title: 'Признак равенства в доказательстве',
    source: String.raw`Аналог · к 2023 № 3`,
    difficulty: 2,
    kind: 'choice',
    prompt: String.raw`В треугольнике $ABC$ провели биссектрису $AD$ угла $A$. На стороне $AC$ отметили точку $E$ так, что $AE = AB$. Какое утверждение верно?`,
    options: [
      String.raw`Треугольники $ABD$ и $AED$ равны по двум сторонам и углу между ними`,
      String.raw`Треугольники $ABD$ и $AED$ равны по трём сторонам`,
      String.raw`Треугольники $ABD$ и $AED$ равны по стороне и двум прилежащим углам`,
      String.raw`Треугольники $ABD$ и $AED$ не обязательно равны`,
    ],
    correctIndex: 0,
    answerDisplay: 'Равны по двум сторонам и углу между ними (следствие: $BD = ED$)',
    hints: [
      String.raw`Выпиши, что уже дано: $AB = AE$, $AD$ — общая сторона.`,
      String.raw`Биссектриса делит угол $A$ пополам: $\angle BAD = \angle EAD$.`,
      String.raw`Это две стороны и угол между ними.`,
    ],
    solution: [
      {
        action: String.raw`$AB = AE$ (по условию), \quad $AD$ — общая сторона.`,
        why: String.raw`Два элемента для признака равенства.`,
      },
      {
        action: String.raw`$\angle BAD = \angle EAD$`,
        why: String.raw`$AD$ — биссектриса угла $A$, а точка $E$ лежит на стороне $AC$, то есть на луче $AC$.`,
      },
      {
        action: String.raw`$\triangle ABD = \triangle AED$ по двум сторонам и углу между ними`,
        why: String.raw`Угол при вершине $A$ лежит между сторонами $AB$ и $AD$ (и $AE$ и $AD$).`,
      },
      {
        action: String.raw`Следствие: $BD = ED$`,
        why: String.raw`В равных треугольниках против равных углов лежат равные стороны.`,
        trap: String.raw`Признак «по стороне и двум прилежащим углам» здесь не подходит: равные углы есть только при вершине $A$.`,
      },
    ],
    takeaway: String.raw`Прежде чем называть признак, выпиши пары равных элементов и посмотри, где лежит угол.`,
  },
  {
    id: 'an-C2-2',
    origin: 'analog',
    subject: 'math',
    block: 'geometry',
    skill: 'C2',
    title: 'Угол в равнобедренном треугольнике',
    source: String.raw`Аналог · к 2023 № 3`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`В треугольнике $ABC$ на стороне $AC$ отметили точку $D$ так, что $BD = CD$. Найдите угол $DBC$, если $\angle ABD = 20^{\circ}$, а $\angle BAD = 80^{\circ}$.`,
    inputHint: String.raw`Градусная мера угла DBC — только число`,
    answerDisplay: String.raw`$40^{\circ}$`,
    numeric: { value: 40, tolerance: 1e-9 },
    hints: [
      String.raw`В треугольнике $ABD$ найдите $\angle ADB$ из суммы углов.`,
      String.raw`$\angle BDC$ и $\angle ADB$ — смежные; чему равен $\angle BDC$?`,
      String.raw`Треугольник $BDC$ равнобедренный: $BD = CD$, значит углы при основании $BC$ равны.`,
    ],
    solution: [
      {
        action: String.raw`$\angle ADB = 180^{\circ} - 20^{\circ} - 80^{\circ} = 80^{\circ}$`,
        why: String.raw`Сумма углов треугольника $ABD$.`,
      },
      {
        action: String.raw`$\angle BDC = 180^{\circ} - 80^{\circ} = 100^{\circ}$`,
        why: String.raw`Точки $A$, $D$, $C$ лежат на одной прямой, углы смежные.`,
      },
      {
        action: String.raw`$\angle DBC = \angle DCB = \dfrac{180^{\circ} - 100^{\circ}}{2} = 40^{\circ}$`,
        why: String.raw`Треугольник $BDC$ равнобедренный с основанием $BC$.`,
        trap: String.raw`Равные стороны $BD$ и $CD$ сходятся в $D$, поэтому равны углы при $B$ и $C$, а не при $D$.`,
      },
    ],
    takeaway: String.raw`Равнобедренность указывает, какие именно углы равны: смотри, где сходятся равные стороны.`,
  },

  // ───────────────────────────── C5 · Периметр и площадь ─────────────────────────────
  {
    id: 'an-C5-1',
    origin: 'analog',
    subject: 'math',
    block: 'geometry',
    skill: 'C5',
    title: 'Квадрат и периметр',
    source: String.raw`Аналог · к 2020 (в2) № 6`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`К прямоугольнику приклеили квадрат так, что одна его сторона целиком совпала со стороной прямоугольника. Периметр получившейся фигуры увеличился на $6$ см. Найдите сторону квадрата (в см).`,
    inputHint: String.raw`Число — сторона квадрата в см`,
    answerDisplay: String.raw`$3$ см`,
    numeric: { value: 3, tolerance: 1e-9 },
    hints: [
      String.raw`Нарисуй: часть стороны прямоугольника «спряталась» под квадратом.`,
      String.raw`Прямоугольник потерял участок длины $a$, а квадрат добавил три свои стороны.`,
      String.raw`Увеличение периметра равно $3a - a = 2a$, где $a$ — сторона квадрата.`,
    ],
    solution: [
      {
        action: String.raw`Пусть сторона квадрата равна $a$.`,
        why: String.raw`Обозначаем неизвестное.`,
      },
      {
        action: String.raw`Прямоугольник «теряет» участок длины $a$, квадрат добавляет три стороны по $a$.`,
        why: String.raw`Общая сторона не входит в периметр новой фигуры.`,
        trap: String.raw`Нельзя считать, что периметр вырос на $4a$: одна сторона квадрата внутренняя.`,
      },
      {
        action: String.raw`$3a - a = 2a = 6 \;\Rightarrow\; a = 3$ см`,
        why: String.raw`Разница периметров равна $2a$.`,
      },
    ],
    takeaway: String.raw`При приклеивании фигур общая граница не входит в периметр — считай, сколько сторон добавилось и сколько исчезло.`,
  },

  // ───────────────────────────── C7 · Теория ─────────────────────────────
  {
    id: 'an-C7-1',
    origin: 'analog',
    subject: 'math',
    block: 'geometry',
    skill: 'C7',
    title: 'Теория 7 класса: верное утверждение',
    source: String.raw`Аналог · к 2025 № 4`,
    difficulty: 1,
    kind: 'choice',
    prompt: 'Выберите верное утверждение.',
    options: [
      String.raw`Если при пересечении двух прямых секущей накрест лежащие углы равны, то прямые параллельны`,
      String.raw`Сумма углов треугольника равна $360^{\circ}$`,
      String.raw`В равнобедренном треугольнике все углы равны`,
      String.raw`Вертикальные углы в сумме дают $180^{\circ}$`,
    ],
    correctIndex: 0,
    answerDisplay: 'Если при пересечении двух прямых секущей накрест лежащие углы равны, то прямые параллельны',
    hints: [
      'Проверь каждое утверждение на известных теоремах 7 класса.',
      String.raw`Сумма углов треугольника — $180^{\circ}$, а вертикальные углы равны (не обязательно в сумме $180^{\circ}$).`,
      'Равные углы в равнобедренном треугольнике — только углы при основании.',
    ],
    solution: [
      {
        action: 'Первое утверждение — признак параллельности прямых: верно.',
        why: 'Если накрест лежащие углы равны, прямые параллельны.',
      },
      {
        action: String.raw`Второе неверно: сумма углов треугольника $180^{\circ}$.`,
        why: 'Теорема о сумме углов треугольника.',
      },
      {
        action: 'Третье неверно: в равнобедренном треугольнике равны только углы при основании, третий может быть другим.',
        why: 'Свойство равнобедренного треугольника.',
        trap: 'В равностороннем треугольнике все углы действительно равны, но не в любом равнобедренном.',
      },
      {
        action: String.raw`Четвёртое неверно: вертикальные углы равны, а в сумме $180^{\circ}$ дают смежные.`,
        why: 'Свойства вертикальных и смежных углов.',
      },
    ],
    takeaway: 'Учи теорию парами «утверждение — контрпример»: одна неверная деталь делает утверждение ложным.',
  },

  // ───────────────────────────── D1 · Делимость и чётность ─────────────────────────────
  {
    id: 'an-D1-1',
    origin: 'analog',
    subject: 'math',
    block: 'logic',
    skill: 'D1',
    title: 'Остаток по сумме цифр',
    source: String.raw`Аналог · к 2022 № 9`,
    difficulty: 2,
    kind: 'choice',
    prompt: String.raw`Сумма цифр некоторого натурального числа равна $2023$. Какой остаток это число даёт при делении на $3$?`,
    options: ['0', '1', '2', 'Определить нельзя'],
    correctIndex: 1,
    answerDisplay: '1',
    hints: [
      'Число и его сумма цифр дают одинаковые остатки при делении на 3 и на 9.',
      String.raw`$2023 = 2 + 0 + 2 + 3 = 7$.`,
      String.raw`$7$ при делении на $3$ даёт остаток $1$.`,
    ],
    solution: [
      {
        action: 'Число сравнимо с суммой своих цифр по модулю 3.',
        why: String.raw`Каждая степень десятки $10^k$ при делении на 3 даёт остаток 1.`,
      },
      {
        action: String.raw`Сумма цифр числа $2023$: $2 + 0 + 2 + 3 = 7$.`,
        why: 'Считаем сумму цифр.',
      },
      {
        action: String.raw`$7 = 2\cdot3 + 1$, значит и всё число даёт остаток $1$.`,
        why: 'Остаток числа равен остатку суммы цифр.',
        trap: String.raw`Остаток — это $1$, а не $7$: остаток всегда меньше делителя.`,
      },
    ],
    takeaway: 'Сумма цифр — быстрый способ узнать остаток от деления на 3 и на 9.',
  },
  {
    id: 'an-D1-2',
    origin: 'analog',
    subject: 'math',
    block: 'logic',
    skill: 'D1',
    title: 'Сколько нулей на конце произведения',
    source: String.raw`Аналог · к 2022 № 9`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Сколькими нулями оканчивается произведение всех натуральных чисел от $1$ до $25$?`,
    inputHint: 'Количество нулей',
    answerDisplay: String.raw`$6$ нулей`,
    numeric: { value: 6, tolerance: 1e-9 },
    hints: [
      String.raw`Ноль на конце даёт пара множителей $2$ и $5$.`,
      'Двоек в произведении заведомо больше, поэтому считаем только пятёрки.',
      String.raw`Пятёрки дают числа $5, 10, 15, 20$, а в $25$ их сразу две.`,
    ],
    solution: [
      {
        action: String.raw`Каждый ноль — это пара $2\cdot5$.`,
        why: String.raw`$10 = 2\cdot5$.`,
      },
      {
        action: String.raw`Считаем множители $5$: $5, 10, 15, 20$ — по одному; $25 = 5\cdot5$ — два.`,
        why: String.raw`Двоек среди чисел от 1 до 25 гораздо больше, поэтому ограничиваемся пятёрками.`,
        trap: String.raw`В числе $25$ две пятёрки — это даёт лишний ноль, который часто теряют.`,
      },
      {
        action: String.raw`Итого $1+1+1+1+2 = 6$ нулей.`,
        why: String.raw`Столько пар $2\cdot5$ можно составить.`,
      },
    ],
    takeaway: 'Нули на конце произведения считаем по степеням пятёрки в разложении на простые множители.',
  },

  // ───────────────────────────── D2 · Оценка и перебор ─────────────────────────────
  {
    id: 'an-D2-1',
    origin: 'analog',
    subject: 'math',
    block: 'logic',
    skill: 'D2',
    title: 'Наибольшее непредставимое число',
    source: String.raw`Аналог · к 2021 (16.04) № 7`,
    difficulty: 3,
    kind: 'numeric',
    prompt: String.raw`В столовой продают пирожки в упаковках по $4$, $7$ или $9$ штук. Для какого наибольшего $n$ нельзя купить ровно $n$ пирожков?`,
    inputHint: 'Наибольшее n — только число',
    answerDisplay: String.raw`$10$`,
    numeric: { value: 10, tolerance: 1e-9 },
    hints: [
      String.raw`Ищи «окно» из $4$ подряд идущих представимых чисел: прибавляя упаковку по $4$, получим все следующие.`,
      String.raw`Проверь: $17 = 9+4+4$, $18 = 9+9$, $19 = 7+4+4+4$, $20 = 4\cdot5$.`,
      'Значит, все числа больше 16 представимы. Проверь числа до 16 и найди наибольшее непредставимое.',
    ],
    solution: [
      {
        action: String.raw`$17 = 9+4+4$, \quad $18 = 9+9$, \quad $19 = 7+4+4+4$, \quad $20 = 4\cdot5$ — четыре подряд.`,
        why: String.raw`Окно из четырёх подряд представимых чисел.`,
      },
      {
        action: 'Прибавляя к каждому упаковку по 4, получаем все числа больше 16.',
        why: 'Сдвигаем «окно» на 4.',
      },
      {
        action: String.raw`Среди чисел до 16 не представимы только $1, 2, 3, 5, 6, 10$: $11=7+4$, $12=4\cdot3$, $13=9+4$, $14=7+7$, $15=7+4+4$, $16=4\cdot4$.`,
        why: 'Перебор с проверкой.',
        trap: String.raw`Проверять нужно все числа до окна: именно $10$ оказывается последним «плохим».`,
      },
      {
        action: String.raw`$10$ не представить: без $9$ остаётся $4a+7b=10$ (нет решений), с одной $9$ — $4a+7b=1$ (нет).`,
        why: 'Доказали, что 10 действительно нельзя купить.',
      },
    ],
    takeaway: '«Наибольшее непредставимое»: найди окно из k подряд представимых чисел (k — наименьшая упаковка) и проверь меньшие.',
  },
  {
    id: 'an-D2-2',
    origin: 'analog',
    subject: 'math',
    block: 'logic',
    skill: 'D2',
    title: 'Пары с одинаковой суммой',
    source: String.raw`Аналог · к 2023 № 6`,
    difficulty: 3,
    kind: 'numeric',
    prompt: String.raw`На доске написаны числа от $1$ до $30$. Петя стёр несколько чисел так, что сумма никаких двух оставшихся чисел не равна $31$. Какое наибольшее количество чисел могло остаться?`,
    inputHint: 'Наибольшее количество чисел',
    answerDisplay: String.raw`$15$`,
    numeric: { value: 15, tolerance: 1e-9 },
    hints: [
      String.raw`Разбей числа на пары, дающие в сумме 31: $(1,30)$, $(2,29)$, …, $(15,16)$.`,
      'Из каждой пары можно оставить не больше одного числа — всего пар 15.',
      String.raw`Покажи, что 15 достижимо: оставь числа $1, 2, \dots, 15$ — сумма любых двух меньше 31.`,
    ],
    solution: [
      {
        action: String.raw`Пары с суммой 31: $(1,30), (2,29), \dots, (15,16)$ — всего 15 пар.`,
        why: 'Каждое число от 1 до 30 входит ровно в одну пару.',
      },
      {
        action: 'Из каждой пары можно оставить не более одного числа, значит останется не больше 15.',
        why: 'Иначе сумма двух чисел из одной пары равна 31.',
        trap: 'Сначала оценка «сверху», потом пример — это стандартная схема доказательства наибольшего.',
      },
      {
        action: String.raw`Пример на 15: оставим $1, 2, \dots, 15$. Сумма любых двух не больше $14+15 = 29 < 31$.`,
        why: 'Оценка достигнута — ответ 15.',
        trap: String.raw`Проверь, что условие выполнено именно для всех пар, а не только для соседних.`,
      },
    ],
    takeaway: 'Задачи «нельзя, чтобы сумма двух…» решаются разбиением на пары и оценкой «не больше, чем пар».',
  },

  // ───────────────────────────── D4 · Включения-исключения ─────────────────────────────
  {
    id: 'an-D4-1',
    origin: 'analog',
    subject: 'math',
    block: 'logic',
    skill: 'D4',
    title: 'Три кружка: включения-исключения',
    source: String.raw`Аналог · к 2017 № 7`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`В классе $30$ учеников. Каждый занимается хотя бы в одном из трёх кружков: математическом, физическом или химическом. Математический посещают $18$ человек, физический — $15$, химический — $12$. Математический и физический — $7$, физический и химический — $5$, математический и химический — $6$. Сколько учеников посещают все три кружка?`,
    inputHint: 'Количество учеников',
    answerDisplay: String.raw`$3$`,
    numeric: { value: 3, tolerance: 1e-9 },
    hints: [
      String.raw`Формула включений-исключений: $|M\cup F\cup H| = |M|+|F|+|H| - |M\cap F| - |F\cap H| - |M\cap H| + |M\cap F\cap H|$.`,
      String.raw`Подставь числа: $30 = 18+15+12 - 7-5-6 + x$.`,
      String.raw`$30 = 27 + x$.`,
    ],
    solution: [
      {
        action: String.raw`Сумма по одному кружку: $18+15+12 = 45$.`,
        why: 'Считаем с запасом: посещающие два и три кружка учтены несколько раз.',
      },
      {
        action: String.raw`Вычитаем пары: $45 - 7 - 5 - 6 = 27$.`,
        why: 'Убираем двойной счёт.',
      },
      {
        action: String.raw`$30 = 27 + x \;\Rightarrow\; x = 3$`,
        why: 'Тех, кто ходит во все три кружка, вычли три раза, а нужно один — прибавляем их обратно.',
        trap: 'Нельзя просто вычесть все пересечения: «тройные» ученики при этом исчезают из подсчёта.',
      },
    ],
    takeaway: 'Три множества: сумма одинарных − сумма попарных + тройное пересечение = объединение.',
  },

  // ───────────────────────────── F1 · Молекулярные явления ─────────────────────────────
  {
    id: 'an-F1-1',
    origin: 'analog',
    subject: 'physics',
    block: 'physics',
    skill: 'F1',
    title: 'Диффузия: запах в комнате',
    source: String.raw`Аналог · к демо-2017 (физика) № 1`,
    difficulty: 1,
    kind: 'choice',
    prompt: 'Почему запах духов чувствуется в другом конце комнаты через несколько секунд после того, как открыли флакон?',
    options: [
      'Молекулы духов движутся хаотически и постепенно проникают между молекулами воздуха',
      'Духи испаряются и падают вниз под действием силы тяжести',
      'Молекулы воздуха притягивают молекулы духов и переносят их',
      'Запах — это невидимые частицы, которые летят со скоростью света',
    ],
    correctIndex: 0,
    answerDisplay: 'Молекулы духов движутся хаотически и постепенно проникают между молекулами воздуха',
    hints: [
      'Вспомни явление диффузии.',
      'Молекулы всех веществ непрерывно и хаотически движутся.',
      'Диффузия — взаимное проникновение молекул одного вещества между молекулами другого.',
    ],
    solution: [
      {
        action: 'Молекулы духов испаряются и движутся хаотически.',
        why: 'Газообразные молекулы движутся с большими скоростями.',
      },
      {
        action: 'Из-за диффузии они проникают между молекулами воздуха и распространяются по комнате.',
        why: 'Диффузия — взаимное проникновение молекул соприкасающихся веществ.',
      },
      {
        action: 'Поэтому запах ощущается быстро, хотя столкновения с молекулами воздуха замедляют отдельные молекулы.',
        why: 'Распространение запаха — результат множества столкновений.',
        trap: '«Тяжелее воздуха — значит, падает вниз» — не объяснение: запах распространяется во все стороны благодаря хаотическому движению.',
      },
    ],
    takeaway: 'Любое объяснение запаха, окрашивания воды или растворения начинай со слов «диффузия» и «хаотическое движение молекул».',
  },
  {
    id: 'an-F1-2',
    origin: 'analog',
    subject: 'physics',
    block: 'physics',
    skill: 'F1',
    title: 'Температура и скорость диффузии',
    source: String.raw`Аналог · к демо-2017 (физика) № 1`,
    difficulty: 1,
    kind: 'choice',
    prompt: 'Кусочек сахара растворили в горячем чае быстрее, чем в холодной воде. Чем это объясняется?',
    options: [
      'При нагревании молекулы движутся быстрее, поэтому диффузия происходит быстрее',
      'При нагревании молекулы сахара увеличиваются в размерах',
      'В горячей воде между молекулами больше пустот',
      'Сахар в горячей воде перестаёт притягиваться к молекулам воды',
    ],
    correctIndex: 0,
    answerDisplay: 'При нагревании молекулы движутся быстрее, поэтому диффузия происходит быстрее',
    hints: [
      'Растворение сахара — это диффузия.',
      'Скорость движения молекул зависит от температуры.',
      'Чем выше температура, тем быстрее хаотическое движение молекул.',
    ],
    solution: [
      {
        action: 'Растворение — диффузия: молекулы сахара проникают между молекулами воды.',
        why: 'Сахар растворяется благодаря диффузии.',
      },
      {
        action: 'При нагревании скорость хаотического движения молекул растёт, и диффузия ускоряется.',
        why: 'Температура — мера средней кинетической энергии молекул.',
      },
      {
        action: 'Поэтому в горячем чае сахар растворяется быстрее.',
        why: 'Опыт подтверждает зависимость скорости диффузии от температуры.',
        trap: 'Молекулы не увеличиваются и не исчезают — меняется только скорость их движения.',
      },
    ],
    takeaway: 'Температура ↑ → скорость движения молекул ↑ → диффузия быстрее.',
  },

  // ───────────────────────────── F2 · Скорость и средняя скорость ─────────────────────────────
  {
    id: 'an-F2-1',
    origin: 'analog',
    subject: 'physics',
    block: 'physics',
    skill: 'F2',
    title: 'Половины времени',
    source: String.raw`Аналог · к демо-2017 (физика) № 3`,
    difficulty: 1,
    kind: 'numeric',
    prompt: String.raw`Первую половину времени автомобиль ехал со скоростью $60$ км/ч, а вторую — со скоростью $90$ км/ч. Найдите среднюю скорость автомобиля на всём пути (в км/ч).`,
    inputHint: 'Число — скорость в км/ч',
    answerDisplay: String.raw`$75$ км/ч`,
    numeric: { value: 75, tolerance: 1e-9 },
    hints: [
      'Времена участков равны — значит, средняя скорость равна среднему арифметическому скоростей.',
      String.raw`$(60 + 90) : 2$.`,
      String.raw`Проверь: путь за $2t$ часов равен $60t + 90t = 150t$, средняя скорость $150t : 2t = 75$.`,
    ],
    solution: [
      {
        action: String.raw`Пусть на каждый участок затрачено по $t$ часов.`,
        why: 'Половина времени — равные интервалы времени.',
      },
      {
        action: String.raw`Весь путь: $60t + 90t = 150t$ км, всё время: $2t$ ч.`,
        why: 'Путь = скорость × время.',
      },
      {
        action: String.raw`$v_{\text{ср}} = \dfrac{150t}{2t} = 75$ км/ч.`,
        why: 'При равных временах средняя скорость — среднее арифметическое.',
        trap: String.raw`Если бы равными были доли пути (а не времени), ответ был бы другим — $72$ км/ч.`,
      },
    ],
    takeaway: 'Равные времена — можно усреднять скорости; равные пути — нет.',
  },
  {
    id: 'an-F2-2',
    origin: 'analog',
    subject: 'physics',
    block: 'physics',
    skill: 'F2',
    title: 'Средняя скорость по времени',
    source: String.raw`Аналог · к демо-2017 (физика) № 3`,
    difficulty: 1,
    kind: 'numeric',
    prompt: String.raw`Турист шёл $2$ часа со скоростью $4$ км/ч, а затем $3$ часа со скоростью $6$ км/ч. Найдите среднюю скорость туриста за всё время движения (в км/ч).`,
    inputHint: 'Число — скорость в км/ч',
    answerDisplay: String.raw`$5{,}2$ км/ч`,
    numeric: { value: 5.2, tolerance: 1e-9 },
    hints: [
      String.raw`Найди путь на каждом участке: $4\cdot2$ и $6\cdot3$.`,
      String.raw`Общий путь раздели на общее время $2+3$.`,
      String.raw`$(8 + 18) : 5 = ?$`,
    ],
    solution: [
      {
        action: String.raw`Путь: $4\cdot2 = 8$ км и $6\cdot3 = 18$ км.`,
        why: 'Путь = скорость × время.',
      },
      {
        action: String.raw`Общий путь $26$ км, общее время $5$ ч.`,
        why: 'Складываем пути и времена участков.',
      },
      {
        action: String.raw`$v_{\text{ср}} = 26 : 5 = 5{,}2$ км/ч.`,
        why: 'Средняя скорость = весь путь / всё время.',
        trap: String.raw`Среднее арифметическое скоростей $(4+6)/2 = 5$ — неверно, ведь времена участков разные.`,
      },
    ],
    takeaway: 'Средняя скорость — всегда весь путь, делённый на всё время.',
  },

  // ───────────────────────────── F3 · Давление ─────────────────────────────
  {
    id: 'an-F3-1',
    origin: 'analog',
    subject: 'physics',
    block: 'physics',
    skill: 'F3',
    title: 'U-образная трубка: вода и ртуть',
    source: String.raw`Аналог · к демо-2017 (физика) № 4`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`В U-образную трубку налита ртуть. В одно колено долили слой воды высотой $13{,}6$ см. На сколько сантиметров поднимется уровень ртути в другом колене? Плотность ртути $13600$ кг/м$^3$, воды — $1000$ кг/м$^3$.`,
    inputHint: 'Число — подъём уровня в см',
    answerDisplay: String.raw`$0{,}5$ см`,
    numeric: { value: 0.5, tolerance: 0.01 },
    hints: [
      String.raw`Давление столба воды: $p = \rho_{\text{в}} g h$.`,
      String.raw`Разность уровней ртути $\Delta H$ уравновешивает это давление: $\rho_{\text{рт}} g \Delta H = \rho_{\text{в}} g h$.`,
      String.raw`Уровень в каждом колене сдвигается на половину разности уровней: $x = \Delta H / 2$.`,
    ],
    solution: [
      {
        action: String.raw`$\rho_{\text{рт}}\cdot 2x = \rho_{\text{в}}\cdot 13{,}6$ (после сокращения $g$).`,
        why: String.raw`Давление воды равно давлению столба ртути высотой $2x$, где $x$ — подъём в каждом колене.`,
        trap: String.raw`Разность уровней — $2x$, а спрашивают про подъём $x$.`,
      },
      {
        action: String.raw`$2x = 13{,}6\cdot\dfrac{1000}{13600} = 13{,}6\cdot\dfrac{1}{13{,}6} = 1$ см.`,
        why: String.raw`Отношение плотностей воды и ртути равно $1/13{,}6$.`,
      },
      {
        action: String.raw`$x = 0{,}5$ см.`,
        why: 'Делим разность уровней пополам: ртуть опускается слева и поднимается справа одинаково.',
      },
    ],
    takeaway: String.raw`U-образная трубка: $\rho_1 h_1 = \rho_2 \Delta H$, а подъём в каждом колене — половина разности уровней.`,
  },
  {
    id: 'an-F3-2',
    origin: 'analog',
    subject: 'physics',
    block: 'physics',
    skill: 'F3',
    title: 'Давление столба воды',
    source: String.raw`Аналог · к демо-2017 (физика) № 4`,
    difficulty: 1,
    kind: 'numeric',
    prompt: String.raw`На какой глубине давление воды (без учёта атмосферного) равно $20$ кПа? Плотность воды $1000$ кг/м$^3$, $g = 10$ Н/кг. Ответ дайте в метрах.`,
    inputHint: 'Число — глубина в метрах',
    answerDisplay: String.raw`$2$ м`,
    numeric: { value: 2, tolerance: 1e-9 },
    hints: [
      String.raw`Формула давления жидкости: $p = \rho g h$.`,
      String.raw`Переведи кПа в Па: $20$ кПа $= 20000$ Па.`,
      String.raw`$h = \dfrac{p}{\rho g}$.`,
    ],
    solution: [
      {
        action: String.raw`$p = 20000$ Па.`,
        why: String.raw`$1$ кПа $= 1000$ Па.`,
      },
      {
        action: String.raw`$h = \dfrac{p}{\rho g} = \dfrac{20000}{1000\cdot10}$`,
        why: String.raw`Выразили высоту из формулы $p = \rho g h$.`,
      },
      {
        action: String.raw`$h = 2$ м.`,
        why: String.raw`Считаем: $20000/10000 = 2$.`,
        trap: 'Не забудь перевести кПа в Па, иначе получится 20 000 м.',
      },
    ],
    takeaway: String.raw`$p = \rho g h$ — главная формула гидростатики; следи за единицами измерения.`,
  },

  // ───────────────────────────── F4 · Архимед и плотность ─────────────────────────────
  {
    id: 'an-F4-1',
    origin: 'analog',
    subject: 'physics',
    block: 'physics',
    skill: 'F4',
    title: 'Сила Архимеда',
    source: String.raw`Аналог · к демо-2017 (физика) № 5`,
    difficulty: 1,
    kind: 'numeric',
    prompt: String.raw`Тело объёмом $0{,}5$ м$^3$ полностью погружено в воду. Чему равна выталкивающая сила? Плотность воды $1000$ кг/м$^3$, $g = 10$ Н/кг. Ответ в ньютонах.`,
    inputHint: 'Число — сила в ньютонах',
    answerDisplay: String.raw`$5000$ Н`,
    numeric: { value: 5000, tolerance: 1e-6 },
    hints: [
      String.raw`Закон Архимеда: $F_A = \rho_{\text{ж}} g V_{\text{погр}}$.`,
      String.raw`Тело погружено полностью, значит $V_{\text{погр}} = 0{,}5$ м$^3$.`,
      String.raw`$F_A = 1000\cdot10\cdot0{,}5$.`,
    ],
    solution: [
      {
        action: String.raw`$F_A = \rho_{\text{ж}} g V_{\text{погр}}$`,
        why: 'Сила Архимеда равна весу вытесненной жидкости.',
      },
      {
        action: String.raw`$F_A = 1000\cdot10\cdot0{,}5 = 5000$ Н.`,
        why: 'Подставили плотность воды, $g$ и объём.',
        trap: String.raw`Объём должен быть в м$^3$, а плотность — в кг/м$^3$.`,
      },
    ],
    takeaway: String.raw`$F_A = \rho_{\text{ж}} g V_{\text{погр}}$: в формулу идёт только погружённая часть объёма.`,
  },
  {
    id: 'an-F4-2',
    origin: 'analog',
    subject: 'physics',
    block: 'physics',
    skill: 'F4',
    title: 'Плотность смеси: вода и спирт',
    source: String.raw`Аналог · к демо-2017 (физика) № 5`,
    difficulty: 3,
    kind: 'numeric',
    prompt: String.raw`В сосуде находится $200$ г воды. Сколько граммов спирта надо добавить, чтобы плотность смеси стала равна $900$ кг/м$^3$? Плотность воды $1000$ кг/м$^3$, спирта — $800$ кг/м$^3$.`,
    inputHint: 'Число — масса спирта в граммах',
    answerDisplay: String.raw`$160$ г`,
    numeric: { value: 160, tolerance: 0.5 },
    hints: [
      String.raw`Переведи плотности: вода — $1$ г/см$^3$, спирт — $0{,}8$ г/см$^3$, смесь — $0{,}9$ г/см$^3$.`,
      String.raw`Пусть добавили $m$ г спирта. Его объём — $m/0{,}8 = 1{,}25m$ см$^3$.`,
      String.raw`Плотность смеси: $\dfrac{200+m}{200+1{,}25m} = 0{,}9$.`,
    ],
    solution: [
      {
        action: String.raw`Объём воды: $200$ см$^3$; объём спирта: $m/0{,}8 = 1{,}25m$ см$^3$.`,
        why: String.raw`Плотность воды $1$ г/см$^3$, спирта $0{,}8$ г/см$^3$.`,
      },
      {
        action: String.raw`$\dfrac{200 + m}{200 + 1{,}25m} = 0{,}9$`,
        why: 'Плотность смеси = общая масса / общий объём.',
        trap: 'В знаменатель добавляем объём спирта, а не его массу.',
      },
      {
        action: String.raw`$200 + m = 180 + 1{,}125m \;\Rightarrow\; -0{,}125m = -20 \;\Rightarrow\; m = 160$ г.`,
        why: 'Решили линейное уравнение.',
      },
      {
        action: String.raw`Проверка: масса $360$ г, объём $400$ см$^3$, плотность $0{,}9$ г/см$^3$.`,
        why: 'Проверяем ответ по определению плотности.',
      },
    ],
    takeaway: 'Смесь: плотность = сумма масс / сумма объёмов; плотности удобно переводить в г/см³.',
  },
  {
    id: 'an-F4-3',
    origin: 'analog',
    subject: 'physics',
    block: 'physics',
    skill: 'F4',
    title: 'Льдина: часть над водой',
    source: String.raw`Аналог · к демо-2017 (физика) № 5`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Льдина плавает в воде, причём над водой находится $\dfrac{1}{10}$ её объёма. Какова плотность льда, если плотность воды $1000$ кг/м$^3$? Ответ в кг/м$^3$.`,
    inputHint: String.raw`Число — плотность в кг/м$^3$`,
    answerDisplay: String.raw`$900$ кг/м$^3$`,
    numeric: { value: 900, tolerance: 1e-9 },
    hints: [
      String.raw`Над водой $\frac{1}{10}$ объёма, значит под водой $\frac{9}{10}$.`,
      String.raw`Условие плавания: $F_A = mg$, то есть $\rho_{\text{в}} g V_{\text{погр}} = \rho_{\text{л}} g V$.`,
      String.raw`$\rho_{\text{л}} = 0{,}9\cdot1000$.`,
    ],
    solution: [
      {
        action: String.raw`Под водой находится $\dfrac{9}{10}$ объёма льдины: $V_{\text{погр}} = 0{,}9V$.`,
        why: String.raw`Над водой $\frac{1}{10}$, остальное погружено.`,
      },
      {
        action: String.raw`$\rho_{\text{в}} g\cdot0{,}9V = \rho_{\text{л}} g V$`,
        why: 'Сила Архимеда равна силе тяжести: льдина плавает.',
      },
      {
        action: String.raw`$\rho_{\text{л}} = 0{,}9\cdot1000 = 900$ кг/м$^3$.`,
        why: String.raw`Сократили $gV$ и подставили плотность воды.`,
        trap: String.raw`Не бери $\frac{1}{10}$ вместо $\frac{9}{10}$: архимедова сила зависит от погружённой части.`,
      },
    ],
    takeaway: 'У плавающего тела плотность равна доле погружённого объёма, умноженной на плотность жидкости.',
  },

  // ───────────────────────────── Дополнительные аналоги (v0.8) ─────────────────────────────
  {
    id: 'an-A2-3',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A2',
    title: 'Степени: вынесение и сокращение',
    source: String.raw`Аналог · к 2023 № 1`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Вычислите: $\dfrac{\left(5^{8} + 3\cdot 5^{6}\right)^{2}}{25^{5}\cdot 5^{2}}$`,
    inputHint: 'Число',
    answerDisplay: '$784$',
    numeric: { value: 784, tolerance: 1e-9 },
    hints: [
      String.raw`Вынеси $5^6$ за скобки в числителе.`,
      String.raw`$5^8 + 3\cdot5^6 = 5^6(25+3) = 28\cdot5^6$; квадрат: $784\cdot5^{12}$.`,
      String.raw`Знаменатель: $25^5\cdot5^2 = (5^2)^5\cdot5^2 = 5^{10}\cdot5^2 = 5^{12}$.`,
    ],
    solution: [
      {
        action: String.raw`$5^8 + 3\cdot5^6 = 5^6(5^2 + 3) = 5^6\cdot28$`,
        why: 'Вынесли общий множитель $5^6$.',
        trap: String.raw`Не складывай $5^8$ и $3\cdot5^6$ как подобные слагаемые без вынесения множителя.`,
      },
      {
        action: String.raw`$(28\cdot5^6)^2 = 784\cdot5^{12}$`,
        why: 'Квадрат произведения.',
      },
      {
        action: String.raw`$25^5\cdot5^2 = 5^{10}\cdot5^2 = 5^{12}$`,
        why: 'Представили 25 как $5^2$.',
      },
      {
        action: String.raw`$\dfrac{784\cdot5^{12}}{5^{12}} = 784$`,
        why: 'Сократили на $5^{12}$.',
      },
    ],
    takeaway: 'Сумма степеней с общим множителем: вынеси меньшую степень, затем квадрат произведения и сокращение.',
  },
  {
    id: 'an-A4-3',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A4',
    title: 'Квадрат разности и разность квадратов',
    source: String.raw`Аналог · к 2023 № 4`,
    difficulty: 2,
    kind: 'choice',
    prompt: String.raw`Разложите на множители: $x^{2} - 6x + 9 - y^{2}$`,
    options: [
      String.raw`$(x - 3 - y)(x - 3 + y)$`,
      String.raw`$(x - 3 - y)(x + 3 + y)$`,
      String.raw`$(x - 3 - y)^{2}$`,
      String.raw`$(x - y - 3)(x + y + 3)$`,
    ],
    correctIndex: 0,
    answerDisplay: String.raw`$(x - 3 - y)(x - 3 + y)$`,
    hints: [
      String.raw`Первые три слагаемых — полный квадрат: $x^2-6x+9 = (x-3)^2$.`,
      String.raw`Получилось $(x-3)^2 - y^2$ — это разность квадратов.`,
      String.raw`$a^2-b^2 = (a-b)(a+b)$, где $a = x-3$, $b = y$.`,
    ],
    solution: [
      {
        action: String.raw`$x^2 - 6x + 9 = (x - 3)^2$`,
        why: 'Квадрат разности: $a^2-2ab+b^2=(a-b)^2$.',
      },
      {
        action: String.raw`$(x-3)^2 - y^2 = \bigl((x-3)-y\bigr)\bigl((x-3)+y\bigr)$`,
        why: 'Разность квадратов.',
      },
      {
        action: String.raw`$(x - 3 - y)(x - 3 + y)$`,
        why: 'Раскрыли внутренние скобки.',
        trap: String.raw`Нельзя писать $(x-3-y)^2$: это квадрат разности, а у нас разность двух квадратов.`,
      },
    ],
    takeaway: 'Три слагаемых — собери квадрат; четвёртое слагаемое со знаком минус — разность квадратов.',
  },
  {
    id: 'an-A6-3',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A6',
    title: 'Уравнение с двумя дробями',
    source: String.raw`Аналог · к 2025 № 3`,
    difficulty: 1,
    kind: 'numeric',
    prompt: String.raw`Решите уравнение: $\dfrac{x + 4}{3} - \dfrac{2x - 1}{5} = 2$`,
    inputHint: 'Значение x — число или дробь',
    answerDisplay: String.raw`$x = -7$`,
    numeric: { value: -7, tolerance: 1e-9 },
    hints: [
      'Общий знаменатель 15: умножь обе части на 15.',
      String.raw`$5(x+4) - 3(2x-1) = 30$.`,
      String.raw`$5x + 20 - 6x + 3 = 30 \;\Rightarrow\; -x + 23 = 30$.`,
    ],
    solution: [
      {
        action: String.raw`$5(x+4) - 3(2x-1) = 30$`,
        why: 'Умножили каждое слагаемое на 15; правая часть: $2\cdot15=30$.',
        trap: String.raw`Минус перед второй дробью относится ко всей скобке: $-3(2x-1)$.`,
      },
      {
        action: String.raw`$5x + 20 - 6x + 3 = 30$`,
        why: 'Раскрыли скобки.',
        trap: String.raw`$-3\cdot(-1) = +3$, а не $-3$.`,
      },
      {
        action: String.raw`$-x + 23 = 30 \;\Rightarrow\; -x = 7 \;\Rightarrow\; x = -7$`,
        why: 'Привели подобные и перенесли 23 вправо.',
      },
    ],
    takeaway: 'Дроби в линейном уравнении: общий знаменатель, аккуратные скобки после минуса, проверка корня.',
  },
  {
    id: 'an-A7-3',
    origin: 'analog',
    subject: 'math',
    block: 'algebra',
    skill: 'A7',
    title: 'Кубическое уравнение: группировка',
    source: String.raw`Аналог · к 2022 № 1`,
    difficulty: 3,
    kind: 'numeric',
    prompt: String.raw`Найдите сумму всех действительных корней уравнения: $x^{3} - 3x^{2} - 4x + 12 = 0$`,
    inputHint: 'Число — сумма корней',
    answerDisplay: String.raw`$3$ (корни $3$, $2$, $-2$)`,
    numeric: { value: 3, tolerance: 1e-9 },
    hints: [
      String.raw`Сгруппируй: $x^2(x-3) - 4(x-3)$.`,
      String.raw`Получится $(x-3)(x^2-4) = 0$.`,
      String.raw`Корни: $3$, $2$, $-2$. Найди их сумму.`,
    ],
    solution: [
      {
        action: String.raw`$x^3 - 3x^2 - 4x + 12 = x^2(x-3) - 4(x-3)$`,
        why: 'Группировка: из первой пары выносим $x^2$, из второй — 4.',
        trap: String.raw`$-4x+12 = -4(x-3)$: минус перед 4 меняет знаки обоих слагаемых.`,
      },
      {
        action: String.raw`$= (x-3)(x^2-4) = (x-3)(x-2)(x+2)$`,
        why: 'Общий множитель и разность квадратов.',
      },
      {
        action: String.raw`$x = 3$, $x = 2$, $x = -2$`,
        why: 'Приравняли каждый множитель к нулю.',
      },
      {
        action: String.raw`$3 + 2 + (-2) = 3$`,
        why: 'Сумма всех действительных корней.',
      },
    ],
    takeaway: 'Группировка в кубическом уравнении: ищи общую скобку, затем раскладывай разность квадратов.',
  },
  {
    id: 'an-B1-3',
    origin: 'analog',
    subject: 'math',
    block: 'word',
    skill: 'B1',
    title: 'Цену повысили и понизили',
    source: String.raw`Аналог · к 2025 № 8`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Цену товара сначала увеличили на $15\%$, а затем новую цену снизили на $20\%$. На сколько процентов уменьшилась итоговая цена по сравнению с первоначальной?`,
    inputHint: 'Число — на сколько процентов',
    answerDisplay: String.raw`на $8\%$`,
    numeric: { value: 8, tolerance: 1e-9 },
    hints: [
      'Пусть начальная цена равна 1.',
      String.raw`После повышения: $1{,}15$; после снижения: $1{,}15\cdot0{,}8$.`,
      String.raw`$1{,}15\cdot0{,}8 = 0{,}92$ — это на $8\%$ меньше 1.`,
    ],
    solution: [
      {
        action: String.raw`Начальная цена — $1$. После повышения на $15\%$: $1\cdot1{,}15 = 1{,}15$.`,
        why: 'Увеличить на $15\%$ — умножить на $1{,}15$.',
      },
      {
        action: String.raw`После снижения на $20\%$: $1{,}15\cdot0{,}8 = 0{,}92$.`,
        why: 'Снижение на $20\%$ — умножение на $0{,}8$ уже новой цены.',
        trap: String.raw`Нельзя считать, что цена уменьшилась на $5\%$: проценты берутся от разных величин.`,
      },
      {
        action: String.raw`$1 - 0{,}92 = 0{,}08 = 8\%$`,
        why: 'Итоговая цена составляет $92\%$ первоначальной.',
      },
    ],
    takeaway: 'Последовательные изменения цены перемножаются коэффициентами: $1{,}15\cdot0{,}8 = 0{,}92$.',
  },
  {
    id: 'an-B2-3',
    origin: 'analog',
    subject: 'math',
    block: 'word',
    skill: 'B2',
    title: 'Раньше и позже: разница времён',
    source: String.raw`Аналог · к 2025 № 9`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Велосипедист выехал из дома на станцию. Если он поедет со скоростью $15$ км/ч, то приедет на $10$ минут раньше отправления электрички; если со скоростью $12$ км/ч, то опоздает на $5$ минут. Каково расстояние от дома до станции (в км)?`,
    inputHint: 'Число — расстояние в километрах',
    answerDisplay: String.raw`$15$ км`,
    numeric: { value: 15, tolerance: 1e-9 },
    hints: [
      String.raw`Разница времён: $10 + 5 = 15$ минут $= 0{,}25$ часа.`,
      String.raw`При скорости 12 км/ч он едет дольше: $\frac{S}{12} - \frac{S}{15} = 0{,}25$.`,
      String.raw`$\frac{S}{60} = 0{,}25$.`,
    ],
    solution: [
      {
        action: String.raw`$10$ мин $+ 5$ мин $= 15$ мин $= 0{,}25$ ч.`,
        why: 'От «раньше на 10 минут» до «позже на 5 минут» — разница 15 минут.',
        trap: 'Это разница времён, поэтому минуты складываем, но переводим в часы.',
      },
      {
        action: String.raw`$\dfrac{S}{12} - \dfrac{S}{15} = 0{,}25$`,
        why: 'При скорости 12 км/ч велосипедист едет дольше.',
      },
      {
        action: String.raw`$\dfrac{5S - 4S}{60} = 0{,}25 \;\Rightarrow\; \dfrac{S}{60} = 0{,}25 \;\Rightarrow\; S = 15$ км.`,
        why: 'Привели к общему знаменателю 60 и умножили на 60.',
      },
    ],
    takeaway: '«Раньше на…» и «позже на…» — отклонения в разные стороны; разница времён равна их сумме.',
  },
  {
    id: 'an-C1-3',
    origin: 'analog',
    subject: 'math',
    block: 'geometry',
    skill: 'C1',
    title: 'Медиана равнобедренного треугольника',
    source: String.raw`Аналог · к 2025 № 7`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`В равнобедренном треугольнике $ABC$ с основанием $AC$ провели медиану $BD$. Найдите угол $ABD$, если $\angle ABC = 56^{\circ}$.`,
    inputHint: 'Число — градусная мера угла',
    answerDisplay: String.raw`$28^{\circ}$`,
    numeric: { value: 28, tolerance: 1e-9 },
    hints: [
      String.raw`Медиана, проведённая к основанию равнобедренного треугольника, является также биссектрисой и высотой.`,
      String.raw`Значит, $BD$ делит угол $ABC$ пополам.`,
      String.raw`$\angle ABD = 56^{\circ} : 2$.`,
    ],
    solution: [
      {
        action: String.raw`Треугольник $ABC$ равнобедренный: $AB = BC$, основание $AC$.`,
        why: 'По условию.',
      },
      {
        action: String.raw`$BD$ — медиана к основанию, значит, по свойству равнобедренного треугольника $BD$ — биссектриса и высота.`,
        why: 'Медиана, проведённая к основанию равнобедренного треугольника, совпадает с биссектрисой и высотой.',
        trap: 'Свойство работает именно для медианы к основанию, а не к боковой стороне.',
      },
      {
        action: String.raw`$\angle ABD = \dfrac{\angle ABC}{2} = \dfrac{56^{\circ}}{2} = 28^{\circ}$.`,
        why: 'Биссектриса делит угол пополам.',
      },
    ],
    takeaway: 'В равнобедренном треугольнике медиана к основанию = биссектриса = высота.',
  },
  {
    id: 'an-C2-3',
    origin: 'analog',
    subject: 'math',
    block: 'geometry',
    skill: 'C2',
    title: 'Медиана, перпендикулярная стороне',
    source: String.raw`Аналог · к 2023 № 3`,
    difficulty: 2,
    kind: 'choice',
    prompt: String.raw`В треугольнике $ABC$ провели медиану $AM$, и оказалось, что $AM \perp BC$. Какое утверждение верно?`,
    options: [
      String.raw`Треугольник $ABC$ равнобедренный: $AB = AC$`,
      String.raw`Треугольник $ABC$ равнобедренный: $AB = BC$`,
      String.raw`Угол $B$ прямой`,
      String.raw`$AC = BC$`,
    ],
    correctIndex: 0,
    answerDisplay: 'Треугольник $ABC$ равнобедренный: $AB = AC$',
    hints: [
      String.raw`$M$ — середина $BC$, значит $BM = CM$.`,
      String.raw`Треугольники $ABM$ и $ACM$ прямоугольные: $AM$ — общий катет, $BM = CM$.`,
      String.raw`Они равны по двум катетам, значит $AB = AC$.`,
    ],
    solution: [
      {
        action: String.raw`$BM = CM$ (медиана) и $\angle AMB = \angle AMC = 90^{\circ}$ (перпендикуляр).`,
        why: 'Что даёт условие.',
      },
      {
        action: String.raw`$\triangle ABM = \triangle ACM$ по двум катетам: $AM$ общий, $BM = CM$.`,
        why: 'Первый признак равенства прямоугольных треугольников (по двум катетам).',
      },
      {
        action: String.raw`$AB = AC$`,
        why: 'В равных треугольниках против равных углов лежат равные стороны (гипотенузы равны).',
        trap: 'Равенство $AB = BC$ или $AC = BC$ из этих данных не следует: равны именно $AB$ и $AC$.',
      },
    ],
    takeaway: 'Медиана, которая одновременно является высотой, — признак равнобедренного треугольника.',
  },
  {
    id: 'an-D2-3',
    origin: 'analog',
    subject: 'math',
    block: 'logic',
    skill: 'D2',
    title: 'Принцип Дирихле: шары пяти цветов',
    source: String.raw`Аналог · к 2023 № 6`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`В коробке лежат шары пяти цветов. Какое наименьшее число шаров надо вынуть не глядя, чтобы среди них наверняка нашлось $6$ шаров одного цвета?`,
    inputHint: 'Число — наименьшее количество шаров',
    answerDisplay: '$26$ шаров',
    numeric: { value: 26, tolerance: 1e-9 },
    hints: [
      'Худший случай — пока удаётся, берём не больше 5 шаров каждого цвета.',
      String.raw`Пять цветов по $5$ шаров — это $25$ шаров, и шестёрки ещё нет.`,
      String.raw`Следующий, $26$-й шар, обязательно станет шестым шаром какого-то цвета.`,
    ],
    solution: [
      {
        action: String.raw`Если вынуть $25$ шаров, они могут распределиться так: по $5$ шаров каждого из $5$ цветов. Шестёрки ещё нет.`,
        why: 'Значит, $25$ шаров недостаточно — нужен пример.',
      },
      {
        action: String.raw`Среди любых $26$ шаров найдутся $6$ шаров одного цвета.`,
        why: String.raw`Если бы каждого цвета было не больше $5$, всего шаров было бы не больше $5\cdot5 = 25$ — противоречие. Это принцип Дирихле.`,
      },
      {
        action: '$26$ шаров.',
        why: 'Минимальное число, при котором условие выполняется наверняка.',
      },
    ],
    takeaway: 'Принцип Дирихле: «худший случай» — по (k−1) объектов в каждой из m групп; ответ m·(k−1)+1.',
  },
  {
    id: 'an-F2-3',
    origin: 'analog',
    subject: 'physics',
    block: 'physics',
    skill: 'F2',
    title: 'Средняя скорость на равных долях пути',
    source: String.raw`Аналог · к демо-2017 (физика) № 3`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Первую половину пути автомобиль ехал со скоростью $60$ км/ч, а вторую — со скоростью $120$ км/ч. Найдите среднюю скорость автомобиля на всём пути (в км/ч).`,
    inputHint: 'Число — скорость в км/ч',
    answerDisplay: String.raw`$80$ км/ч`,
    numeric: { value: 80, tolerance: 1e-9 },
    hints: [
      String.raw`Пусть половина пути равна $S$ км; весь путь — $2S$.`,
      String.raw`Время: $t_1 = S/60$, $t_2 = S/120$; всего $t = S/60 + S/120 = 3S/120 = S/40$.`,
      String.raw`$v_{\text{ср}} = 2S : \frac{S}{40}$.`,
    ],
    solution: [
      {
        action: String.raw`Пусть половина пути — $S$ км. Тогда $t_1 = \dfrac{S}{60}$, $t_2 = \dfrac{S}{120}$.`,
        why: '$t = s/v$ для каждого участка.',
      },
      {
        action: String.raw`$t = \dfrac{S}{60} + \dfrac{S}{120} = \dfrac{2S+S}{120} = \dfrac{3S}{120} = \dfrac{S}{40}$ ч.`,
        why: 'Общий знаменатель 120.',
      },
      {
        action: String.raw`$v_{\text{ср}} = \dfrac{2S}{S/40} = 80$ км/ч.`,
        why: 'Средняя скорость — весь путь ($2S$) делить на всё время.',
        trap: String.raw`Среднее арифметическое скоростей $(60+120)/2 = 90$ км/ч не подходит: на медленном участке автомобиль ехал дольше.`,
      },
    ],
    takeaway: 'Равные доли пути — средняя скорость не равна среднему арифметическому; всегда весь путь / всё время.',
  },
  {
    id: 'an-F3-3',
    origin: 'analog',
    subject: 'physics',
    block: 'physics',
    skill: 'F3',
    title: 'Давление воды на дно сосуда',
    source: String.raw`Аналог · к демо-2017 (физика) № 4`,
    difficulty: 1,
    kind: 'numeric',
    prompt: String.raw`В цилиндрический сосуд налили воду до высоты $20$ см. Какое давление оказывает вода на дно сосуда? Плотность воды $1000$ кг/м$^3$, $g = 10$ Н/кг. Ответ дайте в килопаскалях.`,
    inputHint: 'Число — давление в кПа',
    answerDisplay: String.raw`$2$ кПа`,
    numeric: { value: 2, tolerance: 1e-9 },
    hints: [
      String.raw`Переведи высоту в метры: $20$ см $= 0{,}2$ м.`,
      String.raw`$p = \rho g h = 1000\cdot10\cdot0{,}2$.`,
      String.raw`$2000$ Па $= 2$ кПа.`,
    ],
    solution: [
      {
        action: String.raw`$h = 20$ см $= 0{,}2$ м.`,
        why: 'В формуле $p=\rho gh$ высота должна быть в метрах.',
        trap: 'Если подставить 20 вместо 0,2, получится 200 000 Па — ошибка в 100 раз.',
      },
      {
        action: String.raw`$p = \rho g h = 1000\cdot10\cdot0{,}2 = 2000$ Па.`,
        why: 'Давление столба жидкости.',
      },
      {
        action: String.raw`$2000$ Па $= 2$ кПа.`,
        why: String.raw`$1$ кПа $= 1000$ Па.`,
      },
    ],
    takeaway: 'p = ρgh: следи за единицами (метры, килограммы, паскали).',
  },
  {
    id: 'an-F4-4',
    origin: 'analog',
    subject: 'physics',
    block: 'physics',
    skill: 'F4',
    title: 'Плавание бруска: доля погружения',
    source: String.raw`Аналог · к демо-2017 (физика) № 5`,
    difficulty: 2,
    kind: 'numeric',
    prompt: String.raw`Деревянный брусок плотностью $600$ кг/м$^3$ плавает в воде. Плотность воды $1000$ кг/м$^3$. Какая доля объёма бруска погружена в воду? Ответ дайте в процентах.`,
    inputHint: 'Число — доля в процентах',
    answerDisplay: String.raw`$60\%$`,
    numeric: { value: 60, tolerance: 1e-9 },
    hints: [
      'Условие плавания: сила Архимеда равна силе тяжести.',
      String.raw`$\rho_{\text{в}} g V_{\text{погр}} = \rho_{\text{б}} g V$.`,
      String.raw`$\frac{V_{\text{погр}}}{V} = \frac{\rho_{\text{б}}}{\rho_{\text{в}}} = \frac{600}{1000}$.`,
    ],
    solution: [
      {
        action: String.raw`$F_A = mg \;\Rightarrow\; \rho_{\text{в}} g V_{\text{погр}} = \rho_{\text{б}} g V$.`,
        why: 'Брусок плавает — сила Архимеда уравновешивает силу тяжести.',
      },
      {
        action: String.raw`$\dfrac{V_{\text{погр}}}{V} = \dfrac{\rho_{\text{б}}}{\rho_{\text{в}}} = \dfrac{600}{1000} = 0{,}6$.`,
        why: 'Сократили $gV$ и подставили плотности.',
      },
      {
        action: String.raw`$0{,}6 = 60\%$.`,
        why: 'Перевели долю в проценты.',
        trap: 'Доля погружённой части равна отношению плотностей, а не разности или произведению.',
      },
    ],
    takeaway: 'Плавание: доля погружённого объёма = ρ_тела / ρ_жидкости.',
  },
  {
    id: 'an-F1-3',
    origin: 'analog',
    subject: 'physics',
    block: 'physics',
    skill: 'F1',
    title: 'Слипание гладких стёкол',
    source: 'Аналог · к демо-2017 (физика) № 1',
    difficulty: 1,
    kind: 'choice',
    prompt:
      'Почему два гладких стекла, сложенных вместе и смоченных водой, трудно разъединить?',
    options: [
      'Молекулы стёкол и воды сближаются настолько, что между ними начинают действовать силы притяжения',
      'Между стёклами возникает вакуум, который не даёт их разъединить',
      'Стёкла намагничиваются друг к другу',
      'Вода между стёклами замерзает и склеивает их',
    ],
    correctIndex: 0,
    answerDisplay:
      'Молекулы сближаются на расстояние, где действуют силы притяжения между молекулами',
    hints: [
      'Вспомни опыт: две гладкие стеклянные пластинки, смоченные водой, слипаются.',
      'Силы притяжения между молекулами заметны только на очень малых расстояниях (порядка размера молекул).',
      'Вода заполняет зазоры и позволяет молекулам стёкол подойти друг к другу достаточно близко.',
    ],
    solution: [
      {
        action: 'Между молекулами действуют силы притяжения и отталкивания; притяжение заметно только на очень малых расстояниях — когда молекулы почти соприкасаются.',
        why: 'Это основное положение молекулярно-кинетической теории.',
      },
      {
        action: 'Вода смачивает стёкла и заполняет неровности, позволяя поверхностям сблизиться на расстояние действия молекулярных сил.',
        why: 'Гладкие поверхности с тонким слоем воды притягиваются друг к другу.',
        trap: 'Вакуум здесь ни при чём: без воды гладкие сухие стёкла не слипаются так сильно.',
      },
      {
        action: 'Поэтому стёкла трудно разъединить: нужно преодолеть силы притяжения между молекулами.',
        why: 'То же явление объясняет слипание листов бумаги и пайку металлов.',
      },
    ],
    takeaway:
      'Слипание, пайка и сварка объясняются притяжением молекул при сближении на очень малые расстояния.',
  },
];

/** Порядок навыков в тренажёре (от фундамента к олимпиадному слою) */
export const ANALOG_SKILL_ORDER: string[] = [
  'A1',
  'A2',
  'A4',
  'A5',
  'A6',
  'A7',
  'A8',
  'B1',
  'B2',
  'B3',
  'B5',
  'B7',
  'C1',
  'C2',
  'C5',
  'C7',
  'D1',
  'D2',
  'D4',
  'F1',
  'F2',
  'F3',
  'F4',
];

export interface PracticeFilter {
  block: BlockId | 'all';
  skill: string | null;
}

/** Отфильтрованный и упорядоченный список аналогов */
export function filterAnalogs(filter: PracticeFilter): Task[] {
  const list = ANALOG_TASKS.filter((t) => {
    if (filter.skill) return t.skill === filter.skill;
    return filter.block === 'all' || t.block === filter.block;
  });
  return list.slice().sort((a, b) => {
    const sa = ANALOG_SKILL_ORDER.indexOf(a.skill);
    const sb = ANALOG_SKILL_ORDER.indexOf(b.skill);
    if (sa !== sb) return sa - sb;
    if (a.difficulty !== b.difficulty) return a.difficulty - b.difficulty;
    return a.id.localeCompare(b.id);
  });
}

export function countAnalogsBySkill(skillId: string): number {
  return ANALOG_TASKS.filter((t) => t.skill === skillId).length;
}

export function countAnalogsByBlock(block: BlockId | 'all'): number {
  if (block === 'all') return ANALOG_TASKS.length;
  return ANALOG_TASKS.filter((t) => t.block === block).length;
}

export function getAnalog(id: string): Task | undefined {
  return ANALOG_TASKS.find((t) => t.id === id);
}
