import type { Task } from '../data/types';

/**
 * Наставник: локальный сократический разбор (работает офлайн) и
 * опциональный AI-диалог через любой OpenAI-совместимый endpoint.
 * Ключ и адрес хранятся только на устройстве пользователя.
 */

const CONFIG_KEY = 'gym1543-start:ai';

export interface MentorConfig {
  apiUrl: string;
  apiKey: string;
  model: string;
}

export const DEFAULT_MENTOR_CONFIG: MentorConfig = {
  apiUrl: 'https://api.openai.com/v1/chat/completions',
  apiKey: '',
  model: 'gpt-4o-mini',
};

export function loadMentorConfig(): MentorConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return { ...DEFAULT_MENTOR_CONFIG };
    const obj = JSON.parse(raw) as Partial<MentorConfig>;
    return {
      apiUrl: typeof obj.apiUrl === 'string' && obj.apiUrl ? obj.apiUrl : DEFAULT_MENTOR_CONFIG.apiUrl,
      apiKey: typeof obj.apiKey === 'string' ? obj.apiKey : '',
      model: typeof obj.model === 'string' && obj.model ? obj.model : DEFAULT_MENTOR_CONFIG.model,
    };
  } catch {
    return { ...DEFAULT_MENTOR_CONFIG };
  }
}

export function saveMentorConfig(cfg: MentorConfig): void {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // приватный режим — настройки просто не сохранятся
  }
}

