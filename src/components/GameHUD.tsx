import { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Crown,
  Flame,
  Heart,
  Mic,
  MicOff,
  Music,
  Palette,
  Pause,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  Truck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FROSTINGS,
  FROSTING_ORDER,
  INGREDIENTS,
  RECIPES,
  TOPPINGS,
  TOPPING_ORDER,
} from '../game/recipes';
import { FrostingId, SaveData, ToppingId, UISnapshot } from '../game/types';

interface GameHUDProps {
  snapshot: UISnapshot;
  save: SaveData;
  onOpenPause: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleVoice: () => void;
  onOpenJukebox: (tab: 'songs' | 'festivals' | 'themes') => void;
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
  onSetPipeBrushSize: (size: 'wide' | 'fine') => void;
  onApplyBaseFrosting: () => void;
  onToggleTurntable: () => void;
  onSetTurntableSpeed: (speed: number) => void;
  onUndoDecor: () => void;
  onClearDecor: () => void;
  onServeCake: () => void;
  onUsePatienceBoost: () => void;
  onUseFreeFrostingBoost: () => void;
  onUseFreeSprinklesBoost: () => void;
}

const PHASE_LABELS: Record<UISnapshot['phase'], { short: string; full: string }> = {
  HUB: { short: 'Hub', full: 'Kitchen Hub' },
  ORDER: { short: 'Order', full: 'Step 1 · Order Ticket' },
  PREP_MIX: { short: 'Prep & Mix', full: 'Step 2 · Prep & Whisk' },
  POUR: { short: 'Pour', full: 'Step 3 · Pour & Mold' },
  BAKE: { short: 'Oven', full: 'Step 4 · Convection Oven' },
  DECORATE: { short: 'Decorate', full: 'Step 5 · Decorate Cake' },
  SERVE: { short: 'Serve', full: 'Step 6 · Serving Counter' },
};

