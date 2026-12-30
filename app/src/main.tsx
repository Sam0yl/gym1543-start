import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { initInstallPrompt } from './lib/install';
import { applyPrefs, loadPrefs } from './lib/preferences';
import { notifyUpdateAvailable, setUpdateFn } from './lib/pwa';
import './styles.css';

applyPrefs(loadPrefs());
initInstallPrompt();

// Безопасное обновление PWA: не перезагружаем страницу молча (можно прервать
// пробник или ввод), а показываем плашку «Доступна новая версия».
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    notifyUpdateAvailable();
  },
  onRegisteredSW(_swUrl, registration) {
    if (registration) {
      window.setInterval(() => {
        void registration.update();
      }, 60 * 60 * 1000);
    }
  },
});
setUpdateFn(updateSW);

// Skip-link не должен менять hash (иначе ломается hash-роутинг): просто фокусируем main
document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement | null;
  const link = target?.closest?.('.a11y-skip-link') as HTMLAnchorElement | null;
  if (!link) return;
  e.preventDefault();
  const main = document.querySelector('main');
  if (main) {
    if (!main.id) main.id = 'main';
    main.setAttribute('tabindex', '-1');
    main.focus({ preventScroll: true });
    main.scrollIntoView({ block: 'start' });
  }
});

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>,
  );
}
