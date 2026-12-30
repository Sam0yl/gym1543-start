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
];

export function getOralTicket(id: string): OralTicket | undefined {
  return ORAL_TICKETS.find((t) => t.id === id);
}
