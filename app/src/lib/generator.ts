import type { Task } from '../data/types';

/**
 * Генератор свежих аналогов под слабое место: параметризованные шаблоны
 * по навыкам. Ответ считается тут же, поэтому задача всегда проверяется
 * автоматически; условия новые, а метод — тот же, что на экзамене.
 */

export const GENERATED_SKILLS = [
  'A1',
  'A2',
  'A6',
  'A7',
  'B1',
  'B2',
  'B3',
  'B5',
  'F2',
  'F3',
  'F4',
] as const;

export type GeneratedSkill = (typeof GENERATED_SKILLS)[number];

export const GENERATED_SKILL_LABELS: Record<string, string> = {
  A1: 'Арифметика и вычисления',
  A2: 'Степени и их свойства',
  A6: 'Линейные уравнения',
  A7: 'Уравнения степени ≥ 2',
  B1: 'Проценты, доли, смеси',
  B2: 'Задачи на движение',
  B3: 'Работа и производительность',
  B5: 'Средние и отношения',
  F2: 'Скорость и средняя скорость',
  F3: 'Давление, сообщающиеся сосуды',
  F4: 'Архимед, плотность, плавание',
};

type Rng = () => number;
let counter = 0;

function pick<T>(arr: readonly T[], rng: Rng): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : String(v).replace('.', ',');
}

function makeTask(
  skill: GeneratedSkill,
  data: Omit<Task, 'id' | 'origin' | 'subject' | 'block' | 'skill' | 'source' | 'difficulty' | 'kind'>,
): Task {
  counter += 1;
  return {
    id: `gen-${skill}-${Date.now()}-${counter}`,
    origin: 'analog',
    subject: skill.startsWith('F') ? 'physics' : 'math',
    block: skill.startsWith('F') ? 'physics' : blockFor(skill),
    skill,
    source: `Генератор · ${GENERATED_SKILL_LABELS[skill]}`,
    difficulty: 2,
    kind: 'numeric',
    ...data,
  };
}

function blockFor(skill: GeneratedSkill): Task['block'] {
  if (skill.startsWith('A')) return 'algebra';
  if (skill.startsWith('B')) return 'word';
  return 'physics';
}

export function generateTask(skill: string, rng: Rng = Math.random): Task | null {
  switch (skill) {
    case 'A1': {
      const a = pick([12, 14, 15, 16, 18, 21, 24, 25], rng);
      const b = pick([3, 4, 6, 7, 8, 9], rng);
      const c = 100 - b;
      const value = a * (b + c);
      return makeTask('A1', {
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
      return makeTask('A2', {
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
      return makeTask('A6', {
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
      return makeTask('A7', {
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
      return makeTask('B1', {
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
      return makeTask('B2', {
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
      return makeTask('B3', {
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
      return makeTask('B5', {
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
      return makeTask('F2', {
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
      return makeTask('F3', {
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
      return makeTask('F4', {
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
    default:
      return null;
  }
}
