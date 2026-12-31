import { LESSONS } from './lessons';

export interface OralTicket {
  id: string;
  title: string;
  subtitle: string;
  /** Время на подготовку, минут */
  minutes: number;
  /** Задачи билета: решаются на бумаге, затем объясняются вслух */
  taskIds: string[];
  /** Вопросы комиссии по теории и решению */
  questions: string[];
}

/** Универсальные вопросы «комиссии» — задаются к любой задаче билета */
export const COMMITTEE_QUESTIONS = [
  'Почему этот шаг верен? На какое правило или теорему ты опираешься?',
  'А если изменить условие — что изменится в решении?',
  'Как бы ты объяснил(а) этот шаг однокласснику, который ещё не решал такую задачу?',
];

export const ORAL_TICKETS: OralTicket[] = [
  {
    id: 'oral-geo',
    title: 'Билет 1 · Геометрия и доказательства',
    subtitle: 'Доказательство равенства отрезков + углы в равнобедренных треугольниках',
    minutes: 40,
    taskIds: ['m11', 'an-C1-2'],
    questions: [
      ...LESSONS.C2.oralQuestions,
      LESSONS.C1.oralQuestions[0],
    ],
  },
  {
    id: 'oral-alg',
    title: 'Билет 2 · Алгебра и числа',
    subtitle: 'Кубическое уравнение + оценка и перебор',
    minutes: 40,
    taskIds: ['an-A7-1', 'an-D2-2'],
    questions: [
      ...LESSONS.A7.oralQuestions,
      LESSONS.D2.oralQuestions[0],
    ],
  },
  {
    id: 'oral-phys',
    title: 'Билет 3 · Физика и текстовые задачи',
    subtitle: 'Давление в U-трубке + средняя скорость',
    minutes: 40,
    taskIds: ['p3', 'an-B2-1'],
    questions: [
      ...LESSONS.F3.oralQuestions,
      ...LESSONS.B2.oralQuestions,
    ],
  },
  {
    id: 'oral-geo2',
    title: 'Билет 4 · Углы и равнобедренный треугольник',
    subtitle: 'Углы в треугольнике + цепочка равнобедренных треугольников',
    minutes: 40,
    taskIds: ['m10', 'an-C1-2'],
    questions: [
      ...LESSONS.C1.oralQuestions,
      LESSONS.C2.oralQuestions[0],
    ],
  },
  {
    id: 'oral-word',
    title: 'Билет 5 · Текстовые задачи и проценты',
    subtitle: 'Средние по группам + проценты и пары',
    minutes: 40,
    taskIds: ['m9', 'mk-2023-7'],
    questions: [
      ...LESSONS.B5.oralQuestions,
      LESSONS.B1.oralQuestions[1],
    ],
  },
  {
    id: 'oral-logic',
    title: 'Билет 6 · Числа и логика',
    subtitle: 'Доказательство с парами чисел + включения-исключения',
    minutes: 40,
    taskIds: ['mk-2023-6', 'an-D4-1'],
    questions: [
      ...LESSONS.D2.oralQuestions,
      LESSONS.D4.oralQuestions[0],
    ],
  },
  {
    id: 'oral-phys2',
    title: 'Билет 7 · Физика: Архимед и плотность',
    subtitle: 'Плавание детали в смеси жидкостей + плотность льда',
    minutes: 40,
    taskIds: ['p4', 'an-F4-3'],
    questions: [
      ...LESSONS.F4.oralQuestions,
      LESSONS.F3.oralQuestions[0],
    ],
  },
  {
    id: 'oral-mixed',
    title: 'Билет 8 · Текстовые задачи и логика',
    subtitle: 'Скорости Пса, Кота и Осла + квадратный торт',
    minutes: 40,
    taskIds: ['m3-dog', 'm3-cake'],
    questions: [
      ...LESSONS.B2.oralQuestions,
      LESSONS.D2.oralQuestions[1],
    ],
  },
  {
    id: 'oral-alg3',
    title: 'Билет 9 · Алгебра: степени и кубическое уравнение',
    subtitle: 'Сумма степеней и кубическое уравнение с группировкой',
    minutes: 40,
    taskIds: ['an-A2-3', 'an-A7-3'],
    questions: [
      LESSONS.A2.oralQuestions[0],
      ...LESSONS.A7.oralQuestions,
    ],
  },
  {
    id: 'oral-prob',
    title: 'Билет 10 · Проценты и движение',
    subtitle: 'Двойное изменение цены + «раньше и позже»',
    minutes: 40,
    taskIds: ['an-B1-3', 'an-B2-3'],
    questions: [
      ...LESSONS.B1.oralQuestions,
      LESSONS.B2.oralQuestions[1],
    ],
  },
  {
    id: 'oral-phys3',
    title: 'Билет 11 · Физика: давление и плавание тел',
    subtitle: 'Глубина и давление воды + плотность плавающего тела',
    minutes: 40,
    taskIds: ['phys-press-liquid', 'phys-float'],
    questions: [
      ...LESSONS.F3.oralQuestions,
      LESSONS.F4.oralQuestions[0],
    ],
  },
  {
    id: 'oral-phys4',
    title: 'Билет 12 · Физика: работа, мощность и теплота',
    subtitle: 'Мощность при подъёме груза + нагревание воды',
    minutes: 40,
    taskIds: ['ph-f5-4', 'ph-f6-1'],
    questions: [
      ...LESSONS.F5.oralQuestions,
      LESSONS.F6.oralQuestions[0],
    ],
  },
  {
    id: 'oral-geo5',
    title: 'Билет 13 · Геометрия: биссектрисы и медиана',
    subtitle: 'Биссектрисы в треугольнике + медиана равнобедренного треугольника',
    minutes: 40,
    taskIds: ['mk4-bisector', 'an-C1-3'],
    questions: [
      ...LESSONS.C1.oralQuestions,
      LESSONS.C2.oralQuestions[0],
    ],
  },
  {
    id: 'oral-geo6',
    title: 'Билет 14 · Геометрия: доказательство и равнобедренные треугольники',
    subtitle: 'Четырёхугольник и окружности + медиана, перпендикулярная стороне',
    minutes: 40,
    taskIds: ['mk2019-proof', 'an-C2-3'],
    questions: [
      ...LESSONS.C2.oralQuestions,
      LESSONS.C1.oralQuestions[0],
    ],
  },
  {
    id: 'oral-geo7',
    title: 'Билет 15 · Геометрия: квадрат, высота и площади',
    subtitle: 'Доказательство с высотой + площадь после отрезания квадрата',
    minutes: 40,
    taskIds: ['mk4-proof', 'an-C5-3'],
    questions: [
      ...LESSONS.C2.oralQuestions,
      LESSONS.C5.oralQuestions[0],
    ],
  },
  {
    id: 'oral-geo8',
    title: 'Билет 16 · Геометрия: прямоугольный треугольник и внешний угол',
    subtitle: 'Медиана и высота + внешний угол треугольника',
    minutes: 40,
    taskIds: ['m2-median', 'an-C1-4'],
    questions: [
      ...LESSONS.C1.oralQuestions,
      LESSONS.C7.oralQuestions[0],
    ],
  },
  {
    id: 'oral-phys5',
    title: 'Билет 17 · Физика: давление и Архимедова сила',
    subtitle: 'Давление жидкости + выталкивающая сила',
    minutes: 40,
    taskIds: ['an-F3-3', 'an-F4-4'],
    questions: [
      ...LESSONS.F3.oralQuestions,
      LESSONS.F4.oralQuestions[0],
    ],
  },
  {
    id: 'oral-phys6',
    title: 'Билет 18 · Физика: работа, мощность и теплота',
    subtitle: 'Работа и мощность + тепловой баланс при нагревании',
    minutes: 40,
    taskIds: ['ph-f5-2', 'ph-f6-4'],
    questions: [
      ...LESSONS.F5.oralQuestions,
      LESSONS.F6.oralQuestions[0],
    ],
  },
  {
    id: 'oral-phys7',
    title: 'Билет 19 · Физика: объясни явление (молекулы и тепло)',
    subtitle: 'Диффузия в воздухе + кипение воды и атмосферное давление',
    minutes: 40,
    taskIds: ['phys-open-diffusion', 'phys-open-boiling'],
    questions: [
      ...LESSONS.F1.oralQuestions,
      LESSONS.F6.oralQuestions[0],
    ],
  },
  {
    id: 'oral-phys8',
    title: 'Билет 20 · Физика: Архимед и плавание',
    subtitle: 'Почему стальной корабль плавает + плавание в солёной воде',
    minutes: 40,
    taskIds: ['phys-open-steel-boat', 'phys-open-swim'],
    questions: [
      ...LESSONS.F4.oralQuestions,
      LESSONS.F3.oralQuestions[0],
    ],
  },
];

export function getOralTicket(id: string): OralTicket | undefined {
  return ORAL_TICKETS.find((t) => t.id === id);
}
