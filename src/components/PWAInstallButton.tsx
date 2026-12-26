import { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="flex min-h-[44px] items-center justify-center gap-1.5 bg-[#1F8A5B] hover:bg-[#176E48] active:scale-[0.98] text-white rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-4 h-4" />
        <span>Install Offline</span>
      </button>
    );
  }

  // iOS Safari or browser without native beforeinstallprompt: offer concise Home Screen guide
  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        aria-label="Play offline / Install App"
        className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 bg-[#FFFBF5]/92 backdrop-blur-sm border border-[#DFCBB0] rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-[#2B1D16] hover:bg-[#FFF5E8] active:scale-[0.98] transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Smartphone className="w-4 h-4 text-[#1F8A5B]" />
        <span className="hidden sm:inline">{isIOS ? 'Install on iOS' : 'Play Offline'}</span>
      </button>

      {showGuide && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#231712]/60 backdrop-blur-xs safe-area-pad">
          <div className="modal-enter w-full max-w-sm rounded-2xl bg-[#FFFBF5] border border-[#DFCBB0] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#EBDCC8]">
              <h3 className="font-display text-lg font-bold text-[#2B1D16]">
                {isIOS ? 'Install on iPhone / iPad' : 'Play Offline Anytime'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close offline guide"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#624B3D] hover:bg-[#F3E5D3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2.5 text-sm text-[#5C4436] leading-relaxed">
              <p>
                This game caches itself automatically on your device and saves all coins, levels, and upgrades locally.
              </p>
              {isIOS ? (
                <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-[#2B1D16]">
                  <li>Tap the <strong>Share</strong> button in Safari.</li>
                  <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                  <li>Open the icon anytime—even with Wi-Fi / data turned off!</li>
                </ol>
              ) : (
                <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-[#2B1D16]">
                  <li>Open your browser menu (<strong>⋮</strong>) and tap <strong>Install App</strong> or <strong>Add to Home Screen</strong>.</li>
                  <li>Once opened once, all sounds, graphics, and levels work without internet.</li>
                </ol>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[46px] rounded-xl bg-[#D94668] hover:bg-[#C23658] active:scale-[0.98] py-2.5 text-sm font-semibold text-white transition-all cursor-pointer"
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
