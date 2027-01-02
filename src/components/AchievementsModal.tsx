import React from 'react';
import { Award, CheckCircle2, Coins, Lock, Sparkles, X } from 'lucide-react';
import { ACHIEVEMENTS } from '../game/extras';
import { SaveData } from '../game/types';

interface AchievementsModalProps {
  save: SaveData;
  onClaimAchievement: (achievementId: string) => void;
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  save,
  onClaimAchievement,
  onClose,
}) => {
  const unlockedCount = save.unlockedAchievements.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] p-3 sm:p-4 safe-area-pad pointer-events-auto">
      <div className="w-full max-w-lg max-h-[88vh] bg-[#FFFDF9] border-2 border-[#E5D2BC] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#FFF7DB] via-[#FFF4E6] to-[#FCE7F3] border-b border-[#E5D2BC]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shadow shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#4A2E20] truncate">
                Baker Badges
              </h2>
              <p className="text-[11px] sm:text-xs font-semibold text-[#7A5440] truncate">
                {unlockedCount}/{ACHIEVEMENTS.length} Unlocked · Earn Bonus Coins!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close badges"
            className="w-11 h-11 rounded-full bg-white border border-[#E5D2BC] text-[#5C3A28] hover:bg-[#F7EFE4] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Badge List */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-2.5">
          {ACHIEVEMENTS.map((ach) => {
            const progress = ach.getProgress(save);
            const pct = Math.min(100, Math.round((progress / ach.target) * 100));
            const unlocked = save.unlockedAchievements.includes(ach.id) || progress >= ach.target;
            const claimed = save.claimedAchievements.includes(ach.id);

            return (
              <div
                key={ach.id}
                className={`rounded-2xl border-2 p-3.5 transition ${
                  unlocked && !claimed
                    ? 'bg-gradient-to-r from-[#FFFBEB] to-[#FFF5F7] border-[#F59E0B] shadow-md'
                    : claimed
                    ? 'bg-[#F4FBF7] border-[#A7F3D0]'
                    : 'bg-white border-[#E8D8C6]'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        claimed
                          ? 'bg-[#10B981] text-white'
                          : unlocked
                          ? 'bg-[#F59E0B] text-white shadow'
                          : 'bg-[#F2E7DA] text-[#8C664F]'
                      }`}
                    >
                      {claimed ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : unlocked ? (
                        <Sparkles className="w-5 h-5" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#4A2E20] leading-tight">
                        {ach.title}
                      </div>
                      <p className="text-[11px] text-[#7A5440] mt-0.5 leading-snug">
                        {ach.description}
                      </p>
                    </div>
                  </div>

                  {/* Action / Reward Pill */}
                  <div className="shrink-0">
                    {claimed ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#D1FAE5] text-[#047857] text-[11px] font-extrabold">
                        Claimed
                      </span>
                    ) : unlocked ? (
                      <button
                        onClick={() => onClaimAchievement(ach.id)}
                        className="min-h-[44px] px-3 rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-xs font-extrabold flex items-center gap-1 shadow cursor-pointer"
                      >
                        <Coins className="w-3.5 h-3.5" />
                        Claim +{ach.rewardCoins}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FFF6E6] border border-[#E8D5BA] text-[#8A5A2B] text-[11px] font-bold">
                        <Coins className="w-3 h-3 text-[#D97706]" />+{ach.rewardCoins}
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="flex-1 h-2 bg-[#EFE4D6] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        claimed || unlocked ? 'bg-[#10B981]' : 'bg-[#D97706]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-extrabold text-[#6B4A37] tabular-nums shrink-0">
                    {progress}/{ach.target}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
