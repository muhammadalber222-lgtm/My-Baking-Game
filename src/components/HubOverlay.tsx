import { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  Clock,
  CloudRain,
  Coffee,
  Coins,
  Crown,
  Disc,
  Flame,
  Gift,
  Heart,
  Info,
  Lock,
  MapPin,
  Menu,
  MessageSquareHeart,
  Mic,
  MicOff,
  Music,
  Palette,
  PanelLeftClose,
  PawPrint,
  PhoneCall,
  Play,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Sunset,
  Target,
  Trophy,
  Users,
  Utensils,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  getDailyStreakRewardCoins,
  getTodayDateKey,
} from '../game/challenges';
import {
  COSMETIC_ITEMS,
  CosmeticItemDef,
  MOOD_TIMES,
  MOOD_TIME_ORDER,
} from '../game/extras';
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
import {
  DietaryPreferences,
  DifficultyTier,
  HubZoneId,
  IncomingPhoneOrder,
  MoodTimeId,
  RecipeId,
  SaveData,
  SnoozedPhoneOrderSummary,
  UpgradeKey,
  VenueId,
} from '../game/types';
import {
  CHOCOLATE_OPTIONS,
  CHOCOLATE_OPTION_ORDER,
  DAIRY_FREE_BASES,
  DAIRY_FREE_BASE_ORDER,
  GF_SPECIALTY_RECIPE_IDS,
  SAFE_FLOURS,
  SAFE_FLOUR_ORDER,
  getChocolateSwapHint,
  getDisplayIngredient,
  isGlutenFreeSpecialtyRecipe,
  isSafeCocoaRecipe,
} from '../game/dietary';
import {
  FESTIVALS,
  VENUES,
  VENUE_ORDER,
  getDiscountedCost,
  isVenueUnlocked,
} from '../game/worlds';
import { STAFF_ROLE_ORDER } from '../game/petsAndStaff';
import {
  APP_VERSION,
  forceSyncLatestBuild,
  triggerApplyAppUpdate,
  triggerManualUpdateCheck,
} from '../game/version';
import { FafaMascot } from './FafaMascot';
import { PWAInstallButton } from './PWAInstallButton';
import { RecipeIcon } from './RecipeIcon';

interface HubOverlayProps {
  save: SaveData;
  selectedRecipeId: RecipeId;
  selectedStageLevel: number;
  waitingCustomersCount: number;
  urgentWaitingCount: number;
  vipWaitingCount: number;
  nextCustomerIsVip: boolean;
  nextCustomerUrgent: boolean;
  nextCustomerName: string | null;
  petOrdersCount: number;
  incomingCall: IncomingPhoneOrder | null;
  snoozedCall: SnoozedPhoneOrderSummary | null;
  phoneCallCooldownSec: number;
  onSelectRecipe: (id: RecipeId) => void;
  onSelectStageLevel: (stageLevel: number) => void;
  onSelectVenue: (venueId: VenueId) => void;
  onStartOrder: (useSelectedRecipe: boolean, overrideStageLevel?: number) => void;
  onStartEndless: () => void;
  onTriggerPhoneCall: () => void;
  onBuyUpgrade: (key: UpgradeKey, cost: number) => void;
  onBuyOrEquipCosmetic: (item: CosmeticItemDef) => void;
  onSelectMoodTime: (mood: MoodTimeId) => void;
  onUnlockRecipe: (id: RecipeId, cost: number) => void;
  onUpdateDietaryPrefs: (prefs: Partial<DietaryPreferences>) => void;
  onClaimDailyBonus: () => void;
  onClaimDailyChallenge: () => void;
  onClaimWeeklyChallenge: () => void;
  onCycleAudioMode: () => void;
  onToggleVoice: () => void;
  onOpenJukebox: (tab: 'songs' | 'festivals' | 'themes') => void;
  onOpenSpinWheel: () => void;
  onOpenRecipeBook: () => void;
  onOpenAchievements: () => void;
  onOpenPetCounter: () => void;
  onOpenStaffHire: () => void;
  onOpenReviewsWall: () => void;
  onOpenStats: () => void;
  onOpenGiftCard: () => void;
  activeHubZone: HubZoneId;
  onSelectHubZone?: (zone: HubZoneId) => void;
  coinPopKey?: number;
}

const DIFFICULTY_TEXT_CLASS: Record<DifficultyTier, string> = {
  Easy: 'text-[#1F8A5B]',
  Medium: 'text-[#B45309]',
  Hard: 'text-[#C23658]',
  Expert: 'text-[#881337]',
  Master: 'text-[#9A6820]',
  Grandmaster: 'text-[#6D28D9]',
};

function UpgradeEquipmentIcon({ upgradeKey }: { upgradeKey: UpgradeKey }) {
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
  if (upgradeKey === 'gfKitLevel') {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#E8F4ED] border border-[#B8DEC6] flex items-center justify-center shrink-0">
        <ShieldCheck className="w-5 h-5 text-[#1F7A54]" />
      </div>
    );
  }
  if (upgradeKey === 'petCounterLevel') {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#E6F3EF] border border-[#B2D8CC] flex items-center justify-center shrink-0">
        <PawPrint className="w-5 h-5 text-[#0F766E]" />
      </div>
    );
  }
  return (
    <div className="w-11 h-11 rounded-xl bg-[#F3EBF9] border border-[#D8C1EC] flex items-center justify-center shrink-0">
      <Disc className="w-5 h-5 text-[#7C3AED]" />
    </div>
  );
}

