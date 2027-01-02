import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  RefreshCw,
  Share,
  Smartphone,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'full') {
      return (
        <div className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Fafa Bakery App Installed</span>
        </div>
      );
    }
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        // Keep button available without nagging
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'full' ? (
        <button
          type="button"
          onClick={() => void handleInstallClick()}
          className="w-full min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-[#1F8A5B] hover:bg-[#176E48] active:scale-[0.98] rounded-xl shadow-sm transition-all cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{isInstallable ? 'Install Fafa Bakery App' : 'Install App on Device'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleInstallClick()}
          aria-label="Install Fafa Bakery App"
          title="Install Fafa Bakery App for offline play"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 bg-[#1F8A5B] hover:bg-[#176E48] active:scale-[0.97] text-white rounded-xl px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-bold transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span className="sm:hidden">Install</span>
          <span className="hidden sm:inline">{isInstallable ? 'Install App' : 'Install'}</span>
        </button>
      )}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] safe-area-pad p-4"
        >
          <div className="modal-enter w-full max-w-sm rounded-2xl bg-[#FFFBF5] border border-[#DFCBB0] p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EBDCC8]">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-xl bg-[#F3ECE0] border border-[#D4BEA0] flex items-center justify-center text-[#2F5B4E] shrink-0">
                  <Smartphone className="w-5 h-5" />
                </span>
                <div>
                  <h3
                    id="pwa-install-guide-title"
                    className="font-display text-lg font-bold text-[#2B1D16] leading-tight"
                  >
                    Install Fafa Bakery
                  </h3>
                  <p className="text-[11px] font-semibold text-[#1F8A5B]">
                    Works Offline · Full-Screen App
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#624B3D] hover:bg-[#F3E5D3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3.5 space-y-3 text-sm text-[#5C4436] leading-relaxed">
              <p className="text-xs sm:text-sm">
                Add <strong>Fafa Bakery</strong> to your home screen or desktop to launch it like a native app. All coins, staff, pet recipes, and levels stay saved on your device!
              </p>

              {isInIframe && (
                <div className="rounded-xl bg-[#FFF7DF] border border-[#F59E0B] p-2.5 text-xs text-[#78350F]">
                  <strong>Preview Mode Tip:</strong> Browsers only show the 1-tap install popup outside an embedded preview. Open the shared app link directly in Chrome or Safari, then tap <strong>Install</strong>!
                </div>
              )}

              {isIOS ? (
                <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-[#2B1D16] bg-[#FAF2E6] border border-[#E5D3BC] rounded-xl p-3">
                  <li className="flex items-start gap-1.5">
                    <span>1.</span>
                    <span>
                      Tap the <Share className="inline w-3.5 h-3.5 text-[#0284C7] mx-0.5" /> <strong>Share</strong> button in Safari.
                    </span>
                  </li>
                  <li>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </li>
                  <li>
                    Tap <strong>Add</strong> — launch Fafa Bakery anytime, even offline!
                  </li>
                </ol>
              ) : (
                <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-[#2B1D16] bg-[#FAF2E6] border border-[#E5D3BC] rounded-xl p-3">
                  <li>
                    Tap the browser menu (<strong>⋮</strong>) or the <strong>Install icon</strong> in the address bar.
                  </li>
                  <li>
                    Choose <strong>Install App</strong> or <strong>Add to Home Screen</strong>.
                  </li>
                  <li>
                    Open Fafa Bakery from your home screen or apps list anytime!
                  </li>
                </ol>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[46px] rounded-xl bg-[#D94668] hover:bg-[#C23658] active:scale-[0.98] py-2.5 text-sm font-bold text-white transition-all cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const [assetLoadFailed, setAssetLoadFailed] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    const handlePreloadError = () => {
      setAssetLoadFailed(true);
    };

    const handleResourceError = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.tagName === 'SCRIPT' || target.tagName === 'LINK') {
        const url =
          (target as HTMLScriptElement).src || (target as HTMLLinkElement).href || '';
        if (
          url.includes('fonts.googleapis.com') ||
          url.includes('fonts.gstatic.com')
        ) {
          return;
        }
        setAssetLoadFailed(true);
      }
    };

    window.addEventListener('vite:preloadError', handlePreloadError);
    window.addEventListener('error', handleResourceError, true);
    return () => {
      window.removeEventListener('vite:preloadError', handlePreloadError);
      window.removeEventListener('error', handleResourceError, true);
    };
  }, []);

  useEffect(() => {
    if (isOnline && !assetLoadFailed) {
      setRetrying(false);
    }
  }, [isOnline, assetLoadFailed]);

  if (isOnline && !assetLoadFailed) return null;

  const handleRetry = () => {
    setRetrying(true);
    window.location.reload();
  };

  if (assetLoadFailed) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto fixed top-[calc(var(--safe-top)+4.1rem)] left-[calc(var(--safe-left)+0.75rem)] z-40 inline-flex items-center gap-2 rounded-full bg-[#2B1D16]/94 border border-[#E6C9A8]/50 px-3 py-1.5 text-[11px] text-[#FFFBF5] shadow-lg backdrop-blur-xs"
      >
        <WifiOff className="w-3.5 h-3.5 text-[#FCE38A] shrink-0" />
        <span className="font-semibold">Offline · Reload needed</span>
        <button
          type="button"
          onClick={handleRetry}
          className="inline-flex items-center gap-1 rounded-full bg-[#D94668] hover:bg-[#C23658] px-2.5 py-0.5 text-[11px] font-bold text-white cursor-pointer"
        >
          <RefreshCw className={`w-3 h-3 ${retrying ? 'animate-spin' : ''}`} />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed top-[calc(var(--safe-top)+3.95rem)] left-[calc(var(--safe-left)+0.65rem)] z-30 inline-flex items-center gap-1.5 rounded-full bg-[#2B1D16]/80 border border-[#E6C9A8]/35 px-2.5 py-1 text-[10px] font-semibold text-[#FFF7EC] shadow-xs backdrop-blur-xs"
    >
      <span
        className="w-2 h-2 rounded-full bg-[#FBBF24] shrink-0 shadow-[0_0_6px_rgba(251,191,36,0.75)]"
        aria-hidden="true"
      />
      <span>Offline mode</span>
    </div>
  );
}

export function PWAUpdateBanner() {
  const [updateAvailable, setUpdateAvailable] = useState<boolean>(() =>
    typeof window !== 'undefined' ? Boolean(window.__FAFA_SW_UPDATE_READY__) : false
  );
  const [latestVersion, setLatestVersion] = useState<string | null>(() =>
    typeof window !== 'undefined' ? window.__FAFA_LATEST_VERSION__ ?? null : null
  );
  const [dismissed, setDismissed] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const handleUpdateAvailable = (event: Event) => {
      const detail = (event as CustomEvent<{ version?: string | null }>).detail;
      if (detail?.version) {
        setLatestVersion(detail.version);
      } else if (typeof window !== 'undefined' && window.__FAFA_LATEST_VERSION__) {
        setLatestVersion(window.__FAFA_LATEST_VERSION__);
      }
      setUpdateAvailable(true);
      setDismissed(false);
    };

    window.addEventListener('fafa-sw-update-available', handleUpdateAvailable);

    // Explicit Service Worker waiting + updatecheck + controllerchange observer inside the app
    let disposed = false;
    let observedReg: ServiceWorkerRegistration | null = null;
    let reloadingFromBanner = false;
    const hadController =
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      Boolean(navigator.serviceWorker.controller);

    const markWaitingReady = () => {
      if (disposed) return;
      setUpdateAvailable(true);
      setDismissed(false);
    };

    const handleControllerChange = () => {
      if (disposed || reloadingFromBanner) return;
      if (hadController) {
        reloadingFromBanner = true;
        window.location.reload();
      }
    };

    const handleUpdateFound = () => {
      const installing = observedReg?.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
          markWaitingReady();
        }
      });
    };

    const runSwUpdateCheck = () => {
      if (disposed || !observedReg || !navigator.onLine) return;
      observedReg
        .update()
        .then(() => {
          if (observedReg?.waiting && navigator.serviceWorker.controller) {
            markWaitingReady();
          }
        })
        .catch(() => {});
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        runSwUpdateCheck();
      }
    };

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
      navigator.serviceWorker
        .getRegistration('/')
        .then((reg) => {
          if (disposed || !reg) return;
          observedReg = reg;
          if (reg.waiting && navigator.serviceWorker.controller) {
            markWaitingReady();
          }
          reg.addEventListener('updatefound', handleUpdateFound);
        })
        .catch(() => {});

      document.addEventListener('visibilitychange', handleVisibilityOrFocus);
      window.addEventListener('focus', handleVisibilityOrFocus);
    }

    return () => {
      disposed = true;
      window.removeEventListener('fafa-sw-update-available', handleUpdateAvailable);
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      }
      if (observedReg) {
        observedReg.removeEventListener('updatefound', handleUpdateFound);
      }
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, []);

  if (!updateAvailable || dismissed) return null;

  const handleApplyUpdate = async () => {
    if (updating) return;
    setUpdating(true);
    try {
      if (typeof window !== 'undefined' && typeof window.__FAFA_APPLY_SW_UPDATE__ === 'function') {
        await window.__FAFA_APPLY_SW_UPDATE__();
        window.setTimeout(() => window.location.reload(), 2000);
        return;
      }
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration('/');
        if (reg?.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          window.setTimeout(() => window.location.reload(), 1800);
          return;
        }
      }
    } catch {
      // Fallback to clean reload without touching localStorage
    }
    window.location.reload();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-auto fixed top-[calc(var(--safe-top)+4.15rem)] left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-[calc(var(--safe-right)+0.75rem)] z-50 flex items-center justify-between gap-2 w-[min(390px,calc(100vw-1rem))] sm:w-auto sm:max-w-sm rounded-2xl bg-[#2B1D16]/96 border border-[#E5B95C]/70 px-3 py-2 text-xs text-[#FFFBF5] shadow-2xl backdrop-blur-sm"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Sparkles className="w-4 h-4 text-[#FCD34D] shrink-0" />
        <div className="min-w-0 leading-tight">
          <div className="font-bold text-[#FFFBF5] truncate">
            Update Available
          </div>
          <div className="text-[11px] text-[#E6D5C3] truncate">
            {updating
              ? 'Applying new build…'
              : latestVersion
              ? `${latestVersion} · Saves stay intact`
              : 'New version ready · Saves stay intact'}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => void handleApplyUpdate()}
          disabled={updating}
          className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#1F8A5B] hover:bg-[#176E48] active:scale-[0.97] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-all cursor-pointer whitespace-nowrap disabled:opacity-75"
        >
          <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${updating ? 'animate-spin' : ''}`} />
          <span>{updating ? 'Refreshing…' : 'Refresh'}</span>
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss update banner"
          className="flex min-w-[44px] min-h-[44px] items-center justify-center rounded-xl text-[#E6D5C3] hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

