import { useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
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
          <span>{isInstallable ? 'Install App' : 'Install'}</span>
        </button>
      )}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#231712]/65 backdrop-blur-xs safe-area-pad p-4"
        >
          <div className="modal-enter w-full max-w-sm rounded-2xl bg-[#FFFBF5] border border-[#DFCBB0] p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EBDCC8]">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center text-[#1F8A5B] shrink-0">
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

  if (isOnline) return null;

  return (
    <div className="pointer-events-none fixed bottom-[calc(var(--safe-bottom)+0.75rem)] left-[calc(var(--safe-left)+0.75rem)] z-50 flex items-center gap-2 rounded-xl bg-[#2B1D16]/92 border border-[#DFCBB0]/40 px-3 py-1.5 text-xs font-medium text-[#FFFBF5] shadow-lg">
      <WifiOff className="w-3.5 h-3.5 text-[#FCE38A]" />
      <span>Offline Mode · Saved Locally</span>
    </div>
  );
}
