import { BookOpen, Home, Mic, MicOff, Music, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { SaveData } from '../game/types';

interface PauseModalProps {
  stageLevel: number;
  stageTitle: string;
  save: SaveData;
  onResume: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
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
  onToggleMute,
  onToggleMusic,
  onToggleVoice,
  onOpenTutorial,
  onReturnToHub,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#231712]/65 backdrop-blur-xs p-4 safe-area-pad modal-enter"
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

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[46px] flex items-center justify-center gap-1 px-2 py-2.5 text-xs font-semibold text-[#2B1D16] bg-[#F5E9D8] hover:bg-[#ECD9C0] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
            >
              {save.muted ? (
                <VolumeX className="w-4 h-4 text-[#8C6D58]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#D94668]" />
              )}
              <span>{save.muted ? 'SFX Off' : 'SFX On'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleMusic}
              className="min-h-[46px] flex items-center justify-center gap-1 px-2 py-2.5 text-xs font-semibold text-[#2B1D16] bg-[#F5E9D8] hover:bg-[#ECD9C0] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
            >
              <Music
                className={`w-4 h-4 ${save.musicMuted ? 'text-[#8C6D58] opacity-55' : 'text-[#D94668]'}`}
              />
              <span>{save.musicMuted ? 'Music Off' : 'Music On'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleVoice}
              className="min-h-[46px] flex items-center justify-center gap-1 px-2 py-2.5 text-xs font-semibold text-[#2B1D16] bg-[#F5E9D8] hover:bg-[#ECD9C0] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
            >
              {save.voiceMuted ? (
                <MicOff className="w-4 h-4 text-[#8C6D58] opacity-55" />
              ) : (
                <Mic className="w-4 h-4 text-[#1F8A5B]" />
              )}
              <span>{save.voiceMuted ? 'Voice Off' : 'Voice On'}</span>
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

          <button
            type="button"
            onClick={onReturnToHub}
            className="w-full min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#624B3D] bg-[#F3E5D3] hover:bg-[#E7D4BC] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#9A5A3A]" />
            <span>Home / Level Select</span>
          </button>
        </div>

        <div className="mt-4 pt-3 border-t border-[#EBDCC8] text-center">
          <a
            href="/privacy-policy.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-[#7D6352] hover:text-[#2B1D16] underline underline-offset-2"
          >
            Privacy Policy
          </a>
        </div>
      </div>
    </div>
  );
}
