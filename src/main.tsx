import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    __FAFA_APP_READY__?: boolean;
    __FAFA_SW_UPDATE_READY__?: boolean;
    __FAFA_APPLY_SW_UPDATE__?: () => void;
  }
}

// Mark app shell booted and remove the inline offline boot-recovery fallback immediately
if (typeof window !== 'undefined') {
  window.__FAFA_APP_READY__ = true;
  document.getElementById('fafa-boot-recovery')?.remove();
}

createRoot(document.getElementById('root')!).render(<App />);

// Register Service Worker safely after load with updateViaCache: 'none' and surface Update Available notices cleanly
function registerServiceWorker(): void {
  try {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading) return;
        reloading = true;
        window.location.reload();
      });

      const announceUpdate = (waitingWorker: ServiceWorker | null) => {
        if (!waitingWorker) return;
        window.__FAFA_SW_UPDATE_READY__ = true;
        window.__FAFA_APPLY_SW_UPDATE__ = () => {
          waitingWorker.postMessage({ type: 'SKIP_WAITING' });
        };
        window.dispatchEvent(new CustomEvent('fafa-sw-update-available'));
      };

      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((registration) => {
          // If an updated worker is already waiting, invite the user to refresh smoothly
          if (registration.waiting && navigator.serviceWorker.controller) {
            announceUpdate(registration.waiting);
          }

          // Detect newly built bundles installing in the background
          registration.addEventListener('updatefound', () => {
            const installing = registration.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                announceUpdate(registration.waiting || installing);
              }
            });
          });

          // Re-check for updated app-shell bundles when connectivity returns or tab becomes active
          const checkForUpdates = () => {
            registration.update().catch(() => {});
          };
          window.addEventListener('online', checkForUpdates);
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
              checkForUpdates();
            }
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
