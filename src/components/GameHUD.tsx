import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Crown,
  Flame,
  Heart,
  Info,
  Mic,
  MicOff,
  Music,
  Palette,
  Pause,
  PawPrint,
  PenLine,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  Undo2,
  Users,
  Volume1,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  CHOCOLATE_OPTIONS,
  CHOCOLATE_OPTION_ORDER,
  DAIRY_FREE_BASES,
  DAIRY_FREE_BASE_ORDER,
  SAFE_FLOURS,
  SAFE_FLOUR_ORDER,
  getChocolateSwapHint,
  getDietaryRequirementLabel,
  getDietaryShortCode,
  getDisplayIngredient,
  getFrostingDietaryBadge,
  getToppingDietaryBadge,
  isSafeCocoaOption,
  orderInvolvesChocolate,
} from '../game/dietary';
import { SHIFT_EVENTS } from '../game/extras';
import { dedupeLabels } from '../game/nameManager';
import {
  FROSTINGS,
  FROSTING_ORDER,
  INSCRIPTION_INKS,
  INSCRIPTION_INK_ORDER,
  PRESET_INSCRIPTIONS,
  RECIPES,
  TOPPINGS,
  TOPPING_ORDER,
} from '../game/recipes';
import { getPastryShortNoun, getPastryVisualKind } from '../game/renderer';
import {
  ChocolateOptionId,
  DairyFreeBaseId,
  FrostingId,
  InscriptionInkId,
  SafeFlourId,
  SaveData,
  ToppingId,
  UISnapshot,
} from '../game/types';
import { ReferencePhotoCard } from './ReferencePhotoCard';

interface GameHUDProps {
  snapshot: UISnapshot;
  save: SaveData;
  onOpenPause: () => void;
  onCycleAudioMode: () => void;
  onToggleVoice: () => void;
  onOpenJukebox: (tab: 'songs' | 'festivals' | 'themes') => void;
  onOpenPetCounter: () => void;
  onOpenStaffModal: () => void;
  onRequestStaffHelp: () => void;
  onRecoverOops: () => void;
  onSetPrepGlutenFree: (enabled: boolean) => void;
  onSetPrepDairyFree: (enabled: boolean) => void;
  onSetPrepSafeFlour: (flour: SafeFlourId) => void;
  onSetPrepDairyFreeBase: (base: DairyFreeBaseId) => void;
  onSetPrepChocolateOption: (option: ChocolateOptionId) => void;
  onVerifyCleanPan: () => void;
  onAdvanceToPour: () => void;
  onAdvanceToBake: () => void;
  onSetOvenTemp: (temp: 0 | 160 | 180 | 200) => void;
  onToggleOvenDoor: () => void;
  onPullCakeOut: () => void;
  onPutCakeBack: () => void;
  onRebakeFreshCake: () => void;
  onAdvanceToDecorate: () => void;
  onSelectFrosting: (id: FrostingId) => void;
  onSelectTopping: (id: ToppingId) => void;
  onSelectWriteTool: () => void;
  onSetInscriptionInk: (inkId: InscriptionInkId) => void;
  onSetCakeInscription: (text: string) => void;
  onClearCakeInscription: () => void;
  onSetPipeBrushSize: (size: 'wide' | 'fine') => void;
  onApplyBaseFrosting: () => void;
  onToggleTurntable: () => void;
  onSetTurntableSpeed: (speed: number) => void;
  onUndoDecor: () => void;
  onUndoLastTopping: () => void;
  onClearDecor: () => void;
  onServeCake: () => void;
  onUsePatienceBoost: () => void;
  onUseFreeFrostingBoost: () => void;
  onUseFreeSprinklesBoost: () => void;
  coinPopKey?: number;
}

const PHASE_LABELS: Record<UISnapshot['phase'], { short: string; full: string }> = {
  HUB: { short: 'Hub', full: 'Kitchen Hub' },
  ORDER: { short: 'Order', full: 'Step 1 · Order' },
  PREP_MIX: { short: 'Prep', full: 'Step 2 · Prep & Mix' },
  POUR: { short: 'Pour', full: 'Step 3 · Pour' },
  BAKE: { short: 'Oven', full: 'Step 4 · Oven' },
  DECORATE: { short: 'Decorate', full: 'Step 5 · Decorate' },
  SERVE: { short: 'Serve', full: 'Step 6 · Serve' },
};

