import type { Task } from '../data/types';

/**
 * Наставник: локальный сократический разбор (работает офлайн) и
 * опциональный AI-диалог через любой OpenAI-совместимый endpoint.
 * Ключ и адрес хранятся только на устройстве пользователя.
 */

const CONFIG_KEY = 'gym1543-start:ai';
const SESSION_KEY = 'gym1543-start:ai-session';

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

/** Допустимый адрес API: https:// или локальный Ollama на localhost/127.0.0.1. */
export function isValidApiUrl(url: string): boolean {
  const s = url.trim();
  if (!s) return false;
  try {
    const u = new URL(s);
    if (u.protocol === 'https:') return true;
    if (u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function parseConfig(raw: string | null): MentorConfig | null {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw) as Partial<MentorConfig>;
    return {
      apiUrl: typeof obj.apiUrl === 'string' && obj.apiUrl ? obj.apiUrl : DEFAULT_MENTOR_CONFIG.apiUrl,
      apiKey: typeof obj.apiKey === 'string' ? obj.apiKey : '',
      model: typeof obj.model === 'string' && obj.model ? obj.model : DEFAULT_MENTOR_CONFIG.model,
    };
  } catch {
    return null;
  }
}

export function isSessionOnlyAi(): boolean {
  try {
    const c = parseConfig(sessionStorage.getItem(SESSION_KEY));
    return Boolean(c && c.apiKey);
  } catch {
    return false;
  }
}

export function loadMentorConfig(): MentorConfig {
  try {
    const session = parseConfig(sessionStorage.getItem(SESSION_KEY));
    if (session && session.apiKey) return session;
    return parseConfig(localStorage.getItem(CONFIG_KEY)) ?? { ...DEFAULT_MENTOR_CONFIG };
  } catch {
    return { ...DEFAULT_MENTOR_CONFIG };
  }
}

/** sessionOnly=true — ключ живёт только до закрытия вкладки (sessionStorage). */
export function saveMentorConfig(cfg: MentorConfig, sessionOnly = false): void {
  try {
    if (sessionOnly) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(cfg));
      localStorage.setItem(CONFIG_KEY, JSON.stringify({ ...cfg, apiKey: '' }));
    } else {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // приватный режим — настройки просто не сохранятся
  }
}

export function isAiConfigured(cfg: MentorConfig): boolean {
  return Boolean(cfg.apiKey.trim() && cfg.apiUrl.trim() && cfg.model.trim());
}

export type ChatContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | ChatContentPart[];
}

// ── Лимит запросов к AI в день (защита от лишних расходов) ──
export const AI_DAILY_LIMIT = 40;
const USAGE_KEY = 'gym1543-start:ai-usage';

function todayKey(now: number = Date.now()): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function loadAiUsage(now: number = Date.now()): { date: string; count: number } {
  try {
    const raw = localStorage.getItem(USAGE_KEY);
    if (!raw) return { date: todayKey(now), count: 0 };
    const obj = JSON.parse(raw) as { date?: string; count?: number };
    if (obj.date !== todayKey(now)) return { date: todayKey(now), count: 0 };
    return { date: obj.date, count: typeof obj.count === 'number' ? obj.count : 0 };
  } catch {
    return { date: todayKey(now), count: 0 };
  }
}

export function canUseAi(now: number = Date.now()): boolean {
  return loadAiUsage(now).count < AI_DAILY_LIMIT;
}

export function recordAiUse(now: number = Date.now()): void {
  try {
    const u = loadAiUsage(now);
    localStorage.setItem(USAGE_KEY, JSON.stringify({ date: u.date, count: u.count + 1 }));
  } catch {
    // ignore
  }
}

// ── История AI-диалога по задачам ──
const CHAT_KEY = 'gym1543-start:ai-chat';

export function loadAiChat(taskId: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_KEY);
    if (!raw) return [];
    const map = JSON.parse(raw) as Record<string, ChatMessage[]>;
    const list = Array.isArray(map[taskId]) ? map[taskId] : [];
    return list.filter((m) => m && (m.role === 'user' || m.role === 'assistant')).slice(-20);
  } catch {
    return [];
  }
}