export function GameHUD({
  snapshot,
  save,
  onOpenPause,
  onToggleMute,
  onToggleVoice,
  onOpenJukebox,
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
  onSetPipeBrushSize,
  onApplyBaseFrosting,
  onToggleTurntable,
  onSetTurntableSpeed,
  onUndoDecor,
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
  // Clean 2-tab mobile decorate switcher so frosting + toppings never stack on phones
  const [mobileDecorTab, setMobileDecorTab] = useState<'frosting' | 'toppings'>('frosting');

  const order = snapshot.order;
  const recipe = RECIPES[order?.recipeId ?? snapshot.selectedRecipeId];
  const activeMobileDecorTab =
    snapshot.activeTool === 'topping' ? 'toppings' : mobileDecorTab;
  const patiencePct =
    snapshot.rushTimeLeftSec !== null && snapshot.rushTimerTotalSec
      ? Math.max(0, Math.min(100, Math.round((snapshot.rushTimeLeftSec / snapshot.rushTimerTotalSec) * 100)))
      : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between safe-area-hud sm:p-4">
      {/* SLIM UNCROWDED TOP BAR — overflow-proof at 360px with prominent Pause & Audio Mute */}
      <div className="pointer-events-auto flex items-center justify-between gap-1 sm:gap-2 min-w-0">
        <div className="flex items-center gap-1 sm:gap-2 bg-[#FFFBF5]/94 backdrop-blur-sm border border-[#DFCBB0] rounded-xl px-1.5 sm:px-3 py-1 sm:py-1.5 shadow-sm min-w-0 shrink">
          <button
            type="button"
            onClick={onOpenPause}
            aria-label="Pause Game"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center gap-1.5 px-1.5 sm:px-2 text-xs font-semibold text-[#2B1D16] hover:bg-[#F3E5D3] active:scale-[0.96] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Pause className="w-4 h-4 text-[#9A5A3A]" />
            <span className="hidden sm:inline">Pause</span>
          </button>
          <span className="text-[#D4BEA2]" aria-hidden="true">|</span>
          <span className="text-xs sm:text-sm font-semibold text-[#2B1D16] whitespace-nowrap truncate pr-1">
            <span className="sm:hidden">{PHASE_LABELS[snapshot.phase].short}</span>
            <span className="hidden sm:inline">{PHASE_LABELS[snapshot.phase].full}</span>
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
        <div className="flex items-center gap-1 sm:gap-2 bg-[#FFFBF5]/94 backdrop-blur-sm border border-[#DFCBB0] rounded-xl px-1.5 sm:px-3.5 py-1 sm:py-1.5 shadow-sm shrink-0">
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
                    className="px-1.5 py-0.5 rounded-md bg-[#ECFDF5] border border-[#6EE7B7] text-[#047857] text-[10px] font-extrabold hover:bg-[#D1FAE5] cursor-pointer"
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
          <div className="flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#2B1D16] font-mono-num">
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
            onClick={() => onOpenJukebox('songs')}
            aria-label="Open Song List and Themes"
            className="hidden min-[400px]:flex min-w-[38px] min-h-[38px] items-center justify-center rounded-md text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
          >
            <Music className={`w-4 h-4 ${save.musicMuted ? 'opacity-45' : 'text-[#D94668]'}`} />
          </button>
          <button
            type="button"
            onClick={() => onOpenJukebox('themes')}
            aria-label="Change Café Theme"
            className="hidden sm:inline-flex min-w-[38px] min-h-[38px] items-center justify-center rounded-md text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
          >
            <Palette className="w-4 h-4 text-[#C97B4B]" />
          </button>
          <button
            type="button"
            onClick={onToggleVoice}
            aria-label={save.voiceMuted ? 'Enable spoken voices' : 'Mute spoken voices'}
            title={save.voiceMuted ? 'Voices Off' : 'Voices On'}
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-md text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
          >
            {save.voiceMuted ? (
              <MicOff className="w-4 h-4 opacity-50" />
            ) : (
              <Mic className="w-4 h-4 text-[#1F8A5B]" />
            )}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={save.muted ? 'Unmute audio' : 'Mute audio'}
            title={save.muted ? 'Audio Muted' : 'Audio On'}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-md text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
          >
            {save.muted ? (
              <VolumeX className="w-4 h-4 opacity-55" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#D94668]" />
            )}
          </button>
        </div>
      </div>

      {/* COMPACT COLLAPSIBLE ORDER SLIP (top-left) */}
      {order &&
        (snapshot.phase === 'PREP_MIX' ||
          snapshot.phase === 'POUR' ||
          snapshot.phase === 'BAKE' ||
          snapshot.phase === 'DECORATE') && (
          <div className="pointer-events-auto self-start mt-1.5 w-44 sm:w-56 bg-[#FFFBF5]/94 backdrop-blur-sm border border-[#DFCBB0] rounded-xl shadow-md overflow-hidden">
            <button
              type="button"
              onClick={() => setTicketExpanded((v) => !v)}
              className="w-full flex items-center justify-between px-2.5 sm:px-3 py-1.5 sm:py-2 bg-[#F5E9D8] text-xs font-semibold text-[#2B1D16] cursor-pointer"
            >
              <span className="truncate flex items-center gap-1">
                {order.isPhoneDelivery && <Truck className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />}
                <span className="truncate">Order · {recipe.name}</span>
              </span>
              {ticketExpanded ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>
            {ticketExpanded && (
              <div className="p-2.5 sm:p-3 space-y-1.5 text-xs text-[#5C4436]">
                {order.isMysteryVip && (
                  <div className="flex items-center gap-1 text-[10px] font-extrabold text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B] rounded px-1.5 py-0.5">
                    <Crown className="w-3 h-3 text-[#D97706] shrink-0" />
                    <span>VIP Mystery · 2× Coins + ★</span>
                  </div>
                )}
                {order.isPhoneDelivery && (
                  <div className="text-[10px] font-bold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded px-1.5 py-0.5">
                    Urgent Express Phone Delivery
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#7D6352]">Oven</span>
                  <span className="font-mono-num font-semibold text-[#2B1D16] truncate">
                    {order.targetTemp}°C · {order.bakingLabel.replace(' Baked', '')}
                  </span>
                </div>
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

      {/* BOTTOM TACTILE WORKBENCH BAR — SPARSE & AIRY ON PHONES */}
      <div className="pointer-events-auto mt-auto flex justify-center">
        {/* STEP 2: PREP & WHISK */}
        {snapshot.phase === 'PREP_MIX' && (
          <div className="w-full max-w-3xl bg-[#FFFBF5]/95 backdrop-blur-md border border-[#DFCBB0] rounded-2xl px-3 sm:px-4 py-2 sm:py-3 shadow-lg flex items-center justify-between gap-2.5 sm:gap-4">
            {/* Full recipe checklist on desktop; concise count badge on phone so bottom stays 1 sleek row */}
            <div className="hidden sm:flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className="font-semibold text-[#7D6352]">Recipe:</span>
              {recipe.ingredients.map((ingId) => {
                const added = snapshot.ingredientsAdded.includes(ingId);
                return (
                  <span
                    key={ingId}
                    className={`font-medium ${added ? 'text-[#1F8A5B] line-through' : 'text-[#2B1D16]'}`}
                  >
                    {INGREDIENTS[ingId].shortLabel}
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
          <div className="w-full max-w-xl bg-[#FFFBF5]/95 backdrop-blur-md border border-[#DFCBB0] rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 shadow-lg flex items-center justify-between gap-2.5 sm:gap-3">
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

        {/* STEP 4: INTERACTIVE OVEN CONTROLS */}
        {snapshot.phase === 'BAKE' && (
          <div className="w-full max-w-3xl bg-[#FFFBF5]/95 backdrop-blur-md border border-[#DFCBB0] rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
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
                    <span>Toss &amp; Bake Fresh</span>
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
                      className={`min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap ${
                        snapshot.panInOven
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
        )}

        {/* STEP 5: CLEAN 2-TAB MOBILE DECORATE DOCK + FULL DESKTOP WORKBENCH */}
        {snapshot.phase === 'DECORATE' && (
          <div className="w-full max-w-4xl bg-[#FFFBF5]/96 backdrop-blur-md border border-[#DFCBB0] rounded-2xl px-2.5 sm:px-4 py-2 sm:py-3 shadow-lg space-y-2">
            {/* MOBILE COMPACT HEADER: Mode Tabs (Frosting | Toppings) + Quick Tools + Serve */}
            <div className="flex sm:hidden items-center justify-between gap-1.5">
              <div className="flex items-center bg-[#F3E5D3] p-0.5 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMobileDecorTab('frosting');
                    onSelectFrosting(snapshot.selectedFrosting);
                  }}
                  className={`min-h-[40px] px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    activeMobileDecorTab === 'frosting'
                      ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                      : 'text-[#6E5646]'
                  }`}
                >
                  Frosting
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDecorTab('toppings');
                    const nextTop =
                      order?.toppings[0]?.id ?? snapshot.selectedTopping ?? TOPPING_ORDER[0];
                    onSelectTopping(nextTop);
                  }}
                  className={`min-h-[40px] px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    activeMobileDecorTab === 'toppings'
                      ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                      : 'text-[#6E5646]'
                  }`}
                >
                  Toppings
                </button>
              </div>

              <div className="flex items-center gap-1">
                {activeMobileDecorTab === 'frosting' && (save.boosts?.freeFrostingCoats ?? 0) > 0 ? (
                  <button
                    type="button"
                    onClick={onUseFreeFrostingBoost}
                    title="Use Free Frosting Coat Boost"
                    className="min-h-[40px] flex items-center gap-1 px-2 py-1.5 text-[11px] font-extrabold text-[#5B21B6] bg-[#EDE9FE] border border-[#C4B5FD] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Free×{save.boosts.freeFrostingCoats}</span>
                  </button>
                ) : activeMobileDecorTab === 'toppings' && (save.boosts?.freeSprinkles ?? 0) > 0 ? (
                  <button
                    type="button"
                    onClick={onUseFreeSprinklesBoost}
                    title="Use Free Rainbow Sprinkles Boost"
                    className="min-h-[40px] flex items-center gap-1 px-2 py-1.5 text-[11px] font-extrabold text-[#9A3412] bg-[#FFEDD5] border border-[#FDBA74] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Sprink×{save.boosts.freeSprinkles}</span>
                  </button>
                ) : activeMobileDecorTab === 'frosting' ? (
                  <button
                    type="button"
                    onClick={onApplyBaseFrosting}
                    title="Auto Base Coat"
                    className="min-h-[40px] flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#2B1D16] bg-[#F5E9D8] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D94668]" />
                    <span>Coat</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onToggleTurntable}
                  aria-label="Toggle turntable spin"
                  className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border cursor-pointer ${
                    snapshot.turntableSpinning
                      ? 'bg-[#2B1D16] text-white border-[#2B1D16]'
                      : 'bg-[#FAF3E8] text-[#5C4436] border-[#DFCBB0]'
                  }`}
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={!snapshot.canUndoDecor}
                  onClick={onUndoDecor}
                  aria-label="Undo"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#624B3D] hover:bg-[#F3E5D3] disabled:opacity-35 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onServeCake}
                  className="min-h-[40px] flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#D94668] hover:bg-[#C23658] active:scale-[0.97] rounded-lg shadow-xs whitespace-nowrap cursor-pointer"
                >
                  <span>Serve</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* MOBILE SINGLE SWIPEABLE TRAY (Shows ONLY Frosting OR Toppings so cake stays huge!) */}
            <div className="flex sm:hidden items-center gap-1.5 overflow-x-auto pb-0.5">
              {activeMobileDecorTab === 'frosting'
                ? FROSTING_ORDER.map((fid) => {
                    const f = FROSTINGS[fid];
                    const active = snapshot.activeTool === 'pipe' && snapshot.selectedFrosting === fid;
                    const isRequested = order?.frostingId === fid;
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

            {/* DESKTOP FULL 2-ROW WORKBENCH */}
            <div className="hidden sm:block space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {FROSTING_ORDER.map((fid) => {
                    const f = FROSTINGS[fid];
                    const active = snapshot.activeTool === 'pipe' && snapshot.selectedFrosting === fid;
                    const isRequested = order?.frostingId === fid;
                    return (
                      <button
                        key={fid}
                        type="button"
                        onClick={() => onSelectFrosting(fid)}
                        className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#2B1D16] text-white border-[#2B1D16]'
                            : 'bg-[#FAF3E8] text-[#2B1D16] border-[#DFCBB0] hover:border-[#B59472]'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                          style={{ backgroundColor: f.color }}
                        />
                        <span>{f.name.split(' ')[0]}</span>
                        {isRequested && !active && (
                          <span className="text-[#D94668]" title="Requested by customer">★</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {(save.boosts?.freeFrostingCoats ?? 0) > 0 && (
                    <button
                      type="button"
                      onClick={onUseFreeFrostingBoost}
                      className="flex items-center gap-1 px-2.5 py-2 text-xs font-extrabold text-[#5B21B6] bg-[#EDE9FE] border border-[#C4B5FD] hover:bg-[#DDD6FE] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Free Frost ({save.boosts.freeFrostingCoats})</span>
                    </button>
                  )}
                  {(save.boosts?.freeSprinkles ?? 0) > 0 && (
                    <button
                      type="button"
                      onClick={onUseFreeSprinklesBoost}
                      className="flex items-center gap-1 px-2.5 py-2 text-xs font-extrabold text-[#9A3412] bg-[#FFEDD5] border border-[#FDBA74] hover:bg-[#FED7AA] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Free Sprinkles ({save.boosts.freeSprinkles})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onApplyBaseFrosting}
                    className="flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-[#2B1D16] bg-[#F5E9D8] hover:bg-[#EAD7BE] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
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
                        className={`px-2 py-1.5 text-[11px] font-semibold rounded-md capitalize cursor-pointer ${
                          snapshot.activeTool === 'pipe' && snapshot.pipeBrushSize === sz
                            ? 'bg-white text-[#2B1D16] shadow-xs'
                            : 'text-[#624B3D]'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={onToggleTurntable}
                    className={`flex items-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      snapshot.turntableSpinning
                        ? 'bg-[#2B1D16] text-white border-[#2B1D16]'
                        : 'bg-[#FAF3E8] text-[#5C4436] border-[#DFCBB0]'
                    }`}
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>{snapshot.turntableSpinning ? 'Spin On' : 'Spin'}</span>
                  </button>

                  {save.upgrades.turntableLevel >= 2 && snapshot.turntableSpinning && (
                    <button
                      type="button"
                      onClick={() => onSetTurntableSpeed(snapshot.turntableSpeed > 0.6 ? 0.35 : 0.9)}
                      className="px-2 py-2 text-[11px] font-semibold bg-[#F3E5D3] text-[#2B1D16] rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      {snapshot.turntableSpeed > 0.6 ? 'Fast' : 'Slow'}
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={!snapshot.canUndoDecor}
                    onClick={onUndoDecor}
                    aria-label="Undo last decoration"
                    className="p-2 rounded-lg text-[#624B3D] hover:bg-[#F3E5D3] disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!snapshot.canUndoDecor}
                    onClick={onClearDecor}
                    aria-label="Clear decorations"
                    className="p-2 rounded-lg text-[#624B3D] hover:bg-[#F3E5D3] disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-[#EBDCC8] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {TOPPING_ORDER.map((tid) => {
                    const def = TOPPINGS[tid];
                    const req = order?.toppings.find((t) => t.id === tid);
                    const placed = snapshot.placedToppingsCount[tid] ?? 0;
                    const over = Boolean(order?.exactToppings && placed > (req?.count ?? 0));
                    const done = Boolean(
                      req && (order?.exactToppings ? placed === req.count : placed >= req.count)
                    );
                    const active = snapshot.activeTool === 'topping' && snapshot.selectedTopping === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => onSelectTopping(tid)}
                        className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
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

                <div className="flex items-center gap-3 ml-auto">
                  <span className="font-mono-num text-xs font-semibold text-[#624B3D] whitespace-nowrap">
                    Frost {snapshot.frostingCoverage}%
                  </span>
                  <button
                    type="button"
                    onClick={onServeCake}
                    className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-[#D94668] hover:bg-[#C23658] active:scale-[0.98] rounded-xl transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Serve Cake</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