export function GameHUD({
  snapshot,
  save,
  coinPopKey = 0,
  onOpenPause,
  onCycleAudioMode,
  onToggleVoice,
  onOpenJukebox,
  onOpenPetCounter,
  onOpenStaffModal,
  onRequestStaffHelp,
  onRecoverOops,
  onSetPrepGlutenFree,
  onSetPrepDairyFree,
  onSetPrepSafeFlour,
  onSetPrepDairyFreeBase,
  onSetPrepChocolateOption,
  onVerifyCleanPan,
  onAdvanceToPour,
  onAdvanceToBake,
  onSetOvenTemp,
  onToggleOvenDoor,
  onPullCakeOut,
  onPutCakeBack,
  onRebakeFreshCake,
  onAdvanceToDecorate,
  onSelectFrosting,
  onSelectTopping,
  onSelectWriteTool,
  onSetInscriptionInk,
  onSetCakeInscription,
  onClearCakeInscription,
  onSetPipeBrushSize,
  onApplyBaseFrosting,
  onToggleTurntable,
  onSetTurntableSpeed,
  onUndoDecor,
  onUndoLastTopping,
  onClearDecor,
  onServeCake,
  onUsePatienceBoost,
  onUseFreeFrostingBoost,
  onUseFreeSprinklesBoost,
}: GameHUDProps) {
  // Collapse order slip by default on phones so the canvas stays wide open
  const [ticketExpanded, setTicketExpanded] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 768
  );
  // Clean 3-tab mobile decorate switcher (Frosting | Toppings | Write)
  const [mobileDecorTab, setMobileDecorTab] = useState<'frosting' | 'toppings' | 'write'>('frosting');
  const [desktopWriteOpen, setDesktopWriteOpen] = useState(false);
  const [inscriptionInput, setInscriptionInput] = useState('');
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [rulesExpanded, setRulesExpanded] = useState(false);
  const [dietaryExpanded, setDietaryExpanded] = useState(false);
  const [showDietaryInfo, setShowDietaryInfo] = useState(false);
  const [mobilePeekOpen, setMobilePeekOpen] = useState(false);
  const [mobilePeekTab, setMobilePeekTab] = useState<'order' | 'dietary' | 'rules'>('order');

  const order = snapshot.order;
  const orderDietaryReq = order?.dietaryRequirement ?? 'standard';
  const orderDietaryCode = getDietaryShortCode(orderDietaryReq);
  const recipe = RECIPES[order?.recipeId ?? snapshot.selectedRecipeId];
  const pastryNoun = getPastryShortNoun(recipe);
  const pastryVisualKind = getPastryVisualKind(recipe);
  const isTrayItem =
    pastryVisualKind === 'cookies' ||
    pastryVisualKind === 'croissants' ||
    pastryVisualKind === 'cupcakes' ||
    pastryVisualKind === 'tea_cake';
  const isLeftHanded = save.handedness === 'left';
  const waitingPetsCount = snapshot.petOrders?.length ?? 0;

  // Deduplicate shift-event + order modifier chips via centralized helper (never "Slow Oven · Slow Oven"!)
  const activeShiftDef =
    snapshot.shiftEvent && snapshot.shiftEvent !== 'none'
      ? SHIFT_EVENTS[snapshot.shiftEvent]
      : null;
  const statusChips = dedupeLabels([
    ...(activeShiftDef
      ? [...activeShiftDef.title.split('·'), ...activeShiftDef.shortLabel.split('·')]
      : []),
    ...(order?.modifiers ? order.modifiers.flatMap((mod) => mod.split('·')) : []),
  ]);

  // Pre-fill custom writing input when a new order asks for an inscription
  useEffect(() => {
    if (order?.requestedInscription) {
      setInscriptionInput(order.requestedInscription);
    } else if (snapshot.inscription?.text) {
      setInscriptionInput(snapshot.inscription.text);
    } else {
      setInscriptionInput('');
    }
  }, [order?.id, order?.requestedInscription, snapshot.inscription?.text]);

  useEffect(() => {
    setTicketExpanded(false);
    setRulesExpanded(false);
    setShowDietaryInfo(false);
    setMobilePeekOpen(false);
    setMobilePeekTab('order');
  }, [order?.id, snapshot.phase]);

  const activeMobileDecorTab: 'frosting' | 'toppings' | 'write' =
    snapshot.activeTool === 'write'
      ? 'write'
      : snapshot.activeTool === 'topping'
      ? 'toppings'
      : mobileDecorTab;

  const patiencePct =
    snapshot.rushTimeLeftSec !== null && snapshot.rushTimerTotalSec
      ? Math.max(0, Math.min(100, Math.round((snapshot.rushTimeLeftSec / snapshot.rushTimerTotalSec) * 100)))
      : null;

  const writePresets = order?.requestedInscription
    ? [
        order.requestedInscription,
        ...PRESET_INSCRIPTIONS.filter(
          (p) => p.toLowerCase() !== order.requestedInscription!.toLowerCase()
        ),
      ].slice(0, 6)
    : PRESET_INSCRIPTIONS.slice(0, 6);

  const phaseFullLabel =
    snapshot.phase === 'DECORATE'
      ? `Step 5 · Decorate ${pastryNoun}`
      : PHASE_LABELS[snapshot.phase].full;

  const isCookingCanvasPhase =
    snapshot.phase === 'PREP_MIX' ||
    snapshot.phase === 'POUR' ||
    snapshot.phase === 'BAKE' ||
    snapshot.phase === 'DECORATE';
  const mobileNeedsAttention =
    (orderDietaryReq !== 'standard' && (!snapshot.prepGlutenFree || !snapshot.cleanPanVerified)) ||
    Boolean(order?.hasReferencePhoto) ||
    statusChips.length > 0;

  return (
    <>
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between safe-area-hud sm:px-3 sm:py-2 overflow-x-clip">
      {/* SLIM UNCROWDED TOP BAR — single compact row on BOTH 360px portrait phones and laptops */}
      <div className="pointer-events-auto flex items-center justify-between gap-1 sm:gap-2 min-w-0">
        <div className="flex items-center gap-1 sm:gap-2 bakery-surface border rounded-xl px-1 sm:px-3 py-0.5 sm:py-1.5 min-w-0 shrink">
          <button
            type="button"
            onClick={onOpenPause}
            aria-label="Pause Game"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center gap-1.5 px-1.5 sm:px-2 text-xs font-semibold text-[#2B1D16] hover:bg-[#F3E5D3] active:scale-[0.96] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Pause className="w-4 h-4 text-[#9A5A3A]" />
            <span className="hidden sm:inline">Pause</span>
          </button>
          <span className="text-[#D4BEA2]" aria-hidden="true">|</span>

          {/* Mobile 1-Tap Peek Drawer Trigger (collapses Order, Ref Photo, GF Swaps, Rules & Team into 1 tap so canvas stays hero!) */}
          {order && isCookingCanvasPhase ? (
            <button
              type="button"
              onClick={() => setMobilePeekOpen((v) => !v)}
              aria-expanded={mobilePeekOpen}
              aria-label="Peek order, dietary swaps, photo, and rules"
              className={`sm:hidden min-h-[44px] flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-bold transition-colors min-w-0 max-w-[148px] cursor-pointer ${
                mobilePeekOpen
                  ? 'bg-[#2B1D16] text-[#FFFBF5]'
                  : 'text-[#2B1D16] hover:bg-[#F3E5D3]'
              }`}
            >
              {orderDietaryReq !== 'standard' || snapshot.prepGlutenFree ? (
                <ShieldCheck
                  className={`w-3.5 h-3.5 shrink-0 ${
                    mobilePeekOpen ? 'text-[#A7F3D0]' : 'text-[#254B41]'
                  }`}
                />
              ) : order.isMysteryVip ? (
                <Crown className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
              ) : order.isPhoneDelivery ? (
                <Truck className="w-3.5 h-3.5 text-[#C82A48] shrink-0" />
              ) : null}
              <span className="truncate">{PHASE_LABELS[snapshot.phase].short}</span>
              {mobileNeedsAttention && !mobilePeekOpen && (
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[#D94668] shrink-0"
                  aria-hidden="true"
                />
              )}
              {mobilePeekOpen ? (
                <ChevronUp className="w-3.5 h-3.5 opacity-85 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 opacity-75 shrink-0" />
              )}
            </button>
          ) : (
            <span className="sm:hidden text-xs font-semibold text-[#2B1D16] whitespace-nowrap truncate pr-1">
              {PHASE_LABELS[snapshot.phase].short}
            </span>
          )}

          {/* Desktop/Tablet Phase Label */}
          <span className="hidden sm:inline text-sm font-semibold text-[#2B1D16] whitespace-nowrap truncate pr-1">
            {phaseFullLabel}
          </span>
          {snapshot.gameMode === 'endless' && (
            <div className="flex items-center gap-0.5 pl-1 border-l border-[#E5D3BC] shrink-0">
              {[0, 1, 2].map((h) => (
                <Heart
                  key={h}
                  className={`w-3.5 h-3.5 ${
                    h < snapshot.endlessHearts
                      ? 'fill-[#E11D48] text-[#E11D48]'
                      : 'text-[#E5D3BC]'
                  }`}
                />
              ))}
              <span className="ml-1 font-mono-num text-[11px] font-bold text-[#9F1239] hidden min-[420px]:inline">
                {snapshot.endlessScore}
              </span>
            </div>
          )}
          {snapshot.comboMultiplier > 1 && (
            <span
              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] sm:text-xs font-extrabold shrink-0 ${
                snapshot.feverActive
                  ? 'bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white animate-pulse'
                  : 'bg-[#FFF3DF] text-[#B45309] border border-[#F59E0B]'
              }`}
            >
              <Flame className="w-3 h-3" />
              {snapshot.feverActive ? '×3 FEVER' : '×2'}
            </span>
          )}
        </div>

        {/* Right Customer Patience / Rush Timer, Coins, Music/Themes, Voice & Audio Mute */}
        <div className="flex items-center gap-1 sm:gap-2 bakery-surface border rounded-xl px-1.5 sm:px-3.5 py-1 sm:py-1.5 shrink-0">
          {snapshot.rushTimeLeftSec !== null && (
            <>
              <div className="flex items-center gap-1">
                <div
                  className={`flex items-center gap-1 text-xs sm:text-sm font-semibold font-mono-num whitespace-nowrap ${
                    snapshot.rushTimeLeftSec === 0
                      ? 'text-[#8C6D58]'
                      : snapshot.rushTimeLeftSec <= 15
                      ? 'text-[#DC2626]'
                      : 'text-[#1F8A5B]'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {Math.floor(snapshot.rushTimeLeftSec / 60)}:
                    {String(snapshot.rushTimeLeftSec % 60).padStart(2, '0')}
                  </span>
                </div>
                {(save.boosts?.patienceBoosts ?? 0) > 0 && (
                  <button
                    type="button"
                    onClick={onUsePatienceBoost}
                    title="Use +20s Patience Boost"
                    className="px-1.5 py-0.5 rounded-md bg-[#F3ECE0] border border-[#C7B398] text-[#254B41] text-[10px] font-extrabold hover:bg-[#E9DFCE] cursor-pointer"
                  >
                    +20s
                  </button>
                )}
                {patiencePct !== null && (
                  <div
                    className="hidden md:block w-14 h-2 bg-[#EBDCC8] rounded-full overflow-hidden"
                    title="Customer Patience"
                  >
                    <div
                      className={`h-full transition-all duration-200 ${
                        patiencePct <= 22
                          ? 'bg-[#DC2626]'
                          : patiencePct <= 50
                          ? 'bg-[#D99B26]'
                          : 'bg-[#1F8A5B]'
                      }`}
                      style={{ width: `${patiencePct}%` }}
                    />
                  </div>
                )}
              </div>
              <span className="text-[#D4BEA2]" aria-hidden="true">·</span>
            </>
          )}
          <div
            data-coin-pill="true"
            key={`hud-coins-${coinPopKey}`}
            className={`flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#2B1D16] font-mono-num ${
              coinPopKey > 0 ? 'coin-pill-pop' : ''
            }`}
          >
            <Coins className="w-3.5 h-3.5 text-[#C98A2E] shrink-0" />
            <span>{save.coins}</span>
          </div>
          {order && (
            <>
              <span className="text-[#D4BEA2] hidden sm:inline" aria-hidden="true">·</span>
              <span className="text-xs font-semibold text-[#7D6352] whitespace-nowrap hidden sm:inline">
                Lv.{order.stageLevel} · {order.difficulty}
              </span>
            </>
          )}
          <button
            type="button"
            onClick={onOpenPetCounter}
            aria-label="Open Pet Treats Counter"
            title="Switch to Pet Treats Counter"
            className={`min-w-[44px] min-h-[44px] px-2 sm:px-2.5 flex items-center justify-center gap-1 rounded-lg border transition-colors cursor-pointer ${
              waitingPetsCount > 0
                ? 'bg-[#254B41] border-[#C9A567] text-[#FFFDF7] shadow-xs'
                : 'bg-[#FAF2E6] border-[#D8BFA0] text-[#274E45] hover:bg-[#F2E5D3]'
            }`}
          >
            <PawPrint className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline text-xs font-bold">
              {waitingPetsCount > 0 ? `Pets (${waitingPetsCount})` : 'Pets'}
            </span>
            {waitingPetsCount > 0 && (
              <span className="md:hidden font-mono-num text-[11px] font-black">{waitingPetsCount}</span>
            )}
          </button>
          {/* Desktop/Laptop Inline Team Help button (keeps top bar 1 sleek row so cake gets max height!) */}
          {order && snapshot.activeStaffCount > 0 ? (
            <button
              type="button"
              disabled={snapshot.staffAssistCooldownSec > 0}
              onClick={onRequestStaffHelp}
              title="Call an all-rounder staff member to assist with the current step"
              className={`hidden sm:inline-flex min-h-[38px] px-2.5 py-1 rounded-lg border text-xs font-extrabold items-center gap-1.5 transition-all whitespace-nowrap ${
                snapshot.staffAssistCooldownSec > 0
                  ? 'bg-[#F3E5D3] text-[#7D6352] border-[#DFCBB0] cursor-not-allowed'
                  : 'bg-gradient-to-b from-[#B4633A] to-[#964D28] hover:from-[#A55831] hover:to-[#864220] text-[#FFFDF9] border-[#7E3E1E] shadow-[inset_0_1px_0_rgba(255,235,214,0.35)] cursor-pointer active:scale-95'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>
                {snapshot.staffAssistCooldownSec > 0
                  ? `Team ${snapshot.staffAssistCooldownSec}s`
                  : 'Team Help'}
              </span>
            </button>
          ) : order ? (
            <button
              type="button"
              onClick={onOpenStaffModal}
              title="Hire or talk with bakery staff"
              className="hidden md:inline-flex min-h-[38px] px-2.5 py-1 rounded-lg bg-[#FAF2E6] border border-[#DFCBB0] hover:bg-[#F3E5D3] text-[#5C3A28] text-xs font-bold items-center gap-1 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-[#9A5A3A]" />
              <span>Team</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onOpenJukebox('songs')}
            aria-label="Open Song List and Themes"
            className="hidden min-[410px]:flex min-w-[44px] min-h-[44px] items-center justify-center rounded-md text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
          >
            <Music className={`w-4 h-4 ${save.musicMuted ? 'opacity-45' : 'text-[#D94668]'}`} />
          </button>
          <button
            type="button"
            onClick={() => onOpenJukebox('themes')}
            aria-label="Change Café Theme"
            className="hidden sm:inline-flex min-w-[44px] min-h-[44px] items-center justify-center rounded-md text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
          >
            <Palette className="w-4 h-4 text-[#C97B4B]" />
          </button>
          <button
            type="button"
            onClick={onToggleVoice}
            aria-label={save.voiceMuted ? 'Enable spoken voices' : 'Mute spoken voices'}
            title={save.voiceMuted ? 'Voices Off' : 'Voices On'}
            className="hidden min-[395px]:flex min-w-[44px] min-h-[44px] items-center justify-center rounded-md text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
          >
            {save.voiceMuted ? (
              <MicOff className="w-4 h-4 opacity-50" />
            ) : (
              <Mic className="w-4 h-4 text-[#1F8A5B]" />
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
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
          >
            {save.audioMode === 'mute' ? (
              <VolumeX className="w-4 h-4 opacity-55" />
            ) : save.audioMode === 'sfx_only' ? (
              <Volume1 className="w-4 h-4 text-[#D97706]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#D94668]" />
            )}
          </button>
        </div>
      </div>

      {/* MOBILE 1-TAP PEEK DRAWER (<640px): All secondary info (Order, Ref Photo, GF Swaps, Modifiers, Team & Audio) tucked cleanly until tapped */}
      {order && isCookingCanvasPhase && mobilePeekOpen && (
        <>
          <button
            type="button"
            aria-label="Close order peek drawer"
            onClick={() => setMobilePeekOpen(false)}
            className="pointer-events-auto sm:hidden fixed inset-0 z-20 bg-[#160D08]/35 backdrop-blur-[1px] cursor-default"
          />
          <div
            role="dialog"
            aria-label="Order and Kitchen Peek Drawer"
            className="pointer-events-auto sm:hidden panel-enter relative z-30 mt-1.5 w-full max-w-[calc(100vw-1rem)] max-h-[64dvh] flex flex-col overflow-hidden bg-[#FFFBF5]/98 backdrop-blur-md border border-[#D8BFA0] rounded-2xl shadow-2xl text-xs text-[#2B1D16]"
          >
            {/* Segmented Drawer Header */}
            <div className="flex items-center justify-between gap-1.5 px-2.5 pt-2.5 pb-2 border-b border-[#EBDCC8] shrink-0">
              <div className="flex items-center gap-1 bg-[#F3E5D3] p-0.5 rounded-xl min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setMobilePeekTab('order')}
                  className={`flex-1 min-h-[38px] px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer truncate ${
                    mobilePeekTab === 'order'
                      ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                      : 'text-[#6E5646]'
                  }`}
                >
                  Order
                </button>
                <button
                  type="button"
                  onClick={() => setMobilePeekTab('dietary')}
                  className={`flex-1 min-h-[38px] px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer truncate ${
                    mobilePeekTab === 'dietary'
                      ? 'bg-[#254B41] text-[#FFFBF5] shadow-xs'
                      : orderDietaryReq !== 'standard'
                      ? 'text-[#1F6A4A]'
                      : 'text-[#6E5646]'
                  }`}
                >
                  {snapshot.prepGlutenFree ? (snapshot.prepDairyFree ? 'GF+DF' : 'GF On') : 'GF / Swaps'}
                </button>
                <button
                  type="button"
                  onClick={() => setMobilePeekTab('rules')}
                  className={`flex-1 min-h-[38px] px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer truncate ${
                    mobilePeekTab === 'rules'
                      ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                      : 'text-[#6E5646]'
                  }`}
                >
                  {statusChips.length > 0 ? `Rules (${statusChips.length})` : 'Tools'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setMobilePeekOpen(false)}
                aria-label="Close peek drawer"
                className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-[#F3E5D3] flex items-center justify-center text-[#6E5646] shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Tab Body */}
            <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 space-y-2.5">
              {mobilePeekTab === 'order' && (
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#2B1D16] leading-snug break-words">
                        {recipe.name}
                      </div>
                      <div className="text-[11px] text-[#7D6352]">
                        Lv.{order.stageLevel} · {order.difficulty} · {order.targetTemp}°C ({order.bakingLabel.replace(' Baked', '')})
                      </div>
                    </div>
                    {order.hasReferencePhoto && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobilePeekOpen(false);
                          setPhotoModalOpen(true);
                        }}
                        className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-[#FFF5E2] border border-[#D9B684] text-[11px] font-bold text-[#4A2511] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5 text-[#C23658] shrink-0" />
                        <span>Photo</span>
                      </button>
                    )}
                  </div>

                  {order.isMysteryVip && (
                    <div className="flex items-center gap-1 text-[11px] font-extrabold text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B] rounded-lg px-2.5 py-1.5">
                      <Crown className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                      <span>VIP Mystery · 2× Coins + ★</span>
                    </div>
                  )}
                  {order.isPhoneDelivery && (
                    <div className="text-[11px] font-bold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-2.5 py-1.5">
                      Express Phone Delivery
                    </div>
                  )}
                  {orderDietaryReq !== 'standard' && (
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#1E4738] bg-[#E8F2EC] border border-[#B2D3C1] rounded-lg px-2.5 py-1.5">
                      <span>Dietary: {getDietaryRequirementLabel(orderDietaryReq)}</span>
                      <button
                        type="button"
                        onClick={() => setMobilePeekTab('dietary')}
                        className="underline font-extrabold cursor-pointer shrink-0"
                      >
                        Configure
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between py-1 border-y border-[#EBDCC8]">
                    <span className="text-[#7D6352]">Frosting</span>
                    <span className="flex items-center gap-1.5 font-bold text-[#2B1D16]">
                      <span
                        className="w-3 h-3 rounded-full border border-black/15"
                        style={{ backgroundColor: FROSTINGS[order.frostingId].color }}
                      />
                      {FROSTINGS[order.frostingId].name}
                    </span>
                  </div>

                  {order.requestedInscription && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#7D6352] inline-flex items-center gap-1 shrink-0">
                        <PenLine className="w-3 h-3 text-[#D94668]" />
                        Inscription
                      </span>
                      <span className="font-bold text-[#B45309] truncate">
                        “{order.requestedInscription}”
                      </span>
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#7D6352]">
                      <span>Toppings</span>
                      {order.exactToppings && <span className="text-[#B45309]">Exact count</span>}
                    </div>
                    {order.toppings.map((t) => {
                      const placed = snapshot.placedToppingsCount[t.id] ?? 0;
                      const over = order.exactToppings && placed > t.count;
                      const done = order.exactToppings ? placed === t.count : placed >= t.count;
                      return (
                        <div key={t.id} className="flex items-center justify-between text-xs">
                          <span className={over ? 'text-[#DC2626] font-bold' : done ? 'text-[#1F8A5B] font-bold' : 'text-[#2B1D16]'}>
                            {TOPPINGS[t.id].shortName}
                          </span>
                          <span className={`font-mono-num ${over ? 'text-[#DC2626] font-bold' : done ? 'text-[#1F8A5B] font-bold' : 'text-[#7D6352]'}`}>
                            {placed}/{t.count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {mobilePeekTab === 'dietary' && (() => {
                const chocHint = getChocolateSwapHint(snapshot.prepChocolateOption, {
                  glutenFree: snapshot.prepGlutenFree || orderDietaryReq !== 'standard',
                  dairyFree: snapshot.prepDairyFree || orderDietaryReq === 'gf_df',
                });
                const canEditPrep = snapshot.phase === 'PREP_MIX';
                return (
                  <div className="space-y-2.5">
                    {orderDietaryReq !== 'standard' && (
                      <div className="text-[11px] font-bold text-[#254B41] bg-[#E8F2EC] rounded-lg px-2.5 py-1.5">
                        Guest requested: {getDietaryRequirementLabel(orderDietaryReq)} + Clean Pan
                      </div>
                    )}
                    {canEditPrep ? (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-[#2B1D16]">Gluten-Free Flour</div>
                            <div className="text-[10px] text-[#7D6352] truncate">
                              {SAFE_FLOURS[snapshot.prepSafeFlour].name}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSetPrepGlutenFree(!snapshot.prepGlutenFree)}
                            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer shrink-0 ${
                              snapshot.prepGlutenFree
                                ? 'bg-[#254B41] text-[#FFFBF5]'
                                : 'bg-[#F3E5D3] text-[#4A3224]'
                            }`}
                          >
                            {snapshot.prepGlutenFree ? 'GF On' : 'Turn On'}
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {SAFE_FLOUR_ORDER.map((fid) => (
                            <button
                              key={fid}
                              type="button"
                              onClick={() => onSetPrepSafeFlour(fid)}
                              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                snapshot.prepGlutenFree && snapshot.prepSafeFlour === fid
                                  ? 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                  : 'bg-[#FAF2E6] text-[#4A3224] border-[#DFCBB0]'
                              }`}
                            >
                              {SAFE_FLOURS[fid].shortLabel}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#EFE3D2]">
                          <div className="min-w-0">
                            <div className="font-bold text-[#2B1D16]">GF + DF</div>
                            <div className="text-[10px] text-[#7D6352] truncate">
                              {DAIRY_FREE_BASES[snapshot.prepDairyFreeBase].shortLabel}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSetPrepDairyFree(!snapshot.prepDairyFree)}
                            className={`min-h-[44px] px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer shrink-0 ${
                              snapshot.prepDairyFree
                                ? 'bg-[#254B41] text-[#FFFBF5]'
                                : 'bg-[#F3E5D3] text-[#4A3224]'
                            }`}
                          >
                            {snapshot.prepDairyFree ? 'DF On' : 'Off'}
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {DAIRY_FREE_BASE_ORDER.map((bid) => (
                            <button
                              key={bid}
                              type="button"
                              onClick={() => onSetPrepDairyFreeBase(bid)}
                              className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                snapshot.prepDairyFree && snapshot.prepDairyFreeBase === bid
                                  ? 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                  : 'bg-[#FAF2E6] text-[#4A3224] border-[#DFCBB0]'
                              }`}
                            >
                              {DAIRY_FREE_BASES[bid].shortLabel}
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="text-[11px] font-semibold text-[#6E5646]">
                        Batter: {snapshot.prepGlutenFree ? (snapshot.prepDairyFree ? 'GF + DF' : 'GF') : 'Classic'}
                      </div>
                    )}

                    {(canEditPrep || snapshot.phase === 'DECORATE') && (
                      <div className="pt-1.5 border-t border-[#EFE3D2] space-y-1.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-bold text-[#2B1D16]">Cocoa</span>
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
                          <div className="flex items-center gap-1 shrink-0">
                            {chocHint.severity !== 'safe' && (
                              <button
                                type="button"
                                onClick={() => onSetPrepChocolateOption('pure_cocoa')}
                                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#254B41] text-[#FFFBF5] text-[10px] font-bold cursor-pointer"
                              >
                                Safe Cocoa
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setShowDietaryInfo((prev) => !prev)}
                              aria-label="Cocoa safety info"
                              aria-expanded={showDietaryInfo}
                              className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center cursor-pointer ${
                                showDietaryInfo
                                  ? 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                  : 'bg-[#FAF2E6] text-[#5C3A28] border-[#DFCBB0]'
                              }`}
                            >
                              <Info className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {CHOCOLATE_OPTION_ORDER.map((cid) => {
                            const meta = CHOCOLATE_OPTIONS[cid];
                            const active = snapshot.prepChocolateOption === cid;
                            const isRisk = meta.tier === 'cross_contact_risk';
                            const isDairy = meta.tier === 'dairy_lactose';
                            return (
                              <button
                                key={cid}
                                type="button"
                                onClick={() => onSetPrepChocolateOption(cid)}
                                className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                  active
                                    ? isRisk
                                      ? 'bg-[#9A3412] text-white border-[#7C2D12]'
                                      : isDairy
                                      ? 'bg-[#B45309] text-white border-[#92400E]'
                                      : 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                    : 'bg-[#FAF2E6] text-[#4A3224] border-[#DFCBB0]'
                                }`}
                              >
                                {meta.shortLabel}
                                {isRisk ? ' · Risk' : isDairy ? ' · Dairy' : ''}
                              </button>
                            );
                          })}
                        </div>
                        {showDietaryInfo && (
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
                    )}

                    <button
                      type="button"
                      disabled={snapshot.cleanPanVerified}
                      onClick={onVerifyCleanPan}
                      className={`w-full min-h-[44px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                        snapshot.cleanPanVerified
                          ? 'bg-[#EDF3EF] text-[#254B41] border border-[#B9CEBF] cursor-default'
                          : 'bg-[#254B41] hover:bg-[#1E3E35] text-[#FFFBF5] cursor-pointer'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>{snapshot.cleanPanVerified ? 'Clean ✓' : 'Clean Pan'}</span>
                    </button>
                  </div>
                );
              })()}

              {mobilePeekTab === 'rules' && (
                <div className="space-y-2.5">
                  {statusChips.length > 0 ? (
                    <div className="space-y-1.5">
                      <div className="font-bold text-[#2B1D16] flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-[#C97B4B]" />
                        <span>Modifiers</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {statusChips.map((chip) => (
                          <span
                            key={chip}
                            className="px-2.5 py-1 rounded-lg bg-[#FAF2E6] border border-[#E2CEB4] text-[11px] font-bold text-[#4A3224]"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#7D6352]">No active modifiers.</p>
                  )}

                  {snapshot.activeStaffCount > 0 ? (
                    <button
                      type="button"
                      disabled={snapshot.staffAssistCooldownSec > 0}
                      onClick={() => {
                        onRequestStaffHelp();
                        setMobilePeekOpen(false);
                      }}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 ${
                        snapshot.staffAssistCooldownSec > 0
                          ? 'bg-[#F3E5D3] text-[#7D6352] border-[#DFCBB0] cursor-not-allowed'
                          : 'bg-gradient-to-b from-[#B4633A] to-[#964D28] text-[#FFFDF9] border-[#7E3E1E] cursor-pointer active:scale-95'
                      }`}
                    >
                      <Users className="w-4 h-4 shrink-0" />
                      <span>
                        {snapshot.staffAssistCooldownSec > 0
                          ? `Ready · ${snapshot.staffAssistCooldownSec}s`
                          : 'Team Help'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMobilePeekOpen(false);
                        onOpenStaffModal();
                      }}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FAF2E6] border border-[#DFCBB0] text-xs font-bold text-[#5C3A28] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Users className="w-4 h-4 text-[#9A5A3A]" />
                      <span>Staff &amp; Team</span>
                    </button>
                  )}

                  <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-[#EBDCC8]">
                    <button
                      type="button"
                      onClick={() => {
                        setMobilePeekOpen(false);
                        onOpenJukebox('songs');
                      }}
                      className="min-h-[44px] flex items-center justify-center gap-1 rounded-xl bg-[#FAF2E6] border border-[#DFCBB0] text-[11px] font-bold text-[#2B1D16] cursor-pointer"
                    >
                      <Music className="w-3.5 h-3.5 text-[#D94668]" />
                      <span>Music</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleVoice}
                      className="min-h-[44px] flex items-center justify-center gap-1 rounded-xl bg-[#FAF2E6] border border-[#DFCBB0] text-[11px] font-bold text-[#2B1D16] cursor-pointer"
                    >
                      {save.voiceMuted ? (
                        <MicOff className="w-3.5 h-3.5 opacity-60" />
                      ) : (
                        <Mic className="w-3.5 h-3.5 text-[#1F8A5B]" />
                      )}
                      <span>{save.voiceMuted ? 'Voice Off' : 'Voice'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCycleAudioMode}
                      className="min-h-[44px] flex items-center justify-center gap-1 rounded-xl bg-[#FAF2E6] border border-[#DFCBB0] text-[11px] font-bold text-[#2B1D16] cursor-pointer"
                    >
                      {save.audioMode === 'mute' ? (
                        <VolumeX className="w-3.5 h-3.5 opacity-60" />
                      ) : save.audioMode === 'sfx_only' ? (
                        <Volume1 className="w-3.5 h-3.5 text-[#D97706]" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-[#D94668]" />
                      )}
                      <span>{save.audioMode === 'mute' ? 'Muted' : save.audioMode === 'sfx_only' ? 'SFX' : 'Audio'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* DESKTOP / TABLET COMPACT STATUS/ORDER STRIP (>=640px) — hidden on portrait phones so hero canvas gets maximum height */}
      <div className="pointer-events-none flex flex-col gap-1.5 mt-1.5 min-w-0">
        {order && isCookingCanvasPhase && (
            <div className="hidden sm:flex relative flex-col items-start gap-1.5 min-w-0">
              {/* ONE sleek single-row strip with tucked toggle chips */}
              <div className="pointer-events-auto flex items-center gap-1.5 max-w-full overflow-x-auto pb-0.5">
                {/* Collapsible Order Slip Pill */}
                <button
                  type="button"
                  onClick={() => {
                    setRulesExpanded(false);
                    setDietaryExpanded(false);
                    setTicketExpanded((v) => !v);
                  }}
                  aria-expanded={ticketExpanded}
                  className="min-h-[44px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FFFBF5]/95 border border-[#D8BFA0] hover:bg-[#F5E9D8] shadow-sm text-xs font-bold text-[#2B1D16] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {order.isPhoneDelivery ? (
                    <Truck className="w-3.5 h-3.5 text-[#C82A48] shrink-0" />
                  ) : order.isMysteryVip ? (
                    <Crown className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-[#D94668] shrink-0" />
                  )}
                  <span className="max-w-[144px] sm:max-w-[200px] truncate">
                    Order · {recipe.name}
                  </span>
                  {ticketExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5 text-[#7D6352] shrink-0" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-[#7D6352] shrink-0" />
                  )}
                </button>

                {/* Tucked Gluten-Free / Dairy-Free / Safe-Cocoa Chip (Prep & Decorate interactive; subtle status in Pour/Bake — ZERO extra banners!) */}
                {(snapshot.phase === 'PREP_MIX' ||
                  snapshot.phase === 'DECORATE' ||
                  snapshot.prepGlutenFree ||
                  orderDietaryReq !== 'standard') && (
                  <button
                    type="button"
                    onClick={() => {
                      if (snapshot.phase !== 'PREP_MIX' && snapshot.phase !== 'DECORATE') return;
                      setTicketExpanded(false);
                      setRulesExpanded(false);
                      setDietaryExpanded((v) => !v);
                    }}
                    aria-expanded={dietaryExpanded}
                    className={`min-h-[44px] px-2.5 sm:px-3 py-1.5 rounded-xl border shadow-sm text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                      snapshot.phase === 'PREP_MIX' || snapshot.phase === 'DECORATE'
                        ? 'cursor-pointer'
                        : 'cursor-default'
                    } ${
                      snapshot.prepGlutenFree || orderDietaryReq !== 'standard'
                        ? 'bg-[#254B41]/95 text-[#FFFBF5] border-[#C9B08A]'
                        : 'bg-[#FFFBF5]/95 text-[#254B41] border-[#D8BFA0] hover:bg-[#F5E9D8]'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {snapshot.prepGlutenFree
                        ? snapshot.prepDairyFree
                          ? 'GF + DF'
                          : 'GF'
                        : orderDietaryCode
                        ? `Need ${orderDietaryCode}`
                        : 'Gluten-Free'}
                    </span>
                    {snapshot.prepGlutenFree &&
                      order &&
                      orderInvolvesChocolate(recipe, order.frostingId, order.toppings) &&
                      isSafeCocoaOption(snapshot.prepChocolateOption) && (
                        <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-extrabold">
                          Safe-Cocoa
                        </span>
                      )}
                    {snapshot.prepGlutenFree && snapshot.cleanPanVerified && (
                      <span className="px-1.5 py-0.5 rounded bg-[#D6F5E3]/20 text-[#D6F5E3] text-[10px] font-extrabold">
                        Pan ✓
                      </span>
                    )}
                    {(snapshot.phase === 'PREP_MIX' || snapshot.phase === 'DECORATE') &&
                      (dietaryExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 opacity-80 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 opacity-80 shrink-0" />
                      ))}
                  </button>
                )}

                {/* Tucked Ref Photo Toggle Chip */}
                {order.hasReferencePhoto && (
                  <button
                    type="button"
                    onClick={() => setPhotoModalOpen(true)}
                    className="min-h-[44px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FFF9EE]/96 border border-[#D9B684] hover:border-[#C23658] shadow-sm text-xs font-bold text-[#4A2511] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] transition-all"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#C23658] shrink-0" />
                    <span>Ref Photo</span>
                  </button>
                )}

                {/* Tucked Modifiers / Shift Rules Toggle Chip (keeps canvas unobstructed — never a giant multi-tag banner!) */}
                {statusChips.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setTicketExpanded(false);
                      setDietaryExpanded(false);
                      setRulesExpanded((v) => !v);
                    }}
                    aria-expanded={rulesExpanded}
                    className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border shadow-sm text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      snapshot.shiftEvent === 'rush_hour'
                        ? 'bg-[#B91C1C]/95 text-[#FFFDF9] border-[#FCA5A5]'
                        : snapshot.shiftEvent === 'warm_lamp'
                        ? 'bg-[#FFF5DC]/96 text-[#78350F] border-[#DFB468]'
                        : 'bg-[#FAF2E6]/95 text-[#5C3A28] border-[#D8BFA0] hover:bg-[#F2E5D3]'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {activeShiftDef
                        ? activeShiftDef.title
                        : statusChips.length === 1
                        ? statusChips[0]
                        : `Rules (${statusChips.length})`}
                    </span>
                    {rulesExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5 opacity-80 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 opacity-80 shrink-0" />
                    )}
                  </button>
                )}

                {/* Tucked Mobile Team Help Chip */}
                {snapshot.activeStaffCount > 0 && (
                  <button
                    type="button"
                    disabled={snapshot.staffAssistCooldownSec > 0}
                    onClick={onRequestStaffHelp}
                    title="Call an all-rounder staff member to assist with the current step"
                    className={`sm:hidden min-h-[44px] px-2.5 py-1.5 rounded-xl border shadow-sm text-xs font-extrabold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                      snapshot.staffAssistCooldownSec > 0
                        ? 'bg-[#F3E5D3]/95 text-[#7D6352] border-[#DFCBB0] cursor-not-allowed'
                        : 'bg-gradient-to-b from-[#B4633A] to-[#964D28] text-[#FFFDF9] border-[#7E3E1E] cursor-pointer active:scale-95'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {snapshot.staffAssistCooldownSec > 0
                        ? `Team ${snapshot.staffAssistCooldownSec}s`
                        : 'Team Help'}
                    </span>
                  </button>
                )}
              </div>

              {/* Tucked Gluten-Free / Dairy-Free / Safe-Cocoa Prep Popover */}
              {dietaryExpanded &&
                (snapshot.phase === 'PREP_MIX' || snapshot.phase === 'DECORATE') && (() => {
                  const chocHint = getChocolateSwapHint(snapshot.prepChocolateOption, {
                    glutenFree: snapshot.prepGlutenFree || orderDietaryReq !== 'standard',
                    dairyFree: snapshot.prepDairyFree || orderDietaryReq === 'gf_df',
                  });
                  return (
                    <div className="pointer-events-auto w-[min(312px,calc(100vw-1.5rem))] max-h-[62dvh] overflow-y-auto bg-[#FFFBF5]/98 backdrop-blur-md border border-[#D8BFA0] rounded-2xl shadow-xl p-3 space-y-2.5 text-xs text-[#2B1D16] z-20">
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#EBDCC8]">
                        <span className="font-extrabold text-[#254B41] flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#3B6D5F]" />
                          Gluten-Free &amp; Safe-Cocoa Prep
                        </span>
                        <button
                          type="button"
                          onClick={() => setDietaryExpanded(false)}
                          aria-label="Close dietary prep controls"
                          className="w-7 h-7 rounded-lg hover:bg-[#F3E5D3] flex items-center justify-center text-[#7D6352] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {orderDietaryReq !== 'standard' && (
                        <div className="text-[11px] font-semibold text-[#254B41]">
                          Guest asked for {getDietaryRequirementLabel(orderDietaryReq)} + Clean Pan
                        </div>
                      )}

                      {snapshot.phase === 'PREP_MIX' && (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="font-bold text-[#2B1D16]">Gluten-Free Flour</div>
                              <div className="text-[10px] text-[#7D6352]">
                                {SAFE_FLOURS[snapshot.prepSafeFlour].name} &amp; GF baking pwd
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onSetPrepGlutenFree(!snapshot.prepGlutenFree)}
                              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                                snapshot.prepGlutenFree
                                  ? 'bg-[#254B41] text-[#FFFBF5]'
                                  : 'bg-[#F3E5D3] text-[#4A3224] hover:bg-[#E7D5BE]'
                              }`}
                            >
                              {snapshot.prepGlutenFree ? 'GF On' : 'Off'}
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {SAFE_FLOUR_ORDER.map((fid) => (
                              <button
                                key={fid}
                                type="button"
                                onClick={() => onSetPrepSafeFlour(fid)}
                                className={`px-2 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                                  snapshot.prepGlutenFree && snapshot.prepSafeFlour === fid
                                    ? 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                    : 'bg-[#FAF2E6] text-[#4A3224] border-[#DFCBB0]'
                                }`}
                              >
                                {SAFE_FLOURS[fid].shortLabel}
                              </button>
                            ))}
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#EFE3D2]">
                            <div>
                              <div className="font-bold text-[#2B1D16]">GF + DF</div>
                              <div className="text-[10px] text-[#7D6352]">
                                {DAIRY_FREE_BASES[snapshot.prepDairyFreeBase].shortLabel}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onSetPrepDairyFree(!snapshot.prepDairyFree)}
                              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                                snapshot.prepDairyFree
                                  ? 'bg-[#254B41] text-[#FFFBF5]'
                                  : 'bg-[#F3E5D3] text-[#4A3224] hover:bg-[#E7D5BE]'
                              }`}
                            >
                              {snapshot.prepDairyFree ? 'DF On' : 'Off'}
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {DAIRY_FREE_BASE_ORDER.map((bid) => (
                              <button
                                key={bid}
                                type="button"
                                onClick={() => onSetPrepDairyFreeBase(bid)}
                                className={`px-2 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                                  snapshot.prepDairyFree && snapshot.prepDairyFreeBase === bid
                                    ? 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                    : 'bg-[#FAF2E6] text-[#4A3224] border-[#DFCBB0]'
                                }`}
                              >
                                {DAIRY_FREE_BASES[bid].shortLabel}
                              </button>
                            ))}
                          </div>
                        </>
                      )}

                      {/* Chocolate Safety Selector (Prep & Decorate) */}
                      <div className="pt-1 border-t border-[#EFE3D2] space-y-1.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-[#2B1D16]">Cocoa</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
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
                          <div className="flex items-center gap-1">
                            {chocHint.severity !== 'safe' && (
                              <button
                                type="button"
                                onClick={() => onSetPrepChocolateOption('pure_cocoa')}
                                className="px-2 py-0.5 rounded bg-[#254B41] text-[#FFFBF5] text-[10px] font-bold cursor-pointer"
                              >
                                Safe Cocoa
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setShowDietaryInfo((prev) => !prev)}
                              aria-label="Cocoa safety info"
                              aria-expanded={showDietaryInfo}
                              className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${
                                showDietaryInfo
                                  ? 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                  : 'bg-[#FAF2E6] text-[#5C3A28] border-[#DFCBB0]'
                              }`}
                            >
                              <Info className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {CHOCOLATE_OPTION_ORDER.map((cid) => {
                            const meta = CHOCOLATE_OPTIONS[cid];
                            const active = snapshot.prepChocolateOption === cid;
                            const isRisk = meta.tier === 'cross_contact_risk';
                            const isDairy = meta.tier === 'dairy_lactose';
                            return (
                              <button
                                key={cid}
                                type="button"
                                onClick={() => onSetPrepChocolateOption(cid)}
                                className={`px-2 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                                  active
                                    ? isRisk
                                      ? 'bg-[#9A3412] text-white border-[#7C2D12]'
                                      : isDairy
                                      ? 'bg-[#B45309] text-white border-[#92400E]'
                                      : 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                    : 'bg-[#FAF2E6] text-[#4A3224] border-[#DFCBB0]'
                                }`}
                              >
                                {meta.shortLabel}
                                {isRisk ? ' · Risk' : isDairy ? ' · Dairy' : ''}
                              </button>
                            );
                          })}
                        </div>
                        {showDietaryInfo && (
                          <div
                            className={`text-[10px] leading-snug rounded-lg px-2 py-1.5 border ${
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

                      <button
                        type="button"
                        disabled={snapshot.cleanPanVerified}
                        onClick={onVerifyCleanPan}
                        className={`w-full min-h-[38px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                          snapshot.cleanPanVerified
                            ? 'bg-[#EDF3EF] text-[#254B41] border border-[#B9CEBF] cursor-default'
                            : 'bg-[#254B41] hover:bg-[#1E3E35] text-[#FFFBF5] cursor-pointer'
                        }`}
                      >
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span>{snapshot.cleanPanVerified ? 'Clean ✓' : 'Clean Pan'}</span>
                      </button>
                    </div>
                  );
                })()}

              {/* Tucked Deduplicated Rules / Shift Event Popover */}
              {rulesExpanded && statusChips.length > 0 && (
                <div className="pointer-events-auto w-[min(272px,calc(100vw-1.5rem))] bg-[#FFFBF5]/98 backdrop-blur-md border border-[#D8BFA0] rounded-2xl shadow-xl p-3 space-y-2 text-xs text-[#4A3224] z-20">
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#EBDCC8]">
                    <span className="font-extrabold text-[#2B1D16] flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-[#C97B4B]" />
                      Active Order Modifiers
                    </span>
                    <button
                      type="button"
                      onClick={() => setRulesExpanded(false)}
                      aria-label="Close modifiers"
                      className="w-7 h-7 rounded-lg hover:bg-[#F3E5D3] flex items-center justify-center text-[#7D6352] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {statusChips.map((chip) => (
                      <span
                        key={chip}
                        className="px-2 py-1 rounded-lg bg-[#FAF2E6] border border-[#E2CEB4] text-[11px] font-bold text-[#4A3224]"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Anchored Order Details Popover (only visible when expanded) */}
              {ticketExpanded && (
                <div className="pointer-events-auto w-[min(272px,calc(100vw-1.5rem))] bg-[#FFFBF5]/98 backdrop-blur-md border border-[#D8BFA0] rounded-2xl shadow-xl p-3 space-y-1.5 text-xs text-[#5C4436] z-20">
                  {order.isMysteryVip && (
                    <div className="flex items-center gap-1 text-[10px] font-extrabold text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B] rounded-lg px-2 py-1">
                      <Crown className="w-3 h-3 text-[#D97706] shrink-0" />
                      <span>VIP Mystery · 2× Coins + ★</span>
                    </div>
                  )}
                  {order.isPhoneDelivery && (
                    <div className="text-[10px] font-bold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-2 py-1">
                      Urgent Express Phone Delivery
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#7D6352]">Oven</span>
                    <span className="font-mono-num font-semibold text-[#2B1D16] truncate">
                      {order.targetTemp}°C · {order.bakingLabel.replace(' Baked', '')}
                    </span>
                  </div>
                  {orderDietaryReq !== 'standard' && (
                    <div className="flex items-center justify-between gap-2 text-[#254B41] font-semibold">
                      <span className="text-[#5E4A3C]">Dietary</span>
                      <span className="truncate">
                        {getDietaryRequirementLabel(orderDietaryReq)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-[#7D6352]">Frosting</span>
                    <span className="flex items-center gap-1.5 font-semibold text-[#2B1D16]">
                      <span
                        className="w-3 h-3 rounded-full border border-black/15"
                        style={{ backgroundColor: FROSTINGS[order.frostingId].color }}
                      />
                      {FROSTINGS[order.frostingId].name.split(' ')[0]}
                    </span>
                  </div>
                  {order.requestedInscription && (
                    <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-[#EBDCC8]">
                      <span className="text-[#7D6352] inline-flex items-center gap-1 shrink-0">
                        <PenLine className="w-3 h-3 text-[#D94668]" />
                        Write
                      </span>
                      <span
                        className={`font-bold truncate ${
                          snapshot.inscription?.text.trim().toLowerCase() ===
                          order.requestedInscription.trim().toLowerCase()
                            ? 'text-[#1F8A5B]'
                            : 'text-[#B45309]'
                        }`}
                      >
                        “{order.requestedInscription}”
                      </span>
                    </div>
                  )}
                  <div className="pt-1.5 border-t border-[#EBDCC8] space-y-1">
                    {order.exactToppings && (
                      <div className="text-[10px] font-semibold text-[#B45309]">
                        Exact Toppings Mode
                      </div>
                    )}
                    {order.toppings.map((t) => {
                      const placed = snapshot.placedToppingsCount[t.id] ?? 0;
                      const over = order.exactToppings && placed > t.count;
                      const done = order.exactToppings ? placed === t.count : placed >= t.count;
                      return (
                        <div key={t.id} className="flex items-center justify-between">
                          <span
                            className={
                              over
                                ? 'text-[#DC2626] font-semibold'
                                : done
                                ? 'text-[#1F8A5B] font-semibold'
                                : ''
                            }
                          >
                            {TOPPINGS[t.id].shortName}
                          </span>
                          <span
                            className={`font-mono-num ${
                              over
                                ? 'text-[#DC2626] font-semibold'
                                : done
                                ? 'text-[#1F8A5B] font-semibold'
                                : 'text-[#7D6352]'
                            }`}
                          >
                            {placed}/{t.count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

        {snapshot.staffTipNotice && (
          <div className="self-center px-3 py-1 rounded-full bg-[#24473D]/95 text-[#FFFDF7] border border-[#C9A567]/75 text-[11px] font-bold shadow">
            {snapshot.staffTipNotice}
          </div>
        )}

        {snapshot.activeOops && (
          <div className="pointer-events-auto self-center w-full max-w-md rounded-2xl bg-rose-50/96 border-2 border-rose-400 px-3 py-2 shadow-xl flex items-center justify-between gap-2.5 animate-bounce">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-black text-rose-900 truncate">
                  {snapshot.activeOops.title}
                </div>
                <p className="text-[11px] font-bold text-rose-800 leading-tight">
                  {snapshot.activeOops.subtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRecoverOops}
              className="min-h-[44px] px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shrink-0 shadow cursor-pointer active:scale-95"
            >
              {snapshot.activeOops.buttonLabel}
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM TACTILE WORKBENCH BAR — SPARSE & AIRY ON PHONES, SAFE-AREA SPACED */}
      <div className="pointer-events-auto mt-auto pb-[max(0.25rem,var(--safe-bottom))] flex justify-center">
        {/* STEP 2: PREP & WHISK */}
        {snapshot.phase === 'PREP_MIX' && (
          <div
            className={`w-full max-w-3xl bg-[#FFFBF5]/95 backdrop-blur-md border border-[#DFCBB0] rounded-2xl px-3 sm:px-4 py-2 sm:py-3 shadow-lg flex items-center justify-between gap-2.5 sm:gap-4 ${
              isLeftHanded ? 'flex-row-reverse' : ''
            }`}
          >
            {/* Full recipe checklist on desktop (reflects GF/DF ingredient swaps live); concise count on phone */}
            <div className="hidden sm:flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className="font-semibold text-[#7D6352]">Recipe:</span>
              {recipe.ingredients.map((ingId) => {
                const added = snapshot.ingredientsAdded.includes(ingId);
                const disp = getDisplayIngredient(ingId, {
                  glutenFree: snapshot.prepGlutenFree,
                  dairyFree: snapshot.prepDairyFree,
                  safeFlour: snapshot.prepSafeFlour,
                  dairyFreeBase: snapshot.prepDairyFreeBase,
                  chocolateOption: snapshot.prepChocolateOption,
                });
                return (
                  <span
                    key={ingId}
                    className={`font-medium ${
                      added
                        ? 'text-[#1F8A5B] line-through'
                        : disp.swappedFor !== 'none'
                        ? 'text-[#254B41] font-semibold'
                        : 'text-[#2B1D16]'
                    }`}
                  >
                    {disp.shortLabel}
                  </span>
                );
              })}
            </div>

            <div className="flex items-center gap-2 flex-1 min-w-0 sm:max-w-xs">
              <span className="text-xs font-semibold text-[#2B1D16] whitespace-nowrap">
                {snapshot.allIngredientsAdded
                  ? 'Mix'
                  : `${snapshot.ingredientsAdded.length}/${recipe.ingredients.length}`}
              </span>
              <div className="flex-1 h-2.5 sm:h-3 bg-[#EBDCC8] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    snapshot.smoothness >= 95 ? 'bg-[#1F8A5B]' : 'bg-[#D94668]'
                  }`}
                  style={{
                    width: `${
                      snapshot.allIngredientsAdded
                        ? snapshot.smoothness
                        : Math.round((snapshot.ingredientsAdded.length / Math.max(1, recipe.ingredients.length)) * 100)
                    }%`,
                  }}
                />
              </div>
              <span className="font-mono-num text-xs font-semibold text-[#2B1D16] w-8 text-right shrink-0">
                {snapshot.allIngredientsAdded ? `${snapshot.smoothness}%` : 'Prep'}
              </span>
            </div>

            {(snapshot.prepGlutenFree || orderDietaryReq !== 'standard') && (
              <button
                type="button"
                disabled={snapshot.cleanPanVerified}
                onClick={onVerifyCleanPan}
                title="Verify clean pan & utensils to avoid gluten cross-contact"
                className={`min-h-[44px] px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-all ${
                  snapshot.cleanPanVerified
                    ? 'bg-[#EDF3EF] text-[#254B41] border border-[#B9CEBF] cursor-default'
                    : 'bg-[#254B41] hover:bg-[#1D3C34] text-[#FFFBF5] ring-2 ring-emerald-400/50 active:scale-[0.97] cursor-pointer'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{snapshot.cleanPanVerified ? 'Clean ✓' : 'Clean'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={!snapshot.allIngredientsAdded || snapshot.smoothness < 60}
              onClick={onAdvanceToPour}
              className={`min-h-[44px] flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                snapshot.allIngredientsAdded && snapshot.smoothness >= 60
                  ? 'bg-[#D94668] text-white hover:bg-[#C23658] active:scale-[0.98] shadow-sm cursor-pointer'
                  : 'bg-[#EBDCC8] text-[#9A8170] cursor-not-allowed'
              }`}
            >
              <span>Pour</span>
              <span className="hidden sm:inline">Into Mold</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 3: POURING & MOLDING */}
        {snapshot.phase === 'POUR' && (
          <div
            className={`w-full max-w-xl bg-[#FFFBF5]/95 backdrop-blur-md border border-[#DFCBB0] rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 shadow-lg flex items-center justify-between gap-2.5 sm:gap-3 ${
              isLeftHanded ? 'flex-row-reverse' : ''
            }`}
          >
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <span className="text-xs font-semibold text-[#2B1D16] whitespace-nowrap hidden sm:inline">
                {recipe.moldLabel}
              </span>
              <div className="flex-1 h-2.5 sm:h-3 bg-[#EBDCC8] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#C97B4B] transition-all duration-100"
                  style={{ width: `${snapshot.pourProgress}%` }}
                />
              </div>
              <span className="font-mono-num text-xs font-semibold text-[#2B1D16] w-9 text-right shrink-0">
                {snapshot.pourProgress}%
              </span>
            </div>

            <button
              type="button"
              disabled={snapshot.pourProgress < 80}
              onClick={onAdvanceToBake}
              className={`min-h-[44px] flex items-center gap-1.5 px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                snapshot.pourProgress >= 80
                  ? 'bg-[#D94668] text-white hover:bg-[#C23658] active:scale-[0.98] shadow-sm cursor-pointer'
                  : 'bg-[#EBDCC8] text-[#9A8170] cursor-not-allowed'
              }`}
            >
              <span>Oven</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 4: INTERACTIVE OVEN CONTROLS + PERFECT BAKE TIMING BAR */}
        {snapshot.phase === 'BAKE' && (
          <div className="w-full max-w-3xl bg-[#FFFBF5]/95 backdrop-blur-md border border-[#DFCBB0] rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 shadow-lg flex flex-col gap-2">
            {/* Perfect Bake Timing Bar (moving sweet-spot needle for Golden Crust bonus!) */}
            {(snapshot.bakingActive || snapshot.ovenPullFeedback !== 'none') && (
              <div className="rounded-xl bg-[#FAF2E6] border border-[#E5D3BC] px-3 py-1.5">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5C3118] mb-1">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Bake Timing</span>
                  </span>
                  <span
                    className={
                      snapshot.goldenCrustEarned
                        ? 'text-emerald-700'
                        : snapshot.ovenPullFeedback !== 'none'
                        ? 'text-amber-700'
                        : 'text-[#9A5A3A]'
                    }
                  >
                    {snapshot.ovenPullFeedback === 'golden_crust'
                      ? 'Golden +12c'
                      : snapshot.ovenPullFeedback === 'slightly_raw'
                      ? 'Raw'
                      : snapshot.ovenPullFeedback === 'slightly_burnt'
                      ? 'Charred'
                      : 'Pull in Green'}
                  </span>
                </div>
                <div className="relative h-3.5 rounded-full bg-gradient-to-r from-amber-200 via-emerald-100 to-rose-300 border border-[#D8C1A5] overflow-hidden">
                  {/* Green Sweet Spot Zone */}
                  <div
                    className="absolute inset-y-0 bg-emerald-500/80 border-x border-emerald-700"
                    style={{
                      left: `${Math.round(snapshot.ovenMeterSweetMin * 100)}%`,
                      width: `${Math.round(
                        (snapshot.ovenMeterSweetMax - snapshot.ovenMeterSweetMin) * 100
                      )}%`,
                    }}
                  />
                  {/* Moving Timing Needle */}
                  <div
                    className="absolute top-0 bottom-0 w-2 -ml-1 rounded-full bg-[#2B1D16] ring-2 ring-white shadow"
                    style={{ left: `${Math.round(snapshot.ovenMeterPos * 100)}%` }}
                  />
                </div>
              </div>
            )}

            <div
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 ${
                isLeftHanded ? 'sm:flex-row-reverse' : ''
              }`}
            >
            {/* Row 1 on phone: 4 crisp temp buttons */}
            <div className="grid grid-cols-4 sm:flex items-center gap-1.5">
              {([0, 160, 180, 200] as const).map((t) => {
                const active = snapshot.ovenTemp === t;
                const isTarget = order?.targetTemp === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onSetOvenTemp(t)}
                    className={`min-h-[44px] px-2 sm:px-3 py-2 text-xs font-mono-num font-semibold rounded-lg active:scale-[0.96] transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#2B1D16] text-[#FCE38A]'
                        : isTarget
                        ? 'bg-[#E5F4EB] text-[#1F8A5B] border border-[#9AD5B5] hover:bg-[#D5ECDF]'
                        : 'bg-[#F3E5D3] text-[#5C4436] hover:bg-[#E8D5BC]'
                    }`}
                  >
                    {t === 0 ? 'OFF' : `${t}°`}
                  </button>
                );
              })}
            </div>

            {/* Row 2 on phone: Status + Primary Action */}
            <div className="flex items-center justify-between sm:justify-end gap-3">
              <div className="flex items-center gap-1.5 text-xs">
                <span
                  className={`font-semibold ${
                    snapshot.bakeStatus === 'Perfect'
                      ? 'text-[#1F8A5B]'
                      : snapshot.bakeStatus === 'Burnt'
                      ? 'text-[#DC2626]'
                      : 'text-[#2B1D16]'
                  }`}
                >
                  {snapshot.bakeStatus}
                </span>
                <span className="text-[#D4BEA2]" aria-hidden="true">·</span>
                <span className="font-mono-num text-[#624B3D]">
                  {snapshot.bakeTimerSec.toFixed(1)}s
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
                {/* Burnt Cake Re-Bake Button: available anytime cake turns black/burnt! */}
                {snapshot.bakeStatus === 'Burnt' && (
                  <button
                    type="button"
                    onClick={onRebakeFreshCake}
                    className="min-h-[44px] flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-b from-[#EA580C] to-[#DC2626] hover:brightness-105 active:scale-[0.97] rounded-xl shadow-md whitespace-nowrap cursor-pointer animate-pulse"
                  >
                    <Flame className="w-4 h-4" />
                    <span>Rebake</span>
                  </button>
                )}

                {!snapshot.bakeFinished ? (
                  snapshot.bakingActive ? (
                    <button
                      type="button"
                      onClick={onPullCakeOut}
                      className={`min-h-[44px] px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-white rounded-xl active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer ${
                        snapshot.bakeStatus === 'Perfect'
                          ? 'bg-[#1F8A5B] hover:bg-[#176E48] shadow-md'
                          : 'bg-[#D94668] hover:bg-[#C23658]'
                      }`}
                    >
                      Pull Out
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!snapshot.panInOven}
                      onClick={onToggleOvenDoor}
                      className={`min-h-[44px] px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap ${
                        snapshot.panInOven && !snapshot.ovenDoorClosed
                          ? 'bg-[#1F8A5B] hover:bg-[#176E48] text-white shadow-md animate-pulse cursor-pointer'
                          : snapshot.panInOven
                          ? 'bg-[#2B1D16] text-white hover:bg-[#3F2B21] cursor-pointer'
                          : 'bg-[#EBDCC8] text-[#9A8170] cursor-not-allowed'
                      }`}
                    >
                      {snapshot.ovenDoorClosed ? 'Open Door' : 'Close Door'}
                    </button>
                  )
                ) : (
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    {snapshot.bakeStatus !== 'Burnt' && (
                      <button
                        type="button"
                        onClick={onPutCakeBack}
                        className="min-h-[44px] flex items-center gap-1 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#2B1D16] bg-[#F3E5D3] hover:bg-[#E7D3BA] border border-[#D8C1A5] rounded-xl active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-[#9A5A3A]" />
                        <span>Bake More</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onAdvanceToDecorate}
                      className="min-h-[44px] flex items-center gap-1.5 px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#D94668] hover:bg-[#C23658] active:scale-[0.97] rounded-xl transition-all shadow-sm whitespace-nowrap cursor-pointer"
                    >
                      <span>Decorate</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
            </div>
          </div>
        )}

        {/* STEP 5: CLEAN 3-TAB MOBILE DECORATE DOCK + SLEEK NON-WRAPPING LAPTOP WORKBENCH */}
        {snapshot.phase === 'DECORATE' && (
          <div className="w-full max-w-5xl bg-[#FFFBF5]/96 backdrop-blur-md border border-[#DFCBB0] rounded-2xl px-2.5 sm:px-3 py-2 shadow-lg space-y-1.5">
            {/* MOBILE COMPACT HEADER: Mode Tabs (Frost | Top | Write) + Quick Tools + Serve */}
            <div
              className={`flex sm:hidden items-center justify-between gap-1 ${
                isLeftHanded ? 'flex-row-reverse' : ''
              }`}
            >
              <div className="flex items-center bg-[#F3E5D3] p-0.5 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMobileDecorTab('frosting');
                    onSelectFrosting(snapshot.selectedFrosting);
                  }}
                  className={`min-h-[44px] px-2 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer ${
                    activeMobileDecorTab === 'frosting'
                      ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                      : 'text-[#6E5646]'
                  }`}
                >
                  Frost
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDecorTab('toppings');
                    const nextTop =
                      order?.toppings[0]?.id ?? snapshot.selectedTopping ?? TOPPING_ORDER[0];
                    onSelectTopping(nextTop);
                  }}
                  className={`min-h-[44px] px-2 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer ${
                    activeMobileDecorTab === 'toppings'
                      ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                      : 'text-[#6E5646]'
                  }`}
                >
                  Top
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDecorTab('write');
                    onSelectWriteTool();
                  }}
                  className={`min-h-[44px] px-2 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer flex items-center gap-0.5 ${
                    activeMobileDecorTab === 'write'
                      ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                      : order?.requestedInscription && !snapshot.inscription
                      ? 'text-[#D94668]'
                      : 'text-[#6E5646]'
                  }`}
                >
                  <PenLine className="w-3 h-3 shrink-0" />
                  <span>Write</span>
                </button>
              </div>

              <div className="flex items-center gap-1">
                {activeMobileDecorTab === 'frosting' && (save.boosts?.freeFrostingCoats ?? 0) > 0 ? (
                  <button
                    type="button"
                    onClick={onUseFreeFrostingBoost}
                    title="Use Free Frosting Coat Boost"
                    className="min-h-[44px] flex items-center gap-1 px-2 py-1 text-[11px] font-extrabold text-[#5B21B6] bg-[#EDE9FE] border border-[#C4B5FD] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>×{save.boosts.freeFrostingCoats}</span>
                  </button>
                ) : activeMobileDecorTab === 'toppings' && (save.boosts?.freeSprinkles ?? 0) > 0 ? (
                  <button
                    type="button"
                    onClick={onUseFreeSprinklesBoost}
                    title="Use Free Rainbow Sprinkles Boost"
                    className="min-h-[44px] flex items-center gap-1 px-2 py-1 text-[11px] font-extrabold text-[#9A3412] bg-[#FFEDD5] border border-[#FDBA74] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>×{save.boosts.freeSprinkles}</span>
                  </button>
                ) : activeMobileDecorTab === 'frosting' ? (
                  <button
                    type="button"
                    onClick={onApplyBaseFrosting}
                    title="Auto Base Coat"
                    className="min-h-[44px] flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#2B1D16] bg-[#F5E9D8] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D94668]" />
                    <span>Coat</span>
                  </button>
                ) : null}
                {!isTrayItem && activeMobileDecorTab !== 'write' && (
                  <button
                    type="button"
                    onClick={onToggleTurntable}
                    aria-label="Toggle turntable spin"
                    className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border cursor-pointer ${
                      snapshot.turntableSpinning
                        ? 'bg-[#2B1D16] text-white border-[#2B1D16]'
                        : 'bg-[#FAF3E8] text-[#5C4436] border-[#DFCBB0]'
                    }`}
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                )}
                {activeMobileDecorTab !== 'write' && (
                  <button
                    type="button"
                    disabled={activeMobileDecorTab === 'toppings' ? !snapshot.canUndoTopping : !snapshot.canUndoDecor}
                    onClick={activeMobileDecorTab === 'toppings' ? onUndoLastTopping : onUndoDecor}
                    aria-label={activeMobileDecorTab === 'toppings' ? 'Undo last topping' : 'Undo'}
                    title={activeMobileDecorTab === 'toppings' ? 'Undo Last Topping' : 'Undo'}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#624B3D] bg-[#FAF3E8] border border-[#DFCBB0] hover:bg-[#F3E5D3] disabled:opacity-35 cursor-pointer"
                  >
                    {activeMobileDecorTab === 'toppings' ? (
                      <Undo2 className="w-4 h-4" />
                    ) : (
                      <RotateCcw className="w-4 h-4" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onServeCake}
                  className="min-h-[44px] flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white bg-[#D94668] hover:bg-[#C23658] active:scale-[0.97] rounded-lg shadow-xs whitespace-nowrap cursor-pointer"
                >
                  <span>Serve</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* MOBILE SINGLE TRAY (Shows Frosting, Toppings, OR Write Icing Pen) */}
            {activeMobileDecorTab === 'write' ? (
              <div className="sm:hidden space-y-2">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {INSCRIPTION_INK_ORDER.map((inkId) => {
                    const ink = INSCRIPTION_INKS[inkId];
                    const active = snapshot.selectedInkId === inkId;
                    return (
                      <button
                        key={inkId}
                        type="button"
                        onClick={() => onSetInscriptionInk(inkId)}
                        aria-label={ink.name}
                        className={`min-w-[44px] min-h-[44px] px-2 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#2B1D16] border-[#2B1D16]'
                            : 'bg-[#FAF3E8] border-[#DFCBB0]'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-black/20"
                          style={{ backgroundColor: ink.color }}
                        />
                      </button>
                    );
                  })}
                  {writePresets.map((preset) => {
                    const isReq =
                      order?.requestedInscription?.toLowerCase() === preset.toLowerCase();
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setInscriptionInput(preset);
                          onSetCakeInscription(preset);
                        }}
                        className={`min-h-[44px] px-2.5 rounded-lg text-xs font-bold border whitespace-nowrap shrink-0 cursor-pointer ${
                          isReq
                            ? 'bg-[#FFF7DF] text-[#92400E] border-[#E5A024]'
                            : 'bg-[#FAF3E8] text-[#2B1D16] border-[#DFCBB0]'
                        }`}
                      >
                        {isReq ? `★ ${preset}` : preset}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={26}
                    value={inscriptionInput}
                    onChange={(e) => setInscriptionInput(e.target.value)}
                    placeholder={`Write on ${pastryNoun.toLowerCase()}...`}
                    className="flex-1 min-w-0 min-h-[44px] px-3 rounded-lg bg-white border border-[#DFCBB0] text-xs font-semibold text-[#2B1D16] placeholder:text-[#9A8170] focus:outline-none focus:border-[#D94668]"
                  />
                  <button
                    type="button"
                    onClick={() => onSetCakeInscription(inscriptionInput)}
                    className="min-h-[44px] px-3.5 rounded-lg bg-[#2B1D16] text-white text-xs font-bold whitespace-nowrap cursor-pointer active:scale-95"
                  >
                    Pipe
                  </button>
                  {snapshot.inscription && (
                    <button
                      type="button"
                      onClick={() => {
                        setInscriptionInput('');
                        onClearCakeInscription();
                      }}
                      aria-label="Clear writing"
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-[#F3E5D3] text-[#624B3D] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex sm:hidden items-center gap-1.5 overflow-x-auto pb-0.5">
                {activeMobileDecorTab === 'frosting'
                  ? FROSTING_ORDER.map((fid) => {
                      const f = FROSTINGS[fid];
                      const active = snapshot.activeTool === 'pipe' && snapshot.selectedFrosting === fid;
                      const isRequested = order?.frostingId === fid;
                      const dietBadge = getFrostingDietaryBadge(fid, {
                        glutenFree: snapshot.prepGlutenFree,
                        dairyFree: snapshot.prepDairyFree,
                        chocolateOption: snapshot.prepChocolateOption,
                      });
                      return (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => onSelectFrosting(fid)}
                          className={`min-h-[44px] flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#2B1D16] text-white border-[#2B1D16]'
                              : 'bg-[#FAF3E8] text-[#2B1D16] border-[#DFCBB0]'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                            style={{ backgroundColor: f.color }}
                          />
                          <span>{f.name.split(' ')[0]}</span>
                          {dietBadge && (
                            <span
                              className={`text-[9px] font-extrabold px-1 py-0.5 rounded ${
                                active
                                  ? 'bg-white/20 text-white'
                                  : dietBadge.tone === 'risk'
                                  ? 'bg-[#FEE2E2] text-[#991B1B]'
                                  : dietBadge.tone === 'dairy'
                                  ? 'bg-[#FEF3C7] text-[#92400E]'
                                  : 'bg-[#E8F2EC] text-[#1E4738]'
                              }`}
                            >
                              {dietBadge.label}
                            </span>
                          )}
                          {isRequested && !active && <span className="text-[#D94668]">★</span>}
                        </button>
                      );
                    })
                  : TOPPING_ORDER.map((tid) => {
                      const def = TOPPINGS[tid];
                      const req = order?.toppings.find((t) => t.id === tid);
                      const placed = snapshot.placedToppingsCount[tid] ?? 0;
                      const over = Boolean(order?.exactToppings && placed > (req?.count ?? 0));
                      const done = Boolean(
                        req && (order?.exactToppings ? placed === req.count : placed >= req.count)
                      );
                      const active = snapshot.activeTool === 'topping' && snapshot.selectedTopping === tid;
                      const dietBadge = getToppingDietaryBadge(tid, {
                        glutenFree: snapshot.prepGlutenFree,
                        dairyFree: snapshot.prepDairyFree,
                        chocolateOption: snapshot.prepChocolateOption,
                      });
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => onSelectTopping(tid)}
                          className={`min-h-[44px] flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#D94668] text-white border-[#D94668]'
                              : over
                              ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FCA5A5]'
                              : done
                              ? 'bg-[#ECFDF5] text-[#1F8A5B] border-[#9AD5B5]'
                              : req
                              ? 'bg-[#FFF7DF] text-[#2B1D16] border-[#E5A024]'
                              : 'bg-[#FAF3E8] text-[#5C4436] border-[#DFCBB0]'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: active ? '#FFFFFF' : def.color }}
                          />
                          <span>{def.shortName}</span>
                          {dietBadge && (
                            <span
                              className={`text-[9px] font-extrabold px-1 py-0.5 rounded ${
                                active
                                  ? 'bg-white/20 text-white'
                                  : dietBadge.tone === 'risk'
                                  ? 'bg-[#FEE2E2] text-[#991B1B]'
                                  : dietBadge.tone === 'dairy'
                                  ? 'bg-[#FEF3C7] text-[#92400E]'
                                  : 'bg-[#E8F2EC] text-[#1E4738]'
                              }`}
                            >
                              {dietBadge.label}
                            </span>
                          )}
                          {req ? (
                            <span className="font-mono-num opacity-90">
                              {placed}/{req.count}
                            </span>
                          ) : over ? (
                            <span className="font-mono-num opacity-90">×{placed}!</span>
                          ) : null}
                        </button>
                      );
                    })}
              </div>
            )}

            {/* LAPTOP / DESKTOP SLEEK NON-WRAPPING 2-SLIM-ROW WORKBENCH (~104px tall max so cake stays huge!) */}
            <div className="hidden sm:block space-y-1.5">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-1 overflow-x-auto flex-nowrap min-w-0">
                  {FROSTING_ORDER.map((fid) => {
                    const f = FROSTINGS[fid];
                    const active = snapshot.activeTool === 'pipe' && snapshot.selectedFrosting === fid;
                    const isRequested = order?.frostingId === fid;
                    const dietBadge = getFrostingDietaryBadge(fid, {
                      glutenFree: snapshot.prepGlutenFree,
                      dairyFree: snapshot.prepDairyFree,
                      chocolateOption: snapshot.prepChocolateOption,
                    });
                    return (
                      <button
                        key={fid}
                        type="button"
                        onClick={() => {
                          setDesktopWriteOpen(false);
                          onSelectFrosting(fid);
                        }}
                        className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#2B1D16] text-white border-[#2B1D16]'
                            : 'bg-[#FAF3E8] text-[#2B1D16] border-[#DFCBB0] hover:border-[#B59472]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                          style={{ backgroundColor: f.color }}
                        />
                        <span>{f.name.split(' ')[0]}</span>
                        {dietBadge && (
                          <span
                            className={`text-[9px] font-extrabold px-1 py-0.5 rounded ${
                              active
                                ? 'bg-white/20 text-white'
                                : dietBadge.tone === 'risk'
                                ? 'bg-[#FEE2E2] text-[#991B1B]'
                                : dietBadge.tone === 'dairy'
                                ? 'bg-[#FEF3C7] text-[#92400E]'
                                : 'bg-[#E8F2EC] text-[#1E4738]'
                            }`}
                          >
                            {dietBadge.label}
                          </span>
                        )}
                        {isRequested && !active && (
                          <span className="text-[#D94668]" title="Requested by customer">★</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {(save.boosts?.freeFrostingCoats ?? 0) > 0 && (
                    <button
                      type="button"
                      onClick={onUseFreeFrostingBoost}
                      className="flex items-center gap-1 px-2 py-1.5 text-xs font-extrabold text-[#5B21B6] bg-[#EDE9FE] border border-[#C4B5FD] hover:bg-[#DDD6FE] rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Frost×{save.boosts.freeFrostingCoats}</span>
                    </button>
                  )}
                  {(save.boosts?.freeSprinkles ?? 0) > 0 && (
                    <button
                      type="button"
                      onClick={onUseFreeSprinklesBoost}
                      className="flex items-center gap-1 px-2 py-1.5 text-xs font-extrabold text-[#9A3412] bg-[#FFEDD5] border border-[#FDBA74] hover:bg-[#FED7AA] rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Sprink×{save.boosts.freeSprinkles}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const next = !desktopWriteOpen;
                      setDesktopWriteOpen(next);
                      if (next) onSelectWriteTool();
                    }}
                    className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      desktopWriteOpen || snapshot.activeTool === 'write'
                        ? 'bg-[#2B1D16] text-white border-[#2B1D16]'
                        : order?.requestedInscription && !snapshot.inscription
                        ? 'bg-[#FFF7DF] text-[#92400E] border-[#E5A024] animate-pulse'
                        : 'bg-[#FAF3E8] text-[#5C4436] border-[#DFCBB0] hover:bg-[#F3E5D3]'
                    }`}
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    <span>Write</span>
                  </button>
                  <button
                    type="button"
                    onClick={onApplyBaseFrosting}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#2B1D16] bg-[#F5E9D8] hover:bg-[#EAD7BE] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D94668]" />
                    <span>Base Coat</span>
                  </button>

                  <div className="flex items-center bg-[#F3E5D3] p-0.5 rounded-lg">
                    {(['wide', 'fine'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => onSetPipeBrushSize(sz)}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md capitalize cursor-pointer ${
                          snapshot.activeTool === 'pipe' && snapshot.pipeBrushSize === sz
                            ? 'bg-white text-[#2B1D16] shadow-xs'
                            : 'text-[#624B3D]'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>

                  {!isTrayItem && (
                    <button
                      type="button"
                      onClick={onToggleTurntable}
                      className={`flex items-center gap-1 px-2 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                        snapshot.turntableSpinning
                          ? 'bg-[#2B1D16] text-white border-[#2B1D16]'
                          : 'bg-[#FAF3E8] text-[#5C4436] border-[#DFCBB0]'
                      }`}
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>{snapshot.turntableSpinning ? 'Spin On' : 'Spin'}</span>
                    </button>
                  )}

                  {!isTrayItem && save.upgrades.turntableLevel >= 2 && snapshot.turntableSpinning && (
                    <button
                      type="button"
                      onClick={() => onSetTurntableSpeed(snapshot.turntableSpeed > 0.6 ? 0.35 : 0.9)}
                      className="px-2 py-1.5 text-[11px] font-semibold bg-[#F3E5D3] text-[#2B1D16] rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      {snapshot.turntableSpeed > 0.6 ? 'Fast' : 'Slow'}
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={!snapshot.canUndoDecor}
                    onClick={onUndoDecor}
                    aria-label="Undo last decoration"
                    className="p-1.5 rounded-lg text-[#624B3D] hover:bg-[#F3E5D3] disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!snapshot.canUndoDecor}
                    onClick={onClearDecor}
                    aria-label="Clear decorations"
                    className="p-1.5 rounded-lg text-[#624B3D] hover:bg-[#F3E5D3] disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="pt-1.5 border-t border-[#EBDCC8] flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-1 overflow-x-auto flex-nowrap min-w-0">
                  {TOPPING_ORDER.map((tid) => {
                    const def = TOPPINGS[tid];
                    const req = order?.toppings.find((t) => t.id === tid);
                    const placed = snapshot.placedToppingsCount[tid] ?? 0;
                    const over = Boolean(order?.exactToppings && placed > (req?.count ?? 0));
                    const done = Boolean(
                      req && (order?.exactToppings ? placed === req.count : placed >= req.count)
                    );
                    const active = snapshot.activeTool === 'topping' && snapshot.selectedTopping === tid;
                    const dietBadge = getToppingDietaryBadge(tid, {
                      glutenFree: snapshot.prepGlutenFree,
                      dairyFree: snapshot.prepDairyFree,
                      chocolateOption: snapshot.prepChocolateOption,
                    });
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => {
                          setDesktopWriteOpen(false);
                          onSelectTopping(tid);
                        }}
                        className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#D94668] text-white border-[#D94668]'
                            : over
                            ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FCA5A5]'
                            : done
                            ? 'bg-[#ECFDF5] text-[#1F8A5B] border-[#9AD5B5]'
                            : req
                            ? 'bg-[#FFF7DF] text-[#2B1D16] border-[#E5A024]'
                            : 'bg-[#FAF3E8] text-[#5C4436] border-[#DFCBB0]'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: active ? '#FFFFFF' : def.color }}
                        />
                        <span>{def.shortName}</span>
                        {dietBadge && (
                          <span
                            className={`text-[9px] font-extrabold px-1 py-0.5 rounded ${
                              active
                                ? 'bg-white/20 text-white'
                                : dietBadge.tone === 'risk'
                                ? 'bg-[#FEE2E2] text-[#991B1B]'
                                : dietBadge.tone === 'dairy'
                                ? 'bg-[#FEF3C7] text-[#92400E]'
                                : 'bg-[#E8F2EC] text-[#1E4738]'
                            }`}
                          >
                            {dietBadge.label}
                          </span>
                        )}
                        {req ? (
                          <span className="font-mono-num opacity-90">
                            {placed}/{req.count}
                          </span>
                        ) : over ? (
                          <span className="font-mono-num opacity-90">×{placed}!</span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                <div
                  className={`flex items-center gap-1.5 shrink-0 ${
                    isLeftHanded ? 'flex-row-reverse' : ''
                  }`}
                >
                  <button
                    type="button"
                    disabled={!snapshot.canUndoTopping}
                    onClick={onUndoLastTopping}
                    className="flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-[#5C4436] bg-[#FAF3E8] border border-[#DFCBB0] hover:bg-[#F3E5D3] disabled:opacity-35 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">Undo Top</span>
                  </button>
                  <span className="font-mono-num text-xs font-semibold text-[#624B3D] whitespace-nowrap">
                    {snapshot.frostingCoverage}%
                  </span>
                  <button
                    type="button"
                    onClick={onServeCake}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-[#D94668] hover:bg-[#C23658] active:scale-[0.98] rounded-xl transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Serve {pastryNoun}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Desktop/Laptop Floating Icing Calligraphy Popover (never expands bottom dock over the cake!) */}
      {snapshot.phase === 'DECORATE' && (desktopWriteOpen || snapshot.activeTool === 'write') && (
        <div className="pointer-events-auto hidden sm:block fixed bottom-[114px] right-4 z-30 w-80 bg-[#FFFBF5]/98 backdrop-blur-md border border-[#DFCBB0] rounded-2xl p-3 shadow-2xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#2B1D16] flex items-center gap-1.5">
              <PenLine className="w-3.5 h-3.5 text-[#D94668]" />
              Write on {pastryNoun}
            </span>
            <button
              type="button"
              onClick={() => {
                setDesktopWriteOpen(false);
                onSelectFrosting(snapshot.selectedFrosting);
              }}
              aria-label="Close writing panel"
              className="p-1 rounded-lg text-[#624B3D] hover:bg-[#F3E5D3] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            {INSCRIPTION_INK_ORDER.map((inkId) => {
              const ink = INSCRIPTION_INKS[inkId];
              const active = snapshot.selectedInkId === inkId;
              return (
                <button
                  key={inkId}
                  type="button"
                  onClick={() => onSetInscriptionInk(inkId)}
                  title={ink.name}
                  className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                    active ? 'bg-[#2B1D16] border-[#2B1D16]' : 'bg-white border-[#DFCBB0]'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/20"
                    style={{ backgroundColor: ink.color }}
                  />
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-1">
            {writePresets.map((preset) => {
              const isReq =
                order?.requestedInscription?.toLowerCase() === preset.toLowerCase();
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setInscriptionInput(preset);
                    onSetCakeInscription(preset);
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap cursor-pointer ${
                    isReq
                      ? 'bg-[#FFF7DF] text-[#92400E] border-[#E5A024]'
                      : 'bg-white text-[#2B1D16] border-[#DFCBB0] hover:bg-[#F5E9D8]'
                  }`}
                >
                  {isReq ? `★ ${preset}` : preset}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              maxLength={26}
              value={inscriptionInput}
              onChange={(e) => setInscriptionInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSetCakeInscription(inscriptionInput);
              }}
              placeholder={`Write on ${pastryNoun.toLowerCase()}...`}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-[#DFCBB0] text-xs font-semibold text-[#2B1D16] placeholder:text-[#9A8170] focus:outline-none focus:border-[#D94668]"
            />
            <button
              type="button"
              onClick={() => onSetCakeInscription(inscriptionInput)}
              className="px-3 py-1.5 rounded-lg bg-[#2B1D16] hover:bg-[#3F2B21] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              Pipe
            </button>
            {snapshot.inscription && (
              <button
                type="button"
                onClick={() => {
                  setInscriptionInput('');
                  onClearCakeInscription();
                }}
                className="px-2 py-1.5 rounded-lg bg-[#F3E5D3] hover:bg-[#E7D3BA] text-[#5C4436] text-xs font-semibold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      {/* Expanded Customer Reference Photo Zoom Modal — rendered at root tier above HUD & toasts */}
      </div>
      {photoModalOpen && order?.hasReferencePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] p-4 safe-area-pad"
          onClick={() => setPhotoModalOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl p-4 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#2B1D16]">
                Customer Reference Photo
              </h3>
              <button
                type="button"
                onClick={() => setPhotoModalOpen(false)}
                aria-label="Close reference photo"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#624B3D] hover:bg-[#F3E5D3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ReferencePhotoCard
              recipeId={order.recipeId}
              frostingId={order.frostingId}
              toppings={order.toppings}
              inscription={order.requestedInscription}
              source={order.referencePhotoSource ?? 'in_shop'}
            />
            <button
              type="button"
              onClick={() => setPhotoModalOpen(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#2B1D16] hover:bg-[#3F2B21] text-white text-sm font-bold cursor-pointer"
            >
              Back to Decorating
            </button>
          </div>
        </div>
      )}
    </>
  );
}
