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
  let userRequestedRefresh = false;
  let swRegistration: ServiceWorkerRegistration | null = null;
  let latestRemoteVersion: string | null = null;

  const safeReload = () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  };

  const waitForWaitingWorker = (
    reg: ServiceWorkerRegistration,
    timeoutMs = 3500
  ): Promise<ServiceWorker | null> => {
    if (reg.waiting) return Promise.resolve(reg.waiting);
    const installing = reg.installing;
    if (!installing) return Promise.resolve(null);

    return new Promise((resolve) => {
      let settled = false;
      const finish = (worker: ServiceWorker | null) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(worker);
      };
      const timer = window.setTimeout(() => {
        finish(reg.waiting || null);
      }, timeoutMs);

      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed') {
          finish(reg.waiting || installing);
        } else if (installing.state === 'redundant') {
          finish(reg.waiting || null);
        }
      });
    });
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
      userRequestedRefresh = true;
      try {
        const reg =
          swRegistration ||
          ('serviceWorker' in navigator
            ? await navigator.serviceWorker.getRegistration('/')
            : undefined);

        let worker = waitingWorker || reg?.waiting || null;
        if (!worker && reg) {
          await reg.update().catch(() => {});
          worker = reg.waiting || (await waitForWaitingWorker(reg, 3500));
        }

        if (worker) {
          worker.postMessage({type: 'SKIP_WAITING'});
          // Safety fallback in case controllerchange does not fire promptly in some WebViews
          window.setTimeout(safeReload, 1800);
          return;
        }

        // Fallback if detected via /version.json without a waiting SW yet:
        // clear stale CacheStorage buckets (NEVER touching localStorage) and hard reload cleanly.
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
          await swRegistration.update().catch(() => {});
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

  const forceSyncLatest = async (): Promise<void> => {
    userRequestedRefresh = true;
    try {
      const reg =
        swRegistration ||
        ('serviceWorker' in navigator
          ? await navigator.serviceWorker.getRegistration('/')
          : undefined);
      if (reg) {
        await reg.update().catch(() => {});
        const waiting = reg.waiting || (await waitForWaitingWorker(reg, 2500));
        if (waiting) {
          waiting.postMessage({type: 'SKIP_WAITING'});
          window.setTimeout(safeReload, 1500);
          return;
        }
      }
      // Clear only CacheStorage app buckets (NEVER touch localStorage game saves!)
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => k.startsWith('fafa-bakery-'))
            .map((k) => caches.delete(k))
        );
      }
    } catch {
      // Safe reload fallback
    }
    safeReload();
  };

  window.__FAFA_CHECK_UPDATES__ = checkAllUpdates;
  window.__FAFA_FORCE_SYNC__ = forceSyncLatest;

  try {
    if ('serviceWorker' in navigator) {
      const hadControllerAtBoot = Boolean(navigator.serviceWorker.controller);

      // Reload automatically when a new service worker takes control after an upgrade
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadControllerAtBoot || userRequestedRefresh) {
          safeReload();
        }
      });

      navigator.serviceWorker
        .register('/sw.js', {scope: '/', updateViaCache: 'none'})
        .then((registration) => {
          swRegistration = registration;

          const attachUpdateFoundListener = (reg: ServiceWorkerRegistration) => {
            reg.addEventListener('updatefound', () => {
              const installing = reg.installing;
              if (!installing) return;
              installing.addEventListener('statechange', () => {
                if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                  announceUpdate(reg.waiting || installing, latestRemoteVersion);
                }
              });
            });
          };

          attachUpdateFoundListener(registration);

          // If an updated worker is already waiting, immediately surface the Refresh banner
          if (registration.waiting && navigator.serviceWorker.controller) {
            announceUpdate(registration.waiting, latestRemoteVersion);
          }

          // Re-check for updated Vercel builds when PWA resumes (visibility, focus, pageshow), comes online, or every 2 minutes
          const onResumeOrOnline = () => {
            if (navigator.onLine) {
              void checkAllUpdates();
            }
          };
          window.addEventListener('online', onResumeOrOnline);
          window.addEventListener('focus', onResumeOrOnline);
          window.addEventListener('pageshow', (ev) => {
            if (ev.persisted || document.visibilityState === 'visible') {
              onResumeOrOnline();
            }
          });
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
              onResumeOrOnline();
            }
          });
          window.setInterval(() => {
            if (document.visibilityState === 'visible' && navigator.onLine) {
              void checkAllUpdates();
            }
          }, 120_000);

          // Run an immediate non-blocking SW update + version check shortly after boot
          window.setTimeout(() => {
            if (navigator.onLine) {
              void checkAllUpdates();
            }
          }, 1500);
        })
        .catch(() => {
          // Even if SW is unavailable in a restricted frame, /version.json still works
          window.setTimeout(() => {
            if (navigator.onLine) {
              void checkRemoteVersion();
            }
          }, 3000);
        });
    }
  } catch {
    // Ignore SecurityError when third-party storage/SW access is restricted
  }
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    registerServiceWorker();
  } else {
    window.addEventListener('DOMContentLoaded', registerServiceWorker, {once: true});
  }
}
