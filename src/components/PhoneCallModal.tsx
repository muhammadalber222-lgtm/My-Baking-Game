import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  MessageSquareText,
  PenLine,
  PhoneCall,
  PhoneOff,
  ShieldCheck,
  Timer,
  Truck,
  X,
} from 'lucide-react';
import { FROSTINGS, RECIPES } from '../game/recipes';
import {
  getDietaryShortCode,
  isSafeCocoaRecipe,
  orderInvolvesChocolate,
} from '../game/dietary';
import { IncomingPhoneOrder, SnoozedPhoneOrderSummary } from '../game/types';
import { RecipeIcon } from './RecipeIcon';
import { ReferencePhotoCard } from './ReferencePhotoCard';

interface Props {
  call: IncomingPhoneOrder | null;
  snoozedCall: SnoozedPhoneOrderSummary | null;
  callGraceBufferSec: number;
  onAnswer: () => void;
  onSnooze: () => void;
  onResumeSnoozed: () => void;
  onCancelSnoozed: () => void;
  onReplyBusy: (preset: 'call_back_soon' | 'please_call_later') => void;
  onDecline: () => void;
}

export const PhoneCallModal: React.FC<Props> = ({
  call,
  snoozedCall,
  callGraceBufferSec,
  onAnswer,
  onSnooze,
  onResumeSnoozed,
  onCancelSnoozed,
  onReplyBusy,
  onDecline,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [showBusyMessages, setShowBusyMessages] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    submittedRef.current = false;
    setExpanded(false);
    setShowBusyMessages(false);
  }, [call?.id]);

  // 1) Compact Held / Snoozed Call Pill (non-blocking, z-30)
  if (!call && snoozedCall) {
    const heldRecipe = RECIPES[snoozedCall.recipeId];
    return (
      <div
        role="region"
        aria-label="Express Call on Hold"
        className="pointer-events-none fixed top-[max(4.1rem,calc(var(--safe-top)+3.6rem))] left-2.5 right-2.5 sm:left-auto sm:right-4 sm:w-[356px] z-30 flex justify-center sm:justify-end"
      >
        <div className="pointer-events-auto w-full rounded-2xl bg-[#FFFBF4]/96 border-2 border-[#E5B869] shadow-lg px-2.5 py-2 flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/50 flex items-center justify-center text-[#B45309] shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#78350F] truncate">
              <span className="truncate">{snoozedCall.customerName} on Hold</span>
              <span className="font-mono-num px-1.5 py-0.5 rounded-full bg-[#FDE68A] text-[#92400E] shrink-0">
                {snoozedCall.secondsLeft}s
              </span>
            </div>
            <div className="text-[11px] font-semibold text-[#6E472B] truncate">
              {heldRecipe.name} · +{snoozedCall.rewardCoins + snoozedCall.bonusCoins}c
            </div>
          </div>
          <button
            type="button"
            onClick={onResumeSnoozed}
            className="min-h-[40px] px-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold shadow-xs active:scale-95 transition shrink-0 cursor-pointer"
          >
            Pick Up
          </button>
          <button
            type="button"
            onClick={onCancelSnoozed}
            aria-label="Cancel held call"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#F4E6D6] hover:bg-[#EAD4BE] text-[#6B442C] flex items-center justify-center active:scale-95 transition shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // 2) Subtle Post-Call Lounge & Pets Grace Buffer Notice (non-blocking, pointer-events-none)
  if (!call) {
    if (callGraceBufferSec <= 0) return null;
    return (
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-[max(4.1rem,calc(var(--safe-top)+3.6rem))] left-1/2 -translate-x-1/2 z-30"
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFBF5]/95 border border-[#C9B08A] text-[#254B41] text-[11px] font-extrabold shadow-md whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 text-[#3B6D5F] shrink-0" />
          <span>Lounge &amp; Pets paused · {callGraceBufferSec}s</span>
        </div>
      </div>
    );
  }

  const runOnce = (fn: () => void) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    fn();
  };

  const recipe = RECIPES[call.recipeId];
  const frosting = FROSTINGS[call.frostingId];
  const ringLeft = Math.max(0, Math.ceil(call.ringTimeLeftSec));
  const ringPct = Math.max(
    0,
    Math.min(100, (call.ringTimeLeftSec / Math.max(1, call.ringMaxSec)) * 100)
  );
  const attemptNum = call.attemptNumber ?? 1;
  const snoozeUsed = call.snoozeCount ?? 0;
  const isRingUrgent = ringLeft <= 4;

  // 3) Compact, Non-Blocking, Dismissible Incoming Call Dock (z-30, bakery floor stays visible & playable)
  return (
    <div
      role="region"
      aria-label={`Incoming Express Call from ${call.customer.name}`}
      className="pointer-events-none fixed top-[max(4.1rem,calc(var(--safe-top)+3.6rem))] left-2.5 right-2.5 sm:left-auto sm:right-4 sm:w-[368px] z-30 flex justify-center sm:justify-end"
    >
      <div
        className={`pointer-events-auto ticket-slide-in w-full rounded-2xl bg-[#FFFDF9]/98 border-2 shadow-xl overflow-hidden flex flex-col transition-colors ${
          isRingUrgent
            ? 'border-[#DC2626] ring-2 ring-[#EF4444]/35'
            : 'border-[#E6A948]'
        }`}
      >
        {/* Compact Animated Call Strip */}
        <div
          className={`px-3 py-2 text-white shrink-0 transition-colors ${
            isRingUrgent
              ? 'bg-gradient-to-r from-[#B91C1C] via-[#DC2626] to-[#EA580C]'
              : 'bg-gradient-to-r from-[#C81E3A] via-[#D94668] to-[#EA580C]'
          }`}
        >
          <div className="flex items-center gap-2">
            <div className="relative w-9 h-9 shrink-0 flex items-center justify-center">
              <span
                className="call-ring-ripple absolute inset-0 rounded-xl border-2 border-white/60 pointer-events-none"
                aria-hidden="true"
              />
              <div className="call-ring-wiggle relative w-9 h-9 rounded-xl bg-white/20 border border-white/35 flex items-center justify-center">
                <PhoneCall className="w-4 h-4 text-white" />
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider bg-black/20 px-1.5 py-0.5 rounded-full truncate">
                  <Truck className="w-2.5 h-2.5 shrink-0" />
                  {attemptNum > 1 ? 'Hold Callback' : 'Express Call'}
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 text-[11px] font-mono-num font-extrabold px-1.5 py-0.5 rounded-full shrink-0 ${
                    isRingUrgent ? 'bg-red-950/60 text-amber-200 animate-pulse' : 'bg-black/25'
                  }`}
                >
                  <Timer className="w-3 h-3" />
                  {ringLeft}s
                </span>
              </div>
              <div className="text-sm font-extrabold leading-tight truncate mt-0.5">
                {call.customer.name} is calling!
              </div>
            </div>

            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? 'Hide call details' : 'Show call details'}
              title={expanded ? 'Compact view' : 'View call details & photo'}
              className="min-w-[36px] min-h-[36px] rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center text-white shrink-0 cursor-pointer"
            >
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => runOnce(onDecline)}
              aria-label="Dismiss incoming call"
              title="Dismiss call"
              className="min-w-[36px] min-h-[36px] rounded-xl bg-black/20 hover:bg-black/35 border border-white/20 flex items-center justify-center text-white shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Slim Ring Timeout Bar */}
          <div className="mt-1.5 h-1 w-full rounded-full bg-black/25 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isRingUrgent ? 'bg-[#FCA5A5] animate-pulse' : 'bg-amber-200'
              }`}
              style={{ width: `${ringPct}%` }}
            />
          </div>
        </div>

        {/* Compact Summary + Fairness Badge + Primary Actions */}
        <div className="px-3 py-2.5 space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#FAF2E8] border border-[#EAD4BA] flex items-center justify-center shrink-0">
              <RecipeIcon recipeId={call.recipeId} className="w-8 h-8" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs sm:text-sm font-extrabold text-[#3B2317] truncate">
                  {recipe.name}
                </span>
                <span className="inline-flex items-center gap-0.5 text-xs font-mono-num font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-lg shrink-0">
                  <Coins className="w-3 h-3 text-amber-500" />+
                  {call.rewardCoins + call.bonusCoins}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1.5 mt-0.5 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A5038] truncate">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                    style={{ backgroundColor: frosting.color }}
                  />
                  <span className="truncate">{frosting.name}</span>
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {call.dietaryRequirement && call.dietaryRequirement !== 'standard' && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#1E4738] bg-[#E8F2EC] border border-[#9FC1B0] px-1.5 py-0.5 rounded-full">
                      {getDietaryShortCode(call.dietaryRequirement)}
                    </span>
                  )}
                  {(isSafeCocoaRecipe(recipe) ||
                    (call.dietaryRequirement &&
                      call.dietaryRequirement !== 'standard' &&
                      orderInvolvesChocolate(recipe, call.frostingId, call.toppings))) && (
                    <span className="inline-flex items-center text-[10px] font-extrabold text-[#4E2A1A] bg-[#F5E8DA] border border-[#D4B494] px-1.5 py-0.5 rounded-full">
                      Safe-Cocoa
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] px-1.5 py-0.5 rounded-full">
                    <ShieldCheck className="w-2.5 h-2.5 shrink-0" />
                    Lounge 75% slower
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Expandable Details (Note, Ref Photo, Inscription, Quick Busy Replies) */}
          {expanded && (
            <div className="space-y-2 pt-1 border-t border-[#EFE1CE] max-h-[38dvh] overflow-y-auto pr-0.5">
              <p className="text-xs font-medium text-[#5A3A28] bg-[#FFF5E6] border border-[#F0D5B0] rounded-xl p-2.5 leading-snug">
                &ldquo;{call.urgentNote}&rdquo;
              </p>

              {call.requestedInscription && (
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#C23658] bg-[#FDF1F4] border border-[#F4C2D0] rounded-xl px-2.5 py-1.5">
                  <PenLine className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Write: &ldquo;{call.requestedInscription}&rdquo;</span>
                </div>
              )}

              {call.hasReferencePhoto && (
                <ReferencePhotoCard
                  recipeId={call.recipeId}
                  frostingId={call.frostingId}
                  toppings={call.toppings}
                  inscription={call.requestedInscription}
                  source="phone_message"
                />
              )}

              <button
                type="button"
                onClick={() => setShowBusyMessages((v) => !v)}
                className="w-full min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl bg-[#FFF3DF] hover:bg-[#FDE6C4] border border-[#E5BE84] text-[#7A441B] font-extrabold text-xs transition active:scale-[0.98] cursor-pointer"
              >
                <MessageSquareText className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {showBusyMessages ? 'Hide Quick Busy Replies' : 'Quick Busy Message (No Penalty)'}
                </span>
              </button>

              {showBusyMessages && (
                <div className="rounded-xl bg-[#FFF7EC] border border-[#E6C59C] p-2 space-y-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      runOnce(() => {
                        setShowBusyMessages(false);
                        onReplyBusy('call_back_soon');
                      })
                    }
                    className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-50 border border-[#DFC5A4] text-left text-xs font-bold text-[#4A2511] transition active:scale-[0.98] cursor-pointer"
                  >
                    &ldquo;We&apos;re busy right now — we&apos;ll call you back soon!&rdquo;
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      runOnce(() => {
                        setShowBusyMessages(false);
                        onReplyBusy('please_call_later');
                      })
                    }
                    className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-50 border border-[#DFC5A4] text-left text-xs font-bold text-[#4A2511] transition active:scale-[0.98] cursor-pointer"
                  >
                    &ldquo;Handling a rush — please call us back in a few minutes!&rdquo;
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Crisp 3-Action Bar: Answer · Hold/Snooze · Decline (all >=44px) */}
          <div className="grid grid-cols-[1.25fr_0.95fr_0.8fr] gap-1.5">
            <button
              type="button"
              onClick={() => runOnce(onAnswer)}
              className="min-h-[44px] flex items-center justify-center gap-1 rounded-xl bg-gradient-to-b from-[#16A34A] to-[#15803D] hover:brightness-105 text-white font-extrabold text-xs sm:text-sm shadow-sm transition active:scale-95 cursor-pointer px-2"
            >
              <PhoneCall className="w-3.5 h-3.5 shrink-0" />
              <span>Answer</span>
            </button>

            <button
              type="button"
              onClick={() => runOnce(onSnooze)}
              title="Put caller on Hold for 20s and pause lounge/pets for 8s"
              className="min-h-[44px] flex items-center justify-center gap-1 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#E5B869] text-[#854D0E] font-extrabold text-xs transition active:scale-95 cursor-pointer px-2"
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{snoozeUsed >= 2 ? 'Later' : 'Hold 20s'}</span>
            </button>

            <button
              type="button"
              onClick={() => runOnce(onDecline)}
              className="min-h-[44px] flex items-center justify-center gap-1 rounded-xl bg-[#F4E6D6] hover:bg-[#EAD4BE] border border-[#D8BFA0] text-[#6B442C] font-bold text-xs transition active:scale-95 cursor-pointer px-2"
            >
              <PhoneOff className="w-3.5 h-3.5 shrink-0" />
              <span>Decline</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
