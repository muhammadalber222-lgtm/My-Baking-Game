import React from 'react';
import {
  Award,
  BarChart3,
  Coins,
  Crown,
  Flame,
  Hand,
  Heart,
  Sparkles,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { RECIPES } from '../game/recipes';
import { AudioMode, Handedness, RecipeId, SaveData } from '../game/types';

interface StatsSummaryModalProps {
  save: SaveData;
  onSetAudioMode: (mode: AudioMode) => void;
  onSetHandedness: (hand: Handedness) => void;
  onClose: () => void;
}

export const StatsSummaryModal: React.FC<StatsSummaryModalProps> = ({
  save,
  onSetAudioMode,
  onSetHandedness,
  onClose,
}) => {
  // Find favorite dessert by bake count
  let favoriteName = 'Classic Sugar Cookies';
  let bestCount = 0;
  for (const [id, count] of Object.entries(save.recipeBakeCounts ?? {})) {
    if ((count ?? 0) > bestCount && RECIPES[id as RecipeId]) {
      bestCount = count ?? 0;
      favoriteName = RECIPES[id as RecipeId].name;
    }
  }

  const statCards = [
    { label: 'Total Bakes', value: String(save.ordersServed), icon: Award, tint: 'bg-amber-50 border-amber-200 text-amber-800' },
    { label: 'Longest Streak', value: `${save.bestStreak}🔥`, icon: Flame, tint: 'bg-rose-50 border-rose-200 text-rose-800' },
    { label: 'Lifetime Coins', value: `${save.totalCoinsEarned.toLocaleString()}c`, icon: Coins, tint: 'bg-yellow-50 border-yellow-200 text-yellow-800' },
    { label: 'Golden Crusts', value: String(save.goldenCrustCount), icon: Sparkles, tint: 'bg-orange-50 border-orange-200 text-orange-800' },
    { label: 'VIP Orders', value: String(save.vipOrdersCompleted), icon: Crown, tint: 'bg-purple-50 border-purple-200 text-purple-800' },
    { label: 'Pet Treats Served', value: `${save.petOrdersServed} (${save.petAffectionPoints}♥)`, icon: Heart, tint: 'bg-emerald-50 border-emerald-200 text-emerald-800' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] safe-area-pad">
      <div className="w-full max-w-lg max-h-[min(88dvh,calc(100dvh-2rem))] rounded-3xl bg-[#FFFDF8] border-2 border-[#E6C59C] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-[#FEF3C7] via-[#FFEDD5] to-[#FDE68A] border-b border-[#E6C59C] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#9A3412] text-white flex items-center justify-center shadow shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-[#4A2511] truncate">
                Bakery Stats &amp; Comfort
              </h2>
              <p className="text-xs font-bold text-[#7A4B2B] truncate">
                Milestones, audio mode &amp; mobile ergonomics
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close stats"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white border border-[#E6C59C] flex items-center justify-center text-[#5C3118] shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 pb-8 overflow-y-auto flex-1 min-h-0 space-y-4">
          {/* Favorite Dessert banner */}
          <div className="rounded-2xl bg-gradient-to-r from-[#FFF7ED] to-[#FEF3C7] border border-[#F59E0B]/40 p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-black uppercase tracking-wider text-[#B45309]">
                Signature Favorite Dessert
              </div>
              <div className="text-sm sm:text-base font-black text-[#4A2511] truncate">
                {favoriteName}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-xs font-black text-[#9A3412]">
                {bestCount > 0 ? `${bestCount} baked` : 'Ready to bake'}
              </div>
              <div className="text-[11px] font-bold text-[#7A4B2B] flex items-center justify-end gap-1">
                <Wand2 className="w-3 h-3 text-purple-600" />
                {save.discoveredSecretRecipes.length}/3 Secrets
              </div>
            </div>
          </div>

          {/* 6 Milestone Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className={`rounded-2xl border p-3 flex flex-col justify-between ${card.tint}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wide opacity-80">
                      {card.label}
                    </span>
                    <Icon className="w-4 h-4 opacity-80 shrink-0" />
                  </div>
                  <div className="text-lg font-black mt-1.5 leading-tight">{card.value}</div>
                </div>
              );
            })}
          </div>

          {/* Audio Mode 3-Way Toggle */}
          <div className="rounded-2xl bg-[#FFF7EC] border border-[#E6C59C] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#6E4023] mb-2">
              {save.audioMode === 'mute' ? (
                <VolumeX className="w-4 h-4 text-rose-600" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-700" />
              )}
              Audio Mode
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'full', label: 'Full Audio' },
                  { id: 'sfx_only', label: 'SFX Only' },
                  { id: 'mute', label: 'Mute' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetAudioMode(opt.id)}
                  className={`min-h-[44px] rounded-xl text-xs font-black border-2 transition-all ${
                    save.audioMode === opt.id
                      ? 'bg-[#4A2511] text-white border-[#4A2511] shadow'
                      : 'bg-white text-[#5C3118] border-[#E6C59C]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Left / Right-Handed Controls Toggle */}
          <div className="rounded-2xl bg-[#FFF7EC] border border-[#E6C59C] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#6E4023] mb-1">
              <Hand className="w-4 h-4 text-amber-700" />
              Mobile Thumb Controls
            </div>
            <p className="text-[11px] font-semibold text-[#7A4B2B] mb-2.5">
              Switch primary Serve, Pull-Out, and Next buttons to your preferred thumb side.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'right', label: 'Right-Handed' },
                  { id: 'left', label: 'Left-Handed' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetHandedness(opt.id)}
                  className={`min-h-[44px] rounded-xl text-xs font-black border-2 transition-all ${
                    save.handedness === opt.id
                      ? 'bg-[#C2410C] text-white border-[#C2410C] shadow'
                      : 'bg-white text-[#5C3118] border-[#E6C59C]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
