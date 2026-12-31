/**
 * Простой hash-роутер для deep links и кнопки «Назад» браузера:
 * #/today, #/task/an-A1-1, #/module/B1, #/mock/mock-1, #/mentor/an-A1-1.
 */

export interface Route {
  screen: string;
  param?: string;
}

const SIMPLE_SCREENS = new Set([
  'welcome',
  'today',
  'mastery',
  'practice',
  'review',
  'plan',
  'results',
  'review-queue',
  'journal',
  'mocks',
  'oral',
  'tutor',
  'print',
  'report',
  'settings',
  'russian',
  'theory',
  'exam',
  'parent',
  'search',
  'mentor',
  'admission',
  'hub-learn',
  'hub-exam',
  'hub-progress',
  'hub-more',
  'dynamics',
]);

export interface HashState {
  screen: string;
  taskId?: string | null;
  moduleSkill?: string | null;
  mockId?: string | null;
  mentorTaskId?: string | null;
}

export function buildHash(s: HashState): string {
  if (s.screen === 'practice-run' && s.taskId) {
    return `#/task/${encodeURIComponent(s.taskId)}`;
  }
  if (s.screen === 'module' && s.moduleSkill) {
    return `#/module/${encodeURIComponent(s.moduleSkill)}`;
  }
  if (s.screen === 'mock' && s.mockId) {
    return `#/mock/${encodeURIComponent(s.mockId)}`;
  }
  if (s.screen === 'mentor' && s.mentorTaskId) {
    return `#/mentor/${encodeURIComponent(s.mentorTaskId)}`;
  }
  if (SIMPLE_SCREENS.has(s.screen)) return `#/${s.screen}`;
  return '#/welcome';
}

export function parseHash(hash: string): Route | null {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) return null;
  const [head, ...rest] = clean.split('/');
  const param = rest.length ? decodeURIComponent(rest.join('/')) : undefined;
  if (head === 'task' && param) return { screen: 'practice-run', param };
  if (head === 'module' && param) return { screen: 'module', param };
  if (head === 'mock' && param) return { screen: 'mock', param };
  if (head === 'mentor' && param) return { screen: 'mentor', param };
  if (head === 'mentor') return { screen: 'mentor' };
  if (SIMPLE_SCREENS.has(head)) return { screen: head };
  return null;
}
