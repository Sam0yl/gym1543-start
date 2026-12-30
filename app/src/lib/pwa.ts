/**
 * Безопасное обновление PWA: новая версия не перезагружает страницу
 * автоматически (можно потерять ввод в пробнике), а показывает плашку.
 */

type UpdateFn = (reloadPage?: boolean) => Promise<void>;

let updateFn: UpdateFn | null = null;

export function setUpdateFn(fn: UpdateFn): void {
  updateFn = fn;
}

export function applyUpdate(): void {
  if (updateFn) {
    void updateFn(true);
  } else {
    window.location.reload();
  }
}

export const UPDATE_AVAILABLE_EVENT = 'gym1543:update-available';

export function notifyUpdateAvailable(): void {
  window.dispatchEvent(new Event(UPDATE_AVAILABLE_EVENT));
}
