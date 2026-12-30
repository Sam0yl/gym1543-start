import type { Task } from '../data/types';

/**
 * Генератор свежих аналогов под слабое место: параметризованные шаблоны
 * по навыкам. Ответ считается тут же, поэтому задача всегда проверяется
 * автоматически; условия новые, а метод — тот же, что на экзамене.
 */

export const GENERATED_SKILLS = [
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
  'F5',
  'F6',
] as const;

export type GeneratedSkill = (typeof GENERATED_SKILLS)[number];
export type GenLevel = 1 | 2 | 3;

export const GENERATED_SKILL_LABELS: Record<string, string> = {
  A1: 'Арифметика и вычисления',
  A2: 'Степени и их свойства',
  A4: 'Разложение на множители',
  A5: 'Упрощение выражений',
  A6: 'Линейные уравнения',
  A7: 'Уравнения степени ≥ 2',
  A8: 'Модуль, дроби, ОДЗ',
  B1: 'Проценты, доли, смеси',
  B2: 'Задачи на движение',
  B3: 'Работа и производительность',
  B5: 'Средние и отношения',
  B7: 'Цифры и делимость в задачах',
  C1: 'Углы и равнобедренный треугольник',
  C2: 'Равенство треугольников, доказательства',
  C5: 'Площади, периметры, разрезания',
  C7: 'Теория: верные утверждения',
  D1: 'Делимость, чётность, инварианты',
  D2: 'Оценка, перебор, «наибольшее»',
  D4: 'Комбинаторика и включения-исключения',
  F1: 'Молекулярные явления',
  F2: 'Скорость и средняя скорость',
  F3: 'Давление, сообщающиеся сосуды',
  F4: 'Архимед, плотность, плавание',
  F5: 'Работа, мощность, энергия',
  F6: 'Тепловые явления',
};

type Rng = () => number;
let counter = 0;

function pick<T>(arr: readonly T[], rng: Rng): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : String(v).replace('.', ',');
}

type GenData = Omit<
  Task,
  'id' | 'origin' | 'subject' | 'block' | 'skill' | 'source' | 'difficulty' | 'kind'
> & { kind?: Task['kind'] };

function makeTask(skill: GeneratedSkill, data: GenData, level: GenLevel = 2): Task {
  counter += 1;
  const solution =
    data.solution.length >= 2
      ? data.solution
      : [
          ...data.solution,
          {
            action: `Ответ: ${data.answerDisplay}`,
            why: data.takeaway,
          },
        ];
  return {
    id: `gen-${skill}-${Date.now()}-${counter}`,
    origin: 'analog',
    subject: skill.startsWith('F') ? 'physics' : 'math',
    block: skill.startsWith('F') ? 'physics' : blockFor(skill),
    skill,
    source: `Генератор · ${GENERATED_SKILL_LABELS[skill]} · уровень ${level}`,
    difficulty: level,
    kind: 'numeric',
    ...data,
    solution,
  };
}

function blockFor(skill: GeneratedSkill): Task['block'] {
  if (skill.startsWith('A')) return 'algebra';
  if (skill.startsWith('B')) return 'word';
  return 'physics';
}

