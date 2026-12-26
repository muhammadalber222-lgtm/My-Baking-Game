import { useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  Coffee,
  Coins,
  Disc,
  Flame,
  Gift,
  Lock,
  Music,
  Palette,
  Play,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  getDailyStreakRewardCoins,
  getTodayDateKey,
} from '../game/challenges';
import {
  CAREER_LEVELS,
  INGREDIENTS,
  RECIPES,
  RECIPE_ORDER,
  UPGRADES,
  getLevelDef,
} from '../game/recipes';
import { xpForNextLevel } from '../game/storage';
import { BAKERY_THEMES, MUSIC_TRACKS } from '../game/themes';
import { DifficultyTier, RecipeId, SaveData } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';
import { RecipeIcon } from './RecipeIcon';

interface HubOverlayProps {
  save: SaveData;
  selectedRecipeId: RecipeId;
  selectedStageLevel: number;
  waitingCustomersCount: number;
  onSelectRecipe: (id: RecipeId) => void;
  onSelectStageLevel: (stageLevel: number) => void;
  onStartOrder: (useSelectedRecipe: boolean, overrideStageLevel?: number) => void;
  onBuyUpgrade: (
    key: 'mixerLevel' | 'ovenLevel' | 'turntableLevel' | 'patienceLevel',
    cost: number
  ) => void;
  onUnlockRecipe: (id: RecipeId, cost: number) => void;
  onClaimDailyBonus: () => void;
  onClaimDailyChallenge: () => void;
  onToggleMute: () => void;
  onOpenJukebox: (tab: 'songs' | 'themes') => void;
}

const DIFFICULTY_TEXT_CLASS: Record<DifficultyTier, string> = {
  Easy: 'text-[#1F8A5B]',
  Medium: 'text-[#B45309]',
  Hard: 'text-[#C23658]',
  Expert: 'text-[#881337]',
  Master: 'text-[#9A6820]',
  Grandmaster: 'text-[#6D28D9]',
};

function UpgradeEquipmentIcon({
  upgradeKey,
}: {
  upgradeKey: 'mixerLevel' | 'ovenLevel' | 'turntableLevel' | 'patienceLevel';
}) {
  if (upgradeKey === 'mixerLevel') {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#FCE8EE] border border-[#F3C6D4] flex items-center justify-center shrink-0">
        <Utensils className="w-5 h-5 text-[#D94668]" />
      </div>
    );
  }
  if (upgradeKey === 'ovenLevel') {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#FEF1E4] border border-[#F3D2B3] flex items-center justify-center shrink-0">
        <Flame className="w-5 h-5 text-[#D96B38]" />
      </div>
    );
  }
  if (upgradeKey === 'patienceLevel') {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#FFF6DF] border border-[#F0D594] flex items-center justify-center shrink-0">
        <Coffee className="w-5 h-5 text-[#B45309]" />
      </div>
    );
  }
  return (
    <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] border border-[#BEE3D0] flex items-center justify-center shrink-0">
      <Disc className="w-5 h-5 text-[#1F8A5B]" />
    </div>
  );
}

