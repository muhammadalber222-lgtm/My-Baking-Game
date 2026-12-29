import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    __FAFA_APP_READY__?: boolean;
  }
}

// Mark app shell booted and remove the inline offline boot-recovery fallback immediately
if (typeof window !== 'undefined') {
  window.__FAFA_APP_READY__ = true;
  document.getElementById('fafa-boot-recovery')?.remove();
}

createRoot(document.getElementById('root')!).render(<App />);

// Register Service Worker safely after load with updateViaCache: 'none' so updated precache builds activate promptly
function registerServiceWorker(): void {
  try {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((registration) => {
          // If a waiting worker exists from a previous broken cache, ask it to take over cleanly
          if (registration.waiting) {
            registration.waiting.postMessage({ type: 'SKIP_WAITING' });
          }

          // Re-check for updated app-shell bundles whenever connectivity returns
          window.addEventListener('online', () => {
            registration.update().catch(() => {});
          });
        })
        .catch(() => {
          // Silently ignore SW registration errors in restricted shared-app frames or WebViews
        });
    }
  } catch {
    // Ignore SecurityError when third-party storage/SW access is restricted
  }
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'complete') {
    registerServiceWorker();
  } else {
    window.addEventListener('load', registerServiceWorker, { once: true });
  }
}
