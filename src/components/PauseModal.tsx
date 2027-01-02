import { useState } from 'react';
import {
  BookOpen,
  ChefHat,
  Hand,
  Home,
  Mic,
  MicOff,
  Play,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AudioMode, Handedness, SaveData } from '../game/types';
import {
  APP_VERSION,
  forceSyncLatestBuild,
  triggerApplyAppUpdate,
  triggerManualUpdateCheck,
} from '../game/version';
import { PWAInstallButton } from './PWAInstallButton';

interface PauseModalProps {
  stageLevel: number;
  stageTitle: string;
  save: SaveData;
  onResume: () => void;
  onRestart: () => void;
  onSetAudioMode: (mode: AudioMode) => void;
  onSetHandedness: (hand: Handedness) => void;
  onToggleChefAutoHelp: () => void;
  onToggleVoice: () => void;
  onOpenTutorial: () => void;
  onReturnToHub: () => void;
}

export function PauseModal({
  stageLevel,
  stageTitle,
  save,
  onResume,
  onRestart,
  onSetAudioMode,
  onSetHandedness,
  onToggleChefAutoHelp,
  onToggleVoice,
  onOpenTutorial,
  onReturnToHub,
}: PauseModalProps) {
  const [updateCheckStatus, setUpdateCheckStatus] = useState<
    'idle' | 'checking' | 'latest' | 'found' | 'syncing'
  >('idle');

  const handleCheckUpdate = async () => {
    if (updateCheckStatus === 'checking' || updateCheckStatus === 'syncing') return;
    if (updateCheckStatus === 'found') {
      setUpdateCheckStatus('syncing');
      await triggerApplyAppUpdate();
      return;
    }
    setUpdateCheckStatus('checking');
    const result = await triggerManualUpdateCheck();
    setUpdateCheckStatus(result.updateAvailable ? 'found' : 'latest');
    if (!result.updateAvailable) {
      window.setTimeout(() => setUpdateCheckStatus('idle'), 3400);
    }
  };

  const handleSyncLatest = async () => {
    if (updateCheckStatus === 'syncing') return;
    setUpdateCheckStatus('syncing');
    await forceSyncLatestBuild();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] p-4 safe-area-pad modal-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) onResume();
      }}
    >
      <div className="w-full max-w-sm bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl p-5 sm:p-6 shadow-2xl">
        <div className="text-center pb-4 border-b border-[#EBDCC8]">
          <p className="text-xs font-semibold text-[#9A5A3A]">
            Level {stageLevel} · {stageTitle}
          </p>
          <h2
            id="pause-modal-title"
            className="font-display text-2xl font-bold text-[#2B1D16] mt-0.5"
          >
            Kitchen Paused
          </h2>
          <p className="text-xs text-[#7D6352] mt-1">
            Oven heat and timers are safely on hold
          </p>
        </div>

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[48px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#D94668] hover:bg-[#C23658] active:scale-[0.98] rounded-xl transition-all shadow-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume Baking</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#2B1D16] bg-[#FAF2E6] hover:bg-[#F1E2CE] border border-[#E5D3BC] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#9A5A3A]" />
            <span>Restart Level</span>
          </button>

          {/* 3-State Audio Mode Selector */}
          <div className="rounded-xl bg-[#FAF2E6] border border-[#E5D3BC] p-2">
            <div className="flex items-center justify-between px-1 mb-1.5">
              <span className="text-[11px] font-bold text-[#7A5440] flex items-center gap-1">
                {save.audioMode === 'mute' ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-600" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#D94668]" />
                )}
                Audio Mode
              </span>
              <button
                type="button"
                onClick={onToggleVoice}
                className="text-[11px] font-bold text-[#5C3A28] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                {save.voiceMuted ? (
                  <MicOff className="w-3 h-3 opacity-60" />
                ) : (
                  <Mic className="w-3 h-3 text-[#1F8A5B]" />
                )}
                {save.voiceMuted ? 'Voice Off' : 'Voice On'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'full', label: 'Full' },
                  { id: 'sfx_only', label: 'SFX Only' },
                  { id: 'mute', label: 'Mute' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetAudioMode(opt.id)}
                  className={`min-h-[40px] rounded-lg text-xs font-bold transition cursor-pointer ${
                    save.audioMode === opt.id
                      ? 'bg-[#4A2E20] text-white shadow-sm'
                      : 'bg-white text-[#5C3A28] border border-[#E5D3BC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Ergonomics: Handedness & Chef Pet Auto-Assist */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSetHandedness(save.handedness === 'right' ? 'left' : 'right')}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-bold text-[#2B1D16] bg-[#F5E9D8] hover:bg-[#ECD9C0] rounded-xl transition cursor-pointer"
            >
              <Hand className="w-4 h-4 text-[#B45309] shrink-0" />
              <span>{save.handedness === 'left' ? 'Left-Handed' : 'Right-Handed'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleChefAutoHelp}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                save.chefAutoHelpPets
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-[#F5E9D8] text-[#2B1D16]'
              }`}
            >
              <ChefHat className="w-4 h-4 shrink-0" />
              <span>{save.chefAutoHelpPets ? 'Pets: Auto' : 'Pets: Manual'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenTutorial}
            className="w-full min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#2B1D16] bg-[#FAF2E6] hover:bg-[#F1E2CE] border border-[#E5D3BC] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#1F8A5B]" />
            <span>Show Quick Guide</span>
          </button>

          <PWAInstallButton variant="full" />

          <button
            type="button"
            onClick={onReturnToHub}
            className="w-full min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#624B3D] bg-[#F3E5D3] hover:bg-[#E7D4BC] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#9A5A3A]" />
            <span>Home / Level Select</span>
          </button>
        </div>

        <div className="mt-4 pt-3 border-t border-[#EBDCC8] space-y-2 text-[11px] text-[#7D6352]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num font-semibold text-[#6E5646] truncate">
              Build {APP_VERSION}
            </span>
            <a
              href="/privacy-policy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-[#7D6352] hover:text-[#2B1D16] underline underline-offset-2 shrink-0"
            >
              Privacy Policy
            </a>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => void handleCheckUpdate()}
              className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                updateCheckStatus === 'found'
                  ? 'bg-[#1F8A5B] text-white border-[#176E48]'
                  : 'bg-[#F5E9D8] hover:bg-[#ECD9C0] border-[#DFCBB0] text-[#5C3A28]'
              }`}
            >
              <RefreshCw
                className={`w-3 h-3 shrink-0 ${
                  updateCheckStatus === 'checking' || updateCheckStatus === 'syncing'
                    ? 'animate-spin'
                    : ''
                }`}
              />
              <span>
                {updateCheckStatus === 'checking'
                  ? 'Checking…'
                  : updateCheckStatus === 'syncing'
                  ? 'Updating…'
                  : updateCheckStatus === 'found'
                  ? 'Install Now'
                  : updateCheckStatus === 'latest'
                  ? 'Up to Date'
                  : 'Check Update'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => void handleSyncLatest()}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FAF2E6] hover:bg-[#F1E2CE] border border-[#DFCBB0] text-[11px] font-bold text-[#6E4D39] transition cursor-pointer"
            >
              <span>Sync Latest</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
