import { useRef } from 'react';
import { ArrowRight, Coins, Crown, Flame, PenLine, ShieldCheck, Sparkles, Truck, Zap } from 'lucide-react';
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
  const submittedRef = useRef(false);
  const runOnce = (fn: () => void) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    fn();
  };
  const recipe = RECIPES[order.recipeId];
  const frosting = FROSTINGS[order.frostingId];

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
        className={`ticket-slide-in w-full max-w-md max-h-[min(88dvh,calc(100dvh-1.5rem))] overflow-y-auto bg-[#FFFBF5] rounded-2xl p-4 sm:p-6 shadow-2xl border ${
          order.isMysteryVip
            ? 'border-[#F59E0B] ring-2 ring-[#FCD34D]/60'
            : order.isVip
            ? 'border-[#D99B26] ring-1 ring-[#E5A024]/35'
            : 'border-[#DFCBB0]'
        }`}
      >
        {/* Customer Header */}
        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#EBDCC8]">
          <div>
            <p className="text-xs font-semibold flex flex-wrap items-center gap-1.5">
              {order.isEndless ? (
                <span className="inline-flex items-center gap-1 text-[#C23658] font-extrabold">
                  <Zap className="w-3.5 h-3.5" />
                  Endless Rush #{order.endlessOrderNum ?? 1}
                </span>
              ) : (
                <>
                  <span className="text-[#9A5A3A]">Level {order.stageLevel}</span>
                  <span className="text-[#C8B094]" aria-hidden="true">·</span>
                  <span className={DIFF_COLOR[order.difficulty]}>{order.difficulty}</span>
                </>
              )}
              {order.isVip && (
                <>
                  <span className="text-[#C8B094]" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#B45309] font-extrabold">
                    <Crown className="w-3.5 h-3.5 text-[#D97706]" />
                    {order.isMysteryVip ? 'Mystery VIP' : 'VIP'}
                  </span>
                </>
              )}
            </p>
            <h2 className="font-display text-2xl font-bold text-[#2B1D16] mt-0.5">
              {order.customer.name}
            </h2>
            <p className="text-xs text-[#7D6352]">{order.customer.title}</p>
          </div>
          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#9A6820] font-mono-num shrink-0">
            <Coins className="w-4 h-4 text-[#C98A2E]" />
            <span>{order.isMysteryVip ? `2× (${order.rewardCoins * 2})` : `Up to +${order.rewardCoins}`}</span>
          </div>
        </div>

        {/* Special VIP / Mystery Customer 2x Coins + Bonus Star Banner */}
        {order.isMysteryVip && (
          <div className="mt-3 rounded-xl bg-gradient-to-r from-[#FFF7DB] via-[#FEF3C7] to-[#FCE7F3] border border-[#F59E0B] px-3 py-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 font-extrabold text-[#92400E]">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#D97706] shrink-0" />
                <span>Mystery VIP Custom Order!</span>
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#F59E0B] text-white text-[10px]">
                2× Coins + ★
              </span>
            </div>
            {order.mysteryRequestLabel && (
              <p className="text-[11px] font-semibold text-[#78350F] mt-1">
                Custom Request: {order.mysteryRequestLabel}
              </p>
            )}
            <p className="text-[10px] text-[#92400E]/90 mt-0.5">
              Serve before customer patience runs out to claim double coins &amp; a bonus star!
            </p>
          </div>
        )}

        {/* Urgent Express Phone Delivery Banner */}
        {order.isPhoneDelivery && (
          <div className="mt-3 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Truck className="w-4 h-4 shrink-0 text-[#DC2626]" />
              <span className="truncate">
                Urgent Delivery · {order.deliveryAddress ?? 'Express Courier'}
              </span>
            </span>
            {order.expressBonusCoins && (
              <span className="shrink-0 font-mono-num text-[#15803D]">
                +{order.expressBonusCoins} Bonus
              </span>
            )}
          </div>
        )}

        {/* Shift Event Banner (Rush Hour / Warm Lamp — deduplicated) */}
        {order.shiftEvent && order.shiftEvent !== 'none' && shiftChips.length > 0 && (
          <div
            className={`mt-3 flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold ${
              order.shiftEvent === 'rush_hour'
                ? 'bg-rose-50 border-rose-300 text-rose-900'
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span className="truncate">{shiftChips.join(' · ')}</span>
          </div>
        )}

        {/* Customer Greeting Quote */}
        <p className="mt-3 text-sm italic text-[#5C4436] leading-relaxed">
          “{order.customer.greeting}”
        </p>

        {/* Level Challenge Rules Summary */}
        {uniqueModifiers.length > 0 && (
          <div className="mt-2.5 text-xs font-semibold text-[#8C4D32]">
            Order Rules: {uniqueModifiers.join(' · ')}
          </div>
        )}

        {/* Customer Reference Photo (Sent to number or shown in-shop) */}
        {order.hasReferencePhoto && (
          <div className="mt-3">
            <ReferencePhotoCard
              recipeId={order.recipeId}
              frostingId={order.frostingId}
              toppings={order.toppings}
              inscription={order.requestedInscription}
              source={order.referencePhotoSource ?? (order.isPhoneDelivery ? 'phone_message' : 'in_shop')}
            />
          </div>
        )}

        {/* Exact Order Requirements */}
        <div className="mt-3.5 space-y-3 bg-[#FAF2E6] border border-[#E5D3BC] rounded-xl p-4">
          <div className="flex items-center gap-3">
            <RecipeIcon recipeId={order.recipeId} className="w-12 h-12 shrink-0" />
            <div>
              <div className="text-xs text-[#7D6352]">Requested Bake</div>
              <div className="text-base font-bold text-[#2B1D16]">{recipe.name}</div>
              <div className="text-xs text-[#6E5646] flex items-center gap-1.5 mt-0.5">
                <Flame className="w-3.5 h-3.5 text-[#D96B38]" />
                <span>
                  {order.bakingLabel} · <span className="font-mono-num">{order.targetTemp}°C</span>
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E6D5C0] grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-[#7D6352] mb-1">Frosting Flavor</div>
              <div className="flex items-center gap-2 font-semibold text-[#2B1D16]">
                <span
                  className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: frosting.color }}
                />
                <span>{frosting.name}</span>
              </div>
            </div>

            <div>
              <div className="text-[#7D6352] mb-1">
                Toppings {order.exactToppings ? '(Exact)' : ''}
              </div>
              <div className="space-y-1">
                {order.toppings.map((t) => (
                  <div key={t.id} className="flex items-center justify-between font-semibold text-[#2B1D16]">
                    <span>{TOPPINGS[t.id].shortName}</span>
                    <span className="font-mono-num text-[#9A5A3A]">×{t.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {order.dietaryRequirement && order.dietaryRequirement !== 'standard' && (
            <div className="pt-2.5 border-t border-[#E6D5C0] space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#254B41]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#3B6D5F] shrink-0" />
                  <span>Dietary Request</span>
                </span>
                <div className="flex items-center gap-1 flex-wrap justify-end">
                  <span className="px-1.5 py-0.5 rounded-md bg-[#E8F2EC] border border-[#9FC1B0] text-[10px] font-extrabold text-[#1E4738]">
                    {getDietaryShortCode(order.dietaryRequirement)}
                  </span>
                  {(isSafeCocoaRecipe(recipe) ||
                    orderInvolvesChocolate(recipe, order.frostingId, order.toppings)) && (
                    <span className="px-1.5 py-0.5 rounded-md bg-[#F5E8DA] border border-[#D4B494] text-[10px] font-extrabold text-[#4E2A1A]">
                      Safe-Cocoa
                    </span>
                  )}
                  <span className="font-bold text-[#254B41]">
                    Clean Pan ({order.dietaryRequirement === 'gf_df' ? '+24c' : '+18c'})
                  </span>
                </div>
              </div>
              {(isSafeCocoaRecipe(recipe) ||
                orderInvolvesChocolate(recipe, order.frostingId, order.toppings)) && (
                <div className="text-[11px] text-[#5C4436]">
                  Use <span className="font-semibold text-[#254B41]">Pure Cocoa</span> or{' '}
                  <span className="font-semibold text-[#254B41]">Cert. GF Dark Choc</span> (+6c Safe-Cocoa bonus; avoid milk/white or malt chocolate).
                </div>
              )}
              {!(
                isSafeCocoaRecipe(recipe) ||
                orderInvolvesChocolate(recipe, order.frostingId, order.toppings)
              ) && (
                <div className="text-[11px] text-[#5C4436]">
                  {getDietaryRequirementLabel(order.dietaryRequirement)} · Safe flour &amp; clean pan utensils
                </div>
              )}
            </div>
          )}

          {order.requestedInscription && (
            <div className="pt-2.5 border-t border-[#E6D5C0] flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#7D6352]">
                <PenLine className="w-3.5 h-3.5 text-[#C23658] shrink-0" />
                <span>Cake Writing</span>
              </span>
              <span className="font-bold text-[#C23658] text-right">
                “{order.requestedInscription}” (+15c)
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-5 flex items-center gap-3">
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
            className="flex-1 min-h-[46px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#D94668] hover:bg-[#C23658] active:scale-[0.98] rounded-xl transition-all shadow-sm whitespace-nowrap cursor-pointer"
          >
            <span>Start Prepping</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
