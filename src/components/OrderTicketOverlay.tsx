import { useRef, useState } from 'react';
import {
  ArrowRight,
  Coins,
  Crown,
  Flame,
  Info,
  PenLine,
  ShieldCheck,
  Sparkles,
  Truck,
  Zap,
} from 'lucide-react';
import {
  getDietaryRequirementLabel,
  getDietaryShortCode,
  isSafeCocoaRecipe,
  orderInvolvesChocolate,
} from '../game/dietary';
import { SHIFT_EVENTS } from '../game/extras';
import { dedupeLabels } from '../game/nameManager';
import { FROSTINGS, RECIPES, TOPPINGS } from '../game/recipes';
import { CustomerOrder, DifficultyTier } from '../game/types';
import { RecipeIcon } from './RecipeIcon';
import { ReferencePhotoCard } from './ReferencePhotoCard';

interface OrderTicketOverlayProps {
  order: CustomerOrder;
  onAccept: () => void;
  onBackToHub: () => void;
}

const DIFF_COLOR: Record<DifficultyTier, string> = {
  Easy: 'text-[#1F8A5B]',
  Medium: 'text-[#B45309]',
  Hard: 'text-[#C23658]',
  Expert: 'text-[#881337]',
  Master: 'text-[#9A6820]',
  Grandmaster: 'text-[#6D28D9]',
};