export function saveAiChat(taskId: string, messages: ChatMessage[]): void {
  try {
    const raw = localStorage.getItem(CHAT_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, ChatMessage[]>) : {};
    map[taskId] = messages.slice(-20);
    const keys = Object.keys(map);
    if (keys.length > 12) {
      for (const k of keys.slice(0, keys.length - 12)) delete map[k];
    }
    localStorage.setItem(CHAT_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

/** Проверка простых арифметических равенств в тексте доказательства. */
export function checkSimpleArithmetic(text: string): { checked: number; wrong: string[] } {
  const re = /(-?\d+(?:[.,]\d+)?)\s*([+\-−*·:/])\s*(-?\d+(?:[.,]\d+)?)\s*=\s*(-?\d+(?:[.,]\d+)?)/g;
  let m: RegExpExecArray | null;
  let checked = 0;
  const wrong: string[] = [];
  while ((m = re.exec(text)) !== null) {
    const a = Number(m[1].replace(',', '.'));
    const b = Number(m[3].replace(',', '.'));
    const c = Number(m[4].replace(',', '.'));
    if (![a, b, c].every(Number.isFinite)) continue;
    const op = m[2];
    let val: number;
    if (op === '+') val = a + b;
    else if (op === '-' || op === '−') val = a - b;
    else if (op === '*' || op === '·') val = a * b;
    else {
      if (b === 0) continue;
      val = a / b;
    }
    checked += 1;
    if (Math.abs(val - c) > 1e-6) wrong.push(`${m[0]} (должно быть ${Number(val.toFixed(4))})`);
  }
  return { checked, wrong };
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

  const arith = checkSimpleArithmetic(clean);
  if (arith.checked > 0) {
    checks.push({
      label: 'Простые арифметические равенства в тексте верны',
      ok: arith.wrong.length === 0,
    });
  }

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
  if (arith.wrong.length > 0) {
    feedback.push(`Проверь вычисления: ${arith.wrong.slice(0, 3).join('; ')}.`);
  }
  if (task.kind === 'open' && task.open?.criteria.length) {
    feedback.push('Открой эталон и проверь себя по каждому пункту чек-листа.');
  }
  if (score === 'ok') feedback.push('Хорошо: структура доказательства полная. Сверься с эталоном и проверь детали.');

  return { score, checks, feedback };
}

/** Системный промпт для AI-наставника: сократический стиль, без готового ответа. */
export function buildSystemPrompt(task: Task, context?: string): string {
  return [
    'Ты — доброжелательный репетитор по математике и физике, готовишь ученика 7 класса к поступлению в 8 класс гимназии 1543.',
    'Веди диалог сократически: не давай готовый ответ сразу, задавай наводящие вопросы, хвали за верный шаг, мягко указывай на ошибку и подсказывай, где её искать.',
    'Отвечай по-русски, коротко (3–5 предложений), простым языком. Если ученик просит готовое решение — сначала спроси, что он уже пробовал, и предложи следующий шаг.',
    'Опирайся на проверенный эталон ниже, не придумывай другие ответы.',
    context ? `Контекст ученика: ${context}` : '',
    `Задача: ${task.prompt}`,
    `Верный ответ: ${task.answerDisplay}`,
    `Эталонное решение: ${task.solution.map((s, i) => `${i + 1}) ${s.action} (${s.why})`).join(' ')}`,
    `Главная идея: ${task.takeaway}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** Запрос к OpenAI-совместимому API. Бросает Error с понятным текстом при сбое. */
const AI_REQUEST_TIMEOUT_MS = 30000;

export async function askAi(
  cfg: MentorConfig,
  messages: ChatMessage[],
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  if (!isAiConfigured(cfg)) {
    throw new Error('AI-наставник не подключён: укажи API-ключ и модель в настройках.');
  }
  if (!isValidApiUrl(cfg.apiUrl)) {
    throw new Error(
      'Недопустимый адрес API: нужен https:// (или http://localhost / http://127.0.0.1 для Ollama).',
    );
  }
  let res: Response;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);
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
      signal: controller.signal,
    });
  } catch {
    if (controller.signal.aborted) {
      throw new Error('AI-сервис не ответил за 30 секунд. Проверь интернет и попробуй ещё раз или продолжай в локальном режиме.');
    }
    throw new Error(
      'Не удалось связаться с AI-сервисом. Проверь интернет и адрес API или продолжай в локальном режиме.',
    );
  } finally {
    clearTimeout(timer);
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

/**
 * AI-ответ со стримингом (SSE). Если сервис вернул обычный JSON — работает
 * как askAi. onDelta вызывается по мере поступления текста.
 */
export async function askAiStream(
  cfg: MentorConfig,
  messages: ChatMessage[],
  onDelta: (chunk: string) => void,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  if (!isAiConfigured(cfg)) {
    throw new Error('AI-наставник не подключён: укажи API-ключ и модель в настройках.');
  }
  if (!isValidApiUrl(cfg.apiUrl)) {
    throw new Error(
      'Недопустимый адрес API: нужен https:// (или http://localhost / http://127.0.0.1 для Ollama).',
    );
  }
  let res: Response;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);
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
        stream: true,
      }),
      signal: controller.signal,
    });
  } catch {
    if (controller.signal.aborted) {
      throw new Error('AI-сервис не ответил за 30 секунд. Проверь интернет и попробуй ещё раз или продолжай в локальном режиме.');
    }
    throw new Error(
      'Не удалось связаться с AI-сервисом. Проверь интернет и адрес API или продолжай в локальном режиме.',
    );
  } finally {
    clearTimeout(timer);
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
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('text/event-stream') || !res.body) {
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('AI-сервис вернул пустой ответ. Попробуй ещё раз.');
    onDelta(text);
    return text;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const s = line.trim();
      if (!s.startsWith('data:')) continue;
      const payload = s.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const j = JSON.parse(payload) as {
          choices?: { delta?: { content?: string }; message?: { content?: string } }[];
        };
        const delta = j.choices?.[0]?.delta?.content ?? j.choices?.[0]?.message?.content ?? '';
        if (delta) {
          full += delta;
          onDelta(delta);
        }
      } catch {
        // неполный JSON в потоке — пропускаем
      }
    }
  }
  if (!full.trim()) throw new Error('AI-сервис вернул пустой ответ. Попробуй ещё раз.');
  return full;
}
