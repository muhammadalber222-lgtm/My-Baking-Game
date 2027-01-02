import React from 'react';
import { Award, Coins } from 'lucide-react';
import { AchievementToastItem } from '../game/types';

interface AchievementToastProps {
  toast: AchievementToastItem | null;
  onOpenAchievements: () => void;
}

export const AchievementToast: React.FC<AchievementToastProps> = ({
  toast,
  onOpenAchievements,
}) => {
  if (!toast) return null;

  return (
    <div className="fixed top-16 sm:top-20 left-1/2 -translate-x-1/2 z-20 w-[92vw] max-w-sm pointer-events-auto animate-bounce">
      <button
        onClick={onOpenAchievements}
        className="w-full text-left bg-gradient-to-r from-[#4A2E20] via-[#6B3B24] to-[#4A2E20] border-2 border-[#FCD34D] text-white rounded-2xl px-3.5 py-2.5 shadow-2xl flex items-center gap-3 cursor-pointer"
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FDE68A] to-[#D97706] text-[#4A2E20] flex items-center justify-center shrink-0 shadow">
          <Award className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FDE68A]">
            Badge Unlocked! Tap to Claim
          </div>
          <div className="font-display text-sm font-bold text-white truncate">
            {toast.title}
          </div>
          <div className="text-[11px] text-[#F5DEC4] truncate">{toast.description}</div>
        </div>
        <div className="flex items-center gap-1 bg-[#FCD34D] text-[#4A2E20] px-2 py-1 rounded-lg text-xs font-extrabold shrink-0">
          <Coins className="w-3.5 h-3.5" />+{toast.rewardCoins}
        </div>
      </button>
    </div>
  );
};
