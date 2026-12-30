/**
 * Черновики ввода: переживают перезагрузку страницы (sessionStorage),
 * чтобы набранный ответ или текст доказательства не пропадал.
 */

const PREFIX = 'gym1543:draft:';

export function loadDraft(key: string): string {
  try {
    return sessionStorage.getItem(PREFIX + key) ?? '';
  } catch {
    return '';
  }
}

export function saveDraft(key: string, value: string): void {
  try {
    if (value) sessionStorage.setItem(PREFIX + key, value);
    else sessionStorage.removeItem(PREFIX + key);
  } catch {
    // приватный режим / переполнение — просто не сохраняем черновик
  }
}

export function clearDraft(key: string): void {
  try {
    sessionStorage.removeItem(PREFIX + key);
  } catch {
    // ignore
  }
}