export function HubOverlay({
  save,
  coinPopKey = 0,
  selectedRecipeId,
  selectedStageLevel,
  waitingCustomersCount,
  urgentWaitingCount,
  vipWaitingCount,
  nextCustomerIsVip,
  nextCustomerUrgent,
  nextCustomerName,
  petOrdersCount,
  incomingCall,
  snoozedCall,
  phoneCallCooldownSec,
  onSelectRecipe,
  onSelectStageLevel,
  onSelectVenue,
  onStartOrder,
  onStartEndless,
  onTriggerPhoneCall,
  onBuyUpgrade,
  onBuyOrEquipCosmetic,
  onSelectMoodTime,
  onUnlockRecipe,
  onUpdateDietaryPrefs,
  onClaimDailyBonus,
  onClaimDailyChallenge,
  onClaimWeeklyChallenge,
  onCycleAudioMode,
  onToggleVoice,
  onOpenJukebox,
  onOpenSpinWheel,
  onOpenRecipeBook,
  onOpenAchievements,
  onOpenPetCounter,
  onOpenStaffHire,
  onOpenReviewsWall,
  onOpenStats,
  onOpenGiftCard,
  activeHubZone,
  onSelectHubZone,
}: HubOverlayProps) {
  const [modal, setModal] = useState<'none' | 'levels' | 'recipes' | 'shop' | 'daily'>('none');
  const [recipeMenuTab, setRecipeMenuTab] = useState<'classic' | 'gluten_free'>('classic');
  const [shopTab, setShopTab] = useState<'equipment' | 'decorate' | 'flavors'>('equipment');
  const [levelMapTab, setLevelMapTab] = useState<VenueId>(save.venueId);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [utilitiesOpen, setUtilitiesOpen] = useState(false);
  const [showGfInfo, setShowGfInfo] = useState(false);
  const [updateCheckState, setUpdateCheckState] = useState<
    'idle' | 'checking' | 'latest' | 'found' | 'syncing'
  >('idle');
  const dietaryPrefs = save.dietaryPrefs ?? { glutenFree: false, dairyFree: false };
  const classicRecipeOrder = RECIPE_ORDER.filter((id) => !isGlutenFreeSpecialtyRecipe(id));
  const gfUnlockedCount = GF_SPECIALTY_RECIPE_IDS.filter((id) =>
    save.unlockedRecipes.includes(id)
  ).length;

  const closeDrawerOnCompact = () => {
    setDrawerOpen(false);
  };

  const handleCheckForUpdate = async () => {
    if (updateCheckState === 'checking' || updateCheckState === 'syncing') return;
    if (updateCheckState === 'found') {
      setUpdateCheckState('syncing');
      await triggerApplyAppUpdate();
      return;
    }
    setUpdateCheckState('checking');
    const res = await triggerManualUpdateCheck();
    setUpdateCheckState(res.updateAvailable ? 'found' : 'latest');
    if (!res.updateAvailable) {
      window.setTimeout(() => setUpdateCheckState('idle'), 3500);
    }
  };

  const handleForceSyncLatest = async () => {
    if (updateCheckState === 'syncing') return;
    setUpdateCheckState('syncing');
    await forceSyncLatestBuild();
  };

  const todayKey = getTodayDateKey();
  const canClaimDailyBonus = save.dailyBonusClaimedDate !== todayKey;
  const canSpinToday = save.lastSpinDate !== todayKey;
  const dailyBonusCoins = getDailyStreakRewardCoins(save.dailyStreakDays);
  const dailyChallengeReady =
    !save.dailyChallenge.claimed &&
    save.dailyChallenge.progress >= save.dailyChallenge.target;
  const weeklyChallengeReady =
    !save.weeklyChallenge.claimed &&
    save.weeklyChallenge.progress >= save.weeklyChallenge.target;
  const hasDailyReward = canClaimDailyBonus || dailyChallengeReady || weeklyChallengeReady;
  const hiredStaffCount = STAFF_ROLE_ORDER.filter((id) => save.staff?.[id]?.hired).length;
  const unclaimedBadgesCount = save.unlockedAchievements.filter(
    (id) => !save.claimedAchievements.includes(id)
  ).length;

  const nextXp = xpForNextLevel(save.level);
  const xpPct = Math.min(100, Math.round((save.xp / nextXp) * 100));
  const selectedRecipe = RECIPES[selectedRecipeId];
  const activeLevelDef = getLevelDef(selectedStageLevel);
  const lockedRecipes = RECIPE_ORDER.filter((id) => !save.unlockedRecipes.includes(id));
  const activeTheme = BAKERY_THEMES[save.themeId] ?? BAKERY_THEMES.sakura_cafe;
  const activeVenue = VENUES[save.venueId] ?? VENUES.bakery_shop;
  const activeFestival = FESTIVALS[save.festivalId] ?? FESTIVALS.christmas;
  const activeTrack =
    MUSIC_TRACKS.find((t) => t.id === save.musicTrackId) ?? MUSIC_TRACKS[0];

  const totalStarsEarned = Object.values(save.stageStars).reduce((sum, s) => sum + s, 0);

  const mapLevels = CAREER_LEVELS.filter((lvl) => lvl.venue === levelMapTab);
  const selectedMapVenue = VENUES[levelMapTab];
  const selectedMapUnlocked = isVenueUnlocked(levelMapTab, save.highestStageUnlocked);
  const levelObjectiveText = activeLevelDef.rushTimerSec
    ? `${selectedRecipe.name} · ${activeLevelDef.rushTimerSec}s · 3★`
    : `${selectedRecipe.name} · 3★`;

  return (
    <>
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between safe-area-hud sm:p-5 lg:p-6 overflow-x-clip">
      {/* TOP HUD BAR — Zero-overlap flex layout with min-w-0, clean gaps & mobile utilities popover */}
      <header className="pointer-events-auto relative z-20 flex items-center justify-between gap-1.5 sm:gap-2.5 min-w-0 w-full">
        {/* Left Zone: Drawer Toggle + Essential Bakery Stats */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => {
              setUtilitiesOpen(false);
              setDrawerOpen((prev) => !prev);
            }}
            aria-expanded={drawerOpen}
            aria-label={drawerOpen ? 'Hide Bakery Menu' : 'Open Bakery Menu'}
            title={drawerOpen ? 'Hide Bakery Menu' : 'Open Bakery Menu'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center gap-1.5 bakery-surface border rounded-xl px-2.5 sm:px-3 text-xs font-bold text-[#2B1D16] hover:brightness-[0.98] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            {drawerOpen ? (
              <PanelLeftClose className="w-4 h-4 text-[#9A5A3A] shrink-0" />
            ) : (
              <Menu className="w-4 h-4 text-[#C93E5E] shrink-0" />
            )}
            <span className="hidden min-[380px]:inline">
              {drawerOpen ? 'Hide' : 'Menu'}
            </span>
          </button>

          <div
            data-coin-pill="true"
            className="inline-flex items-center w-fit max-w-full gap-2 sm:gap-2.5 bakery-surface border rounded-xl px-2.5 sm:px-3 py-1.5 min-h-[44px] min-w-0 overflow-hidden"
          >
            <div
              key={`hub-coins-${coinPopKey}`}
              className={`flex items-center gap-1.5 text-[#2B1D16] shrink-0 ${
                coinPopKey > 0 ? 'coin-pill-pop' : ''
              }`}
            >
              <Coins className="w-4 h-4 text-[#C98A2E] shrink-0" />
              <span className="font-mono-num text-xs sm:text-sm font-bold leading-none whitespace-nowrap">
                {save.coins}
              </span>
              <span className="text-xs font-medium text-[#7D6352] hidden xl:inline leading-none whitespace-nowrap">
                Coins
              </span>
            </div>

            <span className="w-px h-4 bg-[#E3D1BA] shrink-0" aria-hidden="true" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-center gap-1 sm:gap-2 shrink-0">
              <span className="text-xs sm:text-sm font-bold text-[#2B1D16] leading-none whitespace-nowrap">
                Lv.{save.level}
              </span>
              <div
                className="w-12 sm:w-16 h-1.5 sm:h-2 bg-[#E9DAC5] ring-1 ring-inset ring-[#D6BE9F]/80 rounded-full overflow-hidden shrink-0"
                title={`Level ${save.level} XP: ${xpPct}%`}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#D94668] to-[#E96A88] transition-all duration-300"
                  style={{
                    width: `${xpPct}%`,
                    minWidth: xpPct > 0 ? '6px' : '0px',
                  }}
                />
              </div>
            </div>

            <span className="hidden lg:block w-px h-4 bg-[#E3D1BA] shrink-0" aria-hidden="true" />

            <div className="hidden lg:flex items-center gap-1.5 text-xs font-medium text-[#6E5646] min-w-0">
              <Users className="w-3.5 h-3.5 text-[#9A5A3A] shrink-0" />
              <span className="truncate leading-none">{waitingCustomersCount} Seated</span>
              {vipWaitingCount > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#FEF3C7] border border-[#EAB308]/60 text-[10px] font-extrabold text-[#92400E] leading-none shrink-0">
                  <Crown className="w-2.5 h-2.5 shrink-0" />
                  VIP
                </span>
              )}
              {urgentWaitingCount > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#FFE4E6] border border-[#FB7185]/70 text-[10px] font-extrabold text-[#BE123C] leading-none shrink-0">
                  <Clock className="w-2.5 h-2.5 shrink-0" />
                  {urgentWaitingCount} Urgent
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Zone: Install + Desktop Utilities OR Clean Mobile Utilities Popover */}
        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton />

          {/* Desktop Inline Utility Controls (>= 1024px) */}
          <div className="hidden lg:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenJukebox('songs')}
              aria-label="Open Song List"
              title={`Music: ${activeTrack.title}`}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center gap-1.5 bakery-surface border rounded-xl px-2.5 text-xs font-semibold text-[#2B1D16] hover:brightness-[0.98] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Music className={`w-4 h-4 shrink-0 ${save.musicMuted ? 'text-[#8C6D58] opacity-55' : 'text-[#C93E5E]'}`} />
              <span className="hidden 2xl:inline max-w-[108px] truncate">{activeTrack.title}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenJukebox('festivals')}
              aria-label="Global Festivals and Offers"
              title={activeFestival.name}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center gap-1.5 bakery-surface border rounded-xl px-2.5 text-xs font-semibold text-[#2B1D16] hover:brightness-[0.98] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Gift className="w-4 h-4 text-[#C23B55] shrink-0" />
              <span className="hidden 2xl:inline">{activeFestival.name.split(' ')[0]}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenJukebox('themes')}
              aria-label="Change Wallpapers, Festivals, and Songs"
              title={`Theme: ${activeTheme.name}`}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center gap-1.5 bakery-surface border rounded-xl px-2.5 text-xs font-semibold text-[#2B1D16] hover:brightness-[0.98] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Palette className="w-4 h-4 text-[#B86E3E] shrink-0" />
              <span className="hidden xl:inline max-w-[96px] truncate">{activeTheme.name}</span>
            </button>
            <button
              type="button"
              onClick={onToggleVoice}
              aria-label={save.voiceMuted ? 'Enable spoken voices' : 'Mute spoken voices'}
              title={save.voiceMuted ? 'Voices Off' : 'Voices On'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center bakery-surface border rounded-xl text-[#2B1D16] hover:brightness-[0.98] active:scale-[0.97] transition-all shrink-0 cursor-pointer"
            >
              {save.voiceMuted ? (
                <MicOff className="w-4 h-4 text-[#8C6D58]" />
              ) : (
                <Mic className="w-4 h-4 text-[#257354]" />
              )}
            </button>
            <button
              type="button"
              onClick={onCycleAudioMode}
              aria-label="Cycle Audio Mode (Full, SFX Only, Mute)"
              title={
                save.audioMode === 'full'
                  ? 'Audio: Full'
                  : save.audioMode === 'sfx_only'
                  ? 'Audio: SFX Only'
                  : 'Audio: Muted'
              }
              className="min-w-[44px] min-h-[44px] flex items-center justify-center bakery-surface border rounded-xl text-[#2B1D16] hover:brightness-[0.98] active:scale-[0.97] transition-all shrink-0 cursor-pointer"
            >
              {save.audioMode === 'mute' ? (
                <VolumeX className="w-4 h-4 text-[#8C6D58]" />
              ) : save.audioMode === 'sfx_only' ? (
                <Volume1 className="w-4 h-4 text-[#C67B28]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#C93E5E]" />
              )}
            </button>
          </div>

          {/* Mobile / Compact Utilities Popover Trigger (< 1024px) */}
          <div className="relative flex lg:hidden items-center shrink-0">
            <button
              type="button"
              onClick={() => setUtilitiesOpen((prev) => !prev)}
              aria-expanded={utilitiesOpen}
              aria-label="Open Music, Theme, and Audio Controls"
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border transition-all shrink-0 cursor-pointer ${
                utilitiesOpen
                  ? 'bg-[#2B1D16] text-[#FFFBF5] border-[#2B1D16] shadow-sm'
                  : 'bakery-surface text-[#2B1D16] hover:brightness-[0.98]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {utilitiesOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close utilities menu"
                  onClick={() => setUtilitiesOpen(false)}
                  className="fixed inset-0 z-30 cursor-default"
                />
                <div
                  role="dialog"
                  aria-label="Bakery Utilities"
                  className="panel-enter absolute top-[calc(100%+0.5rem)] right-0 z-40 w-[min(296px,calc(100vw-1.5rem))] rounded-2xl bg-[#FFFBF5] border border-[#DFCBB0] p-3 shadow-2xl space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EBDCC8]">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#5C4436] min-w-0">
                      <Users className="w-3.5 h-3.5 text-[#9A5A3A] shrink-0" />
                      <span className="truncate">{waitingCustomersCount} Seated &amp; Waiting</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUtilitiesOpen(false)}
                      aria-label="Close utilities"
                      className="min-w-[44px] min-h-[44px] -my-1.5 -mr-1.5 flex items-center justify-center rounded-xl text-[#624B3D] hover:bg-[#F3E5D3] cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setUtilitiesOpen(false);
                      onOpenJukebox('songs');
                    }}
                    className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF2E6] border border-[#E5D3BC] hover:bg-[#F3E5D3] text-xs font-semibold text-[#2B1D16] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Music className={`w-4 h-4 shrink-0 ${save.musicMuted ? 'text-[#8C6D58]' : 'text-[#D94668]'}`} />
                      <span className="truncate">{activeTrack.title}</span>
                    </span>
                    <span className="text-[11px] font-bold text-[#9A5A3A] shrink-0">Songs</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUtilitiesOpen(false);
                      onOpenJukebox('festivals');
                    }}
                    className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF2E6] border border-[#E5D3BC] hover:bg-[#F3E5D3] text-xs font-semibold text-[#2B1D16] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Gift className="w-4 h-4 text-[#C81E3A] shrink-0" />
                      <span className="truncate">{activeFestival.name}</span>
                    </span>
                    <span className="text-[11px] font-bold text-[#9A5A3A] shrink-0">Offers</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUtilitiesOpen(false);
                      onOpenJukebox('themes');
                    }}
                    className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF2E6] border border-[#E5D3BC] hover:bg-[#F3E5D3] text-xs font-semibold text-[#2B1D16] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Palette className="w-4 h-4 text-[#C97B4B] shrink-0" />
                      <span className="truncate">{activeTheme.name}</span>
                    </span>
                    <span className="text-[11px] font-bold text-[#9A5A3A] shrink-0">Theme</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={onToggleVoice}
                      className="min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#FFF5E8] border border-[#DFCBB0] hover:bg-[#F3E5D3] text-xs font-bold text-[#2B1D16] cursor-pointer"
                    >
                      {save.voiceMuted ? (
                        <MicOff className="w-4 h-4 text-[#8C6D58] shrink-0" />
                      ) : (
                        <Mic className="w-4 h-4 text-[#1F8A5B] shrink-0" />
                      )}
                      <span>{save.voiceMuted ? 'Voice Off' : 'Voice On'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCycleAudioMode}
                      className="min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#FFF5E8] border border-[#DFCBB0] hover:bg-[#F3E5D3] text-xs font-bold text-[#2B1D16] cursor-pointer"
                    >
                      {save.audioMode === 'mute' ? (
                        <VolumeX className="w-4 h-4 text-[#8C6D58] shrink-0" />
                      ) : save.audioMode === 'sfx_only' ? (
                        <Volume1 className="w-4 h-4 text-[#D97706] shrink-0" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-[#D94668] shrink-0" />
                      )}
                      <span>
                        {save.audioMode === 'mute'
                          ? 'Muted'
                          : save.audioMode === 'sfx_only'
                          ? 'SFX Only'
                          : 'Full Sound'}
                      </span>
                    </button>
                  </div>

                  {/* Always-visible Phone App Update & Safe Cache Sync */}
                  <div className="pt-2 mt-1 border-t border-[#EBDCC8] space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#7D6352]">
                      <span className="font-mono-num font-semibold truncate">
                        App {APP_VERSION}
                      </span>
                      <span className="text-[10px] text-[#1F8A5B] font-semibold shrink-0">
                        Saves stay safe
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCheckForUpdate()}
                        className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                          updateCheckState === 'found'
                            ? 'bg-[#1F8A5B] text-white border-[#176E48] shadow-xs'
                            : 'bg-[#FAF2E6] text-[#2B1D16] border-[#DFCBB0] hover:bg-[#F3E5D3]'
                        }`}
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 shrink-0 ${
                            updateCheckState === 'checking' || updateCheckState === 'syncing'
                              ? 'animate-spin'
                              : ''
                          }`}
                        />
                        <span className="truncate">
                          {updateCheckState === 'checking'
                            ? 'Checking…'
                            : updateCheckState === 'syncing'
                            ? 'Updating…'
                            : updateCheckState === 'found'
                            ? 'Install Update'
                            : updateCheckState === 'latest'
                            ? 'Up to Date'
                            : 'Check Update'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleForceSyncLatest()}
                        className="min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#FFF5E8] border border-[#DFCBB0] hover:bg-[#F3E5D3] text-xs font-bold text-[#5C3A28] transition cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                        <span className="truncate">Sync Latest</span>
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Compact Quick-Play Dock when Left Drawer is collapsed — phone-native full-width thumb dock + zone switcher */}
      {!drawerOpen && (
        <div className="pointer-events-auto relative z-20 mt-auto pb-[max(0.25rem,var(--safe-bottom))] self-center lg:self-start flex flex-col items-center lg:items-start gap-1.5 w-full sm:w-auto max-w-[420px] sm:max-w-full">
          {/* Two-Way Synced Portrait Camera Switcher: bound to engine's activeHubZone (swipe OR tap stays 100% synced) */}
          {onSelectHubZone && (
            <div
              role="tablist"
              aria-label="Bakery Camera Views"
              className="lg:hidden inline-flex items-center gap-1 p-1 rounded-full bg-[#24140C]/82 backdrop-blur-md border border-[#E5C69A]/45 shadow-md z-20"
            >
              {(
                [
                  { id: 'pets', label: 'Pet Bar', dot: petOrdersCount > 0 ? '#D4A853' : null },
                  { id: 'counter', label: 'Counter', dot: null },
                  { id: 'lounge', label: 'Lounge', dot: urgentWaitingCount > 0 || vipWaitingCount > 0 ? '#FBBF24' : null },
                ] as const
              ).map((z) => {
                const isActive = activeHubZone === z.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onSelectHubZone(z.id)}
                    className={`min-h-[38px] px-3.5 py-1 rounded-full text-xs font-bold tracking-tight flex items-center gap-1.5 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#FFFBF4] text-[#2B1D16] shadow-sm scale-[1.02]'
                        : 'text-[#F5E6D3]/95 hover:text-white'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 transition-opacity ${
                        isActive ? 'bg-[#D94668] opacity-100' : 'opacity-0'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{z.label}</span>
                    {z.dot && (
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: z.dot }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Single-Line Level Objective + VIP/Urgent Queue Strip */}
          <div
            className={`inline-flex items-center justify-center gap-1.5 max-w-full px-3 py-1 rounded-full border backdrop-blur-md shadow-sm text-[11px] font-semibold min-w-0 ${
              nextCustomerIsVip
                ? 'bg-[#FFFBEB]/95 border-[#EAB308]/80 text-[#78350F]'
                : nextCustomerUrgent || urgentWaitingCount > 0
                ? 'bg-[#FFF1F2]/95 border-[#FDA4AF] text-[#9F1239]'
                : 'bg-[#FFFBF5]/94 border-[#DFCBB0] text-[#5C4436]'
            }`}
          >
            <Target className="w-3.5 h-3.5 text-[#D94668] shrink-0" />
            <span className="truncate">{levelObjectiveText}</span>
            {nextCustomerIsVip ? (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#FDE68A] text-[#78350F] text-[10px] font-extrabold leading-none shrink-0">
                <Crown className="w-2.5 h-2.5 shrink-0" />
                {nextCustomerName ? `VIP ${nextCustomerName.split(' ')[0]}` : 'VIP #1'}
              </span>
            ) : nextCustomerUrgent || urgentWaitingCount > 0 ? (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#FFE4E6] text-[#BE123C] text-[10px] font-extrabold leading-none shrink-0">
                <Clock className="w-2.5 h-2.5 shrink-0" />
                Urgent
              </span>
            ) : vipWaitingCount > 0 ? (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[10px] font-extrabold leading-none shrink-0">
                <Crown className="w-2.5 h-2.5 shrink-0" />
                VIP
              </span>
            ) : null}
          </div>

          {/* Equal-Height, Thumb-Balanced 4-Button Action Dock (unified warm bakery palette, zero overflow on 360px) */}
          <div className="w-full sm:w-auto grid grid-cols-[1.28fr_auto_auto_auto] sm:flex items-stretch gap-1.5 sm:gap-2 bakery-dock border rounded-2xl p-1.5 max-w-full">
            <button
              type="button"
              onClick={() => onStartOrder(true)}
              className="h-[48px] sm:h-[46px] flex items-center justify-center gap-1.5 px-2.5 sm:px-4 text-xs sm:text-sm font-bold leading-none text-[#FFFDF9] bg-gradient-to-b from-[#DF4D70] to-[#C6385A] hover:from-[#D44164] hover:to-[#B82F50] border border-[#AC2A49] shadow-[inset_0_1px_0_rgba(255,232,238,0.35),0_2px_6px_rgba(122,26,48,0.28)] active:scale-[0.97] rounded-xl transition-all whitespace-nowrap cursor-pointer min-w-0"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span className="truncate">Serve · Lv.{activeLevelDef.level}</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="h-[48px] sm:h-[46px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 text-xs sm:text-sm font-bold leading-none text-[#3B2316] bg-gradient-to-b from-[#FAF0E2] to-[#EEDAC1] hover:from-[#F5E7D5] hover:to-[#E6CEB1] border border-[#CCA476] shadow-[inset_0_1px_0_rgba(255,253,248,0.85)] active:scale-[0.97] rounded-xl transition-all whitespace-nowrap cursor-pointer"
            >
              <Menu className="w-4 h-4 text-[#9A5A3A] shrink-0" />
              <span className="sm:hidden">Menu</span>
              <span className="hidden sm:inline">Bakery Menu</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRecipeMenuTab('gluten_free');
                setModal('recipes');
              }}
              aria-label="Open Gluten-Free & Dairy-Free Bakery Menu"
              className={`h-[48px] sm:h-[46px] min-w-[48px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 text-xs sm:text-sm font-bold leading-none rounded-xl border shadow-[inset_0_1px_0_rgba(255,253,248,0.82)] transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer ${
                dietaryPrefs.glutenFree || isGlutenFreeSpecialtyRecipe(selectedRecipeId)
                  ? 'bg-gradient-to-b from-[#2B6E53] to-[#215842] hover:from-[#245F47] hover:to-[#1B4A37] border-[#1A4735] text-[#FFFBF5]'
                  : 'bg-gradient-to-b from-[#EEF5EC] to-[#DCE8DB] hover:from-[#E5EFE2] hover:to-[#D0E0CF] border-[#7AA68D] text-[#1C4735]'
              }`}
            >
              <ShieldCheck
                className={`w-4 h-4 shrink-0 ${
                  dietaryPrefs.glutenFree || isGlutenFreeSpecialtyRecipe(selectedRecipeId)
                    ? 'text-[#D6F5E3]'
                    : 'text-[#24634A]'
                }`}
              />
              <span className="min-[460px]:hidden">
                {dietaryPrefs.dairyFree ? 'GF+DF' : 'GF'}
              </span>
              <span className="hidden min-[460px]:inline">
                {dietaryPrefs.dairyFree ? 'Gluten-Free · DF' : 'Gluten-Free'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenPetCounter}
              aria-label="Open Pet Treats Counter"
              className={`h-[48px] sm:h-[46px] min-w-[48px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 text-xs sm:text-sm font-bold leading-none rounded-xl border shadow-[inset_0_1px_0_rgba(255,253,248,0.82)] transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer ${
                petOrdersCount > 0
                  ? 'bg-gradient-to-b from-[#EEF5EC] to-[#DCE8DB] hover:from-[#E5EFE2] hover:to-[#D0E0CF] border-[#5E8C73] text-[#1C3B2D]'
                  : 'bg-gradient-to-b from-[#F9F3E9] to-[#EDE2D1] hover:from-[#F4EBDD] hover:to-[#E5D7C3] border-[#BFA07A] text-[#352319]'
              }`}
            >
              <PawPrint
                className={`w-4 h-4 shrink-0 ${
                  petOrdersCount > 0 ? 'text-[#245A45]' : 'text-[#8C5B38]'
                }`}
              />
              <span>Pets</span>
              {petOrdersCount > 0 && (
                <span className="font-mono-num text-[11px] font-bold leading-none px-1.5 py-0.5 rounded-full bg-[#245A45] text-[#FFFBF5]">
                  {petOrdersCount}
                </span>
              )}
            </button>
          </div>
        </div>
      )}
    </div>

      {/* BLOCKING BACKDROP + COLLAPSIBLE LEFT DRAWER — strict z-40 tier on mobile & desktop (1024px/1280px/1440px+) */}
      {drawerOpen && (
        <button
          type="button"
          aria-label="Close Bakery Menu Drawer"
          onClick={() => setDrawerOpen(false)}
          className="pointer-events-auto fixed inset-0 z-40 bg-[#160D08]/82 backdrop-blur-[3px] cursor-default"
        />
      )}
      <div
        className={`pointer-events-none fixed inset-0 z-40 flex items-end lg:items-center safe-area-hud sm:p-5 lg:p-6 ${
          drawerOpen ? '' : 'invisible'
        }`}
      >
        <aside
          role="dialog"
          aria-modal={drawerOpen}
          aria-label="Fafa Bakery Menu"
          aria-hidden={!drawerOpen}
          className={`w-[min(368px,calc(100vw-1.25rem))] sm:w-[376px] lg:w-[404px] max-h-[min(88dvh,calc(100dvh-1.5rem))] lg:max-h-[min(90dvh,calc(100dvh-2.5rem))] flex flex-col bg-[#FFFBF5] border border-[#D8BFA0] rounded-2xl shadow-2xl overflow-hidden transition-all duration-200 ease-out ${
            drawerOpen
              ? 'pointer-events-auto translate-x-0 opacity-100'
              : 'pointer-events-none -translate-x-[112%] opacity-0'
          }`}
        >
          {/* Sticky Drawer Header */}
          <div className="flex items-start justify-between gap-2 px-4 pt-3.5 pb-2.5 border-b border-[#EBDCC8] bg-[#FFFBF5] shrink-0">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-bold flex items-center gap-1 truncate" style={{ color: activeVenue.accentColor }}>
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{activeVenue.name}</span>
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2B1D16] tracking-tight leading-tight">
                Fafa Bakery
              </h1>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="text-right">
                <div className="font-mono-num text-[11px] sm:text-xs font-semibold text-[#6E5646]">
                  {save.ordersServed} served
                </div>
                {save.bestStreak > 0 && (
                  <div className="font-mono-num text-[11px] text-[#9A6820]">
                    Streak {save.bestStreak}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Collapse Bakery Drawer"
                className="min-w-[44px] min-h-[44px] -mr-1.5 flex items-center justify-center rounded-xl text-[#624B3D] hover:bg-[#F3E5D3] active:scale-95 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 lg:hidden" />
                <PanelLeftClose className="w-4 h-4 hidden lg:block" />
              </button>
            </div>
          </div>

          {/* Scrollable Drawer Body with generous safe-area bottom clearance so bottom buttons are never faint or cut off */}
          <div className="relative flex-1 min-h-0 overflow-y-auto px-4 pt-2.5 pb-[max(2.75rem,calc(var(--safe-bottom)+2rem))]">

        {/* Fafa Mascot Quick Helper Chip */}
        <div className="mt-2">
          <FafaMascot
            compact
            collapsible
            tip={
              petOrdersCount > 0
                ? `${petOrdersCount} adorable pet${petOrdersCount > 1 ? 's are' : ' is'} waiting at the Pet Treats Counter!`
                : hiredStaffCount === 0
                ? 'Hire Leo or Maya in Staff Team to slow patience & auto-prep pet treats!'
                : 'Stop the oven bar in the green zone for a Golden Crust coin bonus!'
            }
          />
        </div>

        {/* Active Global Festival & Special Offer Strip */}
        <button
          type="button"
          onClick={() => onOpenJukebox('festivals')}
          className="mt-2.5 w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition hover:brightness-[0.98] cursor-pointer"
          style={{
            backgroundColor: '#FFF5EB',
            borderColor: `${activeFestival.accentColor}45`,
          }}
        >
          <div className="min-w-0">
            <div
              className="text-[11px] font-extrabold truncate"
              style={{ color: activeFestival.accentColor }}
            >
              ★ {activeFestival.name}
            </div>
            <div className="text-[11px] font-semibold text-[#5C4436] truncate">
              {activeFestival.offerTitle}
            </div>
          </div>
          <span className="text-[11px] font-bold text-[#9A5A3A] shrink-0">Switch</span>
        </button>

        {/* Mood / Time-of-Day Atmosphere Toggle */}
        <div className="mt-2 grid grid-cols-3 gap-1.5" role="group" aria-label="Bakery Mood & Time of Day">
          {MOOD_TIME_ORDER.map((moodId) => {
            const mood = MOOD_TIMES[moodId];
            const active = save.moodTime === moodId;
            return (
              <button
                key={moodId}
                type="button"
                onClick={() => onSelectMoodTime(moodId)}
                className={`min-h-[44px] flex items-center justify-center gap-1 px-2 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#2B1D16] text-[#FFFBF5] border-[#2B1D16] shadow-xs'
                    : 'bg-[#FAF2E6] text-[#6E5646] border-[#E5D3BC] hover:bg-[#F3E5D3]'
                }`}
              >
                {moodId === 'sunny_morning' && (
                  <Sun className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#FCD34D]' : 'text-[#D97706]'}`} />
                )}
                {moodId === 'golden_evening' && (
                  <Sunset className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#FB923C]' : 'text-[#C2410C]'}`} />
                )}
                {moodId === 'cozy_rainy' && (
                  <CloudRain className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#93C5FD]' : 'text-[#2563EB]'}`} />
                )}
                <span className="truncate">{mood.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Career Level Row */}
        <div className="mt-2.5 sm:mt-3 flex items-center justify-between gap-2.5 py-2.5 px-3 bg-[#FAF2E6] border border-[#E5D3BC] rounded-xl">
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
            onClick={() => {
              closeDrawerOnCompact();
              setModal('levels');
            }}
            className="min-h-[44px] flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#3B2316] bg-[#F6E6D2] border border-[#D4AE82] rounded-xl hover:bg-[#EED9BE] active:scale-[0.97] transition-all shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Award className="w-3.5 h-3.5 text-[#C23658] shrink-0" />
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
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                closeDrawerOnCompact();
                setRecipeMenuTab('gluten_free');
                setModal('recipes');
              }}
              className="min-h-[44px] flex items-center gap-1 px-2.5 py-2 text-xs font-bold text-[#1C4735] bg-[#EEF5EC] border border-[#7AA68D] rounded-xl hover:bg-[#E1EDE0] active:scale-[0.97] transition-all shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#24634A] shrink-0" />
              <span>GF</span>
            </button>
            <button
              type="button"
              onClick={() => {
                closeDrawerOnCompact();
                setRecipeMenuTab('classic');
                setModal('recipes');
              }}
              className="min-h-[44px] px-3 py-2 text-xs font-bold text-[#3B2316] bg-[#F6E6D2] border border-[#D4AE82] rounded-xl hover:bg-[#EED9BE] active:scale-[0.97] transition-all shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              Flavors
            </button>
          </div>
        </div>

        {/* Single-Line Level Objective + Urgent/VIP Queue Preview before Starting a Run */}
        <div
          className={`mt-2.5 flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border text-[11px] font-semibold min-w-0 ${
            nextCustomerIsVip
              ? 'bg-[#FFFBEB] border-[#EAB308]/70 text-[#78350F]'
              : nextCustomerUrgent || urgentWaitingCount > 0
              ? 'bg-[#FFF1F2] border-[#FDA4AF] text-[#9F1239]'
              : 'bg-[#FAF2E6] border-[#E5D3BC] text-[#5C4436]'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <Target className="w-3.5 h-3.5 shrink-0 text-[#D94668]" />
            <span className="truncate">{levelObjectiveText}</span>
          </div>
          {nextCustomerIsVip ? (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#FDE68A] text-[#78350F] text-[10px] font-extrabold shrink-0">
              <Crown className="w-3 h-3 shrink-0" />
              VIP #1
            </span>
          ) : nextCustomerUrgent || urgentWaitingCount > 0 ? (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#FFE4E6] text-[#BE123C] text-[10px] font-extrabold shrink-0">
              <Clock className="w-3 h-3 shrink-0" />
              Urgent
            </span>
          ) : vipWaitingCount > 0 ? (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#FEF3C7] text-[#92400E] text-[10px] font-extrabold shrink-0">
              <Crown className="w-3 h-3 shrink-0" />
              VIP In Line
            </span>
          ) : null}
        </div>

        {/* Primary Play CTA + Urgent Delivery Phone Order */}
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onStartOrder(true)}
            className="flex-1 min-h-[48px] flex items-center justify-center gap-2 px-4 py-3 text-sm sm:text-base font-bold text-white bg-[#D94668] hover:bg-[#C23658] active:scale-[0.985] rounded-xl transition-all shadow-md cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span className="truncate">Serve #1 · Lv.{activeLevelDef.level}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              closeDrawerOnCompact();
              onTriggerPhoneCall();
            }}
            title={
              incomingCall
                ? 'Express Call ringing right now'
                : snoozedCall
                ? `Pick up held call from ${snoozedCall.customerName}`
                : 'Take an Urgent Express Phone Delivery Order'
            }
            className={`min-h-[48px] px-3.5 py-3 flex items-center justify-center gap-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-sm shrink-0 cursor-pointer ${
              incomingCall
                ? 'bg-[#DC2626] text-white animate-pulse'
                : snoozedCall
                ? 'bg-[#FEF3C7] text-[#92400E] border border-[#E5B869] hover:bg-[#FDE68A]'
                : 'bg-[#FFF3E0] text-[#B45309] border border-[#EAB875] hover:bg-[#FDE6C4]'
            }`}
          >
            <PhoneCall className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">
              {incomingCall
                ? 'Ringing!'
                : snoozedCall
                ? `Hold ${snoozedCall.secondsLeft}s`
                : phoneCallCooldownSec > 0
                ? `Call (${phoneCallCooldownSec}s)`
                : 'Express Call'}
            </span>
          </button>
        </div>

        {/* Endless Rush Mode CTA (3 Hearts High-Score Mode) */}
        <button
          type="button"
          onClick={() => {
            closeDrawerOnCompact();
            onStartEndless();
          }}
          className="mt-2 w-full min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] border border-[#F4A6B8] hover:brightness-[0.98] active:scale-[0.985] transition-all shadow-xs cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-center gap-0.5 text-[#E11D48] shrink-0">
              <Heart className="w-4 h-4 fill-current" />
            </div>
            <div className="text-left min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-[#881337] truncate">
                Endless Rush Mode
              </div>
              <div className="text-[10px] font-semibold text-[#9F1239] truncate">
                3 Hearts · Faster Orders · High-Score Run
              </div>
            </div>
          </div>
          <span className="font-mono-num text-[11px] font-extrabold text-[#9A3412] bg-white/85 border border-[#F3D2B3] px-2 py-1 rounded-lg shrink-0">
            {save.endlessHighScore > 0 ? `Best ${save.endlessHighScore}` : 'PLAY'}
          </span>
        </button>

        {/* Separate Pet Treats Counter + Progressive Staff Hiring Row */}
        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              closeDrawerOnCompact();
              onOpenPetCounter();
            }}
            className={`min-h-[46px] flex items-center justify-between gap-1.5 px-3 py-2 rounded-xl border-2 text-xs font-extrabold transition-all active:scale-[0.98] cursor-pointer ${
              petOrdersCount > 0
                ? 'bg-[#254B41] border-[#C9B08A] text-[#FFFBF5] shadow-xs'
                : 'bg-[#F6EFE3] border-[#D8C2A4] text-[#254B41] hover:bg-[#EFE3D0]'
            }`}
          >
            <span className="flex items-center gap-1.5 min-w-0">
              <PawPrint
                className={`w-4 h-4 shrink-0 ${
                  petOrdersCount > 0 ? 'text-[#E8D2AA]' : 'text-[#3B6D5F]'
                }`}
              />
              <span className="truncate">Pet Counter</span>
            </span>
            <span
              className={`font-mono-num text-[11px] px-1.5 py-0.5 rounded-full shrink-0 ${
                petOrdersCount > 0
                  ? 'bg-[#C99A52] text-[#24160D] animate-pulse'
                  : 'bg-[#FFFBF5] border border-[#DFCBB0] text-[#254B41]'
              }`}
            >
              {petOrdersCount > 0 ? petOrdersCount : 'Open'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              closeDrawerOnCompact();
              onOpenStaffHire();
            }}
            className="min-h-[46px] flex items-center justify-between gap-1.5 px-3 py-2 rounded-xl border-2 bg-[#FFF7ED] border-[#FDBA74] text-[#9A3412] hover:bg-[#FFEDD5] text-xs font-extrabold transition-all active:scale-[0.98] cursor-pointer"
          >
            <span className="flex items-center gap-1.5 min-w-0">
              <Users className="w-4 h-4 shrink-0 text-[#EA580C]" />
              <span className="truncate">Hire Staff</span>
            </span>
            <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded-full bg-white text-[#9A3412] shrink-0">
              {hiredStaffCount}/4
            </span>
          </button>
        </div>

        {/* Clean Uncrowded 2x3 Action Grid — all >=44px touch targets */}
        <div className="mt-2 grid grid-cols-3 gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              closeDrawerOnCompact();
              onOpenSpinWheel();
            }}
            className={`min-h-[44px] flex items-center justify-center gap-1 px-2 py-2 text-xs font-bold rounded-xl active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer ${
              canSpinToday
                ? 'bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B] hover:bg-[#FDE68A]'
                : 'bg-[#F5E9D8] text-[#2B1D16] border border-[#D8BFA0] hover:bg-[#ECD9C0]'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 shrink-0 ${canSpinToday ? 'text-[#D97706]' : 'text-[#9A5A3A]'}`} />
            <span>{canSpinToday ? 'Spin!' : 'Wheel'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              closeDrawerOnCompact();
              setModal('daily');
            }}
            className={`min-h-[44px] flex items-center justify-center gap-1 px-2 py-2 text-xs font-bold rounded-xl active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer ${
              hasDailyReward
                ? 'bg-[#FFF3D6] text-[#9A5A1A] border border-[#E7C070] hover:bg-[#FDE8BA]'
                : 'bg-[#F5E9D8] text-[#2B1D16] border border-[#D8BFA0] hover:bg-[#ECD9C0]'
            }`}
          >
            <Gift className={`w-3.5 h-3.5 shrink-0 ${hasDailyReward ? 'text-[#C97B2B]' : 'text-[#9A5A3A]'}`} />
            <span>{hasDailyReward ? 'Daily!' : 'Daily'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              closeDrawerOnCompact();
              setShopTab('equipment');
              setModal('shop');
            }}
            className="min-h-[44px] flex items-center justify-center gap-1 px-2 py-2 text-xs font-bold text-[#2B1D16] bg-[#F5E9D8] border border-[#D8BFA0] hover:bg-[#ECD9C0] active:scale-[0.97] rounded-xl transition-all whitespace-nowrap cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#9A5A3A] shrink-0" />
            <span>Shop</span>
          </button>

          <button
            type="button"
            onClick={() => {
              closeDrawerOnCompact();
              setShopTab('decorate');
              setModal('shop');
            }}
            className="min-h-[44px] flex items-center justify-center gap-1 px-2 py-2 text-xs font-bold text-[#2B1D16] bg-[#F5E9D8] border border-[#D8BFA0] hover:bg-[#ECD9C0] active:scale-[0.97] rounded-xl transition-all whitespace-nowrap cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5 text-[#C23658] shrink-0" />
            <span>Decorate</span>
          </button>
          <button
            type="button"
            onClick={() => {
              closeDrawerOnCompact();
              onOpenRecipeBook();
            }}
            className="min-h-[44px] flex items-center justify-center gap-1 px-2 py-2 text-xs font-bold text-[#2B1D16] bg-[#F5E9D8] border border-[#D8BFA0] hover:bg-[#ECD9C0] active:scale-[0.97] rounded-xl transition-all whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
            <span>Recipes</span>
          </button>
          <button
            type="button"
            onClick={() => {
              closeDrawerOnCompact();
              onOpenAchievements();
            }}
            className={`min-h-[44px] flex items-center justify-center gap-1 px-2 py-2 text-xs font-bold rounded-xl border active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer ${
              unclaimedBadgesCount > 0
                ? 'bg-[#254B41] text-[#FFFBF5] border-[#C9B08A] hover:bg-[#1E3F36]'
                : 'bg-[#F5E9D8] text-[#2B1D16] border-[#D8BFA0] hover:bg-[#ECD9C0]'
            }`}
          >
            <Trophy className={`w-3.5 h-3.5 shrink-0 ${unclaimedBadgesCount > 0 ? 'text-[#E8D2AA]' : 'text-[#9A5A3A]'}`} />
            <span>
              {unclaimedBadgesCount > 0 ? `Badges (${unclaimedBadgesCount})` : 'Badges'}
            </span>
          </button>
        </div>

        {/* Reviews Wall, Stats & Comfort, Gift Cake Card Row */}
        <div className="mt-1.5 grid grid-cols-3 gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              closeDrawerOnCompact();
              onOpenReviewsWall();
            }}
            className="min-h-[44px] flex items-center justify-center gap-1 px-2 py-2 text-xs font-bold text-[#2B1D16] bg-[#FAF2E6] border border-[#D8BFA0] hover:bg-[#F3E5D3] active:scale-[0.97] rounded-xl transition-all whitespace-nowrap cursor-pointer"
          >
            <MessageSquareHeart className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
            <span>Reviews</span>
          </button>
          <button
            type="button"
            onClick={() => {
              closeDrawerOnCompact();
              onOpenStats();
            }}
            className="min-h-[44px] flex items-center justify-center gap-1 px-2 py-2 text-xs font-bold text-[#2B1D16] bg-[#FAF2E6] border border-[#D8BFA0] hover:bg-[#F3E5D3] active:scale-[0.97] rounded-xl transition-all whitespace-nowrap cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
            <span>Stats</span>
          </button>
          <button
            type="button"
            onClick={() => {
              closeDrawerOnCompact();
              onOpenGiftCard();
            }}
            className="min-h-[44px] flex items-center justify-center gap-1 px-2 py-2 text-xs font-bold text-[#9F1239] bg-[#FFF1F2] border border-[#F5B5BF] hover:bg-[#FFE4E6] active:scale-[0.97] rounded-xl transition-all whitespace-nowrap cursor-pointer"
          >
            <Gift className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
            <span>Gift Card</span>
          </button>
        </div>

        {/* Clean subtle equipment status, Build Version & Privacy Policy footer */}
        <div className="mt-3 pt-2.5 border-t border-[#EBDCC8] space-y-1.5 text-[11px] text-[#6E5646]">
          <div className="flex items-center justify-between gap-2">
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
              <span className="text-[#1F8A5B] font-semibold">Offline Ready</span>
            </div>
            <a
              href="/privacy-policy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#6E5646] hover:text-[#2B1D16] underline underline-offset-2 whitespace-nowrap"
            >
              Privacy
            </a>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#7D6352] pt-0.5">
            <span className="font-mono-num truncate">Build {APP_VERSION}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleCheckForUpdate()}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                  updateCheckState === 'found'
                    ? 'bg-[#1F8A5B] text-white border-[#176E48]'
                    : 'bg-[#F5E9D8] hover:bg-[#ECD9C0] border-[#E2CCB0] text-[#5C3A28]'
                }`}
              >
                <RefreshCw
                  className={`w-3 h-3 shrink-0 ${
                    updateCheckState === 'checking' || updateCheckState === 'syncing'
                      ? 'animate-spin'
                      : ''
                  }`}
                />
                <span>
                  {updateCheckState === 'checking'
                    ? 'Checking…'
                    : updateCheckState === 'syncing'
                    ? 'Updating…'
                    : updateCheckState === 'found'
                    ? 'Install Update'
                    : updateCheckState === 'latest'
                    ? 'Up to Date'
                    : 'Check Update'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void handleForceSyncLatest()}
                title="Refresh app files without deleting your saved progress"
                className="min-h-[34px] px-2 py-1 rounded-lg bg-[#FFF5E8] hover:bg-[#F3E5D3] border border-[#E2CCB0] text-[11px] font-bold text-[#7A543E] transition cursor-pointer whitespace-nowrap"
              >
                Sync Latest
              </button>
            </div>
          </div>
        </div>
        </div>
        </aside>
      </div>

      {/* DAILY CHALLENGES & STREAK BONUS MODAL */}
      {modal === 'daily' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] safe-area-pad modal-enter">
          <div className="w-full max-w-md max-h-[min(86dvh,calc(100dvh-2rem))] flex flex-col overflow-hidden bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between gap-2 px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 border-b border-[#EBDCC8] shrink-0">
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16] truncate">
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
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#624B3D] hover:bg-[#F3E5D3] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-4 pb-10">
            {/* Daily Login Streak Bonus Card */}
            <div className="p-4 bg-[#FAF2E6] border border-[#E5D3BC] rounded-2xl space-y-3">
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

            {/* Weekly Bakery Challenge Card (date/week-based reset) */}
            <div className="mt-3 p-4 bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] border border-[#F59E0B]/50 rounded-2xl space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
                    Weekly Bakery Challenge · {save.weeklyChallenge.weekKey}
                  </div>
                  <div className="text-base font-bold text-[#2B1D16] mt-0.5">
                    {save.weeklyChallenge.title}
                  </div>
                  <p className="text-xs text-[#6E5646] mt-0.5">
                    {save.weeklyChallenge.description}
                  </p>
                </div>
                <span className="font-mono-num text-xs font-black text-[#9A3412] shrink-0">
                  +{save.weeklyChallenge.rewardCoins}c
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono-num">
                  <span className="text-[#6E5646]">Weekly Progress</span>
                  <span className="font-bold text-[#2B1D16]">
                    {save.weeklyChallenge.progress}/{save.weeklyChallenge.target}
                  </span>
                </div>
                <div className="h-2.5 bg-[#FDE68A] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      save.weeklyChallenge.progress >= save.weeklyChallenge.target
                        ? 'bg-[#1F8A5B]'
                        : 'bg-[#D97706]'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (save.weeklyChallenge.progress /
                            Math.max(1, save.weeklyChallenge.target)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={!weeklyChallengeReady}
                onClick={onClaimWeeklyChallenge}
                className={`w-full min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl transition-all ${
                  save.weeklyChallenge.claimed
                    ? 'bg-[#E8F5EE] text-[#1F8A5B] border border-[#B7DFC8] cursor-default'
                    : weeklyChallengeReady
                    ? 'bg-[#D97706] text-white hover:bg-[#B45309] active:scale-[0.98] shadow-xs cursor-pointer'
                    : 'bg-[#F3E1B9] text-[#8C6D46] cursor-not-allowed'
                }`}
              >
                {save.weeklyChallenge.claimed ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Weekly Reward Claimed</span>
                  </>
                ) : weeklyChallengeReady ? (
                  <>
                    <Trophy className="w-4 h-4" />
                    <span>Claim +{save.weeklyChallenge.rewardCoins} Weekly Coins</span>
                  </>
                ) : (
                  <span>Keep Baking This Week!</span>
                )}
              </button>
            </div>
            </div>
          </div>
        </div>
      )}

      {/* 45 CAREER LEVELS & 3 PROGRESSIVE VENUE MAPS MODAL */}
      {modal === 'levels' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] safe-area-pad modal-enter">
          <div className="w-full max-w-2xl max-h-[min(86dvh,calc(100dvh-2rem))] flex flex-col overflow-hidden bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between gap-2 px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 border-b border-[#EBDCC8] shrink-0">
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16] truncate">
                  World Maps &amp; Levels ({Math.min(save.highestStageUnlocked, CAREER_LEVELS.length)}/{CAREER_LEVELS.length})
                </h2>
                <p className="text-xs text-[#7D6352] mt-0.5 font-mono-num">
                  {totalStarsEarned} Total Stars · Finish each map to expand from Shop → Restaurant → Mall!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal('none')}
                aria-label="Close Career Levels"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#624B3D] hover:bg-[#F3E5D3] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-3.5 pb-12">

            {/* 3 Progressive Venue Map Tabs */}
            <div className="mt-3.5 grid grid-cols-3 gap-1.5 p-1 bg-[#F3E5D3] rounded-xl">
              {VENUE_ORDER.map((vid) => {
                const v = VENUES[vid];
                const vUnlocked = isVenueUnlocked(vid, save.highestStageUnlocked);
                const isTab = levelMapTab === vid;
                return (
                  <button
                    key={vid}
                    type="button"
                    onClick={() => {
                      setLevelMapTab(vid);
                      if (vUnlocked) onSelectVenue(vid);
                    }}
                    className={`min-h-[44px] flex flex-col items-center justify-center px-2 py-1.5 rounded-lg text-center transition-all cursor-pointer ${
                      isTab
                        ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                        : 'text-[#6E5646] hover:text-[#2B1D16]'
                    }`}
                  >
                    <span className="text-[11px] sm:text-xs font-bold flex items-center gap-1">
                      {!vUnlocked && <Lock className="w-3 h-3 opacity-60" />}
                      <span>Map {v.mapNumber}</span>
                    </span>
                    <span className="text-[10px] font-semibold truncate max-w-full opacity-80">
                      {v.shortName}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Map Info Banner */}
            <div className="mt-3 p-3 rounded-xl bg-[#FAF2E6] border border-[#E5D3BC] flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#2B1D16] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 shrink-0" style={{ color: selectedMapVenue.accentColor }} />
                  <span>{selectedMapVenue.name}</span>
                </div>
                <p className="text-xs text-[#6E5646] mt-0.5">
                  {selectedMapUnlocked
                    ? selectedMapVenue.subtitle
                    : selectedMapVenue.unlockRequirement}
                </p>
              </div>
              {selectedMapVenue.coinBonusPct > 0 && (
                <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#ECFDF5] text-[#15803D] shrink-0">
                  +{selectedMapVenue.coinBonusPct}% Coins
                </span>
              )}
            </div>

            <div className="mt-3.5 space-y-2.5">
              {mapLevels.map((lvl) => {
                const unlocked = lvl.level <= save.highestStageUnlocked;
                const active = selectedStageLevel === lvl.level;
                const bestStars = save.stageStars[lvl.level] ?? 0;
                const bestScore = save.highScores[lvl.level] ?? 0;
                const rewardRecipe = lvl.unlockRecipeId ? RECIPES[lvl.unlockRecipeId] : null;

                return (
                  <button
                    key={lvl.level}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      if (!unlocked) return;
                      onSelectVenue(lvl.venue);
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
                      {rewardRecipe && (
                        <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#15803D] bg-[#ECFDF5] px-2 py-0.5 rounded">
                          <Sparkles className="w-3 h-3" />
                          <span>Unlocks Recipe: {rewardRecipe.name}</span>
                        </div>
                      )}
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
        </div>
      )}

      {/* BAKERY MENU / CAKE FLAVORS & GLUTEN-FREE SECTION MODAL */}
      {modal === 'recipes' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] safe-area-pad modal-enter">
          <div className="w-full max-w-2xl max-h-[min(86dvh,calc(100dvh-2rem))] flex flex-col overflow-hidden bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between gap-2 px-4 sm:px-6 pt-4 sm:pt-5 pb-3 border-b border-[#EBDCC8] shrink-0">
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16] truncate">
                  Bakery Menu ({save.unlockedRecipes.length}/{RECIPE_ORDER.length})
                </h2>
                <p className="text-xs text-[#7D6352] mt-0.5">
                  Classic patisserie &amp; celiac-safe Gluten-Free bakes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal('none')}
                aria-label="Close Bakery Menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#624B3D] hover:bg-[#F3E5D3] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Clean Segmented Tabs: Classic Menu | Gluten-Free */}
            <div className="px-4 sm:px-6 pt-3 pb-2 bg-[#FFFBF5] border-b border-[#EFE3D2] shrink-0">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F3E5D3] rounded-xl">
                <button
                  type="button"
                  onClick={() => setRecipeMenuTab('classic')}
                  className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    recipeMenuTab === 'classic'
                      ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                      : 'text-[#6E5646] hover:text-[#2B1D16]'
                  }`}
                >
                  Classic Menu ({classicRecipeOrder.filter((id) => save.unlockedRecipes.includes(id)).length}/{classicRecipeOrder.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRecipeMenuTab('gluten_free')}
                  className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    recipeMenuTab === 'gluten_free'
                      ? 'bg-[#254B41] text-[#FFFBF5] shadow-xs'
                      : 'text-[#254B41] hover:bg-[#E7D8C3]/60'
                  }`}
                >
                  Gluten-Free ({gfUnlockedCount}/{GF_SPECIALTY_RECIPE_IDS.length})
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-4 pb-10">
              {recipeMenuTab === 'gluten_free' ? (
                <div className="space-y-3.5">
                  {/* Subtle Celiac + Dairy-Free + Safe Chocolate Control Panel */}
                  {(() => {
                    const activeFlour = dietaryPrefs.safeFlour ?? 'almond';
                    const activeDfBase = dietaryPrefs.dairyFreeBase ?? 'oat_milk';
                    const activeChoc = dietaryPrefs.chocolateOption ?? 'pure_cocoa';
                    const chocHint = getChocolateSwapHint(activeChoc, {
                      glutenFree: true,
                      dairyFree: dietaryPrefs.dairyFree,
                    });
                    return (
                      <div className="rounded-xl bg-[#F6EFE3] border border-[#D8C2A4] p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-sm font-bold text-[#254B41]">
                            GF &amp; GF+DF Kitchen
                          </div>
                          <div className="text-[11px] font-mono-num text-[#6E5646] whitespace-nowrap">
                            GF: {save.gfOrdersServed ?? 0} · GF+DF: {save.gfDfOrdersServed ?? 0} · Cocoa: {save.safeCocoaOrdersServed ?? 0}
                          </div>
                        </div>

                        {/* Subtle GF Only | GF + DF Toggle */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E4D4BE]">
                          <span className="text-xs font-bold text-[#254B41]">Mode</span>
                          <div className="flex items-center gap-1 p-0.5 bg-[#EADDC9] rounded-lg shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateDietaryPrefs({ glutenFree: true, dairyFree: false })
                              }
                              className={`min-h-[40px] px-3 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                                !dietaryPrefs.dairyFree
                                  ? 'bg-[#254B41] text-[#FFFBF5] shadow-xs'
                                  : 'text-[#4A372B] hover:text-[#2B1D16]'
                              }`}
                            >
                              GF Only
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateDietaryPrefs({ glutenFree: true, dairyFree: true })
                              }
                              className={`min-h-[40px] px-3 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                                dietaryPrefs.dairyFree
                                  ? 'bg-[#254B41] text-[#FFFBF5] shadow-xs'
                                  : 'text-[#4A372B] hover:text-[#2B1D16]'
                              }`}
                            >
                              GF + DF
                            </button>
                          </div>
                        </div>

                        {/* Safe Flours (5 celiac-safe options) */}
                        <div className="pt-2 border-t border-[#E4D4BE] space-y-1.5">
                          <div className="text-[11px] font-bold text-[#254B41]">
                            Flour: <span className="font-semibold text-[#5E4A3C]">{SAFE_FLOURS[activeFlour].shortLabel}</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {SAFE_FLOUR_ORDER.map((fid) => {
                              const active = activeFlour === fid;
                              return (
                                <button
                                  key={fid}
                                  type="button"
                                  onClick={() =>
                                    onUpdateDietaryPrefs({ glutenFree: true, safeFlour: fid })
                                  }
                                  className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                      : 'bg-[#FFFBF5] text-[#4A372B] border-[#DFCBB0] hover:bg-[#F3E5D3]'
                                  }`}
                                >
                                  {SAFE_FLOURS[fid].shortLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Dairy-Free Bases (4 lactose-free options) */}
                        <div className="pt-2 border-t border-[#E4D4BE] space-y-1.5">
                          <div className="text-[11px] font-bold text-[#254B41]">
                            Dairy-Free: <span className="font-semibold text-[#5E4A3C]">{DAIRY_FREE_BASES[activeDfBase].shortLabel}</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {DAIRY_FREE_BASE_ORDER.map((bid) => {
                              const active = activeDfBase === bid;
                              return (
                                <button
                                  key={bid}
                                  type="button"
                                  onClick={() =>
                                    onUpdateDietaryPrefs({
                                      glutenFree: true,
                                      dairyFree: true,
                                      dairyFreeBase: bid,
                                    })
                                  }
                                  className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                    active && dietaryPrefs.dairyFree
                                      ? 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                      : 'bg-[#FFFBF5] text-[#4A372B] border-[#DFCBB0] hover:bg-[#F3E5D3]'
                                  }`}
                                >
                                  {DAIRY_FREE_BASES[bid].shortLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Chocolate & Cocoa Safety Rules */}
                        <div className="pt-2 border-t border-[#E4D4BE] space-y-1.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-bold text-[#254B41]">Cocoa</span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                                  chocHint.severity === 'risk'
                                    ? 'bg-[#FEE2E2] text-[#991B1B]'
                                    : chocHint.severity === 'dairy'
                                    ? 'bg-[#FEF3C7] text-[#92400E]'
                                    : 'bg-[#E8F2EC] text-[#1E4738]'
                                }`}
                              >
                                {chocHint.severity === 'risk'
                                  ? 'Risk'
                                  : chocHint.severity === 'dairy'
                                  ? 'Dairy'
                                  : 'Safe'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {chocHint.severity !== 'safe' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateDietaryPrefs({ chocolateOption: 'pure_cocoa' })
                                  }
                                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#254B41] text-[#FFFBF5] text-[10px] font-bold cursor-pointer hover:bg-[#1C3B33]"
                                >
                                  Safe Cocoa
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setShowGfInfo((prev) => !prev)}
                                aria-label="Cocoa safety rules"
                                aria-expanded={showGfInfo}
                                className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center cursor-pointer ${
                                  showGfInfo
                                    ? 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                    : 'bg-[#FFFBF5] text-[#4A372B] border-[#DFCBB0] hover:bg-[#F3E5D3]'
                                }`}
                              >
                                <Info className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {CHOCOLATE_OPTION_ORDER.map((cid) => {
                              const meta = CHOCOLATE_OPTIONS[cid];
                              const active = activeChoc === cid;
                              const isRisk = meta.tier === 'cross_contact_risk';
                              const isDairy = meta.tier === 'dairy_lactose';
                              return (
                                <button
                                  key={cid}
                                  type="button"
                                  onClick={() => onUpdateDietaryPrefs({ chocolateOption: cid })}
                                  className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors flex items-center gap-1 cursor-pointer ${
                                    active
                                      ? isRisk
                                        ? 'bg-[#9A3412] text-[#FFFBF5] border-[#7C2D12]'
                                        : isDairy
                                        ? 'bg-[#B45309] text-[#FFFBF5] border-[#92400E]'
                                        : 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                      : 'bg-[#FFFBF5] text-[#4A372B] border-[#DFCBB0] hover:bg-[#F3E5D3]'
                                  }`}
                                >
                                  <span>{meta.shortLabel}</span>
                                  <span
                                    className={`text-[9px] px-1 py-0.5 rounded font-extrabold ${
                                      active
                                        ? 'bg-white/20 text-white'
                                        : isRisk
                                        ? 'bg-[#FEE2E2] text-[#991B1B]'
                                        : isDairy
                                        ? 'bg-[#FEF3C7] text-[#92400E]'
                                        : 'bg-[#E8F2EC] text-[#1E4738]'
                                    }`}
                                  >
                                    {isRisk ? 'Risk' : isDairy ? 'Dairy' : 'Safe'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                          {showGfInfo && (
                            <div
                              className={`text-[11px] leading-snug rounded-lg px-2.5 py-1.5 border ${
                                chocHint.severity === 'risk'
                                  ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#9F1239]'
                                  : chocHint.severity === 'dairy'
                                  ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                                  : 'bg-[#EEF5EC] border-[#C5DEC9] text-[#1E4738]'
                              }`}
                            >
                              {chocHint.message}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Dedicated Gluten-Free & Safe-Cocoa Specialty Recipes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {GF_SPECIALTY_RECIPE_IDS.map((id) => {
                      const recipe = RECIPES[id];
                      const unlocked = save.unlockedRecipes.includes(id);
                      const active = selectedRecipeId === id;
                      const bestStars = save.recipeStars[id] ?? 0;
                      const unlockPrice = getDiscountedCost(recipe.unlockCost, save.festivalId);
                      const canAfford = save.coins >= unlockPrice;
                      const safeCocoa = isSafeCocoaRecipe(recipe);

                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            if (unlocked) {
                              onUpdateDietaryPrefs({ glutenFree: true });
                              onSelectRecipe(id);
                              setModal('none');
                            } else if (canAfford) {
                              onUnlockRecipe(id, recipe.unlockCost);
                              onUpdateDietaryPrefs({ glutenFree: true });
                            } else {
                              setShopTab('flavors');
                              setModal('shop');
                            }
                          }}
                          className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                            active
                              ? 'bg-[#F3EFE6] border-[#254B41] ring-1 ring-[#254B41]/35'
                              : unlocked
                              ? 'bg-[#FAF5EC] border-[#DFCBB0] hover:border-[#254B41]/60'
                              : 'bg-[#F2EAE0]/75 border-[#E2D4C3] opacity-90 hover:opacity-100'
                          }`}
                        >
                          <RecipeIcon recipeId={id} className="w-11 h-11 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-sm font-semibold text-[#2B1D16] truncate">
                                {recipe.name}
                              </span>
                              {!unlocked && <Lock className="w-3.5 h-3.5 text-[#8C6D58] shrink-0" />}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1">
                              <span className="px-1.5 py-0.5 rounded bg-[#E8F2EC] border border-[#B2CEBE] text-[10px] font-extrabold text-[#1E4738]">
                                {dietaryPrefs.dairyFree ? 'GF + DF' : 'GF'}
                              </span>
                              {safeCocoa && (
                                <span className="px-1.5 py-0.5 rounded bg-[#F5E8DA] border border-[#D4B494] text-[10px] font-extrabold text-[#4E2A1A]">
                                  Safe-Cocoa
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#6E5646] mt-1 line-clamp-1">
                              {recipe.ingredients
                                .map(
                                  (ing) =>
                                    getDisplayIngredient(ing, {
                                      glutenFree: true,
                                      dairyFree: dietaryPrefs.dairyFree,
                                      safeFlour: dietaryPrefs.safeFlour,
                                      dairyFreeBase: dietaryPrefs.dairyFreeBase,
                                      chocolateOption: dietaryPrefs.chocolateOption,
                                    }).shortLabel
                                )
                                .join(' · ')}
                            </p>
                            <div className="mt-1.5 flex items-center justify-between text-xs text-[#254B41]">
                              <span className="font-mono-num font-semibold">
                                {unlocked
                                  ? `${recipe.targetTemp}°C · +${recipe.baseCoins}c`
                                  : `Unlock: ${unlockPrice}c`}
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

                  {/* Quiet tip: adapt any classic bake */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EBDCC8] text-xs text-[#6E5646]">
                    <span>
                      Any Classic recipe can also be baked Gluten-Free or GF + DF using the prep toggle.
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDietaryPrefs({
                          glutenFree: !dietaryPrefs.glutenFree,
                          dairyFree: !dietaryPrefs.glutenFree ? dietaryPrefs.dairyFree : false,
                        })
                      }
                      className="font-bold text-[#254B41] underline underline-offset-2 hover:text-[#1A372F] whitespace-nowrap cursor-pointer"
                    >
                      {dietaryPrefs.glutenFree
                        ? 'GF Prep Default: On (Turn Off)'
                        : 'Set GF as Prep Default'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {classicRecipeOrder.map((id) => {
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
              )}
            </div>
          </div>
        </div>
      )}

      {/* REDESIGNED CLEAN 3-TAB UPGRADE SHOP MODAL */}
      {modal === 'shop' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] safe-area-pad modal-enter">
          <div className="w-full max-w-xl max-h-[min(86dvh,calc(100dvh-2rem))] flex flex-col overflow-hidden bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl shadow-2xl">
            {/* Header + Coin Balance */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 border-b border-[#EBDCC8] shrink-0">
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16] truncate">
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
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#624B3D] hover:bg-[#F3E5D3] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-3 pb-10">

            {/* Active Festival Shop Discount Callout */}
            {activeFestival.shopDiscountPct > 0 && (
              <div className="mt-3 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#ECFDF5] border border-[#86EFAC] text-xs font-bold text-[#15803D]">
                <span className="inline-flex items-center gap-1.5">
                  <Gift className="w-4 h-4" />
                  <span>{activeFestival.name} Sale Active!</span>
                </span>
                <span>{activeFestival.shopDiscountPct}% OFF</span>
              </div>
            )}

            {/* Clean 3-Tab Switcher: Kitchen Gear, Decorate Cosmetics, New Flavors */}
            <div className="mt-3.5 grid grid-cols-3 gap-1.5 p-1 bg-[#F3E5D3] rounded-xl">
              <button
                type="button"
                onClick={() => setShopTab('equipment')}
                className={`min-h-[44px] flex items-center justify-center gap-1 py-2 px-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  shopTab === 'equipment'
                    ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                    : 'text-[#6E5646] hover:text-[#2B1D16]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#D94668] shrink-0" />
                <span>Gear</span>
              </button>
              <button
                type="button"
                onClick={() => setShopTab('decorate')}
                className={`min-h-[44px] flex items-center justify-center gap-1 py-2 px-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  shopTab === 'decorate'
                    ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                    : 'text-[#6E5646] hover:text-[#2B1D16]'
                }`}
              >
                <Palette className="w-3.5 h-3.5 text-[#C23658] shrink-0" />
                <span>Decorate</span>
              </button>
              <button
                type="button"
                onClick={() => setShopTab('flavors')}
                className={`min-h-[44px] flex items-center justify-center gap-1 py-2 px-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  shopTab === 'flavors'
                    ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                    : 'text-[#6E5646] hover:text-[#2B1D16]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 text-[#9A5A3A] shrink-0" />
                <span>Flavors ({lockedRecipes.length})</span>
              </button>
            </div>

            {/* TAB 1: KITCHEN EQUIPMENT UPGRADES */}
            {shopTab === 'equipment' && (
              <div className="mt-4 space-y-3">
                {UPGRADES.map((upg) => {
                  const currentLv = save.upgrades[upg.key] ?? 1;
                  const isMax = currentLv >= upg.maxLevel;
                  const baseCost = isMax ? 0 : upg.costs[currentLv - 1] ?? 0;
                  const cost = isMax ? 0 : getDiscountedCost(baseCost, save.festivalId);
                  const hasDiscount = !isMax && cost < baseCost;
                  const canAfford = !isMax && save.coins >= cost;
                  const coinsNeeded = Math.max(0, cost - save.coins);
                  const nextDelta = !isMax ? upg.nextDeltas[currentLv - 1] : null;
                  const nextEffect = !isMax ? upg.effectLabels[currentLv] : null;

                  return (
                    <div
                      key={upg.key}
                      className={`p-3.5 sm:p-4 rounded-2xl border space-y-3 transition-colors ${
                        isMax
                          ? 'bg-[#F2FAF5] border-[#BFE2CD]'
                          : canAfford
                          ? 'bg-[#FAF3E8] border-[#DEC4A2]'
                          : 'bg-[#F8F3EC] border-[#E8DCCB]'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <UpgradeEquipmentIcon upgradeKey={upg.key} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2 min-w-0">
                            <h3 className="text-sm sm:text-base font-bold text-[#2B1D16] leading-snug break-words min-w-0">
                              {upg.name}
                            </h3>
                            <span
                              className={`font-mono-num text-xs font-extrabold px-2 py-0.5 rounded-lg shrink-0 ${
                                isMax
                                  ? 'bg-[#E1F3E8] text-[#176E48]'
                                  : 'bg-[#F1E2CE] text-[#7A4424]'
                              }`}
                            >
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

                      {/* Current vs Next Delta Benefit + Atomic Upgrade Button */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5 min-w-0">
                        <div className="space-y-1 text-xs min-w-0">
                          <div className="text-[#5C4436] leading-snug">
                            <span className="font-semibold text-[#2B1D16]">Active:</span>{' '}
                            {upg.effectLabels[currentLv - 1]}
                          </div>
                          {nextDelta && (
                            <div className="flex flex-wrap items-center gap-1.5 text-[#176E48] font-semibold leading-snug">
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#E4F4EB] border border-[#BFE2CD] text-[11px] font-extrabold text-[#155E3E]">
                                Next Lv.{currentLv + 1}: {nextDelta}
                              </span>
                              {nextEffect && (
                                <span className="text-[11px] text-[#5C6E63] font-medium">
                                  ({nextEffect})
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={isMax || !canAfford}
                          onClick={() => onBuyUpgrade(upg.key, cost)}
                          className={`min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                            isMax
                              ? 'bg-[#E8F5EE] text-[#1F8A5B] border border-[#B7DFC8] cursor-default'
                              : canAfford
                              ? 'bg-[#D94668] text-white hover:bg-[#C23658] active:scale-[0.98] shadow-xs cursor-pointer'
                              : 'bg-[#E8DBCA] text-[#7D6656] border border-[#D9C7B0] cursor-not-allowed'
                          }`}
                        >
                          {isMax ? (
                            <>
                              <Check className="w-4 h-4 shrink-0" />
                              <span>Maxed Out</span>
                            </>
                          ) : canAfford ? (
                            <>
                              <Coins className="w-3.5 h-3.5 shrink-0" />
                              <span>Upgrade · {cost}c</span>
                              {hasDiscount && (
                                <span className="text-[10px] line-through opacity-75 ml-0.5">
                                  {baseCost}
                                </span>
                              )}
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                              <span>Need {coinsNeeded}c ({cost}c)</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 2: BAKERY CUSTOMIZATION COSMETICS (DECORATE) */}
            {shopTab === 'decorate' && (
              <div className="mt-4 space-y-5">
                {(
                  [
                    {
                      category: 'wallpaper',
                      heading: 'Wallpapers & Themes',
                      sub: 'Instantly re-style your bakery walls',
                    },
                    {
                      category: 'counter',
                      heading: 'Table Cloths & Counter Styles',
                      sub: 'Dress up your service counter & café tables',
                    },
                    {
                      category: 'lighting',
                      heading: 'Cute Lighting Accents',
                      sub: 'Fairy lights, glowing "Fafa Bakery" neon & brass lamps',
                    },
                  ] as const
                ).map((section) => {
                  const items = COSMETIC_ITEMS.filter((c) => c.category === section.category);
                  return (
                    <div key={section.category}>
                      <div className="mb-2">
                        <h3 className="text-sm font-bold text-[#2B1D16]">{section.heading}</h3>
                        <p className="text-[11px] text-[#7D6352]">{section.sub}</p>
                      </div>
                      <div className="space-y-2.5">
                        {items.map((item) => {
                          const owned = item.cost === 0 || save.ownedCosmetics.includes(item.key);
                          const equipped =
                            (item.category === 'wallpaper' && save.wallpaperId === item.valueId) ||
                            (item.category === 'counter' && save.counterStyleId === item.valueId) ||
                            (item.category === 'lighting' && save.lightingAccentId === item.valueId);
                          const discCost =
                            item.cost > 0 ? getDiscountedCost(item.cost, save.festivalId) : 0;
                          const canAfford = owned || save.coins >= discCost;

                          return (
                            <div
                              key={item.key}
                              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 rounded-2xl border transition-all ${
                                equipped
                                  ? 'bg-[#FDF1F4] border-[#D94668]'
                                  : 'bg-[#FAF3E8] border-[#E5D3BC]'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className="w-11 h-11 rounded-xl border-2 border-white shadow-sm shrink-0 overflow-hidden flex"
                                  aria-hidden="true"
                                >
                                  <div className="w-1/2 h-full" style={{ backgroundColor: item.swatchA }} />
                                  <div className="w-1/2 h-full" style={{ backgroundColor: item.swatchB }} />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-sm font-bold text-[#2B1D16] truncate">
                                    {item.name}
                                  </div>
                                  <p className="text-xs text-[#6E5646] leading-snug mt-0.5">
                                    {item.description}
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={equipped || !canAfford}
                                onClick={() => onBuyOrEquipCosmetic(item)}
                                className={`min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                                  equipped
                                    ? 'bg-[#E8F5EE] text-[#1F8A5B] border border-[#B7DFC8] cursor-default'
                                    : owned
                                    ? 'bg-[#2B1D16] text-white hover:bg-[#422D22] active:scale-[0.98] cursor-pointer'
                                    : canAfford
                                    ? 'bg-[#D94668] text-white hover:bg-[#C23658] active:scale-[0.98] shadow-xs cursor-pointer'
                                    : 'bg-[#E8DBCA] text-[#8C7565] cursor-not-allowed'
                                }`}
                              >
                                {equipped ? (
                                  <>
                                    <Check className="w-4 h-4" />
                                    <span>Equipped</span>
                                  </>
                                ) : owned ? (
                                  <span>Equip</span>
                                ) : (
                                  <>
                                    <Coins className="w-3.5 h-3.5" />
                                    <span>Buy · {discCost}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 3: SPECIALTY CAKE FLAVORS TO UNLOCK */}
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
                    const discCost = getDiscountedCost(recipe.unlockCost, save.festivalId);
                    const canAfford = save.coins >= discCost;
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
                              {recipe.unlockLevel ? ` · Free at Lv.${recipe.unlockLevel}` : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onUnlockRecipe(id, discCost)}
                          className={`min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                            canAfford
                              ? 'bg-[#1F8A5B] text-white hover:bg-[#176E48] active:scale-[0.98] shadow-xs cursor-pointer'
                              : 'bg-[#E8DBCA] text-[#8C7565] cursor-not-allowed'
                          }`}
                        >
                          <Coins className="w-3.5 h-3.5" />
                          <span>
                            Unlock · {discCost}
                            {discCost < recipe.unlockCost && (
                              <span className="ml-1 line-through opacity-70">{recipe.unlockCost}</span>
                            )}
                          </span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
