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

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>,
  );
}
