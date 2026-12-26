import { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { AchievementToast } from './components/AchievementToast';
import { DialogueBanner } from './components/DialogueBanner';
import { GameHUD } from './components/GameHUD';
import { HubOverlay } from './components/HubOverlay';
import { JukeboxThemeModal } from './components/JukeboxThemeModal';
import { OrderTicketOverlay } from './components/OrderTicketOverlay';
import { PauseModal } from './components/PauseModal';
import { PhoneCallModal } from './components/PhoneCallModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { RecipeBookModal } from './components/RecipeBookModal';
import { ServeSummaryOverlay } from './components/ServeSummaryOverlay';
import { SpinWheelModal } from './components/SpinWheelModal';
import { TutorialGuide } from './components/TutorialGuide';
import { sound } from './game/audio';
import { getDailyStreakRewardCoins, getTodayDateKey } from './game/challenges';
import { BakingGameEngine } from './game/engine';
import {
  ACHIEVEMENTS,
  CosmeticItemDef,
  SpinWheelSegment,
  evaluateNewAchievements,
} from './game/extras';
import { loadSaveData, persistSaveData } from './game/storage';
import {
  AchievementToastItem,
  BakeryThemeId,
  CounterStyleId,
  FestivalId,
  FrostingId,
  LightingAccentId,
  MoodTimeId,
  MusicTrackId,
  RecipeId,
  SaveData,
  ToppingId,
  UISnapshot,
  VenueId,
  WallpaperId,
} from './game/types';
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
  waitingCustomersCount: 6,
  activeDialogue: null,
  incomingCall: null,
  ingredientsAdded: [],
  allIngredientsAdded: false,
  whiskActive: false,
  smoothness: 0,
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
  canUndoDecor: false,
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
  const [toastQueue, setToastQueue] = useState<AchievementToastItem[]>([]);
  const [forceShowTutorial, setForceShowTutorial] = useState(false);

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
      const { nextSave: evaluated, newlyUnlocked } = evaluateNewAchievements(updated);
      persistSaveData(evaluated);
      engineRef.current?.updateSave(evaluated);
      if (newlyUnlocked.length > 0) {
        setToastQueue((q) => [...q, ...newlyUnlocked]);
      }
      return evaluated;
    });
  }, []);

  // Automatically unlock Web Audio & gently fade in cozy bakery music on first user gesture
  useEffect(() => {
    const unlockAudio = () => {
      sound.unlock();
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

  const handleToggleMute = useCallback(() => {
    sound.unlock();
    commitSave((prev) => ({ ...prev, muted: !prev.muted }));
  }, [commitSave]);

  const handleToggleMusic = useCallback(() => {
    sound.unlock();
    commitSave((prev) => ({ ...prev, musicMuted: !prev.musicMuted }));
  }, [commitSave]);

  const handleToggleVoice = useCallback(() => {
    sound.unlock();
    sound.playClick();
    commitSave((prev) => ({ ...prev, voiceMuted: !prev.voiceMuted }));
  }, [commitSave]);

  const handleSelectTrack = useCallback(
    (trackId: MusicTrackId) => {
      sound.unlock();
      sound.setMusicMuted(false);
      sound.setTrack(trackId, true);
      commitSave((prev) => ({ ...prev, musicTrackId: trackId, musicMuted: false }));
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
        if (segment.rewardType === 'coins') {
          nextCoins += segment.amount;
        } else if (segment.rewardType === 'patience') {
          nextBoosts.patienceBoosts += segment.amount;
        } else if (segment.rewardType === 'frosting') {
          nextBoosts.freeFrostingCoats += segment.amount;
        } else if (segment.rewardType === 'sprinkles') {
          nextBoosts.freeSprinkles += segment.amount;
        }
        return {
          ...prev,
          coins: nextCoins,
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
        if (
          !prev.unlockedAchievements.includes(achievementId) ||
          prev.claimedAchievements.includes(achievementId)
        ) {
          return prev;
        }
        sound.playUpgrade();
        return {
          ...prev,
          coins: prev.coins + ach.rewardCoins,
          claimedAchievements: [...prev.claimedAchievements, achievementId],
        };
      });
    },
    [commitSave]
  );

  const handleBuyUpgrade = useCallback(
    (key: 'mixerLevel' | 'ovenLevel' | 'turntableLevel' | 'patienceLevel', cost: number) => {
      sound.unlock();
      commitSave((prev) => {
        if (prev.coins < cost) return prev;
        sound.playUpgrade();
        return {
          ...prev,
          coins: prev.coins - cost,
          upgrades: {
            ...prev.upgrades,
            [key]: prev.upgrades[key] + 1,
          },
        };
      });
    },
    [commitSave]
  );

  const handleUnlockRecipe = useCallback(
    (recipeId: RecipeId, cost: number) => {
      sound.unlock();
      commitSave((prev) => {
        if (prev.coins < cost || prev.unlockedRecipes.includes(recipeId)) return prev;
        sound.playUpgrade();
        return {
          ...prev,
          coins: prev.coins - cost,
          unlockedRecipes: [...prev.unlockedRecipes, recipeId],
        };
      });
      engineRef.current?.setSelectedRecipe(recipeId);
    },
    [commitSave]
  );

  const handleClaimDailyBonus = useCallback(() => {
    sound.unlock();
    const todayKey = getTodayDateKey();
    commitSave((prev) => {
      if (prev.dailyBonusClaimedDate === todayKey) return prev;
      const bonus = getDailyStreakRewardCoins(prev.dailyStreakDays);
      sound.playUpgrade();
      return {
        ...prev,
        coins: prev.coins + bonus,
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
      return {
        ...prev,
        coins: prev.coins + prev.dailyChallenge.rewardCoins,
        dailyChallenge: {
          ...prev.dailyChallenge,
          claimed: true,
        },
      };
    });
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
      engineRef.current?.startNewOrder(useSelectedRecipe, overrideStageLevel);
    },
    []
  );

  const handleStartEndless = useCallback(() => {
    sound.unlock();
    engineRef.current?.startEndlessRush();
  }, []);

  const handleNextEndlessOrder = useCallback(() => {
    engineRef.current?.nextEndlessOrder();
  }, []);

  const handleBakeRecipeFromBook = useCallback((recipeId: RecipeId) => {
    setShowRecipeBook(false);
    engineRef.current?.setSelectedRecipe(recipeId);
    engineRef.current?.startNewOrder(true);
  }, []);

  const handlePlayLevelFromBook = useCallback((stageLevel: number) => {
    setShowRecipeBook(false);
    engineRef.current?.setSelectedStageLevel(stageLevel);
    engineRef.current?.startNewOrder(false, stageLevel);
  }, []);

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
    sound.playClick();
    engineRef.current?.restartCurrentOrder();
  }, []);

  const handleOpenTutorialFromPause = useCallback(() => {
    sound.playClick();
    setForceShowTutorial(true);
    engineRef.current?.setPaused(false);
  }, []);

  const handleReturnToHub = useCallback(() => {
    setForceShowTutorial(false);
    engineRef.current?.returnToHub();
  }, []);

  const handleAcceptOrder = useCallback(() => {
    engineRef.current?.acceptOrderAndStartPrep();
  }, []);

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
    engineRef.current?.answerPhoneCall();
  }, []);

  const handleDeclinePhoneCall = useCallback(() => {
    engineRef.current?.declinePhoneCall();
  }, []);

  const handleReplayDialogue = useCallback(() => {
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

  const handleClearDecor = useCallback(() => {
    engineRef.current?.clearDecorations();
  }, []);

  const handleServeCake = useCallback(() => {
    setForceShowTutorial(false);
    engineRef.current?.serveCake();
  }, []);

  const showTutorial =
    (forceShowTutorial || (!save.tutorialCompleted && (snapshot.order?.stageLevel ?? 1) === 1)) &&
    (snapshot.phase === 'ORDER' || isGameplayPhase);

  return (
    <main className="relative w-screen h-dvh overflow-hidden bg-[#231712]">
      {/* Full-Screen 60fps Interactive HTML5 Bakery Game Canvas */}
      <canvas
        ref={canvasRef}
        className={`fixed inset-0 w-full h-full block touch-none ${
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
          incomingCall={snapshot.incomingCall}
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
          onClaimDailyBonus={handleClaimDailyBonus}
          onClaimDailyChallenge={handleClaimDailyChallenge}
          onToggleMute={handleToggleMute}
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
        />
      )}

      {/* Urgent Express Phone Delivery Incoming Call Modal */}
      {snapshot.phase === 'HUB' && snapshot.incomingCall && (
        <PhoneCallModal
          call={snapshot.incomingCall}
          onAnswer={handleAnswerPhoneCall}
          onDecline={handleDeclinePhoneCall}
        />
      )}

      {/* Live Spoken Customer & Polite Chef Dialogue Captions */}
      {snapshot.phase !== 'HUB' && snapshot.activeDialogue && (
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
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onToggleVoice={handleToggleVoice}
          onOpenJukebox={(tab) => setJukeboxTab(tab)}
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
          onSetPipeBrushSize={handleSetPipeBrushSize}
          onApplyBaseFrosting={handleApplyBaseFrosting}
          onToggleTurntable={handleToggleTurntable}
          onSetTurntableSpeed={handleSetTurntableSpeed}
          onUndoDecor={handleUndoDecor}
          onClearDecor={handleClearDecor}
          onServeCake={handleServeCake}
          onUsePatienceBoost={handleUsePatienceBoost}
          onUseFreeFrostingBoost={handleUseFreeFrostingBoost}
          onUseFreeSprinklesBoost={handleUseFreeSprinklesBoost}
        />
      )}

      {/* Interactive First-Time Guide for Level 1 (or replayed from Pause) */}
      {showTutorial && (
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
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onToggleVoice={handleToggleVoice}
          onOpenTutorial={handleOpenTutorialFromPause}
          onReturnToHub={handleReturnToHub}
        />
      )}

      {/* Step 6: Serving, Star Rating, Win/Fail, Shareable Score Card & Rewards */}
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

      {/* Golden Recipe Book Collection Modal */}
      {showRecipeBook && (
        <RecipeBookModal
          save={save}
          onBakeRecipe={handleBakeRecipeFromBook}
          onPlayLevel={handlePlayLevelFromBook}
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

      {/* Subtle Offline Connectivity Indicator when offline */}
      <OfflineIndicator />
    </main>
  );
}