export function HubOverlay({
  save,
  selectedRecipeId,
  selectedStageLevel,
  waitingCustomersCount,
  onSelectRecipe,
  onSelectStageLevel,
  onStartOrder,
  onBuyUpgrade,
  onUnlockRecipe,
  onClaimDailyBonus,
  onClaimDailyChallenge,
  onToggleMute,
  onOpenJukebox,
}: HubOverlayProps) {
  const [modal, setModal] = useState<'none' | 'levels' | 'recipes' | 'shop' | 'daily'>('none');
  const [shopTab, setShopTab] = useState<'equipment' | 'flavors'>('equipment');

  const todayKey = getTodayDateKey();
  const canClaimDailyBonus = save.dailyBonusClaimedDate !== todayKey;
  const dailyBonusCoins = getDailyStreakRewardCoins(save.dailyStreakDays);
  const dailyChallengeReady =
    !save.dailyChallenge.claimed &&
    save.dailyChallenge.progress >= save.dailyChallenge.target;
  const hasDailyReward = canClaimDailyBonus || dailyChallengeReady;

  const nextXp = xpForNextLevel(save.level);
  const xpPct = Math.min(100, Math.round((save.xp / nextXp) * 100));
  const selectedRecipe = RECIPES[selectedRecipeId];
  const activeLevelDef = getLevelDef(selectedStageLevel);
  const lockedRecipes = RECIPE_ORDER.filter((id) => !save.unlockedRecipes.includes(id));
  const activeTheme = BAKERY_THEMES[save.themeId] ?? BAKERY_THEMES.sakura_cafe;
  const activeTrack =
    MUSIC_TRACKS.find((t) => t.id === save.musicTrackId) ?? MUSIC_TRACKS[0];

  const totalStarsEarned = Object.values(save.stageStars).reduce((sum, s) => sum + s, 0);

  const displayLevels = [
    ...CAREER_LEVELS,
    ...(save.highestStageUnlocked > CAREER_LEVELS.length
      ? Array.from(
          { length: save.highestStageUnlocked - CAREER_LEVELS.length },
          (_, i) => getLevelDef(CAREER_LEVELS.length + i + 1)
        )
      : []),
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between safe-area-pad sm:p-7">
      {/* Slim Clean Top Utility Bar */}
      <div className="pointer-events-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3.5 bg-[#FFFBF5]/94 backdrop-blur-md border border-[#DFCBB0] rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-[#2B1D16]">
            <Coins className="w-4 h-4 text-[#C98A2E]" />
            <span className="font-mono-num text-xs sm:text-sm font-bold">{save.coins}</span>
            <span className="text-xs text-[#7D6352] hidden sm:inline">Coins</span>
          </div>
          <span className="text-[#D4BEA2]" aria-hidden="true">·</span>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-xs sm:text-sm font-semibold text-[#2B1D16] whitespace-nowrap">
              Lv.{save.level}
            </span>
            <div className="w-12 sm:w-20 h-2 bg-[#EBDCC8] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#D94668] transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
          <span className="text-[#D4BEA2] hidden md:inline" aria-hidden="true">·</span>
          <div className="hidden md:flex items-center gap-1.5 text-xs font-medium text-[#6E5646] whitespace-nowrap">
            <Users className="w-3.5 h-3.5 text-[#9A5A3A]" />
            <span>{waitingCustomersCount} Seated &amp; Waiting</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => onOpenJukebox('songs')}
            aria-label="Open Song List"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center gap-1.5 bg-[#FFFBF5]/94 backdrop-blur-md border border-[#DFCBB0] rounded-xl px-2.5 sm:px-3 text-xs font-semibold text-[#2B1D16] hover:bg-[#FFF5E8] active:scale-[0.97] transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Music className={`w-4 h-4 ${save.musicMuted ? 'text-[#8C6D58] opacity-55' : 'text-[#D94668]'}`} />
            <span className="hidden md:inline max-w-[110px] truncate">{activeTrack.title}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenJukebox('themes')}
            aria-label="Change Bakery Theme"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center gap-1.5 bg-[#FFFBF5]/94 backdrop-blur-md border border-[#DFCBB0] rounded-xl px-2.5 sm:px-3 text-xs font-semibold text-[#2B1D16] hover:bg-[#FFF5E8] active:scale-[0.97] transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Palette className="w-4 h-4 text-[#C97B4B]" />
            <span className="hidden lg:inline">{activeTheme.name}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={save.muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center bg-[#FFFBF5]/94 backdrop-blur-md border border-[#DFCBB0] rounded-xl text-[#2B1D16] hover:bg-[#FFF5E8] active:scale-[0.97] transition-all shadow-sm shrink-0 cursor-pointer"
          >
            {save.muted ? <VolumeX className="w-4 h-4 text-[#8C6D58]" /> : <Volume2 className="w-4 h-4 text-[#D94668]" />}
          </button>
        </div>
      </div>

      {/* Main Polished Patisserie Home Card — airy & compact on phones so café & cake breathe above */}
      <div className="pointer-events-auto mt-auto sm:my-auto w-full max-w-[448px] bg-[#FFFBF5]/95 backdrop-blur-md border border-[#DFCBB0] rounded-2xl p-4 sm:p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-semibold text-[#9A5A3A] truncate">
              {activeTheme.name}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#2B1D16] tracking-tight leading-tight">
              Crumb &amp; Whisk
            </h1>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono-num text-[11px] sm:text-xs font-semibold text-[#6E5646]">
              {save.ordersServed} served
            </div>
            {save.bestStreak > 0 && (
              <div className="font-mono-num text-[11px] text-[#9A6820]">
                Streak {save.bestStreak}
              </div>
            )}
          </div>
        </div>

        {/* Career Level Row */}
        <div className="mt-3 sm:mt-4 flex items-center justify-between gap-2.5 py-2.5 px-3 bg-[#FAF2E6] border border-[#E5D3BC] rounded-xl">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-mono-num font-bold text-[#2B1D16]">
                Level {activeLevelDef.level}/{CAREER_LEVELS.length}
              </span>
              <span className="text-[#C8B094]" aria-hidden="true">·</span>
              <span className={`font-semibold ${DIFFICULTY_TEXT_CLASS[activeLevelDef.difficulty]}`}>
                {activeLevelDef.difficulty}
              </span>
              <span className="text-[#C8B094] hidden sm:inline" aria-hidden="true">·</span>
              <span className="font-mono-num font-semibold text-[#9A6820] hidden sm:inline">
                ×{activeLevelDef.coinMultiplier} Coins
              </span>
            </div>
            <div className="text-xs sm:text-sm font-bold text-[#2B1D16] truncate mt-0.5">
              {activeLevelDef.title}
            </div>
            <div className="hidden sm:block text-[11px] text-[#7D6352] truncate mt-0.5">
              {activeLevelDef.modifiers.join(' · ')}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setModal('levels')}
            className="min-h-[44px] flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#2B1D16] bg-[#FFFBF5] border border-[#D8C1A5] rounded-lg hover:bg-[#FFF2E0] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Award className="w-3.5 h-3.5 text-[#D94668]" />
            <span>Levels</span>
          </button>
        </div>

        {/* Selected Cake Flavor Row */}
        <div className="mt-2 flex items-center justify-between gap-2.5 py-2 px-3 bg-[#F7EEE2] border border-[#E5D3BC] rounded-xl">
          <div className="flex items-center gap-2.5 min-w-0">
            <RecipeIcon recipeId={selectedRecipeId} className="w-9 h-9 sm:w-11 sm:h-11 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-[#2B1D16] truncate">
                {selectedRecipe.name}
              </div>
              <div className="text-[11px] text-[#6E5646] truncate">
                {selectedRecipe.targetTemp}°C · {selectedRecipe.moldLabel}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setModal('recipes')}
            className="min-h-[44px] px-3 py-2 text-xs font-semibold text-[#2B1D16] bg-[#FFFBF5] border border-[#D8C1A5] rounded-lg hover:bg-[#FFF2E0] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            Flavors
          </button>
        </div>

        {/* Primary Play CTA */}
        <button
          type="button"
          onClick={() => onStartOrder(true)}
          className="mt-3 sm:mt-4 w-full min-h-[48px] flex items-center justify-center gap-2 px-5 py-3 sm:py-3.5 text-sm sm:text-base font-bold text-white bg-[#D94668] hover:bg-[#C23658] active:scale-[0.985] rounded-xl transition-all shadow-md cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Start Baking · Level {activeLevelDef.level}</span>
        </button>

        {/* Clean Uncrowded 3-Column Navigation */}
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setModal('daily')}
            className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2.5 text-xs font-semibold rounded-xl active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer ${
              hasDailyReward
                ? 'bg-[#FFF3D6] text-[#9A5A1A] border border-[#E7C070] hover:bg-[#FDE8BA]'
                : 'bg-[#F5E9D8] text-[#2B1D16] hover:bg-[#ECD9C0]'
            }`}
          >
            <Gift className={`w-3.5 h-3.5 shrink-0 ${hasDailyReward ? 'text-[#C97B2B]' : 'text-[#9A5A3A]'}`} />
            <span>{hasDailyReward ? 'Daily!' : 'Daily'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShopTab('equipment');
              setModal('shop');
            }}
            className="min-h-[44px] flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2.5 text-xs font-semibold text-[#2B1D16] bg-[#F5E9D8] hover:bg-[#ECD9C0] active:scale-[0.97] rounded-xl transition-all whitespace-nowrap cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#9A5A3A] shrink-0" />
            <span>Upgrades</span>
          </button>
          <button
            type="button"
            onClick={() => setModal('recipes')}
            className="min-h-[44px] flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2.5 text-xs font-semibold text-[#2B1D16] bg-[#F5E9D8] hover:bg-[#ECD9C0] active:scale-[0.97] rounded-xl transition-all whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#D94668] shrink-0" />
            <span>Recipes</span>
          </button>
        </div>

        {/* Clean subtle equipment status & Privacy Policy footer */}
        <div className="mt-3 pt-2.5 border-t border-[#EBDCC8] flex items-center justify-between gap-2 text-[11px] text-[#7D6352]">
          <div className="hidden sm:flex items-center gap-2">
            <span>Mixer Lv.{save.upgrades.mixerLevel}</span>
            <span aria-hidden="true">·</span>
            <span>Oven Lv.{save.upgrades.ovenLevel}</span>
            <span aria-hidden="true">·</span>
            <span>Lounge Lv.{save.upgrades.patienceLevel}</span>
          </div>
          <div className="flex sm:hidden items-center gap-1.5 font-mono-num">
            <span>Day {save.dailyStreakDays} Streak</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#1F8A5B] font-medium">Offline Ready</span>
          </div>
          <a
            href="/privacy-policy.html"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#7D6352] hover:text-[#2B1D16] underline underline-offset-2 whitespace-nowrap"
          >
            Privacy
          </a>
        </div>
      </div>

      {/* Bottom spacer for desktop visual balance */}
      <div className="h-1 hidden sm:block" />

      {/* DAILY CHALLENGES & STREAK BONUS MODAL */}
      {modal === 'daily' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#231712]/58 backdrop-blur-xs safe-area-pad modal-enter">
          <div className="w-full max-w-md max-h-[85vh] overflow-y-auto bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl p-4 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#EBDCC8]">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16]">
                  Daily Rewards &amp; Challenge
                </h2>
                <p className="text-xs text-[#7D6352] mt-0.5">
                  Return daily to grow your bakery streak &amp; earn bonus coins
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal('none')}
                aria-label="Close Daily Rewards"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Daily Login Streak Bonus Card */}
            <div className="mt-4 p-4 bg-[#FAF2E6] border border-[#E5D3BC] rounded-2xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF3D6] border border-[#E7C070] flex items-center justify-center text-[#C97B2B] shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#2B1D16]">
                      Day {save.dailyStreakDays} Baker Streak
                    </div>
                    <div className="text-xs text-[#6E5646]">
                      Daily check-in reward: +{dailyBonusCoins} Coins
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={!canClaimDailyBonus}
                onClick={onClaimDailyBonus}
                className={`w-full min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl transition-all ${
                  canClaimDailyBonus
                    ? 'bg-[#D94668] text-white hover:bg-[#C23658] active:scale-[0.98] shadow-xs cursor-pointer'
                    : 'bg-[#E8F5EE] text-[#1F8A5B] border border-[#B7DFC8] cursor-default'
                }`}
              >
                {canClaimDailyBonus ? (
                  <>
                    <Coins className="w-4 h-4" />
                    <span>Claim +{dailyBonusCoins} Daily Coins</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Today’s Streak Bonus Claimed</span>
                  </>
                )}
              </button>
            </div>

            {/* Today's Challenge Card */}
            <div className="mt-3 p-4 bg-[#FAF2E6] border border-[#E5D3BC] rounded-2xl space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#9A5A3A]">Today’s Challenge</div>
                  <div className="text-base font-bold text-[#2B1D16] mt-0.5">
                    {save.dailyChallenge.title}
                  </div>
                  <p className="text-xs text-[#6E5646] mt-0.5">
                    {save.dailyChallenge.description}
                  </p>
                </div>
                <span className="font-mono-num text-xs font-bold text-[#9A6820] shrink-0">
                  +{save.dailyChallenge.rewardCoins}c
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono-num">
                  <span className="text-[#6E5646]">Progress</span>
                  <span className="font-bold text-[#2B1D16]">
                    {save.dailyChallenge.progress}/{save.dailyChallenge.target}
                  </span>
                </div>
                <div className="h-2.5 bg-[#E6D5C0] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      save.dailyChallenge.progress >= save.dailyChallenge.target
                        ? 'bg-[#1F8A5B]'
                        : 'bg-[#D94668]'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (save.dailyChallenge.progress / Math.max(1, save.dailyChallenge.target)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={!dailyChallengeReady}
                onClick={onClaimDailyChallenge}
                className={`w-full min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl transition-all ${
                  save.dailyChallenge.claimed
                    ? 'bg-[#E8F5EE] text-[#1F8A5B] border border-[#B7DFC8] cursor-default'
                    : dailyChallengeReady
                    ? 'bg-[#1F8A5B] text-white hover:bg-[#176E48] active:scale-[0.98] shadow-xs cursor-pointer'
                    : 'bg-[#E8DBCA] text-[#8C7565] cursor-not-allowed'
                }`}
              >
                {save.dailyChallenge.claimed ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Challenge Completed &amp; Claimed</span>
                  </>
                ) : dailyChallengeReady ? (
                  <>
                    <Gift className="w-4 h-4" />
                    <span>Claim +{save.dailyChallenge.rewardCoins} Coins</span>
                  </>
                ) : (
                  <span>Bake Orders to Complete</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 20 CAREER LEVELS MODAL */}
      {modal === 'levels' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#231712]/55 backdrop-blur-xs safe-area-pad modal-enter">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl p-4 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#EBDCC8]">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16]">
                  Level Select ({Math.min(save.highestStageUnlocked, CAREER_LEVELS.length)}/{CAREER_LEVELS.length})
                </h2>
                <p className="text-xs text-[#7D6352] mt-0.5 font-mono-num">
                  {totalStarsEarned} Total Stars · Score 3+ stars to unlock the next level
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal('none')}
                aria-label="Close Career Levels"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {displayLevels.map((lvl) => {
                const unlocked = lvl.level <= save.highestStageUnlocked;
                const active = selectedStageLevel === lvl.level;
                const bestStars = save.stageStars[lvl.level] ?? 0;
                const bestScore = save.highScores[lvl.level] ?? 0;

                return (
                  <button
                    key={lvl.level}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      if (!unlocked) return;
                      onSelectStageLevel(lvl.level);
                      setModal('none');
                    }}
                    className={`w-full text-left p-3.5 sm:p-4 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                      active
                        ? 'bg-[#FDF1F4] border-[#D94668] ring-1 ring-[#D94668]/30 cursor-pointer'
                        : unlocked
                        ? 'bg-[#FAF3E8] border-[#E5D3BC] hover:border-[#C5A480] cursor-pointer'
                        : 'bg-[#F2EAE0]/65 border-[#E2D4C3] opacity-70 cursor-not-allowed'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-mono-num text-sm font-bold text-[#2B1D16]">
                          Lv.{lvl.level}
                        </span>
                        <span className="text-sm font-semibold text-[#2B1D16]">
                          {lvl.title}
                        </span>
                        <span className={`text-xs font-semibold ${DIFFICULTY_TEXT_CLASS[lvl.difficulty]}`}>
                          · {lvl.difficulty}
                        </span>
                        <span className="font-mono-num text-xs font-semibold text-[#9A6820]">
                          · ×{lvl.coinMultiplier}
                        </span>
                      </div>
                      <p className="text-xs text-[#6E5646] mt-1 leading-relaxed">
                        {lvl.subtitle}
                      </p>
                      <div className="mt-1.5 text-[11px] font-medium text-[#8C6D58]">
                        {unlocked
                          ? lvl.modifiers.join(' · ')
                          : `Unlock: Score 3+ stars on Level ${lvl.level - 1}`}
                      </div>
                    </div>

                    <div className="flex flex-col items-end justify-between shrink-0 gap-1">
                      {!unlocked ? (
                        <Lock className="w-4 h-4 text-[#8C6D58]" />
                      ) : bestStars > 0 ? (
                        <>
                          <div className="flex items-center gap-0.5 text-[#E5A024]">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s <= bestStars ? 'fill-current' : 'text-[#DECBB5]'
                                }`}
                              />
                            ))}
                          </div>
                          {bestScore > 0 && (
                            <span className="font-mono-num text-[11px] font-semibold text-[#6E5646]">
                              Best {bestScore}%
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-xs font-semibold text-[#D94668]">Play</span>
                      )}
                      {active && unlocked && (
                        <span className="text-[11px] font-semibold text-[#D94668]">
                          Selected
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 10 CAKE FLAVORS / RECIPE BOOK MODAL */}
      {modal === 'recipes' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#231712]/55 backdrop-blur-xs p-3.5 sm:p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl p-4 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#EBDCC8]">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16]">
                  Cake Flavors ({save.unlockedRecipes.length}/{RECIPE_ORDER.length})
                </h2>
                <p className="text-xs text-[#7D6352] mt-0.5">
                  Pick a specialty cake to bake next
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal('none')}
                aria-label="Close Recipe Book"
                className="p-2 rounded-lg text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {RECIPE_ORDER.map((id) => {
                const recipe = RECIPES[id];
                const unlocked = save.unlockedRecipes.includes(id);
                const active = selectedRecipeId === id;
                const bestStars = save.recipeStars[id] ?? 0;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (unlocked) {
                        onSelectRecipe(id);
                        setModal('none');
                      } else {
                        setShopTab('flavors');
                        setModal('shop');
                      }
                    }}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                      active
                        ? 'bg-[#FDF1F4] border-[#D94668] ring-1 ring-[#D94668]/30'
                        : unlocked
                        ? 'bg-[#FAF3E8] border-[#E5D3BC] hover:border-[#C5A480]'
                        : 'bg-[#F2EAE0]/70 border-[#E2D4C3] opacity-80 hover:opacity-100'
                    }`}
                  >
                    <RecipeIcon recipeId={id} className="w-11 h-11 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#2B1D16] truncate">
                          {recipe.name}
                        </span>
                        {!unlocked && <Lock className="w-3.5 h-3.5 text-[#8C6D58] shrink-0" />}
                      </div>
                      <p className="text-xs text-[#6E5646] mt-0.5 line-clamp-1">
                        {recipe.ingredients.map((ing) => INGREDIENTS[ing].shortLabel).join(' · ')}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-xs text-[#7D6352]">
                        <span className="font-mono-num">
                          {unlocked ? `${recipe.targetTemp}°C · +${recipe.baseCoins}c` : `Unlock: ${recipe.unlockCost}c`}
                        </span>
                        {bestStars > 0 && (
                          <span className="flex items-center gap-0.5 text-[#D99B26] font-mono-num">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            {bestStars}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* REDESIGNED CLEAN 2-TAB UPGRADE SHOP MODAL */}
      {modal === 'shop' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#231712]/58 backdrop-blur-xs p-3.5 sm:p-5">
          <div className="w-full max-w-xl max-h-[86vh] overflow-y-auto bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl p-4 sm:p-6 shadow-2xl">
            {/* Header + Coin Balance */}
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[#EBDCC8]">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16]">
                  Bakery Upgrade Shop
                </h2>
                <div className="flex items-center gap-1.5 text-xs text-[#7D6352] mt-0.5">
                  <Coins className="w-3.5 h-3.5 text-[#C98A2E]" />
                  <span>
                    Balance:{' '}
                    <span className="font-mono-num font-bold text-[#2B1D16]">
                      {save.coins} Coins
                    </span>
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModal('none')}
                aria-label="Close Upgrade Shop"
                className="p-2 rounded-lg text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Clean 2-Tab Switcher (keeps mobile uncluttered!) */}
            <div className="mt-4 grid grid-cols-2 gap-1.5 p-1 bg-[#F3E5D3] rounded-xl">
              <button
                type="button"
                onClick={() => setShopTab('equipment')}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  shopTab === 'equipment'
                    ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                    : 'text-[#6E5646] hover:text-[#2B1D16]'
                }`}
              >
                <Sparkles className="w-4 h-4 text-[#D94668]" />
                <span>Kitchen Gear ({UPGRADES.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setShopTab('flavors')}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  shopTab === 'flavors'
                    ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                    : 'text-[#6E5646] hover:text-[#2B1D16]'
                }`}
              >
                <BookOpen className="w-4 h-4 text-[#9A5A3A]" />
                <span>
                  New Flavors ({lockedRecipes.length})
                </span>
              </button>
            </div>

            {/* TAB 1: KITCHEN EQUIPMENT UPGRADES */}
            {shopTab === 'equipment' && (
              <div className="mt-4 space-y-3">
                {UPGRADES.map((upg) => {
                  const currentLv = save.upgrades[upg.key];
                  const isMax = currentLv >= upg.maxLevel;
                  const cost = isMax ? 0 : upg.costs[currentLv - 1];
                  const canAfford = save.coins >= cost;
                  const nextEffect = !isMax ? upg.effectLabels[currentLv] : null;

                  return (
                    <div
                      key={upg.key}
                      className="p-4 bg-[#FAF3E8] border border-[#E5D3BC] rounded-2xl space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        <UpgradeEquipmentIcon upgradeKey={upg.key} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm sm:text-base font-bold text-[#2B1D16] truncate">
                              {upg.name}
                            </h3>
                            <span className="font-mono-num text-xs font-bold text-[#9A5A3A] shrink-0">
                              Lv.{currentLv}/{upg.maxLevel}
                            </span>
                          </div>
                          <p className="text-xs text-[#6E5646] mt-0.5 leading-relaxed">
                            {upg.description}
                          </p>
                        </div>
                      </div>

                      {/* Dynamic Upgrade Level Progress Bar */}
                      <div
                        className="grid gap-1.5"
                        style={{ gridTemplateColumns: `repeat(${upg.maxLevel}, minmax(0, 1fr))` }}
                      >
                        {Array.from({ length: upg.maxLevel }, (_, idx) => idx + 1).map((step) => (
                          <div
                            key={step}
                            className={`h-2 rounded-full transition-colors ${
                              step <= currentLv ? 'bg-[#1F8A5B]' : 'bg-[#E5D6C3]'
                            }`}
                          />
                        ))}
                      </div>

                      {/* Current vs Next Benefit + Upgrade Button */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                        <div className="space-y-0.5 text-xs">
                          <div className="text-[#5C4436]">
                            <span className="font-semibold text-[#2B1D16]">Active:</span>{' '}
                            {upg.effectLabels[currentLv - 1]}
                          </div>
                          {nextEffect && (
                            <div className="text-[#1F8A5B] font-medium">
                              Next Lv.{currentLv + 1}: {nextEffect}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={isMax || !canAfford}
                          onClick={() => onBuyUpgrade(upg.key, cost)}
                          className={`min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                            isMax
                              ? 'bg-[#E8F5EE] text-[#1F8A5B] border border-[#B7DFC8] cursor-default'
                              : canAfford
                              ? 'bg-[#D94668] text-white hover:bg-[#C23658] active:scale-[0.98] shadow-xs cursor-pointer'
                              : 'bg-[#E8DBCA] text-[#8C7565] cursor-not-allowed'
                          }`}
                        >
                          {isMax ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>Maxed Out</span>
                            </>
                          ) : (
                            <>
                              <Coins className="w-3.5 h-3.5" />
                              <span>Upgrade · {cost}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 2: SPECIALTY CAKE FLAVORS TO UNLOCK */}
            {shopTab === 'flavors' && (
              <div className="mt-4 space-y-2.5">
                {lockedRecipes.length === 0 ? (
                  <div className="py-8 text-center bg-[#FAF3E8] border border-[#E5D3BC] rounded-2xl px-4">
                    <div className="w-11 h-11 mx-auto rounded-full bg-[#E8F5EE] flex items-center justify-center text-[#1F8A5B]">
                      <Check className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-bold text-[#2B1D16] mt-3">
                      All {RECIPE_ORDER.length} Cake Flavors Unlocked!
                    </p>
                    <p className="text-xs text-[#7D6352] mt-1">
                      Switch between any flavor anytime from your Recipe Book.
                    </p>
                  </div>
                ) : (
                  lockedRecipes.map((id) => {
                    const recipe = RECIPES[id];
                    const canAfford = save.coins >= recipe.unlockCost;
                    return (
                      <div
                        key={id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-[#FAF3E8] border border-[#E5D3BC] rounded-2xl"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <RecipeIcon recipeId={id} className="w-12 h-12 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#2B1D16] truncate">
                              {recipe.name}
                            </div>
                            <p className="text-xs text-[#6E5646] line-clamp-1 mt-0.5">
                              {recipe.tagline}
                            </p>
                            <p className="text-xs font-mono-num text-[#9A5A3A] mt-1">
                              +{recipe.baseCoins} base coins · {recipe.targetTemp}°C
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onUnlockRecipe(id, recipe.unlockCost)}
                          className={`flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                            canAfford
                              ? 'bg-[#1F8A5B] text-white hover:bg-[#176E48] active:scale-[0.98] shadow-xs cursor-pointer'
                              : 'bg-[#E8DBCA] text-[#8C7565] cursor-not-allowed'
                          }`}
                        >
                          <Coins className="w-3.5 h-3.5" />
                          <span>Unlock · {recipe.unlockCost}</span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