export function OrderTicketOverlay({
  order,
  onAccept,
  onBackToHub,
}: OrderTicketOverlayProps) {
  const [showInfo, setShowInfo] = useState(false);
  const submittedRef = useRef(false);
  const runOnce = (fn: () => void) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    fn();
  };
  const recipe = RECIPES[order.recipeId];
  const frosting = FROSTINGS[order.frostingId];
  const isGfOrder = Boolean(order.dietaryRequirement && order.dietaryRequirement !== 'standard');
  const hasCocoaNeed =
    isGfOrder &&
    (isSafeCocoaRecipe(recipe) ||
      orderInvolvesChocolate(recipe, order.frostingId, order.toppings));

  const shiftChips =
    order.shiftEvent && order.shiftEvent !== 'none'
      ? dedupeLabels([
          ...SHIFT_EVENTS[order.shiftEvent].title.split('·'),
          ...SHIFT_EVENTS[order.shiftEvent].shortLabel.split('·'),
        ])
      : [];

  const uniqueModifiers = dedupeLabels(
    order.modifiers.flatMap((m) => m.split('·'))
  ).filter((m) => !shiftChips.some((sc) => sc.toLowerCase() === m.toLowerCase()));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Order from ${order.customer.name}`}
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] safe-area-pad p-3 sm:p-6"
    >
      <div
        className={`ticket-slide-in w-full max-w-md max-h-[min(88dvh,calc(100dvh-1.5rem))] overflow-y-auto bg-[#FFFBF5] rounded-2xl p-4 sm:p-5 shadow-2xl border ${
          order.isMysteryVip
            ? 'border-[#F59E0B] ring-2 ring-[#FCD34D]/60'
            : order.isVip
            ? 'border-[#D99B26] ring-1 ring-[#E5A024]/35'
            : 'border-[#DFCBB0]'
        }`}
      >
        {/* Customer Header — crisp 1-2 word tags + optional Info popover */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#EBDCC8]">
          <div className="min-w-0">
            <p className="text-xs font-semibold flex flex-wrap items-center gap-1.5">
              {order.isEndless ? (
                <span className="inline-flex items-center gap-1 text-[#C23658] font-extrabold">
                  <Zap className="w-3.5 h-3.5" />
                  Rush #{order.endlessOrderNum ?? 1}
                </span>
              ) : (
                <>
                  <span className="text-[#9A5A3A]">Lv.{order.stageLevel}</span>
                  <span className="text-[#C8B094]" aria-hidden="true">·</span>
                  <span className={DIFF_COLOR[order.difficulty]}>{order.difficulty}</span>
                </>
              )}
              {order.isVip && (
                <>
                  <span className="text-[#C8B094]" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 text-[#B45309] font-extrabold">
                    <Crown className="w-3.5 h-3.5 text-[#D97706]" />
                    {order.isMysteryVip ? 'VIP 2×' : 'VIP'}
                  </span>
                </>
              )}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16] mt-0.5 truncate">
              {order.customer.name}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex items-center gap-1 text-sm font-bold text-[#9A6820] font-mono-num">
              <Coins className="w-4 h-4 text-[#C98A2E]" />
              <span>+{order.isMysteryVip ? order.rewardCoins * 2 : order.rewardCoins}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowInfo((v) => !v)}
              aria-expanded={showInfo}
              aria-label="Order details and dietary notes"
              title="Notes & Rules"
              className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                showInfo
                  ? 'bg-[#2B1D16] text-[#FFFBF5] border-[#2B1D16]'
                  : 'bg-[#FAF2E6] text-[#6E5646] border-[#E5D3BC] hover:bg-[#F3E5D3]'
              }`}
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Compact Status Tags Row (VIP, Express, Shift Event, Rules — 1-3 words each) */}
        {(order.isMysteryVip || order.isPhoneDelivery || shiftChips.length > 0 || uniqueModifiers.length > 0) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {order.isMysteryVip && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FEF3C7] border border-[#F59E0B] text-[11px] font-extrabold text-[#92400E]">
                <Sparkles className="w-3 h-3 text-[#D97706] shrink-0" />
                <span>2× Coins + ★</span>
              </span>
            )}
            {order.isPhoneDelivery && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[11px] font-extrabold text-[#991B1B]">
                <Truck className="w-3 h-3 text-[#DC2626] shrink-0" />
                <span>Express{order.expressBonusCoins ? ` +${order.expressBonusCoins}c` : ''}</span>
              </span>
            )}
            {shiftChips.slice(0, 2).map((chip) => (
              <span
                key={chip}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold ${
                  order.shiftEvent === 'rush_hour'
                    ? 'bg-rose-50 border-rose-300 text-rose-900'
                    : 'bg-amber-50 border-amber-300 text-amber-900'
                }`}
              >
                <Zap className="w-3 h-3 shrink-0" />
                <span>{chip}</span>
              </span>
            ))}
            {uniqueModifiers.slice(0, 2).map((mod) => (
              <span
                key={mod}
                className="px-2 py-1 rounded-lg bg-[#FAF2E6] border border-[#E2CEB4] text-[11px] font-bold text-[#6E472B]"
              >
                {mod}
              </span>
            ))}
          </div>
        )}

        {/* Optional 1-Tap Info Popover (Greeting Quote, VIP Rule, Celiac/Cocoa Guide) */}
        {showInfo && (
          <div className="mt-2.5 rounded-xl bg-[#FAF2E6] border border-[#DFCBB0] p-3 space-y-2 text-xs text-[#4A3529]">
            <p className="italic leading-snug">
              “{order.customer.greeting}” — <span className="font-semibold not-italic">{order.customer.title}</span>
            </p>
            {order.isMysteryVip && (
              <p className="text-[11px] font-semibold text-[#92400E]">
                {order.mysteryRequestLabel ? `${order.mysteryRequestLabel} · ` : ''}
                Beat the patience bar for 2× coins + bonus star.
              </p>
            )}
            {isGfOrder && (
              <p className="text-[11px] text-[#1E4738] font-medium">
                {getDietaryRequirementLabel(order.dietaryRequirement!)}: use safe GF flour, clean pan
                {hasCocoaNeed ? ', and Pure Cocoa or Cert. GF Dark Chocolate (avoid milk/white or malt chocolate).' : '.'}
              </p>
            )}
          </div>
        )}

        {/* Customer Reference Photo */}
        {order.hasReferencePhoto && (
          <div className="mt-2.5">
            <ReferencePhotoCard
              recipeId={order.recipeId}
              frostingId={order.frostingId}
              toppings={order.toppings}
              inscription={order.requestedInscription}
              source={order.referencePhotoSource ?? (order.isPhoneDelivery ? 'phone_message' : 'in_shop')}
            />
          </div>
        )}

        {/* Visual Order Requirements Card */}
        <div className="mt-3 space-y-2.5 bg-[#FAF2E6] border border-[#E5D3BC] rounded-xl p-3.5">
          <div className="flex items-center gap-3">
            <RecipeIcon recipeId={order.recipeId} className="w-12 h-12 shrink-0" />
            <div className="min-w-0">
              <div className="text-base font-bold text-[#2B1D16] leading-snug break-words">
                {recipe.name}
              </div>
              <div className="text-xs text-[#6E5646] flex items-center gap-1.5 mt-0.5 font-semibold">
                <Flame className="w-3.5 h-3.5 text-[#D96B38] shrink-0" />
                <span className="font-mono-num">{order.targetTemp}°C</span>
                <span aria-hidden="true">·</span>
                <span>{order.bakingLabel.replace(' Baked', '')}</span>
              </div>
            </div>
          </div>

          <div className="pt-2.5 border-t border-[#E6D5C0] grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-[11px] text-[#7D6352] mb-1">Frosting</div>
              <div className="flex items-center gap-2 font-bold text-[#2B1D16]">
                <span
                  className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: frosting.color }}
                />
                <span className="truncate">{frosting.name.split(' ')[0]}</span>
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#7D6352] mb-1">
                Toppings{order.exactToppings ? ' · Exact' : ''}
              </div>
              <div className="space-y-0.5">
                {order.toppings.map((t) => (
                  <div key={t.id} className="flex items-center justify-between font-bold text-[#2B1D16]">
                    <span className="truncate">{TOPPINGS[t.id].shortName}</span>
                    <span className="font-mono-num text-[#9A5A3A] shrink-0">×{t.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {isGfOrder && (
            <div className="pt-2.5 border-t border-[#E6D5C0] flex items-center justify-between gap-2 flex-wrap text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#254B41] text-[#FFFBF5] text-[11px] font-extrabold">
                  <ShieldCheck className="w-3 h-3 text-[#A7F3D0] shrink-0" />
                  {getDietaryShortCode(order.dietaryRequirement!)}
                </span>
                {hasCocoaNeed && (
                  <span className="px-2 py-0.5 rounded-md bg-[#F5E8DA] border border-[#D4B494] text-[11px] font-extrabold text-[#4E2A1A]">
                    Safe-Cocoa
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md bg-[#E8F2EC] border border-[#9FC1B0] text-[11px] font-extrabold text-[#1E4738]">
                  Clean Pan
                </span>
              </div>
              <span className="font-mono-num font-extrabold text-[#1F7A54]">
                +{order.dietaryRequirement === 'gf_df' ? 24 : 18}c
              </span>
            </div>
          )}

          {order.requestedInscription && (
            <div className="pt-2.5 border-t border-[#E6D5C0] flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-[#7D6352] shrink-0">
                <PenLine className="w-3.5 h-3.5 text-[#C23658]" />
                <span>Write</span>
              </span>
              <span className="font-bold text-[#C23658] truncate">
                “{order.requestedInscription}” (+15c)
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => runOnce(onBackToHub)}
            className="min-h-[46px] px-4 py-3 text-sm font-semibold text-[#624B3D] bg-[#F3E5D3] hover:bg-[#E8D5BC] active:scale-[0.97] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => runOnce(onAccept)}
            className="flex-1 min-h-[46px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#D94668] hover:bg-[#C23658] active:scale-[0.98] rounded-xl transition-all shadow-sm whitespace-nowrap cursor-pointer"
          >
            <span>Bake</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
