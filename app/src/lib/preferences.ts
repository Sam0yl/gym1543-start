/** Настройки внешнего вида: тёмная тема и крупный шрифт (localStorage). */

export type Theme = 'light' | 'dark';
export type FontSize = 'normal' | 'large';

export interface Prefs {
  theme: Theme;
  font: FontSize;
}

const KEY = 'gym1543-start:prefs';

export function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { theme: 'light', font: 'normal' };
    const obj = JSON.parse(raw) as Partial<Prefs>;
    return {
      theme: obj.theme === 'dark' ? 'dark' : 'light',
      font: obj.font === 'large' ? 'large' : 'normal',
    };
  } catch {
    return { theme: 'light', font: 'normal' };
  }
}

export function applyPrefs(prefs: Prefs): void {
  try {
    document.documentElement.dataset.theme = prefs.theme;
    document.documentElement.dataset.font = prefs.font;
  } catch {
    // ignore
  }
}

export function savePrefs(prefs: Prefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
  applyPrefs(prefs);
}
