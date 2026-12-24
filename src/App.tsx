import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { HubOverlay } from './components/HubOverlay';
import { JukeboxThemeModal } from './components/JukeboxThemeModal';
import { OrderTicketOverlay } from './components/OrderTicketOverlay';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ServeSummaryOverlay } from './components/ServeSummaryOverlay';
import { sound } from './game/audio';
import { BakingGameEngine } from './game/engine';
import { loadSaveData, persistSaveData } from './game/storage';
import {
  BakeryThemeId,
  FrostingId,
  MusicTrackId,
  RecipeId,
  SaveData,
  ToppingId,
  UISnapshot,
} from './game/types';

const INITIAL_SNAPSHOT: UISnapshot = {
  phase: 'HUB',
  order: null,
  selectedRecipeId: 'vanilla_cupcake',
  selectedStageLevel: 1,
  rushTimeLeftSec: null,
  themeId: 'sakura_cafe',
  waitingCustomersCount: 3,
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
  const [jukeboxTab, setJukeboxTab] = useState<'none' | 'songs' | 'themes'>('none');

  const handleSaveFromEngine = useCallback((nextSave: SaveData) => {
    persistSaveData(nextSave);
    setSave(nextSave);
  }, []);

  const commitSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSaveData(next);
      engineRef.current?.updateSave(next);
      return next;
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

  const handleToggleMute = useCallback(() => {
    sound.unlock();
    commitSave((prev) => ({ ...prev, muted: !prev.muted }));
  }, [commitSave]);

  const handleToggleMusic = useCallback(() => {
    sound.unlock();
    commitSave((prev) => ({ ...prev, musicMuted: !prev.musicMuted }));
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

  const handleBuyUpgrade = useCallback(
    (key: 'mixerLevel' | 'ovenLevel' | 'turntableLevel', cost: number) => {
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

  const handleReturnToHub = useCallback(() => {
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
    engineRef.current?.serveCake();
  }, []);

  const isGameplayPhase =
    snapshot.phase === 'PREP_MIX' ||
    snapshot.phase === 'POUR' ||
    snapshot.phase === 'BAKE' ||
    snapshot.phase === 'DECORATE';

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#231712]">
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
          onSelectRecipe={handleSelectRecipe}
          onSelectStageLevel={handleSelectStageLevel}
          onStartOrder={handleStartOrder}
          onBuyUpgrade={handleBuyUpgrade}
          onUnlockRecipe={handleUnlockRecipe}
          onToggleMute={handleToggleMute}
          onOpenJukebox={(tab) => setJukeboxTab(tab)}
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
          onReturnToHub={handleReturnToHub}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onOpenJukebox={(tab) => setJukeboxTab(tab)}
          onAdvanceToPour={handleAdvanceToPour}
          onAdvanceToBake={handleAdvanceToBake}
          onSetOvenTemp={handleSetOvenTemp}
          onToggleOvenDoor={handleToggleOvenDoor}
          onPullCakeOut={handlePullCakeOut}
          onPutCakeBack={handlePutCakeBack}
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
        />
      )}

      {/* Step 6: Serving, Star Rating & Rewards */}
      {snapshot.phase === 'SERVE' && snapshot.order && snapshot.score && (
        <ServeSummaryOverlay
          order={snapshot.order}
          score={snapshot.score}
          bakerLevel={save.level}
          onNextCustomer={(nextStage) => handleStartOrder(false, nextStage)}
          onReturnToHub={handleReturnToHub}
        />
      )}

      {/* Global Songs & Café Themes Modal (accessible from Hub & Gameplay) */}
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
          onClose={() => setJukeboxTab('none')}
        />
      )}

      {/* Subtle Offline Connectivity Indicator when offline */}
      <OfflineIndicator />
    </main>
  );
}
