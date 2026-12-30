/**
 * Бесплатные и условно-бесплатные варианты подключения AI-наставника
 * и ссылки, где получить ключи/токены. Все данные — открытые инструкции,
 * ключи пользователь вводит сам; приложение ничего не пересылает само.
 */

export interface AiProviderPreset {
  id: string;
  name: string;
  /** Коротко: почему бесплатно / что нужно */
  freeNote: string;
  apiUrl: string;
  model: string;
  /** Где получить ключ */
  keyUrl: string;
  keyLabel: string;
  /** Что написать в поле ключа, если регистрация не нужна (локальный сервер) */
  keyPlaceholder?: string;
  steps: string[];
}

export const AI_PROVIDERS: AiProviderPreset[] = [
  {
    id: 'openrouter',
    name: 'OpenRouter',
    freeNote:
      'Есть бесплатные модели с суффиксом :free (лимиты по числу запросов в день). Один ключ — доступ к разным моделям.',
    apiUrl: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'meta-llama/llama-3.3-70b-instruct:free',
    keyUrl: 'https://openrouter.ai/keys',
    keyLabel: 'openrouter.ai/keys',
    steps: [
      'Зарегистрируйся на openrouter.ai (можно через Google).',
      'Открой openrouter.ai/keys → «Create Key» → скопируй ключ вида sk-or-v1-…',
      'Вставь ключ в поле «API-ключ» ниже. Адрес и модель уже подставятся кнопкой «Подставить».',
      'Если выбранная модель стала платной или устарела — открой openrouter.ai/models, включи фильтр «Free» и скопируй id модели с :free.',
    ],
  },
  {
    id: 'groq',
    name: 'Groq Cloud',
    freeNote: 'Бесплатный тариф для личного использования: быстрые открытые модели, ограничение по запросам в минуту/день.',
    apiUrl: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'llama-3.3-70b-versatile',
    keyUrl: 'https://console.groq.com/keys',
    keyLabel: 'console.groq.com/keys',
    steps: [
      'Зарегистрируйся в console.groq.com (Google-аккаунт или почта).',
      'Открой console.groq.com/keys → «Create API Key» → скопируй ключ вида gsk_…',
      'Вставь ключ ниже и нажми «Подставить» для адреса и модели Groq.',
      'Модель можно сменить на другую из списка console.groq.com/docs/models.',
    ],
  },
  {
    id: 'gemini',
    name: 'Google Gemini (AI Studio)',
    freeNote: 'Бесплатный тариф Google AI Studio: ключ создаётся в пару кликов, есть совместимый с OpenAI адрес.',
    apiUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    model: 'gemini-2.0-flash',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyLabel: 'aistudio.google.com/apikey',
    steps: [
      'Открой aistudio.google.com/apikey и войди в Google-аккаунт.',
      'Нажми «Create API key» → скопируй ключ вида AIza…',
      'Вставь ключ ниже и нажми «Подставить» для адреса и модели Gemini.',
      'Лимиты бесплатного тарифа зависят от региона и модели — смотри их в AI Studio.',
    ],
  },
  {
    id: 'ollama',
    name: 'Ollama (локально, без регистрации)',
    freeNote: 'Полностью бесплатно и без интернета: модель работает на твоём компьютере. Нужно один раз установить Ollama.',
    apiUrl: 'http://localhost:11434/v1/chat/completions',
    model: 'llama3.2',
    keyUrl: 'https://ollama.com/download',
    keyLabel: 'ollama.com/download',
    keyPlaceholder: 'ollama',
    steps: [
      'Скачай и установи Ollama с ollama.com/download (Windows, macOS, Linux).',
      'В терминале выполни: ollama pull llama3.2 (или другую модель с ollama.com/library).',
      'В поле «API-ключ» напиши любое слово, например ollama (локальный сервер ключ не проверяет).',
      'Нажми «Подставить» — адрес и модель Ollama заполнятся сами. Работает только на этом компьютере.',
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI (платно, по желанию)',
    freeNote: 'Бесплатного тарифа нет — оплата по мере использования. Подходит, если уже есть ключ OpenAI.',
    apiUrl: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini',
    keyUrl: 'https://platform.openai.com/api-keys',
    keyLabel: 'platform.openai.com/api-keys',
    steps: [
      'Войди в platform.openai.com и пополни баланс (минимум несколько долларов).',
      'Открой platform.openai.com/api-keys → «Create new secret key» → скопируй ключ sk-…',
      'Вставь ключ ниже и нажми «Подставить» для адреса и модели OpenAI.',
    ],
  },
];

export const GITHUB_TOKEN_URL =
  'https://github.com/settings/tokens/new?scopes=gist&description=1543-start';
export const GITHUB_FINE_GRAINED_TOKEN_URL =
  'https://github.com/settings/personal-access-tokens/new';
export const GITHUB_TOKENS_PAGE = 'https://github.com/settings/tokens';

export const GITHUB_TOKEN_STEPS = [
  'Войди в свой аккаунт GitHub (бесплатный).',
  'Открой ссылку «Создать токен с правом gist» — GitHub сразу откроет форму классического токена с галочкой gist.',
  'Придумай имя (например, 1543-start), срок действия — любой удобный (можно 90 дней или без срока) и нажми «Generate token».',
  'Скопируй токен вида ghp_… — он показывается один раз. Вставь его в поле «Токен GitHub» ниже и сохрани.',
  'Альтернатива — fine-grained token: в настройках доступа выбери только «Gists: Read and write».',
  'На первом устройстве нажми «Сохранить в облако» на экране «Сегодня» — появится id гиста. Скопируй его на второе устройство вместе с токеном и нажми там «Загрузить из облака».',
  'Токен хранится только в этом браузере (localStorage) и отправляется только на api.github.com. Его можно отозвать в любой момент на github.com/settings/tokens.',
];
