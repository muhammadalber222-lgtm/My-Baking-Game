import { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { AchievementToast } from './components/AchievementToast';
import { CoinBurstEvent, CoinFlyOverlay } from './components/CoinFlyOverlay';
import { DialogueBanner } from './components/DialogueBanner';
import { GameHUD } from './components/GameHUD';
import { GiftCakeModal } from './components/GiftCakeModal';
import { HubOverlay } from './components/HubOverlay';
import { IngredientGrabOverlay } from './components/IngredientGrabOverlay';
import { JukeboxThemeModal } from './components/JukeboxThemeModal';
import { OrderTicketOverlay } from './components/OrderTicketOverlay';
import { PauseModal } from './components/PauseModal';
import { PetCounterModal } from './components/PetCounterModal';
import { PhoneCallModal } from './components/PhoneCallModal';
import { OfflineIndicator, PWAUpdateBanner } from './components/PWAInstallButton';
import { RecipeBookModal } from './components/RecipeBookModal';
import { ReviewsWallModal } from './components/ReviewsWallModal';
import { ServeSummaryOverlay } from './components/ServeSummaryOverlay';
import { SpinWheelModal } from './components/SpinWheelModal';
import { StaffHireModal } from './components/StaffHireModal';
import { StatsSummaryModal } from './components/StatsSummaryModal';
import { TutorialGuide } from './components/TutorialGuide';
import { sound } from './game/audio';
import { getDailyStreakRewardCoins, getTodayDateKey } from './game/challenges';
import { BakingGameEngine } from './game/engine';
import { triggerHaptic } from './game/haptics';
import {
  ACHIEVEMENTS,
  CosmeticItemDef,
  SpinWheelSegment,
  evaluateNewAchievements,
} from './game/extras';
import { GF_SPECIALTY_RECIPE_IDS } from './game/dietary';
import { PET_RECIPES, STAFF_ROSTER } from './game/petsAndStaff';
import { RECIPES, UPGRADES } from './game/recipes';
import { loadSaveData, persistSaveData, ensureCurrentDailyReport } from './game/storage';
import {
  AchievementToastItem,
  AudioMode,
  BakeryThemeId,
  CounterStyleId,
  DietaryPreferences,
  FestivalId,
  FrostingId,
  Handedness,
  HubZoneId,
  InscriptionInkId,
  LightingAccentId,
  MoodTimeId,
  MusicTrackId,
  PetRecipeId,
  RecipeId,
  SaveData,
  StaffRoleId,
  ToppingId,
  UISnapshot,
  UpgradeKey,
  VenueId,
  WallpaperId,
} from './game/types';
import { voice } from './game/voice';
import { getDiscountedCost } from './game/worlds';

const INITIAL_SNAPSHOT: UISnapshot = {
  phase: 'HUB',
  isPaused: false,
  gameMode: 'career',
  order: null,
  selectedRecipeId: 'vanilla_cupcake',
  selectedStageLevel: 1,
  rushTimeLeftSec: null,
  rushTimerTotalSec: null,
  comboStreak: 0,
  comboMultiplier: 1,
  feverActive: false,
  endlessHearts: 3,
  endlessScore: 0,
  endlessOrdersServed: 0,
  themeId: 'sakura_cafe',
  venueId: 'bakery_shop',
  festivalId: 'christmas',
  wallpaperId: 'classic_cream',
  moodTime: 'sunny_morning',
  counterStyleId: 'warm_oak',
  lightingAccentId: 'none',
  activeHubZone: 'counter' as HubZoneId,
  waitingCustomersCount: 6,
  urgentWaitingCount: 0,
  vipWaitingCount: 0,
  nextCustomerIsVip: false,
  nextCustomerUrgent: false,
  nextCustomerName: null,
  activeDialogue: null,
  incomingCall: null,
  snoozedCall: null,
  phoneCallCooldownSec: 28,
  callGraceBufferSec: 0,
  loungePatienceRate: 1,
  ingredientsAdded: [],
  allIngredientsAdded: false,
  whiskActive: false,
  smoothness: 0,
  prepGlutenFree: false,
  prepDairyFree: false,
  cleanPanVerified: false,
  prepSafeFlour: 'almond',
  prepDairyFreeBase: 'oat_milk',
  prepChocolateOption: 'pure_cocoa',
  pourProgress: 0,
  panInOven: false,
  ovenDoorClosed: false,
  ovenTemp: 0,
  bakeProgress: 0,
  bakingActive: false,
  bakeFinished: false,
  bakeStatus: 'Waiting',
  bakeTimerSec: 0,
  activeTool: 'pipe',
  selectedFrosting: 'strawberry',
  selectedTopping: null,
  pipeBrushSize: 'wide',
  turntableSpinning: false,
  turntableSpeed: 0.45,
  frostingCoverage: 0,
  placedToppingsCount: {
    strawberry: 0,
    cherry: 0,
    blueberry: 0,
    sprinkles: 0,
    choco_chips: 0,
    macaron: 0,
    mint_leaf: 0,
    candle: 0,
  },
  inscription: null,
  selectedInkId: 'chocolate',
  canUndoDecor: false,
  canUndoTopping: false,
  grabMiniGamePending: false,
  shiftEvent: 'none',
  activeOops: null,
  ovenMeterPos: 0.5,
  ovenMeterSweetMin: 0.36,
  ovenMeterSweetMax: 0.64,
  goldenCrustEarned: false,
  ovenPullFeedback: 'none',
  petOrders: [],
  chefStation: 'front_counter',
  chefMovingToPets: false,
  activeStaffCount: 0,
  staffAssistCooldownSec: 0,
  staffTipNotice: null,
  score: null,
  hintText: '',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BakingGameEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [snapshot, setSnapshot] = useState<UISnapshot>(INITIAL_SNAPSHOT);
  const [jukeboxTab, setJukeboxTab] = useState<'none' | 'songs' | 'festivals' | 'themes'>('none');
  const [showSpinWheel, setShowSpinWheel] = useState(false);
  const [showRecipeBook, setShowRecipeBook] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showPetCounter, setShowPetCounter] = useState(false);
  const [showStaffHire, setShowStaffHire] = useState(false);
  const [showReviewsWall, setShowReviewsWall] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [giftCardRecipe, setGiftCardRecipe] = useState<string | null>(null);
  const [toastQueue, setToastQueue] = useState<AchievementToastItem[]>([]);
  const [forceShowTutorial, setForceShowTutorial] = useState(false);
  const [coinBurst, setCoinBurst] = useState<CoinBurstEvent | null>(null);
  const [coinPopKey, setCoinPopKey] = useState(0);
  const prevCoinsRef = useRef<number>(save.coins);
  const coinBurstIdRef = useRef<number>(1);
  const actionLockRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const delta = save.coins - prevCoinsRef.current;
    prevCoinsRef.current = save.coins;
    if (delta > 0) {
      setCoinBurst({ id: coinBurstIdRef.current++, amount: delta });
    }
  }, [save.coins]);

  const handleCoinArrive = useCallback(() => {
    sound.playCoin();
    triggerHaptic('light');
    setCoinPopKey((k) => k + 1);
  }, []);

  const guardAction = useCallback((key: string, cooldownMs = 280): boolean => {
    const now = Date.now();
    const last = actionLockRef.current[key] ?? 0;
    if (now - last < cooldownMs) return false;
    actionLockRef.current[key] = now;
    return true;
  }, []);

  const closeAllOverlays = useCallback(() => {
    setJukeboxTab('none');
    setShowSpinWheel(false);
    setShowRecipeBook(false);
    setShowAchievements(false);
    setShowPetCounter(false);
    setShowStaffHire(false);
    setShowReviewsWall(false);
    setShowStats(false);
    setGiftCardRecipe(null);
    setForceShowTutorial(false);
  }, []);

  // Auto-dismiss front achievement toast after 4.5s
  useEffect(() => {
    if (toastQueue.length === 0) return;
    const timer = window.setTimeout(() => {
      setToastQueue((prev) => prev.slice(1));
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [toastQueue]);

  const handleSaveFromEngine = useCallback((nextSave: SaveData) => {
    const { nextSave: evaluated, newlyUnlocked } = evaluateNewAchievements(nextSave);
    persistSaveData(evaluated);
    setSave(evaluated);
    if (newlyUnlocked.length > 0) {
      engineRef.current?.updateSave(evaluated);
      setToastQueue((prev) => [...prev, ...newlyUnlocked]);
    }
  }, []);

  const commitSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const updated = updater(prev);
      if (updated === prev) return prev;
      const { nextSave: evaluated, newlyUnlocked } = evaluateNewAchievements(updated);
      persistSaveData(evaluated);
      engineRef.current?.updateSave(evaluated);
      if (newlyUnlocked.length > 0) {
        setToastQueue((q) => [...q, ...newlyUnlocked]);
      }
      return evaluated;
    });
  }, []);

  // Automatically unlock Web Audio & speech synthesis on first user gesture so voices speak instantly
  useEffect(() => {
    const unlockAudio = () => {
      sound.unlock();
      voice.unlock();
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  // Sync UI when Jukebox auto-cycles to the next track
  useEffect(() => {
    sound.setOnTrackAutoAdvance((nextTrack) => {
      commitSave((prev) => ({ ...prev, musicTrackId: nextTrack }));
    });
    return () => {
      sound.setOnTrackAutoAdvance(null);
    };
  }, [commitSave]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const initial = loadSaveData();
    const engine = new BakingGameEngine(
      canvas,
      initial,
      (nextSnap) => setSnapshot(nextSnap),
      handleSaveFromEngine
    );
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleSaveFromEngine]);

  const isGameplayPhase =
    snapshot.phase === 'PREP_MIX' ||
    snapshot.phase === 'POUR' ||
    snapshot.phase === 'BAKE' ||
    snapshot.phase === 'DECORATE';

  // Allow Escape key to toggle Pause during active baking phases
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isGameplayPhase) {
        engineRef.current?.setPaused(!snapshot.isPaused);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isGameplayPhase, snapshot.isPaused]);

  const handleSetAudioMode = useCallback(
    (mode: AudioMode) => {
      sound.unlock();
      commitSave((prev) => ({
        ...prev,
        audioMode: mode,
        muted: mode === 'mute',
        musicMuted: mode !== 'full',
      }));
    },
    [commitSave]
  );

  const handleCycleAudioMode = useCallback(() => {
    sound.unlock();
    commitSave((prev) => {
      const next: AudioMode =
        prev.audioMode === 'full'
          ? 'sfx_only'
          : prev.audioMode === 'sfx_only'
          ? 'mute'
          : 'full';
      return {
        ...prev,
        audioMode: next,
        muted: next === 'mute',
        musicMuted: next !== 'full',
      };
    });
  }, [commitSave]);

  const handleToggleMusic = useCallback(() => {
    sound.unlock();
    commitSave((prev) => {
      const nextMusicMuted = !prev.musicMuted;
      const nextAudioMode: AudioMode = prev.muted
        ? 'mute'
        : nextMusicMuted
        ? 'sfx_only'
        : 'full';
      return { ...prev, musicMuted: nextMusicMuted, audioMode: nextAudioMode };
    });
  }, [commitSave]);

  const handleToggleVoice = useCallback(() => {
    sound.unlock();
    sound.playClick();
    commitSave((prev) => ({ ...prev, voiceMuted: !prev.voiceMuted }));
  }, [commitSave]);

  const handleSetHandedness = useCallback(
    (handedness: Handedness) => {
      sound.playClick();
      commitSave((prev) => ({ ...prev, handedness }));
    },
    [commitSave]
  );

  const handleSelectTrack = useCallback(
    (trackId: MusicTrackId) => {
      sound.unlock();
      sound.setMuted(false);
      sound.setMusicMuted(false);
      sound.setTrack(trackId, true);
      commitSave((prev) => ({
        ...prev,
        musicTrackId: trackId,
        muted: false,
        musicMuted: false,
        audioMode: 'full',
      }));
    },
    [commitSave]
  );

  const handleToggleAutoCycleMusic = useCallback(() => {
    sound.playClick();
    commitSave((prev) => {
      const next = !prev.musicAutoCycle;
      sound.setAutoCycle(next);
      return { ...prev, musicAutoCycle: next };
    });
  }, [commitSave]);

  const handleSelectTheme = useCallback(
    (themeId: BakeryThemeId) => {
      sound.playClick();
      commitSave((prev) => ({ ...prev, themeId }));
    },
    [commitSave]
  );

  const handleToggleAutoChangeTheme = useCallback(() => {
    sound.playClick();
    commitSave((prev) => ({ ...prev, autoChangeTheme: !prev.autoChangeTheme }));
  }, [commitSave]);

  const handleSelectVenue = useCallback(
    (venueId: VenueId) => {
      sound.playClick();
      commitSave((prev) => ({ ...prev, venueId }));
    },
    [commitSave]
  );

  const handleSelectFestival = useCallback(
    (festivalId: FestivalId) => {
      sound.playClick();
      commitSave((prev) => ({ ...prev, festivalId }));
    },
    [commitSave]
  );

  const handleSelectWallpaper = useCallback(
    (wallpaperId: WallpaperId) => {
      sound.playClick();
      commitSave((prev) => ({ ...prev, wallpaperId }));
    },
    [commitSave]
  );

  const handleSelectMoodTime = useCallback(
    (moodTime: MoodTimeId) => {
      sound.playClick();
      commitSave((prev) => ({ ...prev, moodTime }));
    },
    [commitSave]
  );

  const handleBuyOrEquipCosmetic = useCallback(
    (item: CosmeticItemDef) => {
      sound.unlock();
      commitSave((prev) => {
        const alreadyOwned = item.cost === 0 || prev.ownedCosmetics.includes(item.key);
        const discCost = item.cost > 0 ? getDiscountedCost(item.cost, prev.festivalId) : 0;
        if (!alreadyOwned && prev.coins < discCost) return prev;

        const nextOwned = alreadyOwned
          ? prev.ownedCosmetics
          : [...prev.ownedCosmetics, item.key];
        const nextCoins = alreadyOwned ? prev.coins : prev.coins - discCost;

        if (alreadyOwned) {
          sound.playClick();
        } else {
          sound.playUpgrade();
        }

        return {
          ...prev,
          coins: nextCoins,
          ownedCosmetics: nextOwned,
          wallpaperId:
            item.category === 'wallpaper'
              ? (item.valueId as WallpaperId)
              : prev.wallpaperId,
          counterStyleId:
            item.category === 'counter'
              ? (item.valueId as CounterStyleId)
              : prev.counterStyleId,
          lightingAccentId:
            item.category === 'lighting'
              ? (item.valueId as LightingAccentId)
              : prev.lightingAccentId,
        };
      });
    },
    [commitSave]
  );

  const handleClaimSpin = useCallback(
    (segment: SpinWheelSegment, todayKey: string) => {
      sound.unlock();
      commitSave((prev) => {
        if (prev.lastSpinDate === todayKey) return prev;
        const nextBoosts = { ...prev.boosts };
        let nextCoins = prev.coins;
        let gainedCoins = 0;
        if (segment.rewardType === 'coins') {
          gainedCoins = segment.amount;
          nextCoins += gainedCoins;
        } else if (segment.rewardType === 'patience') {
          nextBoosts.patienceBoosts += segment.amount;
        } else if (segment.rewardType === 'frosting') {
          nextBoosts.freeFrostingCoats += segment.amount;
        } else if (segment.rewardType === 'sprinkles') {
          nextBoosts.freeSprinkles += segment.amount;
        }
        const dailyReport = ensureCurrentDailyReport(prev.dailyReport);
        return {
          ...prev,
          coins: nextCoins,
          totalCoinsEarned: prev.totalCoinsEarned + gainedCoins,
          dailyReport: {
            ...dailyReport,
            coinsEarned: dailyReport.coinsEarned + gainedCoins,
          },
          boosts: nextBoosts,
          lastSpinDate: todayKey,
          totalSpins: prev.totalSpins + 1,
        };
      });
    },
    [commitSave]
  );

  const handleClaimAchievement = useCallback(
    (achievementId: string) => {
      sound.unlock();
      const ach = ACHIEVEMENTS.find((a) => a.id === achievementId);
      if (!ach) return;
      commitSave((prev) => {
        const isUnlocked =
          prev.unlockedAchievements.includes(achievementId) ||
          ach.getProgress(prev) >= ach.target;
        if (!isUnlocked || prev.claimedAchievements.includes(achievementId)) {
          return prev;
        }
        sound.playUpgrade();
        const dailyReport = ensureCurrentDailyReport(prev.dailyReport);
        return {
          ...prev,
          coins: prev.coins + ach.rewardCoins,
          totalCoinsEarned: prev.totalCoinsEarned + ach.rewardCoins,
          dailyReport: {
            ...dailyReport,
            coinsEarned: dailyReport.coinsEarned + ach.rewardCoins,
          },
          unlockedAchievements: prev.unlockedAchievements.includes(achievementId)
            ? prev.unlockedAchievements
            : [...prev.unlockedAchievements, achievementId],
          claimedAchievements: [...prev.claimedAchievements, achievementId],
        };
      });
    },
    [commitSave]
  );

  const handleBuyUpgrade = useCallback(
    (key: UpgradeKey, _cost: number) => {
      if (!guardAction(`upgrade:${key}`, 320)) return;
      const def = UPGRADES.find((u) => u.key === key);
      if (!def) return;
      sound.unlock();
      commitSave((prev) => {
        const currentLv = prev.upgrades[key] ?? 1;
        if (currentLv >= def.maxLevel) return prev;
        const baseCost = def.costs[currentLv - 1];
        if (baseCost === undefined) return prev;
        const actualCost = getDiscountedCost(baseCost, prev.festivalId);
        if (prev.coins < actualCost) return prev;
        sound.playUpgrade();
        triggerHaptic('success');
        return {
          ...prev,
          coins: prev.coins - actualCost,
          upgrades: {
            ...prev.upgrades,
            [key]: currentLv + 1,
          },
        };
      });
    },
    [commitSave, guardAction]
  );

  const handleUnlockRecipe = useCallback(
    (recipeId: RecipeId, _cost: number) => {
      if (!guardAction(`recipe:${recipeId}`, 300)) return;
      const recipe = RECIPES[recipeId];
      if (!recipe) return;
      sound.unlock();
      commitSave((prev) => {
        if (prev.unlockedRecipes.includes(recipeId)) return prev;
        const actualCost = getDiscountedCost(recipe.unlockCost, prev.festivalId);
        if (prev.coins < actualCost) return prev;
        sound.playUpgrade();
        const nextUnlocked = [...prev.unlockedRecipes, recipeId];
        return {
          ...prev,
          coins: prev.coins - actualCost,
          unlockedRecipes: nextUnlocked,
          unlockedGfRecipes: GF_SPECIALTY_RECIPE_IDS.includes(recipeId)
            ? Array.from(new Set([...(prev.unlockedGfRecipes ?? []), recipeId]))
            : prev.unlockedGfRecipes ?? [],
        };
      });
      engineRef.current?.setSelectedRecipe(recipeId);
    },
    [commitSave, guardAction]
  );

  const handleUpdateDietaryPrefs = useCallback(
    (patch: Partial<DietaryPreferences>) => {
      sound.playClick();
      commitSave((prev) => {
        const cur = prev.dietaryPrefs ?? { glutenFree: false, dairyFree: false };
        return {
          ...prev,
          dietaryPrefs: {
            glutenFree: patch.glutenFree !== undefined ? patch.glutenFree : cur.glutenFree,
            dairyFree: patch.dairyFree !== undefined ? patch.dairyFree : cur.dairyFree,
            safeFlour: patch.safeFlour !== undefined ? patch.safeFlour : cur.safeFlour ?? 'almond',
            dairyFreeBase:
              patch.dairyFreeBase !== undefined
                ? patch.dairyFreeBase
                : cur.dairyFreeBase ?? 'oat_milk',
            chocolateOption:
              patch.chocolateOption !== undefined
                ? patch.chocolateOption
                : cur.chocolateOption ?? 'pure_cocoa',
          },
        };
      });
    },
    [commitSave]
  );

  const handleSetPrepGlutenFree = useCallback((enabled: boolean) => {
    engineRef.current?.setPrepGlutenFree(enabled);
  }, []);

  const handleSetPrepDairyFree = useCallback((enabled: boolean) => {
    engineRef.current?.setPrepDairyFree(enabled);
  }, []);

  const handleSetPrepSafeFlour = useCallback(
    (flour: import('./game/types').SafeFlourId) => {
      engineRef.current?.setPrepSafeFlour(flour);
    },
    []
  );

  const handleSetPrepDairyFreeBase = useCallback(
    (base: import('./game/types').DairyFreeBaseId) => {
      engineRef.current?.setPrepDairyFreeBase(base);
    },
    []
  );

  const handleSetPrepChocolateOption = useCallback(
    (option: import('./game/types').ChocolateOptionId) => {
      engineRef.current?.setPrepChocolateOption(option);
    },
    []
  );

  const handleVerifyCleanPan = useCallback(() => {
    engineRef.current?.verifyCleanPanStation();
  }, []);

  const handleClaimDailyBonus = useCallback(() => {
    sound.unlock();
    const todayKey = getTodayDateKey();
    commitSave((prev) => {
      if (prev.dailyBonusClaimedDate === todayKey) return prev;
      const bonus = getDailyStreakRewardCoins(prev.dailyStreakDays);
      sound.playUpgrade();
      const dailyReport = ensureCurrentDailyReport(prev.dailyReport);
      return {
        ...prev,
        coins: prev.coins + bonus,
        totalCoinsEarned: prev.totalCoinsEarned + bonus,
        dailyReport: {
          ...dailyReport,
          coinsEarned: dailyReport.coinsEarned + bonus,
        },
        dailyBonusClaimedDate: todayKey,
        lastPlayDate: todayKey,
      };
    });
  }, [commitSave]);

  const handleClaimDailyChallenge = useCallback(() => {
    sound.unlock();
    commitSave((prev) => {
      if (
        prev.dailyChallenge.claimed ||
        prev.dailyChallenge.progress < prev.dailyChallenge.target
      ) {
        return prev;
      }
      sound.playUpgrade();
      const dailyReport = ensureCurrentDailyReport(prev.dailyReport);
      return {
        ...prev,
        coins: prev.coins + prev.dailyChallenge.rewardCoins,
        totalCoinsEarned: prev.totalCoinsEarned + prev.dailyChallenge.rewardCoins,
        dailyReport: {
          ...dailyReport,
          coinsEarned: dailyReport.coinsEarned + prev.dailyChallenge.rewardCoins,
        },
        dailyChallenge: {
          ...prev.dailyChallenge,
          claimed: true,
        },
      };
    });
  }, [commitSave]);

  const handleClaimWeeklyChallenge = useCallback(() => {
    sound.unlock();
    commitSave((prev) => {
      if (
        prev.weeklyChallenge.claimed ||
        prev.weeklyChallenge.progress < prev.weeklyChallenge.target
      ) {
        return prev;
      }
      sound.playUpgrade();
      return {
        ...prev,
        coins: prev.coins + prev.weeklyChallenge.rewardCoins,
        totalCoinsEarned: prev.totalCoinsEarned + prev.weeklyChallenge.rewardCoins,
        weeklyChallenge: {
          ...prev.weeklyChallenge,
          claimed: true,
        },
      };
    });
  }, [commitSave]);

  const handleUnlockPetRecipe = useCallback(
    (id: PetRecipeId) => {
      if (!guardAction(`pet_recipe:${id}`, 300)) return;
      sound.unlock();
      const recipe = PET_RECIPES[id];
      if (!recipe) return;
      commitSave((prev) => {
        if (prev.unlockedPetRecipes.includes(id) || prev.coins < recipe.unlockCost) return prev;
        sound.playUpgrade();
        return {
          ...prev,
          coins: prev.coins - recipe.unlockCost,
          unlockedPetRecipes: [...prev.unlockedPetRecipes, id],
        };
      });
    },
    [commitSave, guardAction]
  );

  const handleHireStaff = useCallback(
    (roleId: StaffRoleId) => {
      if (!guardAction(`hire:${roleId}`, 320)) return;
      sound.unlock();
      const def = STAFF_ROSTER[roleId];
      if (!def) return;
      commitSave((prev) => {
        const current = prev.staff?.[roleId];
        const totalStars = Object.values(prev.stageStars).reduce((s, n) => s + n, 0);
        if (current?.hired || prev.coins < def.hireCostCoins || totalStars < def.minStarsRequired) {
          return prev;
        }
        sound.playUpgrade();
        return {
          ...prev,
          coins: prev.coins - def.hireCostCoins,
          staff: {
            ...prev.staff,
            [roleId]: { hired: true, level: 1, active: true },
          },
        };
      });
    },
    [commitSave, guardAction]
  );

  const handleUpgradeStaff = useCallback(
    (roleId: StaffRoleId) => {
      if (!guardAction(`staff_upgrade:${roleId}`, 320)) return;
      sound.unlock();
      const def = STAFF_ROSTER[roleId];
      if (!def) return;
      commitSave((prev) => {
        const current = prev.staff?.[roleId];
        if (!current?.hired || current.level >= 4) return prev;
        const cost = def.upgradeCosts[current.level - 1] ?? 999;
        if (prev.coins < cost) return prev;
        sound.playUpgrade();
        triggerHaptic('success');
        return {
          ...prev,
          coins: prev.coins - cost,
          staff: {
            ...prev.staff,
            [roleId]: { ...current, level: current.level + 1 },
          },
        };
      });
    },
    [commitSave, guardAction]
  );

  const handleToggleStaffActive = useCallback(
    (roleId: StaffRoleId) => {
      sound.playClick();
      commitSave((prev) => {
        const current = prev.staff?.[roleId];
        if (!current?.hired) return prev;
        return {
          ...prev,
          staff: {
            ...prev.staff,
            [roleId]: { ...current, active: !current.active },
          },
        };
      });
    },
    [commitSave]
  );

  const handleToggleChefAutoHelp = useCallback(() => {
    sound.playClick();
    commitSave((prev) => ({ ...prev, chefAutoHelpPets: !prev.chefAutoHelpPets }));
  }, [commitSave]);

  const handleDismissTutorial = useCallback(() => {
    sound.playClick();
    setForceShowTutorial(false);
    commitSave((prev) => ({ ...prev, tutorialCompleted: true }));
  }, [commitSave]);

  const handleSelectRecipe = useCallback((id: RecipeId) => {
    engineRef.current?.setSelectedRecipe(id);
  }, []);

  const handleSelectStageLevel = useCallback((stageLevel: number) => {
    engineRef.current?.setSelectedStageLevel(stageLevel);
  }, []);

  const handleStartOrder = useCallback(
    (useSelectedRecipe: boolean, overrideStageLevel?: number) => {
      if (!guardAction('start_order', 320)) return;
      closeAllOverlays();
      engineRef.current?.startNewOrder(useSelectedRecipe, overrideStageLevel);
    },
    [closeAllOverlays, guardAction]
  );

  const handleStartEndless = useCallback(() => {
    if (!guardAction('start_endless', 320)) return;
    closeAllOverlays();
    sound.unlock();
    engineRef.current?.startEndlessRush();
  }, [closeAllOverlays, guardAction]);

  const handleNextEndlessOrder = useCallback(() => {
    if (!guardAction('next_endless', 320)) return;
    closeAllOverlays();
    engineRef.current?.nextEndlessOrder();
  }, [closeAllOverlays, guardAction]);

  const handleBakeRecipeFromBook = useCallback(
    (recipeId: RecipeId) => {
      if (!guardAction('start_order', 320)) return;
      closeAllOverlays();
      engineRef.current?.setSelectedRecipe(recipeId);
      engineRef.current?.startNewOrder(true);
    },
    [closeAllOverlays, guardAction]
  );

  const handlePlayLevelFromBook = useCallback(
    (stageLevel: number) => {
      if (!guardAction('start_order', 320)) return;
      closeAllOverlays();
      engineRef.current?.setSelectedStageLevel(stageLevel);
      engineRef.current?.startNewOrder(false, stageLevel);
    },
    [closeAllOverlays, guardAction]
  );

  const handleUsePatienceBoost = useCallback(() => {
    engineRef.current?.usePatienceBoost();
  }, []);

  const handleUseFreeFrostingBoost = useCallback(() => {
    engineRef.current?.useFreeFrostingBoost();
  }, []);

  const handleUseFreeSprinklesBoost = useCallback(() => {
    engineRef.current?.useFreeSprinklesBoost();
  }, []);

  const handleOpenPause = useCallback(() => {
    sound.playClick();
    engineRef.current?.setPaused(true);
  }, []);

  const handleResumePause = useCallback(() => {
    sound.playClick();
    engineRef.current?.setPaused(false);
  }, []);

  const handleRestartLevel = useCallback(() => {
    if (!guardAction('restart_level', 320)) return;
    closeAllOverlays();
    sound.playClick();
    engineRef.current?.restartCurrentOrder();
  }, [closeAllOverlays, guardAction]);

  const handleOpenTutorialFromPause = useCallback(() => {
    sound.playClick();
    setForceShowTutorial(true);
    engineRef.current?.setPaused(false);
  }, []);

  const handleReturnToHub = useCallback(() => {
    if (!guardAction('return_hub', 250)) return;
    closeAllOverlays();
    engineRef.current?.returnToHub();
  }, [closeAllOverlays, guardAction]);

  const handleAcceptOrder = useCallback(() => {
    if (!guardAction('accept_order', 300)) return;
    engineRef.current?.acceptOrderAndStartPrep();
  }, [guardAction]);

  const handleAdvanceToPour = useCallback(() => {
    engineRef.current?.advanceToPour();
  }, []);

  const handleAdvanceToBake = useCallback(() => {
    engineRef.current?.advanceToBake();
  }, []);

  const handleSetOvenTemp = useCallback((temp: 0 | 160 | 180 | 200) => {
    engineRef.current?.setOvenTemperature(temp);
  }, []);

  const handleToggleOvenDoor = useCallback(() => {
    engineRef.current?.toggleOvenDoor();
  }, []);

  const handlePullCakeOut = useCallback(() => {
    engineRef.current?.pullCakeOutOfOven();
  }, []);

  const handlePutCakeBack = useCallback(() => {
    engineRef.current?.putCakeBackInOven();
  }, []);

  const handleRebakeFreshCake = useCallback(() => {
    engineRef.current?.rebakeFreshCake();
  }, []);

  const handleTriggerPhoneCall = useCallback(() => {
    engineRef.current?.triggerIncomingPhoneCall(true);
  }, []);

  const handleAnswerPhoneCall = useCallback(() => {
    if (!guardAction('answer_call', 320)) return;
    closeAllOverlays();
    voice.unlock();
    engineRef.current?.answerPhoneCall();
  }, [closeAllOverlays, guardAction]);

  const handleDeclinePhoneCall = useCallback(() => {
    if (!guardAction('phone_action', 300)) return;
    engineRef.current?.declinePhoneCall();
  }, [guardAction]);

  const handleSnoozePhoneCall = useCallback(() => {
    if (!guardAction('phone_action', 300)) return;
    engineRef.current?.snoozePhoneCall();
  }, [guardAction]);

  const handleResumeSnoozedCall = useCallback(() => {
    if (!guardAction('phone_action', 300)) return;
    engineRef.current?.resumeSnoozedPhoneCall();
  }, [guardAction]);

  const handleCancelSnoozedCall = useCallback(() => {
    if (!guardAction('phone_action', 300)) return;
    engineRef.current?.cancelSnoozedPhoneCall();
  }, [guardAction]);

  const handleReplyBusyPhoneCall = useCallback(
    (preset: 'call_back_soon' | 'please_call_later') => {
      if (!guardAction('phone_action', 300)) return;
      voice.unlock();
      engineRef.current?.replyBusyToPhoneCall(preset);
    },
    [guardAction]
  );

  const handleTalkToStaff = useCallback((roleId: StaffRoleId) => {
    voice.unlock();
    engineRef.current?.talkToStaffMember(roleId);
  }, []);

  const handleDailyBriefing = useCallback(() => {
    voice.unlock();
    engineRef.current?.requestDailyStaffBriefing();
  }, []);

  const handleRequestStaffHelp = useCallback(() => {
    voice.unlock();
    engineRef.current?.requestStaffHelp();
  }, []);

  const handleReplayDialogue = useCallback(() => {
    voice.unlock();
    engineRef.current?.replayActiveDialogue();
  }, []);

  const handleAdvanceToDecorate = useCallback(() => {
    engineRef.current?.advanceToDecorate();
  }, []);

  const handleSelectFrosting = useCallback((id: FrostingId) => {
    engineRef.current?.setSelectedFrosting(id);
  }, []);

  const handleSelectTopping = useCallback((id: ToppingId) => {
    engineRef.current?.selectToppingTool(id);
  }, []);

  const handleSelectWriteTool = useCallback(() => {
    engineRef.current?.selectWriteTool();
  }, []);

  const handleSetInscriptionInk = useCallback((inkId: InscriptionInkId) => {
    engineRef.current?.setInscriptionInk(inkId);
  }, []);

  const handleSetCakeInscription = useCallback((text: string) => {
    engineRef.current?.setCakeInscription(text);
  }, []);

  const handleClearCakeInscription = useCallback(() => {
    engineRef.current?.clearCakeInscription();
  }, []);

  const handleSetPipeBrushSize = useCallback((size: 'wide' | 'fine') => {
    engineRef.current?.setPipeBrushSize(size);
  }, []);

  const handleApplyBaseFrosting = useCallback(() => {
    engineRef.current?.applyBaseFrosting();
  }, []);

  const handleToggleTurntable = useCallback(() => {
    engineRef.current?.toggleTurntableSpin();
  }, []);

  const handleSetTurntableSpeed = useCallback((speed: number) => {
    engineRef.current?.setTurntableSpeed(speed);
  }, []);

  const handleUndoDecor = useCallback(() => {
    engineRef.current?.undoDecoration();
  }, []);

  const handleUndoLastTopping = useCallback(() => {
    engineRef.current?.undoLastTopping();
  }, []);

  const handleCompleteIngredientGrab = useCallback((caught: number, wrong: number) => {
    engineRef.current?.completeIngredientGrab(caught, wrong);
  }, []);

  const handleRecoverOops = useCallback(() => {
    engineRef.current?.recoverFromOops();
  }, []);

  const handlePrepPetOrder = useCallback((orderId: string) => {
    engineRef.current?.prepPetOrder(orderId);
  }, []);

  const handleClearDecor = useCallback(() => {
    engineRef.current?.clearDecorations();
  }, []);

  const handleServeCake = useCallback(() => {
    if (!guardAction('serve_cake', 450)) return;
    closeAllOverlays();
    engineRef.current?.serveCake();
  }, [closeAllOverlays, guardAction]);

  const totalStarsEarned = Object.values(save.stageStars).reduce((s, n) => s + n, 0);
  const activePetOrders = snapshot.petOrders.filter(
    (p) => p.patienceSec > 0 && p.prepProgress < 100
  );

  const showTutorial =
    (forceShowTutorial || (!save.tutorialCompleted && (snapshot.order?.stageLevel ?? 1) === 1)) &&
    (snapshot.phase === 'ORDER' || isGameplayPhase) &&
    !snapshot.isPaused &&
    !showPetCounter &&
    !showStaffHire;

  return (
    <main className="relative w-full max-w-full h-dvh overflow-hidden overflow-x-clip bg-[#231712]">
      {/* Full-Screen 60fps Interactive HTML5 Bakery Game Canvas */}
      <canvas
        ref={canvasRef}
        className={`fixed inset-0 z-0 w-full h-full block touch-none ${
          snapshot.phase === 'DECORATE'
            ? 'cursor-crosshair'
            : isGameplayPhase
            ? 'cursor-grab active:cursor-grabbing'
            : 'cursor-default'
        }`}
      />

      {/* Main Menu & Bakery Kitchen Hub */}
      {snapshot.phase === 'HUB' && (
        <HubOverlay
          save={save}
          selectedRecipeId={snapshot.selectedRecipeId}
          selectedStageLevel={snapshot.selectedStageLevel}
          waitingCustomersCount={snapshot.waitingCustomersCount}
          urgentWaitingCount={snapshot.urgentWaitingCount}
          vipWaitingCount={snapshot.vipWaitingCount}
          nextCustomerIsVip={snapshot.nextCustomerIsVip}
          nextCustomerUrgent={snapshot.nextCustomerUrgent}
          nextCustomerName={snapshot.nextCustomerName}
          petOrdersCount={activePetOrders.length}
          incomingCall={snapshot.incomingCall}
          snoozedCall={snapshot.snoozedCall}
          phoneCallCooldownSec={snapshot.phoneCallCooldownSec}
          onSelectRecipe={handleSelectRecipe}
          onSelectStageLevel={handleSelectStageLevel}
          onSelectVenue={handleSelectVenue}
          onStartOrder={handleStartOrder}
          onStartEndless={handleStartEndless}
          onTriggerPhoneCall={handleTriggerPhoneCall}
          onBuyUpgrade={handleBuyUpgrade}
          onBuyOrEquipCosmetic={handleBuyOrEquipCosmetic}
          onSelectMoodTime={handleSelectMoodTime}
          onUnlockRecipe={handleUnlockRecipe}
          onUpdateDietaryPrefs={handleUpdateDietaryPrefs}
          onClaimDailyBonus={handleClaimDailyBonus}
          onClaimDailyChallenge={handleClaimDailyChallenge}
          onClaimWeeklyChallenge={handleClaimWeeklyChallenge}
          onCycleAudioMode={handleCycleAudioMode}
          onToggleVoice={handleToggleVoice}
          onOpenJukebox={(tab) => setJukeboxTab(tab)}
          onOpenSpinWheel={() => {
            sound.playClick();
            setShowSpinWheel(true);
          }}
          onOpenRecipeBook={() => {
            sound.playClick();
            setShowRecipeBook(true);
          }}
          onOpenAchievements={() => {
            sound.playClick();
            setShowAchievements(true);
          }}
          onOpenPetCounter={() => {
            sound.playClick();
            setShowPetCounter(true);
          }}
          onOpenStaffHire={() => {
            sound.playClick();
            setShowStaffHire(true);
          }}
          onOpenReviewsWall={() => {
            sound.playClick();
            setShowReviewsWall(true);
          }}
          onOpenStats={() => {
            sound.playClick();
            setShowStats(true);
          }}
          onOpenGiftCard={() => {
            sound.playClick();
            setGiftCardRecipe(RECIPES[snapshot.selectedRecipeId]?.name ?? 'Fafa Special Cake');
          }}
          activeHubZone={snapshot.activeHubZone}
          onSelectHubZone={(zone) => {
            sound.playClick();
            engineRef.current?.setHubCameraZone(zone);
          }}
          coinPopKey={coinPopKey}
        />
      )}

      {/* Non-Blocking Compact Express Phone Delivery Pill / Dock (z-30) */}
      {snapshot.phase === 'HUB' &&
        (snapshot.incomingCall || snapshot.snoozedCall || snapshot.callGraceBufferSec > 0) && (
          <PhoneCallModal
            call={snapshot.incomingCall}
            snoozedCall={snapshot.snoozedCall}
            callGraceBufferSec={snapshot.callGraceBufferSec}
            onAnswer={handleAnswerPhoneCall}
            onSnooze={handleSnoozePhoneCall}
            onResumeSnoozed={handleResumeSnoozedCall}
            onCancelSnoozed={handleCancelSnoozedCall}
            onDecline={handleDeclinePhoneCall}
            onReplyBusy={handleReplyBusyPhoneCall}
          />
        )}

      {/* Live Spoken Customer, Staff & Polite Chef Dialogue Captions — hidden when blocking modals are active */}
      {snapshot.activeDialogue &&
        snapshot.phase !== 'ORDER' &&
        snapshot.phase !== 'SERVE' &&
        !snapshot.isPaused &&
        !snapshot.grabMiniGamePending &&
        !showPetCounter &&
        !showStaffHire &&
        !showReviewsWall &&
        !showStats &&
        giftCardRecipe === null &&
        jukeboxTab === null &&
        !showSpinWheel &&
        !showRecipeBook &&
        !showAchievements && (
          <DialogueBanner
            dialogue={snapshot.activeDialogue}
            onReplay={handleReplayDialogue}
          />
        )}

      {/* Step 1: Customer Order Ticket */}
      {snapshot.phase === 'ORDER' && snapshot.order && (
        <OrderTicketOverlay
          order={snapshot.order}
          onAccept={handleAcceptOrder}
          onBackToHub={handleReturnToHub}
        />
      )}

      {/* Steps 2–5: Hands-On Baking Gameplay HUD */}
      {isGameplayPhase && (
        <GameHUD
          snapshot={snapshot}
          save={save}
          onOpenPause={handleOpenPause}
          onCycleAudioMode={handleCycleAudioMode}
          onToggleVoice={handleToggleVoice}
          onOpenJukebox={(tab) => setJukeboxTab(tab)}
          onOpenPetCounter={() => {
            sound.playClick();
            setShowPetCounter(true);
          }}
          onOpenStaffModal={() => {
            sound.playClick();
            setShowStaffHire(true);
          }}
          onRequestStaffHelp={handleRequestStaffHelp}
          onRecoverOops={handleRecoverOops}
          onSetPrepGlutenFree={handleSetPrepGlutenFree}
          onSetPrepDairyFree={handleSetPrepDairyFree}
          onSetPrepSafeFlour={handleSetPrepSafeFlour}
          onSetPrepDairyFreeBase={handleSetPrepDairyFreeBase}
          onSetPrepChocolateOption={handleSetPrepChocolateOption}
          onVerifyCleanPan={handleVerifyCleanPan}
          onAdvanceToPour={handleAdvanceToPour}
          onAdvanceToBake={handleAdvanceToBake}
          onSetOvenTemp={handleSetOvenTemp}
          onToggleOvenDoor={handleToggleOvenDoor}
          onPullCakeOut={handlePullCakeOut}
          onPutCakeBack={handlePutCakeBack}
          onRebakeFreshCake={handleRebakeFreshCake}
          onAdvanceToDecorate={handleAdvanceToDecorate}
          onSelectFrosting={handleSelectFrosting}
          onSelectTopping={handleSelectTopping}
          onSelectWriteTool={handleSelectWriteTool}
          onSetInscriptionInk={handleSetInscriptionInk}
          onSetCakeInscription={handleSetCakeInscription}
          onClearCakeInscription={handleClearCakeInscription}
          onSetPipeBrushSize={handleSetPipeBrushSize}
          onApplyBaseFrosting={handleApplyBaseFrosting}
          onToggleTurntable={handleToggleTurntable}
          onSetTurntableSpeed={handleSetTurntableSpeed}
          onUndoDecor={handleUndoDecor}
          onUndoLastTopping={handleUndoLastTopping}
          onClearDecor={handleClearDecor}
          onServeCake={handleServeCake}
          onUsePatienceBoost={handleUsePatienceBoost}
          onUseFreeFrostingBoost={handleUseFreeFrostingBoost}
          onUseFreeSprinklesBoost={handleUseFreeSprinklesBoost}
          coinPopKey={coinPopKey}
        />
      )}

      {/* 5-Second Ingredient Grab Mini-Game before Mixing (kept mounted while paused so progress never resets) */}
      {snapshot.phase === 'PREP_MIX' && snapshot.grabMiniGamePending && (
        <IngredientGrabOverlay
          recipeName={RECIPES[snapshot.order?.recipeId ?? snapshot.selectedRecipeId]?.name ?? 'Pastry'}
          dietaryRequirement={snapshot.order?.dietaryRequirement ?? 'standard'}
          isPaused={snapshot.isPaused}
          onComplete={handleCompleteIngredientGrab}
        />
      )}

      {/* Interactive First-Time Guide for Level 1 (or replayed from Pause) */}
      {showTutorial && !snapshot.grabMiniGamePending && (
        <TutorialGuide snapshot={snapshot} onDismiss={handleDismissTutorial} />
      )}

      {/* Pause Menu Overlay */}
      {isGameplayPhase && snapshot.isPaused && (
        <PauseModal
          stageLevel={snapshot.order?.stageLevel ?? snapshot.selectedStageLevel}
          stageTitle={snapshot.order?.stageTitle ?? 'Apprentice Baker'}
          save={save}
          onResume={handleResumePause}
          onRestart={handleRestartLevel}
          onSetAudioMode={handleSetAudioMode}
          onSetHandedness={handleSetHandedness}
          onToggleChefAutoHelp={handleToggleChefAutoHelp}
          onToggleVoice={handleToggleVoice}
          onOpenTutorial={handleOpenTutorialFromPause}
          onReturnToHub={handleReturnToHub}
        />
      )}

      {/* Step 6: Serving, Star Rating, Win/Fail, Shareable Score Card & Gift Card */}
      {snapshot.phase === 'SERVE' && snapshot.order && snapshot.score && (
        <ServeSummaryOverlay
          order={snapshot.order}
          score={snapshot.score}
          bakerLevel={save.level}
          endlessHighScore={save.endlessHighScore}
          onNextCustomer={(nextStage) => handleStartOrder(false, nextStage)}
          onNextEndlessOrder={handleNextEndlessOrder}
          onRetryLevel={
            snapshot.order.isEndless ? handleStartEndless : handleRestartLevel
          }
          onReturnToHub={handleReturnToHub}
          onOpenGiftCard={(recipeName) => setGiftCardRecipe(recipeName)}
        />
      )}

      {/* Dedicated Pet Treats Counter Drawer */}
      {showPetCounter && (
        <PetCounterModal
          save={save}
          petOrders={activePetOrders}
          chefMovingToPets={snapshot.chefMovingToPets}
          onPrepPetOrder={handlePrepPetOrder}
          onUnlockPetRecipe={handleUnlockPetRecipe}
          onToggleChefAutoHelp={handleToggleChefAutoHelp}
          onOpenStaffModal={() => {
            setShowPetCounter(false);
            setShowStaffHire(true);
          }}
          onClose={() => setShowPetCounter(false)}
        />
      )}

      {/* Progressive Staff Hiring, Talk & Daily Team Progress Panel */}
      {showStaffHire && (
        <StaffHireModal
          save={save}
          totalStars={totalStarsEarned}
          onHireStaff={handleHireStaff}
          onUpgradeStaff={handleUpgradeStaff}
          onToggleStaffActive={handleToggleStaffActive}
          onToggleChefAutoHelp={handleToggleChefAutoHelp}
          onTalkToStaff={handleTalkToStaff}
          onDailyBriefing={handleDailyBriefing}
          onClose={() => setShowStaffHire(false)}
        />
      )}

      {/* Customer Reviews Wall Modal */}
      {showReviewsWall && (
        <ReviewsWallModal
          reviews={save.customerReviews}
          onClose={() => setShowReviewsWall(false)}
        />
      )}

      {/* Bakery Stats & Comfort (Audio Mode + Handedness) Modal */}
      {showStats && (
        <StatsSummaryModal
          save={save}
          onSetAudioMode={handleSetAudioMode}
          onSetHandedness={handleSetHandedness}
          onClose={() => setShowStats(false)}
        />
      )}

      {/* Gift Cake Card Composer & Share Modal */}
      {giftCardRecipe !== null && (
        <GiftCakeModal
          defaultRecipeName={giftCardRecipe}
          onClose={() => setGiftCardRecipe(null)}
        />
      )}

      {/* Global Music, Festivals & Wallpapers Modal */}
      {jukeboxTab !== 'none' && (
        <JukeboxThemeModal
          initialTab={jukeboxTab}
          activeTab={jukeboxTab}
          onTabChange={(tab) => setJukeboxTab(tab)}
          save={save}
          onSelectTrack={handleSelectTrack}
          onToggleMusicMute={handleToggleMusic}
          onToggleAutoCycleMusic={handleToggleAutoCycleMusic}
          onSelectTheme={handleSelectTheme}
          onToggleAutoChangeTheme={handleToggleAutoChangeTheme}
          onSelectFestival={handleSelectFestival}
          onSelectWallpaper={handleSelectWallpaper}
          onClose={() => setJukeboxTab('none')}
        />
      )}

      {/* Daily Spin Wheel Modal */}
      {showSpinWheel && (
        <SpinWheelModal
          save={save}
          onClaimSpin={handleClaimSpin}
          onClose={() => setShowSpinWheel(false)}
        />
      )}

      {/* Golden Recipe Book Collection Modal (with Secret Recipes Tab) */}
      {showRecipeBook && (
        <RecipeBookModal
          save={save}
          onBakeRecipe={handleBakeRecipeFromBook}
          onPlayLevel={handlePlayLevelFromBook}
          onUnlockRecipe={handleUnlockRecipe}
          onUpdateDietaryPrefs={handleUpdateDietaryPrefs}
          onOpenGiftCard={() =>
            setGiftCardRecipe(RECIPES[snapshot.selectedRecipeId]?.name ?? 'Fafa Special Cake')
          }
          onClose={() => setShowRecipeBook(false)}
        />
      )}

      {/* Baker Badges / Achievements Modal */}
      {showAchievements && (
        <AchievementsModal
          save={save}
          onClaimAchievement={handleClaimAchievement}
          onClose={() => setShowAchievements(false)}
        />
      )}

      {/* Floating Achievement Unlocked Toast */}
      <AchievementToast
        toast={toastQueue[0] ?? null}
        onOpenAchievements={() => {
          setToastQueue((q) => q.slice(1));
          setShowAchievements(true);
        }}
      />

      {/* Tactile Arcing Coins Animation toward Top-Left Coins Pill */}
      <CoinFlyOverlay burst={coinBurst} onArrive={handleCoinArrive} />

      {/* Subtle Offline Connectivity Indicator & Non-Intrusive PWA Update Banner */}
      <PWAUpdateBanner />
      <OfflineIndicator />
    </main>
  );
}