export function isAiConfigured(cfg: MentorConfig): boolean {
  return Boolean(cfg.apiKey.trim() && cfg.apiUrl.trim() && cfg.model.trim());
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** Первое сообщение наставника: условие и наводящий вопрос (без решения). */
export function mentorOpening(task: Task): string {
  const firstHint = task.hints?.[0];
  const skill = task.takeaway;
  const lines = [
    `Разберём задачу по шагам. ${task.prompt}`,
    firstHint
      ? `Первый вопрос: ${firstHint}`
      : `Первый вопрос: что известно в условии и что нужно найти? Вспомни главную идею: ${skill}`,
  ];
  return lines.join('\n\n');
}

/** Вопрос-ступенька к следующему шагу решения. */
export function stepQuestion(task: Task, stepIndex: number): string {
  const step = task.solution[stepIndex];
  if (!step) return 'Расскажи, что у тебя уже получилось, и что осталось сделать.';
  const hint = task.hints?.[stepIndex + 1];
  return [
    `Шаг ${stepIndex + 1}. ${hint ?? 'Попробуй сделать следующий шаг сам(а), а потом сверься.'}`,
    `Подсказка-правило: ${step.why}`,
  ].join('\n\n');
}

export function solutionStepText(task: Task, stepIndex: number): string {
  const step = task.solution[stepIndex];
  if (!step) return '';
  return [
    `Шаг ${stepIndex + 1}: ${step.action}`,
    `Почему: ${step.why}`,
    step.trap ? `Ловушка: ${step.trap}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/** Ключевые слова из эталона задачи — для локальной проверки текста доказательства. */
function keyTerms(task: Task): string[] {
  const source = [
    ...(task.open?.criteria ?? []),
    ...task.solution.map((s) => `${s.action} ${s.why}`),
    task.takeaway,
  ].join(' ');
  const stop = new Set([
    'который', 'которая', 'которое', 'которые', 'нужно', 'можно', 'будет', 'чтобы', 'потому',
    'значит', 'равно', 'равны', 'числа', 'число', 'задачи', 'задаче', 'тогда', 'также', 'после',
    'через', 'между', 'только', 'если', 'или', 'этого', 'этой', 'этом', 'более', 'менее',
    'получаем', 'получится', 'получилось', 'следовательно', 'поэтому', 'другой', 'другая',
  ]);
  const words = source
    .toLowerCase()
    .replace(/\$[^$]*\$/g, ' ')
    .replace(/[^а-яёa-z0-9]+/gi, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 5 && !stop.has(w));
  const freq = new Map<string, number>();
  for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([w]) => w.slice(0, 5));
}

export interface ProofCheck {
  score: 'ok' | 'partial' | 'weak';
  checks: { label: string; ok: boolean }[];
  feedback: string[];
}

/**
 * Локальная проверка письменного доказательства/решения: не «оценка», а
 * подсказка, что в тексте уже есть и о чём стоит написать подробнее.
 */
export function analyzeProof(task: Task, text: string): ProofCheck {
  const clean = text.trim();
  const lower = clean.toLowerCase();
  const checks: { label: string; ok: boolean }[] = [];

  const enoughText = clean.length >= 60 && clean.split(/\s+/).length >= 8;
  checks.push({
    label: 'Решение записано достаточно подробно (не одна фраза)',
    ok: enoughText,
  });

  const hasJustification = /(так как|потому что|следовательно|значит|отсюда|по теореме|по свойству|по формуле|по условию|согласно)/i.test(
    clean,
  );
  checks.push({
    label: 'Есть обоснование: «так как…», «следовательно…», ссылка на правило или теорему',
    ok: hasJustification,
  });

  const terms = keyTerms(task);
  const hits = terms.filter((t) => lower.includes(t));
  const needHits = terms.length >= 4 ? 2 : 1;
  checks.push({
    label: 'Упомянуты ключевые идеи эталона',
    ok: hits.length >= needHits,
  });

  const hasAnswer = /(ответ|ч\.\s*т\.\s*д\.|что и требовалось|доказано|чтд|получаем|равен|равна|равно|=)/i.test(
    clean,
  );
  checks.push({
    label: 'Сделан вывод или записан ответ',
    ok: hasAnswer,
  });

  if (task.kind === 'open' && task.open?.criteria.length) {
    checks.push({
      label: 'Сверься с чек-листом эталона: все пункты критериев отражены',
      ok: false,
    });
  }

  const okCount = checks.filter((c) => c.ok).length;
  const required = checks.length - (task.kind === 'open' && task.open ? 1 : 0);
  const score: ProofCheck['score'] =
    okCount >= required ? 'ok' : okCount >= Math.max(2, Math.floor(required / 2)) ? 'partial' : 'weak';

  const feedback: string[] = [];
  if (!enoughText) feedback.push('Распиши решение подробнее: что дано, что делаем на каждом шаге, почему.');
  if (!hasJustification) feedback.push('Добавь обоснования: «так как…», «по теореме…», «следовательно…».');
  if (hits.length < needHits) {
    feedback.push(
      terms.length
        ? `Проверь, раскрыты ли ключевые идеи: ${terms.slice(0, 4).join(', ')}…`
        : 'Сверься с эталоном: все ли шаги решения отражены.',
    );
  }
  if (!hasAnswer) feedback.push('Закончи выводом: что именно доказано или какой получился ответ.');
  if (task.kind === 'open' && task.open?.criteria.length) {
    feedback.push('Открой эталон и проверь себя по каждому пункту чек-листа.');
  }
  if (score === 'ok') feedback.push('Хорошо: структура доказательства полная. Сверься с эталоном и проверь детали.');

  return { score, checks, feedback };
}

/** Системный промпт для AI-наставника: сократический стиль, без готового ответа. */
export function buildSystemPrompt(task: Task): string {
  return [
    'Ты — доброжелательный репетитор по математике и физике, готовишь ученика 7 класса к поступлению в 8 класс гимназии 1543.',
    'Веди диалог сократически: не давай готовый ответ сразу, задавай наводящие вопросы, хвали за верный шаг, мягко указывай на ошибку и подсказывай, где её искать.',
    'Отвечай по-русски, коротко (3–5 предложений), простым языком. Если ученик просит готовое решение — сначала спроси, что он уже пробовал, и предложи следующий шаг.',
    'Опирайся на проверенный эталон ниже, не придумывай другие ответы.',
    `Задача: ${task.prompt}`,
    `Верный ответ: ${task.answerDisplay}`,
    `Эталонное решение: ${task.solution.map((s, i) => `${i + 1}) ${s.action} (${s.why})`).join(' ')}`,
    `Главная идея: ${task.takeaway}`,
  ].join('\n');
}

/** Запрос к OpenAI-совместимому API. Бросает Error с понятным текстом при сбое. */
export async function askAi(
  cfg: MentorConfig,
  messages: ChatMessage[],
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  if (!isAiConfigured(cfg)) {
    throw new Error('AI-наставник не подключён: укажи API-ключ и модель в настройках.');
  }
  let res: Response;
  try {
    res = await fetchImpl(cfg.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: cfg.model.trim(),
        messages,
        temperature: 0.4,
        max_tokens: 500,
      }),
    });
  } catch {
    throw new Error(
      'Не удалось связаться с AI-сервисом. Проверь интернет и адрес API или продолжай в локальном режиме.',
    );
  }
  if (!res.ok) {
    let detail = '';
    try {
      const err = (await res.json()) as { error?: { message?: string } };
      detail = err.error?.message ? ` (${err.error.message})` : '';
    } catch {
      // ignore
    }
    throw new Error(`AI-сервис ответил ошибкой ${res.status}${detail}. Проверь ключ, модель и адрес API.`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('AI-сервис вернул пустой ответ. Попробуй ещё раз.');
  return text;
}
