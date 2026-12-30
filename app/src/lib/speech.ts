/** Озвучка условий и голосовой ввод (Web Speech API) с мягким фолбэком. */

/** Убирает LaTeX-разметку, чтобы текст условия нормально читался вслух. */
export function plainTextForSpeech(text: string): string {
  return text
    .replace(/\$\$?([^$]+)\$\$?/g, (_m, expr: string) =>
      expr
        .replace(/\\dfrac\{([^}]*)\}\{([^}]*)\}/g, '$1 делить на $2')
        .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1 делить на $2')
        .replace(/\\cdot/g, ' умножить на ')
        .replace(/\\times/g, ' умножить на ')
        .replace(/\\div/g, ' разделить на ')
        .replace(/\\le/g, ' меньше или равно ')
        .replace(/\\ge/g, ' больше или равно ')
        .replace(/\\ne/g, ' не равно ')
        .replace(/\\approx/g, ' примерно ')
        .replace(/\\parallel/g, ' параллельно ')
        .replace(/\\perp/g, ' перпендикулярно ')
        .replace(/\\angle/g, ' угол ')
        .replace(/\\triangle/g, ' треугольник ')
        .replace(/\\circ/g, ' градусов ')
        .replace(/\\rho/g, ' ро ')
        .replace(/\\text\{([^}]*)\}/g, '$1')
        .replace(/\\[a-zA-Z]+/g, ' ')
        .replace(/[{}]/g, '')
        .replace(/\^(\d)/g, ' в степени $1')
        .replace(/_(\d)/g, ' $1'),
    )
    .replace(/\s+/g, ' ')
    .trim();
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speak(text: string): boolean {
  if (!isSpeechSynthesisSupported()) return false;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(plainTextForSpeech(text));
    u.lang = 'ru-RU';
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeak(): void {
  try {
    if (isSpeechSynthesisSupported()) window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isDictationSupported(): boolean {
  return getRecognitionCtor() !== null;
}

/**
 * Запускает распознавание русской речи. Возвращает функцию остановки.
 * Если API недоступно — вызывает onError с понятным сообщением.
 */
export function startDictation(
  onResult: (text: string) => void,
  onError: (message: string) => void,
  onEnd?: () => void,
): () => void {
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    onError('Голосовой ввод не поддерживается этим браузером — надиктуй текст или напечатай его.');
    onEnd?.();
    return () => {};
  }
  try {
    const rec = new Ctor();
    rec.lang = 'ru-RU';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (ev) => {
      const parts: string[] = [];
      for (let i = 0; i < ev.results.length; i++) {
        const alt = ev.results[i][0];
        if (alt?.transcript) parts.push(alt.transcript);
      }
      const text = parts.join(' ').trim();
      if (text) onResult(text);
    };
    rec.onerror = (ev) => {
      onError(
        ev.error === 'not-allowed'
          ? 'Нет доступа к микрофону. Разреши его в браузере или напечатай ответ.'
          : 'Не удалось распознать речь. Попробуй ещё раз или напечатай ответ.',
      );
    };
    rec.onend = () => onEnd?.();
    rec.start();
    return () => {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    };
  } catch {
    onError('Не удалось запустить голосовой ввод. Напечатай ответ.');
    onEnd?.();
    return () => {};
  }
}
