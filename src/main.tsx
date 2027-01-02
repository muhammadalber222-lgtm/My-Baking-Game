import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {APP_VERSION, UpdateCheckResult} from './game/version';
import './index.css';

// Mark app shell booted, publish active build version, and remove inline offline boot-recovery fallback immediately
if (typeof window !== 'undefined') {
  window.__FAFA_APP_READY__ = true;
  window.__FAFA_APP_VERSION__ = APP_VERSION;
  document.getElementById('fafa-boot-recovery')?.remove();
}

createRoot(document.getElementById('root')!).render(<App />);

// Dual-layer PWA Update Lifecycle:
// 1. Service Worker lifecycle (`updateViaCache: 'none'`, `waiting`, `updatefound`, `SKIP_WAITING`, `controllerchange`)
// 2. `/version.json` deploy probe (`cache: 'no-store'`) so GitHub -> Vercel deploys are caught promptly without reinstalling.
function registerServiceWorker(): void {
  if (typeof window === 'undefined') return;

  let reloading = false;
  let swRegistration: ServiceWorkerRegistration | null = null;
  let latestRemoteVersion: string | null = null;

  const safeReload = () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  };

  const announceUpdate = (
    waitingWorker: ServiceWorker | null,
    nextVersion?: string | null
  ) => {
    if (nextVersion) {
      latestRemoteVersion = nextVersion;
    }
    window.__FAFA_SW_UPDATE_READY__ = true;
    window.__FAFA_LATEST_VERSION__ = latestRemoteVersion;
    window.__FAFA_APPLY_SW_UPDATE__ = async () => {
      try {
        const reg =
          swRegistration ||
          ('serviceWorker' in navigator
            ? await navigator.serviceWorker.getRegistration('/')
            : undefined);
        const worker = waitingWorker || reg?.waiting || null;
        if (worker) {
          worker.postMessage({type: 'SKIP_WAITING'});
          // Safety fallback in case controllerchange does not fire promptly in some WebViews
          window.setTimeout(safeReload, 1500);
          return;
        }
        // Fallback when detected via /version.json before SW finished installing:
        // force SW update check, clear stale app caches (NEVER touching localStorage), then reload cleanly
        if (reg) {
          await reg.update().catch(() => {});
          const refreshedWaiting = reg.waiting as ServiceWorker | null;
          if (refreshedWaiting) {
            refreshedWaiting.postMessage({type: 'SKIP_WAITING'});
            window.setTimeout(safeReload, 1500);
            return;
          }
        }
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter((k) => k.startsWith('fafa-bakery-'))
              .map((k) => caches.delete(k))
          );
        }
      } catch {
        // Proceed to safe reload even if Cache/SW APIs are restricted
      }
      safeReload();
    };
    window.dispatchEvent(
      new CustomEvent('fafa-sw-update-available', {
        detail: {version: latestRemoteVersion},
      })
    );
  };

  const checkRemoteVersion = async (): Promise<UpdateCheckResult> => {
    // Skip remote version mismatch checks in local dev server mode
    if (APP_VERSION.endsWith('-dev')) {
      return {
        updateAvailable: Boolean(window.__FAFA_SW_UPDATE_READY__),
        latestVersion: latestRemoteVersion,
      };
    }
    try {
      const res = await fetch(`/version.json?t=${Date.now()}`, {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!res.ok) {
        return {
          updateAvailable: Boolean(window.__FAFA_SW_UPDATE_READY__),
          latestVersion: latestRemoteVersion,
        };
      }
      const data = (await res.json()) as {version?: string};
      const remoteVer = typeof data?.version === 'string' ? data.version.trim() : '';
      if (remoteVer && remoteVer !== APP_VERSION && !remoteVer.endsWith('-dev')) {
        latestRemoteVersion = remoteVer;
        if (swRegistration) {
          swRegistration.update().catch(() => {});
        }
        announceUpdate(swRegistration?.waiting ?? null, remoteVer);
        return {updateAvailable: true, latestVersion: remoteVer};
      }
      return {
        updateAvailable: Boolean(window.__FAFA_SW_UPDATE_READY__),
        latestVersion: remoteVer || APP_VERSION,
      };
    } catch {
      return {
        updateAvailable: Boolean(window.__FAFA_SW_UPDATE_READY__),
        latestVersion: latestRemoteVersion,
      };
    }
  };

  const checkAllUpdates = async (): Promise<UpdateCheckResult> => {
    try {
      if (swRegistration) {
        await swRegistration.update().catch(() => {});
        if (swRegistration.waiting && navigator.serviceWorker.controller) {
          announceUpdate(swRegistration.waiting, latestRemoteVersion);
        }
      }
    } catch {
      // Ignore SW update check errors offline
    }
    return checkRemoteVersion();
  };

  window.__FAFA_CHECK_UPDATES__ = checkAllUpdates;

  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        safeReload();
      });

      navigator.serviceWorker
        .register('/sw.js', {scope: '/', updateViaCache: 'none'})
        .then((registration) => {
          swRegistration = registration;

          // If an updated worker is already waiting, invite the user to refresh smoothly
          if (registration.waiting && navigator.serviceWorker.controller) {
            announceUpdate(registration.waiting, latestRemoteVersion);
          }

          // Detect newly built bundles installing in the background
          registration.addEventListener('updatefound', () => {
            const installing = registration.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                announceUpdate(registration.waiting || installing, latestRemoteVersion);
              }
            });
          });

          // Re-check for updated app-shell bundles when connectivity returns, tab/PWA resumes, or every 3 minutes
          const onResumeOrOnline = () => {
            void checkAllUpdates();
          };
          window.addEventListener('online', onResumeOrOnline);
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
              onResumeOrOnline();
            }
          });
          window.setInterval(() => {
            if (document.visibilityState === 'visible' && navigator.onLine) {
              void checkAllUpdates();
            }
          }, 180_000);

          // Run an initial non-blocking version probe shortly after boot
          window.setTimeout(() => {
            if (navigator.onLine) {
              void checkRemoteVersion();
            }
          }, 3000);
        })
        .catch(() => {
          // Even if SW is unavailable in a restricted frame, /version.json still works
          window.setTimeout(() => {
            if (navigator.onLine) {
              void checkRemoteVersion();
            }
          }, 4000);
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
    window.addEventListener('load', registerServiceWorker, {once: true});
  }
}