export function generateTask(skill: string, rng: Rng = Math.random, level: GenLevel = 2): Task | null {
  const mk = (s: GeneratedSkill, data: GenData) => makeTask(s, data, level);
  switch (skill) {
    case 'A1': {
      const a = level === 1 ? pick([12, 14, 15, 16], rng) : level === 3 ? pick([123, 234, 321, 432], rng) : pick([12, 14, 15, 16, 18, 21, 24, 25], rng);
      const b = pick([3, 4, 6, 7, 8, 9], rng);
      const c = 100 - b;
      const value = a * (b + c);
      return mk('A1', {
        title: 'Устный счёт с вынесением множителя',
        prompt: String.raw`Вычислите: $${a}\cdot ${b} + ${a}\cdot ${c}$`,
        inputHint: 'Число',
        answerDisplay: String.raw`$${value}$`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          `Вынеси общий множитель ${a} за скобки.`,
          String.raw`$${a}\cdot(${b} + ${c}) = ${a}\cdot 100$.`,
          `Умножь ${a} на 100.`,
        ],
        solution: [
          {
            action: String.raw`$${a}\cdot ${b} + ${a}\cdot ${c} = ${a}\cdot(${b} + ${c})$`,
            why: 'Распределительный закон: общий множитель выносим за скобки.',
          },
          {
            action: String.raw`$${b} + ${c} = 100$`,
            why: 'В скобках получилось круглое число.',
          },
          {
            action: String.raw`$${a}\cdot 100 = ${value}$`,
            why: 'Умножение на 100 приписывает два нуля.',
            trap: 'Не считай каждое произведение отдельно — вынесение множителя быстрее и надёжнее.',
          },
        ],
        takeaway: 'Одинаковый множитель в сумме произведений выноси за скобки.',
      });
    }
    case 'A2': {
      const base = pick([2, 3, 5], rng);
      const n = 4 + Math.floor(rng() * 5);
      const k = 2 + Math.floor(rng() * 3);
      const m = 1 + Math.floor(rng() * 3);
      // (base^n * base^m) / base^k = base^(n+m-k)
      const power = n + m - k;
      const value = Math.pow(base, power);
      return mk('A2', {
        title: 'Свойства степеней',
        prompt: String.raw`Вычислите: $\dfrac{${base}^{${n}}\cdot ${base}^{${m}}}{${base}^{${k}}}$`,
        inputHint: 'Число',
        answerDisplay: String.raw`$${value}$`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          'При умножении степеней с одинаковым основанием показатели складываются.',
          String.raw`В числителе: $${base}^{${n}+${m}} = ${base}^{${n + m}}$.`,
          String.raw`При делении показатели вычитаются: $${base}^{${n + m} - ${k}}$.`,
        ],
        solution: [
          {
            action: String.raw`$${base}^{${n}}\cdot ${base}^{${m}} = ${base}^{${n + m}}$`,
            why: 'При умножении степеней с одинаковым основанием показатели складываются.',
          },
          {
            action: String.raw`$\dfrac{${base}^{${n + m}}}{${base}^{${k}}} = ${base}^{${n + m} - ${k}} = ${base}^{${power}}$`,
            why: 'При делении степеней с одинаковым основанием показатели вычитаются.',
            trap: 'Не перемножай показатели — они складываются и вычитаются только при умножении и делении.',
          },
          {
            action: String.raw`$${base}^{${power}} = ${value}$`,
            why: 'Вычислили степень.',
          },
        ],
        takeaway: 'Степени с одинаковым основанием: при умножении показатели складываем, при делении — вычитаем.',
      });
    }
    case 'A6': {
      const x0 = pick([-7, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7], rng);
      let a = pick([2, 3, 4, 5, 6], rng);
      let c = pick([1, 2, 3], rng);
      if (a === c) a += 1;
      const b = pick([-9, -7, -5, -4, -3, 3, 4, 5, 7, 9], rng);
      const d = (a - c) * x0 + b;
      const lhs = `${a === 1 ? '' : a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)}`;
      const rhs = `${c === 1 ? '' : c}x ${d >= 0 ? '+ ' + d : '− ' + Math.abs(d)}`;
      return mk('A6', {
        title: 'Линейное уравнение',
        prompt: String.raw`Решите уравнение: $${lhs} = ${rhs}$`,
        inputHint: 'Число — корень уравнения',
        answerDisplay: String.raw`$x = ${fmt(x0)}$`,
        numeric: { value: x0, tolerance: 1e-9 },
        hints: [
          'Собери слагаемые с x в левой части, а числа — в правой.',
          String.raw`$${a}x ${c < 0 ? '+ ' + -c : '− ' + c}x = ${d} ${b < 0 ? '+ ' + Math.abs(b) : '− ' + b}$`,
          String.raw`Раздели обе части на коэффициент при x.`,
        ],
        solution: [
          {
            action: String.raw`Переносим слагаемые с $x$ влево, числа вправо, меняя знаки: $${a - c}x = ${d - b}$.`,
            why: 'При переносе через знак равенства знак слагаемого меняется на противоположный.',
          },
          {
            action: String.raw`$x = \dfrac{${d - b}}{${a - c}} = ${fmt(x0)}$`,
            why: 'Разделили обе части уравнения на коэффициент при x.',
            trap: 'Проверь корень подстановкой: подставь найденное x в исходное уравнение.',
          },
          {
            action: String.raw`Проверка: при $x = ${fmt(x0)}$ левая и правая части равны.`,
            why: 'Подстановка подтверждает корень.',
          },
        ],
        takeaway: 'Линейное уравнение: слагаемые с x — влево, числа — вправо, затем делим на коэффициент.',
      });
    }
    case 'A7': {
      const r1 = pick([-5, -4, -3, -2, 2, 3, 4, 5], rng);
      let r2 = pick([-6, -4, -3, -2, 2, 3, 4, 6], rng);
      if (r2 === r1) r2 = r1 + 1;
      const sum = r1 + r2;
      const prod = r1 * r2;
      const bStr = sum >= 0 ? `- ${sum}x` : `+ ${-sum}x`;
      const cStr = prod >= 0 ? `+ ${prod}` : `- ${-prod}`;
      return mk('A7', {
        title: 'Квадратное уравнение: сумма корней',
        prompt: String.raw`Найдите сумму корней уравнения: $x^{2} ${bStr} ${cStr} = 0$`,
        inputHint: 'Число — сумма корней',
        answerDisplay: String.raw`$${fmt(sum)}$ (корни $${fmt(r1)}$ и $${fmt(r2)}$)`,
        numeric: { value: sum, tolerance: 1e-9 },
        hints: [
          'Найди корни подбором по теореме Виета или через дискриминант.',
          String.raw`Теорема Виета: $x_1 + x_2 = ${sum}$, $x_1\cdot x_2 = ${prod}$.`,
          `Какие два числа в сумме дают ${sum}, а в произведении ${prod}?`,
        ],
        solution: [
          {
            action: String.raw`По теореме Виета: $x_1 + x_2 = ${sum}$, $x_1 x_2 = ${prod}$.`,
            why: 'В уравнении x² + bx + c = 0 сумма корней равна −b, произведение равно c.',
          },
          {
            action: String.raw`Корни: $x_1 = ${fmt(r1)}$, $x_2 = ${fmt(r2)}$.`,
            why: `Проверка: $${fmt(r1)} + ${fmt(r2)} = ${sum}$, $${fmt(r1)}\cdot(${fmt(r2)}) = ${prod}$.`,
            trap: 'Сумма корней — это −b, то есть коэффициент при x с противоположным знаком.',
          },
          {
            action: String.raw`Сумма корней равна $${fmt(sum)}$.`,
            why: 'Это и требовалось найти.',
          },
        ],
        takeaway: 'Квадратное уравнение: по Виету сумма корней равна −b, произведение равно c.',
      });
    }
    case 'B1': {
      const price = pick([200, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000], rng);
      const discount = pick([5, 10, 15, 20, 25, 30, 40, 50], rng);
      const value = (price * (100 - discount)) / 100;
      return mk('B1', {
        title: 'Скидка в процентах',
        prompt: String.raw`Товар стоит $${price}$ рублей. В магазине скидка $${discount}\%$. Сколько рублей стоит товар со скидкой?`,
        inputHint: 'Число — цена в рублях',
        answerDisplay: String.raw`$${fmt(value)}$ руб.`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          `Скидка ${discount}% значит, что новая цена составляет ${100 - discount}% от старой.`,
          String.raw`Найди $${discount}\%$ от $${price}$: $${price}\cdot${discount}:100$.`,
          `Вычти скидку из старой цены.`,
        ],
        solution: [
          {
            action: String.raw`Новая цена — это $${100 - discount}\%$ от $${price}$: $${price}\cdot\dfrac{${100 - discount}}{100}$.`,
            why: 'Скидка уменьшает цену на discount процентов, остаётся (100 − discount)%.',
          },
          {
            action: String.raw`$${price}\cdot${fmt((100 - discount) / 100)} = ${fmt(value)}$ руб.`,
            why: 'Умножили цену на долю.',
            trap: `Не вычитай ${discount} из цены: проценты берутся от ${price}, а не равны рублям.`,
          },
        ],
        takeaway: 'Скидка p% — умножение цены на (100 − p)/100.',
      });
    }
    case 'B2': {
      const v = pick([12, 15, 18, 20, 24, 25, 30, 36, 40, 45, 50, 60], rng);
      const t = pick([2, 3, 4, 5, 6, 8], rng);
      const s = v * t;
      return mk('B2', {
        title: 'Путь, скорость, время',
        prompt: String.raw`Автомобиль ехал со скоростью $${v}$ км/ч и проехал $${s}$ км. Сколько часов он был в пути?`,
        inputHint: 'Число — время в часах',
        answerDisplay: String.raw`$${t}$ ч`,
        numeric: { value: t, tolerance: 1e-9 },
        hints: [
          'Время равно пути, делённому на скорость.',
          String.raw`$t = \dfrac{S}{v} = \dfrac{${s}}{${v}}$.`,
          `Раздели ${s} на ${v}.`,
        ],
        solution: [
          {
            action: String.raw`$t = \dfrac{S}{v}$`,
            why: 'Из формулы пути S = v·t выразили время.',
          },
          {
            action: String.raw`$t = \dfrac{${s}}{${v}} = ${t}$ ч`,
            why: 'Подставили путь и скорость.',
            trap: 'Не умножай путь на скорость — так находят путь, а не время.',
          },
        ],
        takeaway: 'S = v·t; время — путь делить на скорость.',
      });
    }
    case 'B3': {
      const a = pick([4, 5, 6, 8, 9, 10, 12], rng);
      const b = pick([2, 3, 4, 5, 6, 7, 8], rng);
      const total = a + b;
      const hours = pick([2, 3, 4, 5, 6], rng);
      const work = total * hours;
      return mk('B3', {
        title: 'Совместная работа',
        prompt: String.raw`Один рабочий делает $${a}$ деталей в час, а второй — $${b}$ деталей в час. За сколько часов они вместе сделают $${work}$ деталей?`,
        inputHint: 'Число — время в часах',
        answerDisplay: String.raw`$${hours}$ ч`,
        numeric: { value: hours, tolerance: 1e-9 },
        hints: [
          'Найди общую производительность — сколько деталей они делают вместе за час.',
          String.raw`Вместе: $${a} + ${b} = ${total}$ деталей в час.`,
          String.raw`Время: $${work} : ${total}$.`,
        ],
        solution: [
          {
            action: String.raw`Совместная производительность: $${a} + ${b} = ${total}$ дет./ч.`,
            why: 'При совместной работе производительности складываются.',
          },
          {
            action: String.raw`$t = \dfrac{${work}}{${total}} = ${hours}$ ч`,
            why: 'Время = работа : производительность.',
            trap: 'Не складывай время каждого по отдельности — складывать нужно производительности.',
          },
        ],
        takeaway: 'Совместная работа: складываем производительности (работу в час), затем делим работу на неё.',
      });
    }
    case 'B5': {
      const a = pick([12, 14, 15, 16, 18, 20, 24, 26, 28, 30], rng);
      const b = a + pick([2, 4, 6], rng);
      const c = a + pick([4, 6, 8, 10], rng);
      const sum = a + b + c;
      const value = sum / 3;
      return mk('B5', {
        title: 'Среднее арифметическое',
        prompt: String.raw`Найдите среднее арифметическое чисел $${a}$, $${b}$ и $${c}$.`,
        inputHint: 'Число',
        answerDisplay: String.raw`$${fmt(value)}$`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          'Среднее арифметическое — сумма чисел, делённая на их количество.',
          String.raw`Сумма: $${a} + ${b} + ${c} = ${sum}$.`,
          String.raw`Раздели сумму на $3$.`,
        ],
        solution: [
          {
            action: String.raw`Сумма: $${a} + ${b} + ${c} = ${sum}$.`,
            why: 'Складываем все числа.',
          },
          {
            action: String.raw`Среднее: $\dfrac{${sum}}{3} = ${fmt(value)}$.`,
            why: 'Делим сумму на количество чисел (их три).',
            trap: 'Не дели на 2: чисел три, а не два.',
          },
        ],
        takeaway: 'Среднее арифметическое = сумма : количество чисел.',
      });
    }
    case 'F2': {
      const pairs: [number, number][] = [
        [10, 15],
        [12, 24],
        [20, 30],
        [15, 30],
        [20, 60],
        [30, 60],
        [40, 60],
        [10, 40],
      ];
      const [v1, v2] = pick(pairs, rng);
      const value = (2 * v1 * v2) / (v1 + v2);
      return mk('F2', {
        title: 'Средняя скорость на равных долях пути',
        prompt: String.raw`Первую половину пути автомобиль ехал со скоростью $${v1}$ км/ч, а вторую половину — со скоростью $${v2}$ км/ч. Найдите среднюю скорость на всём пути (в км/ч).`,
        inputHint: 'Число — скорость в км/ч',
        answerDisplay: String.raw`$${fmt(value)}$ км/ч`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          'Пусть половина пути равна S км, весь путь — 2S.',
          String.raw`Время: $t = \dfrac{S}{${v1}} + \dfrac{S}{${v2}}$.`,
          String.raw`Средняя скорость: $v_{\text{ср}} = 2S : t$.`,
        ],
        solution: [
          {
            action: String.raw`Пусть половина пути — $S$ км. Тогда $t_1 = \dfrac{S}{${v1}}$, $t_2 = \dfrac{S}{${v2}}$.`,
            why: 'Время на каждом участке равно путь : скорость.',
          },
          {
            action: String.raw`$t = S\left(\dfrac{1}{${v1}} + \dfrac{1}{${v2}}\right) = S\cdot\dfrac{${v1 + v2}}{${v1 * v2}}$.`,
            why: 'Сложили время на двух участках.',
          },
          {
            action: String.raw`$v_{\text{ср}} = \dfrac{2S}{t} = \dfrac{2\cdot${v1}\cdot${v2}}{${v1 + v2}} = ${fmt(value)}$ км/ч.`,
            why: 'Средняя скорость — весь путь делить на всё время.',
            trap: String.raw`Среднее арифметическое $(${v1}+${v2})/2$ не подходит: на медленном участке автомобиль ехал дольше.`,
          },
        ],
        takeaway: 'Равные доли пути: v_ср = 2v₁v₂/(v₁+v₂).',
      });
    }
    case 'F3': {
      const h = pick([2, 3, 4, 5, 8, 10, 12, 15, 20], rng);
      const value = (1000 * 10 * h) / 1000; // кПа
      return mk('F3', {
        title: 'Давление воды на глубине',
        prompt: String.raw`Найдите давление воды на глубине $${h}$ м. Плотность воды $1000$ кг/м$^3$, $g = 10$ Н/кг. Ответ дайте в килопаскалях.`,
        inputHint: 'Число — давление в кПа',
        answerDisplay: String.raw`$${fmt(value)}$ кПа`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          'Давление столба жидкости: p = ρgh.',
          String.raw`$p = 1000\cdot10\cdot${h}$ Па.`,
          'Переведи паскали в килопаскали: 1 кПа = 1000 Па.',
        ],
        solution: [
          {
            action: String.raw`$p = \rho g h = 1000\cdot10\cdot${h} = ${1000 * 10 * h}$ Па.`,
            why: 'Формула гидростатического давления.',
          },
          {
            action: String.raw`$p = ${fmt(value)}$ кПа.`,
            why: '1 кПа = 1000 Па.',
            trap: 'Не забудь перевести паскали в кПа — иначе ответ будет в 1000 раз больше.',
          },
        ],
        takeaway: 'p = ρgh; 1 кПа = 1000 Па.',
      });
    }
    case 'F4': {
      const v = pick([0.001, 0.002, 0.003, 0.004, 0.005, 0.01, 0.02], rng);
      const value = 1000 * 10 * v;
      return mk('F4', {
        title: 'Сила Архимеда',
        prompt: String.raw`Тело объёмом $${fmt(v)}$ м$^3$ полностью погружено в воду. Найдите выталкивающую силу. Плотность воды $1000$ кг/м$^3$, $g = 10$ Н/кг. Ответ дайте в ньютонах.`,
        inputHint: 'Число — сила в ньютонах',
        answerDisplay: String.raw`$${fmt(value)}$ Н`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          'Сила Архимеда равна весу вытесненной жидкости.',
          String.raw`$F_A = \rho_{\text{ж}} g V_{\text{погр}}$.`,
          String.raw`$F_A = 1000\cdot10\cdot${fmt(v)}$.`,
        ],
        solution: [
          {
            action: String.raw`$F_A = \rho_{\text{ж}} g V_{\text{погр}}$.`,
            why: 'Закон Архимеда.',
          },
          {
            action: String.raw`$F_A = 1000\cdot10\cdot${fmt(v)} = ${fmt(value)}$ Н.`,
            why: 'Тело погружено полностью, значит V погружённой части равно объёму тела.',
            trap: 'Плотность материала тела не нужна — важна только плотность жидкости и объём.',
          },
        ],
        takeaway: 'F_A = ρ_жидкости · g · V_погружённой части.',
      });
    }
    case 'A4': {
      const n = pick([11, 12, 13, 14, 15, 16, 21, 25], rng);
      const value = n * n - 1;
      return mk('A4', {
        title: 'Разность квадратов',
        prompt: String.raw`Вычислите: $${n - 1}\cdot ${n + 1}$`,
        inputHint: 'Число',
        answerDisplay: String.raw`$${value}$`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          String.raw`Представь произведение как $(n-1)(n+1)$ — это разность квадратов.`,
          String.raw`$(a-b)(a+b)=a^2-b^2$, значит $${n - 1}\cdot ${n + 1} = ${n}^2 - 1$.`,
          String.raw`$${n}^2 = ${n * n}$; вычти 1.`,
        ],
        solution: [
          { action: String.raw`$${n - 1}\cdot ${n + 1} = ${n}^2 - 1^2$`, why: 'Разность квадратов: (a−b)(a+b)=a²−b².' },
          { action: String.raw`$${n}^2 - 1 = ${n * n} - 1 = ${value}$`, why: 'Вычислили квадрат и вычли единицу.', trap: 'Не перемножай столбиком: формула быстрее и надёжнее.' },
        ],
        takeaway: 'Произведение (n−1)(n+1) — это n²−1 (разность квадратов).',
      });
    }
    case 'A5': {
      const a = pick([2, 3, 4, 5, 6, 7], rng);
      const x = pick([2, 3, 4, 5, 10], rng);
      const value = 4 * a * x;
      return mk('A5', {
        title: 'Упрощение выражения с формулами',
        prompt: String.raw`Упростите выражение $(x + ${a})^{2} - (x - ${a})^{2}$ и найдите его значение при $x = ${x}$.`,
        inputHint: 'Число',
        answerDisplay: String.raw`$${value}$`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          'Раскрой обе скобки по формулам квадрата суммы и квадрата разности.',
          String.raw`$(x+${a})^2 = x^2 + ${2 * a}x + ${a * a}$, $(x-${a})^2 = x^2 - ${2 * a}x + ${a * a}$.`,
          'При вычитании x² и a² сократятся — останется 4ax.',
        ],
        solution: [
          { action: String.raw`$(x+${a})^2 - (x-${a})^2 = (x^2+${2 * a}x+${a * a}) - (x^2-${2 * a}x+${a * a})$`, why: 'Квадрат суммы и квадрат разности.' },
          { action: String.raw`$= ${4 * a}x$`, why: 'Подобные слагаемые сократились.', trap: 'Минус перед второй скобкой меняет знаки: −(−2ax) = +2ax.' },
          { action: String.raw`При $x=${x}$: $${4 * a}\cdot ${x} = ${value}$.`, why: 'Подставили значение x.' },
        ],
        takeaway: '(x+a)²−(x−a)² = 4ax — полезное тождество.',
      });
    }
    case 'A8': {
      const a = pick([2, 3, 4, 5, 6, 7, 8, 9], rng);
      const b = pick([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
      const value = a + b;
      return mk('A8', {
        title: 'Уравнение с модулем',
        prompt: String.raw`Найдите положительный корень уравнения $|x - ${a}| = ${b}$.`,
        inputHint: 'Число — положительный корень',
        answerDisplay: String.raw`$x = ${value}$`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          'Модуль равен b — значит выражение под модулем равно b или −b.',
          String.raw`$x - ${a} = ${b}$ или $x - ${a} = -${b}$.`,
          String.raw`Корни: $x = ${a + b}$ и $x = ${a - b}$. Выбери положительный.`,
        ],
        solution: [
          { action: String.raw`$|x - ${a}| = ${b} \Rightarrow x - ${a} = ${b}$ или $x - ${a} = -${b}$`, why: 'Раскрытие модуля даёт два уравнения.' },
          { action: String.raw`$x = ${a + b}$ или $x = ${a - b}$`, why: 'Перенесли a вправо в каждом уравнении.' },
          { action: String.raw`Положительный корень: $x = ${value}$.`, why: 'Из двух корней положителен больший — a + b.', trap: 'Модуль всегда даёт два случая: не потеряй второй корень.' },
        ],
        takeaway: '|x−a|=b (b>0) ⇔ x=a+b или x=a−b.',
      });
    }
    case 'B7': {
      let a = pick([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
      let b = pick([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
      if (a === b) b = a === 9 ? 8 : a + 1;
      const sum = a + b;
      const prod = a * b;
      const value = Math.max(10 * a + b, 10 * b + a);
      return mk('B7', {
        title: 'Двузначное число по сумме и произведению цифр',
        prompt: String.raw`Сумма цифр двузначного числа равна $${sum}$, а их произведение — $${prod}$. Найдите наибольшее такое число.`,
        inputHint: 'Число',
        answerDisplay: String.raw`$${value}$ (цифры $${a}$ и $${b}$)`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          'Подбери две цифры, сумма которых равна ' + sum + ', а произведение — ' + prod + '.',
          `Проверь пары: подходят цифры ${a} и ${b}.`,
          'Из двух чисел с этими цифрами возьми наибольшее.',
        ],
        solution: [
          { action: `Подбор: цифры ${a} и ${b}, так как ${a}+${b}=${sum} и ${a}·${b}=${prod}.`, why: 'Сумма и произведение цифр задают пару цифр.' },
          { action: `Получаются числа ${10 * a + b} и ${10 * b + a}.`, why: 'Цифры можно переставить местами.' },
          { action: `Наибольшее из них: ${value}.`, why: 'Больше то число, у которого в разряде десятков большая цифра.', trap: 'В условии просят наибольшее — не бери первое подошедшее.' },
        ],
        takeaway: 'Сумма и произведение цифр определяют пару цифр; перестановка даёт второе число.',
      });
    }
    case 'C1': {
      const v = pick([40, 50, 60, 70, 80, 90, 100, 110, 120], rng);
      const value = (180 - v) / 2;
      return mk('C1', {
        title: 'Углы равнобедренного треугольника',
        prompt: String.raw`В равнобедренном треугольнике угол при вершине равен $${v}^{\circ}$. Найдите угол при основании. Ответ дайте в градусах.`,
        inputHint: 'Число — градусная мера угла',
        answerDisplay: String.raw`$${fmt(value)}^{\circ}$`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          'Углы при основании равнобедренного треугольника равны.',
          String.raw`Сумма углов треугольника $180^\circ$, значит два угла при основании дают $180^\circ - ${v}^\circ$.`,
          String.raw`Раздели на 2: $(180 - ${v}) : 2$.`,
        ],
        solution: [
          { action: String.raw`Обозначим угол при основании за $x$. Тогда $x + x + ${v}^\circ = 180^\circ$.`, why: 'Сумма углов треугольника и равенство углов при основании.' },
          { action: String.raw`$2x = ${180 - v}^\circ \Rightarrow x = ${fmt(value)}^\circ$.`, why: 'Вычли угол при вершине и разделили на 2.', trap: 'Не дели на 2 сам угол при вершине — делить нужно сумму двух углов при основании.' },
        ],
        takeaway: 'Угол при основании равнобедренного треугольника = (180° − угол при вершине)/2.',
      });
    }
    case 'C2': {
      const a = pick([5, 6, 7, 8, 9, 10, 12], rng);
      const b = pick([3, 4, 5, 6, 7, 8], rng);
      const value = 2 * a + b;
      return mk('C2', {
        title: 'Периметр равнобедренного треугольника',
        prompt: String.raw`В равнобедренном треугольнике боковая сторона равна $${a}$, а основание — $${b}$. Найдите периметр треугольника.`,
        inputHint: 'Число',
        answerDisplay: String.raw`$${value}$`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          'В равнобедренном треугольнике две боковые стороны равны.',
          String.raw`Периметр: $P = ${a} + ${a} + ${b}$.`,
          'Сложи три стороны.',
        ],
        solution: [
          { action: String.raw`Боковые стороны равны: $${a}$ и $${a}$, основание $${b}$.`, why: 'Определение равнобедренного треугольника.' },
          { action: String.raw`$P = ${a} + ${a} + ${b} = ${value}$.`, why: 'Периметр — сумма длин всех сторон.', trap: 'Не удваивай основание: равны именно боковые стороны.' },
        ],
        takeaway: 'Периметр равнобедренного треугольника: 2·боковая сторона + основание.',
      });
    }
    case 'C5': {
      const a = pick([4, 5, 6, 7, 8, 9, 10, 12], rng);
      const b = pick([3, 4, 5, 6, 7, 8, 9], rng);
      const askArea = rng() < 0.5;
      const value = askArea ? a * b : 2 * (a + b);
      return mk('C5', {
        title: askArea ? 'Площадь прямоугольника' : 'Периметр прямоугольника',
        prompt: askArea
          ? String.raw`Найдите площадь прямоугольника со сторонами $${a}$ и $${b}$.`
          : String.raw`Найдите периметр прямоугольника со сторонами $${a}$ и $${b}$.`,
        inputHint: 'Число',
        answerDisplay: String.raw`$${value}$`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          askArea ? 'Площадь прямоугольника равна произведению сторон.' : 'Периметр прямоугольника — удвоенная сумма сторон.',
          askArea ? String.raw`$S = ${a}\cdot ${b}$.` : String.raw`$P = 2\cdot(${a} + ${b})$.`,
          askArea ? 'Умножь стороны.' : 'Сложи стороны и умножь на 2.',
        ],
        solution: [
          {
            action: askArea ? String.raw`$S = ab = ${a}\cdot ${b} = ${value}$` : String.raw`$P = 2(a+b) = 2\cdot(${a}+${b}) = ${value}$`,
            why: askArea ? 'Формула площади прямоугольника.' : 'Формула периметра прямоугольника.',
            trap: askArea ? 'Не складывай стороны: это периметр, а не площадь.' : 'Не забудь умножить сумму на 2.',
          },
          {
            action: `Ответ: ${value}.`,
            why: askArea ? 'Площадь измеряется в квадратных единицах.' : 'Периметр — длина границы фигуры.',
          },
        ],
        takeaway: askArea ? 'S = ab — площадь прямоугольника.' : 'P = 2(a+b) — периметр прямоугольника.',
      });
    }
    case 'C7': {
      const trues = [
        'Если при пересечении двух прямых секущей накрест лежащие углы равны, то прямые параллельны',
        'Сумма углов треугольника равна 180°',
        'В равнобедренном треугольнике углы при основании равны',
        'Вертикальные углы равны',
      ];
      const falses = [
        'Биссектриса делит сторону пополам',
        'Смежные углы равны',
        'Медиана всегда равна половине стороны',
        'Если две стороны и угол одного треугольника равны двум сторонам и углу другого, то треугольники равны',
      ];
      const correct = pick(trues, rng);
      const wrong = [...falses].sort(() => rng() - 0.5).slice(0, 3);
      const options = [correct, ...wrong];
      const shift = Math.floor(rng() * options.length) % options.length;
      const rotated = options.map((_, i) => options[(i + shift) % options.length]);
      const correctIndex = rotated.indexOf(correct);
      return mk('C7', {
        title: 'Верное утверждение по геометрии',
        kind: 'choice',
        prompt: 'Выберите верное утверждение:',
        options: rotated,
        correctIndex,
        answerDisplay: correct,
        hints: [
          'Вспомни определения и теоремы 7 класса.',
          'Проверь каждое утверждение: можно ли найти контрпример?',
          'Смежные углы в сумме дают 180°, а биссектриса делит угол, а не сторону.',
        ],
        solution: [
          { action: `Верное утверждение: «${correct}».`, why: 'Это теорема или свойство из курса геометрии 7 класса.' },
          { action: 'Остальные утверждения неверны.', why: 'Например, смежные углы равны только если они прямые, а биссектриса делит угол пополам.', trap: 'В признаке равенства треугольников важен угол именно между сторонами.' },
        ],
        takeaway: 'Учи формулировки теорем дословно: в них важны «между сторонами», «накрест лежащие» и т.п.',
      });
    }
    case 'D1': {
      const n = pick([20, 30, 40, 50, 60, 100, 120, 200], rng);
      const value = n / 2;
      return mk('D1', {
        title: 'Чётные числа в ряду',
        prompt: String.raw`Сколько чётных чисел в ряду от $1$ до $${n}$ включительно?`,
        inputHint: 'Число — количество чётных чисел',
        answerDisplay: String.raw`$${value}$`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          'Чётные числа идут через одно: 2, 4, 6, …',
          String.raw`Их столько же, сколько пар в ряду от 1 до $${n}$.`,
          String.raw`Раздели $${n}$ на 2.`,
        ],
        solution: [
          { action: String.raw`Чётные числа: $2, 4, 6, \ldots, ${n}$.`, why: 'Чётные числа делятся на 2.' },
          { action: String.raw`Количество: $${n} : 2 = ${value}$.`, why: 'В каждой паре (1,2), (3,4), … ровно одно чётное число.', trap: 'Не забудь, что n чётное — тогда последнее число тоже чётное.' },
        ],
        takeaway: 'Среди чисел от 1 до чётного N ровно N/2 чётных.',
      });
    }
    case 'D2': {
      const m = pick([3, 4, 5, 6], rng);
      const k = pick([2, 3, 4, 5], rng);
      const value = m * (k - 1) + 1;
      return mk('D2', {
        title: 'Принцип Дирихле',
        prompt: String.raw`В коробке лежат шары $${m}$ цветов. Какое наименьшее число шаров надо вынуть не глядя, чтобы среди них наверняка нашлось $${k}$ шаров одного цвета?`,
        inputHint: 'Число — наименьшее количество шаров',
        answerDisplay: String.raw`$${value}$ шаров`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          'Худший случай: пока удаётся, берём не больше ' + (k - 1) + ' шаров каждого цвета.',
          String.raw`$${m}$ цветов по $${k - 1}$ шаров — это $${m * (k - 1)}$ шаров, и нужного количества ещё нет.`,
          'Следующий шар обязательно даст k шаров какого-то цвета.',
        ],
        solution: [
          { action: String.raw`Худший случай: по $${k - 1}$ шаров каждого из $${m}$ цветов — всего $${m}\cdot${k - 1} = ${m * (k - 1)}$ шаров.`, why: 'Пока в каждом цвете меньше k шаров, условие не выполнено.' },
          { action: String.raw`Следующий, $${m * (k - 1) + 1}$-й шар, станет $${k}$-м шаром какого-то цвета.`, why: 'Принцип Дирихле.', trap: 'Не забудь прибавить 1: без него условие ещё может не выполняться.' },
        ],
        takeaway: 'Принцип Дирихле: m·(k−1)+1 шаров гарантируют k шаров одного цвета из m цветов.',
      });
    }
    case 'D4': {
      const n = pick([5, 6, 7, 8, 9, 10, 12], rng);
      const value = (n * (n - 1)) / 2;
      return mk('D4', {
        title: 'Рукопожатия',
        prompt: String.raw`Каждый из $${n}$ человек пожал руку каждому другому ровно один раз. Сколько всего рукопожатий произошло?`,
        inputHint: 'Число',
        answerDisplay: String.raw`$${value}$`,
        numeric: { value, tolerance: 1e-9 },
        hints: [
          'Первый человек жмёт руку ' + (n - 1) + ' другим.',
          String.raw`Всего пар: $n(n-1)/2$, потому что каждое рукопожатие посчитано дважды.`,
          String.raw`$${n}\cdot${n - 1} : 2$.`,
        ],
        solution: [
          { action: String.raw`Каждый из $${n}$ человек делает $${n - 1}$ рукопожатий.`, why: 'Он жмёт руку всем, кроме себя.' },
          { action: String.raw`$n(n-1)$ считает каждое рукопожатие дважды, поэтому делим на 2: $\dfrac{${n}\cdot${n - 1}}{2} = ${value}$.`, why: 'Порядок пары не важен.', trap: 'Не забудь разделить на 2 — иначе каждое рукопожатие посчитано дважды.' },
        ],
        takeaway: 'Число пар из n элементов: n(n−1)/2.',
      });
    }
    case 'F1': {
      const pool: { q: string; correct: string; wrong: string[] }[] = [
        { q: 'Как называется взаимное проникновение молекул соприкасающихся веществ?', correct: 'Диффузия', wrong: ['Конвекция', 'Испарение', 'Кристаллизация'] },
        { q: 'От чего зависит скорость диффузии?', correct: 'От температуры и агрегатного состояния вещества', wrong: ['Только от массы тела', 'Только от формы сосуда', 'От цвета вещества'] },
        { q: 'Что происходит с молекулами при нагревании?', correct: 'Увеличивается скорость их хаотического движения', wrong: ['Увеличиваются размеры молекул', 'Молекулы исчезают', 'Уменьшается число молекул'] },
      ];
      const item = pick(pool, rng);
      const options = [item.correct, ...item.wrong];
      const shift = Math.floor(rng() * options.length) % options.length;
      const rotated = options.map((_, i) => options[(i + shift) % options.length]);
      const correctIndex = rotated.indexOf(item.correct);
      return mk('F1', {
        title: 'Молекулярные явления',
        kind: 'choice',
        prompt: item.q,
        options: rotated,
        correctIndex,
        answerDisplay: item.correct,
        hints: [
          'Вспомни, что все вещества состоят из молекул, которые непрерывно и хаотически движутся.',
          'Диффузия — проникновение молекул одного вещества между молекулами другого.',
          'При нагревании скорость движения молекул растёт, а их размеры не меняются.',
        ],
        solution: [
          { action: `Верный ответ: «${item.correct}».`, why: 'Это следует из молекулярно-кинетической теории.' },
          { action: 'Остальные варианты противоречат свойствам молекул и явлению диффузии.', why: 'Молекулы не меняют размеров при нагревании, а диффузия зависит от температуры и состояния вещества.' },
        ],
        takeaway: 'Молекулы движутся хаотически; диффузия ускоряется при нагревании и в газах.',
      });
    }
    case 'F5': {
      const variant = Math.floor(rng() * 4) % 4;
      if (variant === 0) {
        const F = pick([10, 20, 30, 40, 50], rng);
        const s = pick([2, 3, 4, 5, 6, 8], rng);
        const value = F * s;
        return mk('F5', {
          title: 'Механическая работа',
          prompt: String.raw`Сила $${F}$ Н перемещает тело на $${s}$ м по направлению силы. Найдите работу. Ответ дайте в джоулях.`,
          inputHint: 'Число — работа в джоулях',
          answerDisplay: String.raw`$${value}$ Дж`,
          numeric: { value, tolerance: 1e-9 },
          hints: ['Работа: A = F·s.', String.raw`$A = ${F}\cdot${s}$.`, 'Умножь силу на путь.'],
          solution: [
            { action: String.raw`$A = Fs = ${F}\cdot${s} = ${value}$ Дж`, why: 'Работа силы вдоль пути.', trap: 'Не дели на путь: работа — произведение.' },
          ],
          takeaway: 'Работа силы вдоль пути: A = F·s (в джоулях).',
        });
      }
      if (variant === 1) {
        const A = pick([100, 200, 300, 600, 900, 1200], rng);
        const t = pick([5, 10, 20, 30], rng);
        const value = A / t;
        return mk('F5', {
          title: 'Мощность',
          prompt: String.raw`За $${t}$ с совершена работа $${A}$ Дж. Найдите мощность. Ответ дайте в ваттах.`,
          inputHint: 'Число — мощность в ваттах',
          answerDisplay: String.raw`$${fmt(value)}$ Вт`,
          numeric: { value, tolerance: 1e-9 },
          hints: ['Мощность: N = A/t.', String.raw`$N = ${A}/${t}$.`, 'Раздели работу на время.'],
          solution: [
            { action: String.raw`$N = A/t = ${A}/${t} = ${fmt(value)}$ Вт`, why: 'Мощность — работа за единицу времени.', trap: 'Не умножай работу на время.' },
          ],
          takeaway: 'Мощность — работа за единицу времени: N = A/t (ватты).',
        });
      }
      if (variant === 2) {
        const m = pick([2, 3, 4, 5, 10], rng);
        const h = pick([2, 4, 5, 10], rng);
        const value = m * 10 * h;
        return mk('F5', {
          title: 'Потенциальная энергия',
          prompt: String.raw`Тело массой $${m}$ кг поднято на высоту $${h}$ м. Найдите потенциальную энергию. $g = 10$ Н/кг. Ответ дайте в джоулях.`,
          inputHint: 'Число — энергия в джоулях',
          answerDisplay: String.raw`$${value}$ Дж`,
          numeric: { value, tolerance: 1e-9 },
          hints: ['E = mgh.', String.raw`$E = ${m}\cdot10\cdot${h}$.`, 'Перемножь массу, g и высоту.'],
          solution: [
            { action: String.raw`$E_p = mgh = ${m}\cdot10\cdot${h} = ${value}$ Дж`, why: 'Потенциальная энергия над землёй.', trap: 'Не путай с кинетической энергией — там скорость.' },
          ],
          takeaway: 'Потенциальная энергия над землёй: E_p = mgh.',
        });
      }
      const m = pick([2, 4, 6, 8], rng);
      const v = pick([2, 3, 4, 5, 6], rng);
      const value = (m * v * v) / 2;
      return mk('F5', {
        title: 'Кинетическая энергия',
        prompt: String.raw`Тело массой $${m}$ кг движется со скоростью $${v}$ м/с. Найдите кинетическую энергию. Ответ дайте в джоулях.`,
        inputHint: 'Число — энергия в джоулях',
        answerDisplay: String.raw`$${value}$ Дж`,
        numeric: { value, tolerance: 1e-9 },
        hints: ['E = mv²/2.', String.raw`$v^2 = ${v * v}$.`, String.raw`$E = ${m}\cdot${v * v}/2$.`],
        solution: [
          { action: String.raw`$E_k = \dfrac{mv^2}{2} = \dfrac{${m}\cdot${v * v}}{2} = ${value}$ Дж`, why: 'Кинетическая энергия движущегося тела.', trap: 'Не забудь возвести скорость в квадрат и разделить на 2.' },
        ],
        takeaway: 'Кинетическая энергия: E_k = mv²/2.',
      });
    }
    case 'F6': {
      const variant = Math.floor(rng() * 4) % 4;
      if (variant === 0) {
        const m = pick([0.5, 1, 2, 3], rng);
        const dt = pick([10, 20, 30, 40], rng);
        const value = (4200 * m * dt) / 1000; // кДж
        return mk('F6', {
          title: 'Нагревание воды',
          prompt: String.raw`Сколько теплоты нужно, чтобы нагреть $${fmt(m)}$ кг воды на $${dt}^{\circ}$C? Удельная теплоёмкость воды $4200$ Дж/(кг·°C). Ответ дайте в килоджоулях.`,
          inputHint: 'Число — количество теплоты в кДж',
          answerDisplay: String.raw`$${fmt(value)}$ кДж`,
          numeric: { value, tolerance: 1e-9 },
          hints: ['Q = cmΔt.', String.raw`$Q = 4200\cdot${fmt(m)}\cdot${dt}$ Дж.`, 'Раздели на 1000.'],
          solution: [
            { action: String.raw`$Q = cm\Delta t = 4200\cdot${fmt(m)}\cdot${dt} = ${4200 * m * dt}$ Дж = ${fmt(value)}$ кДж`, why: 'Формула количества теплоты при нагревании.', trap: 'Не забудь перевести джоули в килоджоули.' },
          ],
          takeaway: 'Количество теплоты при нагревании: Q = cmΔt.',
        });
      }
      if (variant === 1) {
        const m = pick([1, 2, 3], rng);
        const dt = pick([10, 20, 30], rng);
        const Q = (4200 * m * dt) / 1000;
        return mk('F6', {
          title: 'Изменение температуры',
          prompt: String.raw`При нагревании $${m}$ кг воды затрачено $${Q}$ кДж теплоты. На сколько градусов нагрелась вода? $c = 4200$ Дж/(кг·°C).`,
          inputHint: 'Число — изменение температуры в градусах',
          answerDisplay: String.raw`$${dt}^{\circ}$C`,
          numeric: { value: dt, tolerance: 1e-9 },
          hints: ['Q = cmΔt, вырази Δt.', String.raw`$${Q}$ кДж $= ${Q * 1000}$ Дж.`, String.raw`$\Delta t = ${Q * 1000}/(4200\cdot${m})$.`],
          solution: [
            { action: String.raw`$\Delta t = \dfrac{Q}{cm} = \dfrac{${Q * 1000}}{4200\cdot${m}} = ${dt}^{\circ}$C`, why: 'Выразили изменение температуры из формулы нагревания.', trap: 'кДж нужно перевести в джоули.' },
          ],
          takeaway: 'Изменение температуры: Δt = Q/(cm).',
        });
      }
      if (variant === 2) {
        const m = pick([0.5, 1, 2, 3, 4], rng);
        const value = 340 * m; // кДж
        return mk('F6', {
          title: 'Плавление льда',
          prompt: String.raw`Сколько теплоты нужно, чтобы расплавить $${fmt(m)}$ кг льда при $0^{\circ}$C? Удельная теплота плавления льда $3{,}4\cdot10^{5}$ Дж/кг. Ответ дайте в килоджоулях.`,
          inputHint: 'Число — количество теплоты в кДж',
          answerDisplay: String.raw`$${fmt(value)}$ кДж`,
          numeric: { value, tolerance: 1e-9 },
          hints: ['Q = λm.', String.raw`$Q = 3{,}4\cdot10^5\cdot${fmt(m)}$ Дж.`, 'Переведи в кДж.'],
          solution: [
            { action: String.raw`$Q = \lambda m = 340\cdot${fmt(m)} = ${fmt(value)}$ кДж`, why: 'Теплота плавления: Q = λm.', trap: 'При плавлении температура не меняется.' },
          ],
          takeaway: 'Теплота плавления: Q = λm.',
        });
      }
      const m = pick([1, 2, 3, 4], rng);
      const value = 10 * m; // МДж
      return mk('F6', {
        title: 'Сгорание топлива',
        prompt: String.raw`При полном сгорании $${m}$ кг дров выделяется теплота. Удельная теплота сгорания дров $1{,}0\cdot10^{7}$ Дж/кг. Ответ дайте в мегаджоулях.`,
        inputHint: 'Число — количество теплоты в МДж',
        answerDisplay: String.raw`$${value}$ МДж`,
        numeric: { value, tolerance: 1e-9 },
        hints: ['Q = qm.', String.raw`$Q = 1{,}0\cdot10^7\cdot${m}$ Дж.`, '1 МДж = 10⁶ Дж.'],
        solution: [
          { action: String.raw`$Q = qm = 1{,}0\cdot10^7\cdot${m} = ${m}\cdot10^7$ Дж $= ${value}$ МДж`, why: 'Теплота сгорания топлива.', trap: 'Не путай МДж и кДж.' },
        ],
        takeaway: 'Теплота сгорания топлива: Q = qm.',
      });
    }
    default:
      return null;
  }
}
