import React, { useEffect, useRef, useState } from 'react';
import {
  Coins,
  MessageSquareText,
  PenLine,
  PhoneCall,
  PhoneOff,
  Timer,
  Truck,
} from 'lucide-react';
import { FROSTINGS, RECIPES } from '../game/recipes';
import { IncomingPhoneOrder } from '../game/types';
import { RecipeIcon } from './RecipeIcon';
import { ReferencePhotoCard } from './ReferencePhotoCard';

interface Props {
  call: IncomingPhoneOrder | null;
  onAnswer: () => void;
  onReplyBusy: (preset: 'call_back_soon' | 'please_call_later') => void;
  onDecline: () => void;
}

export const PhoneCallModal: React.FC<Props> = ({
  call,
  onAnswer,
  onReplyBusy,
  onDecline,
}) => {
  const [showBusyMessages, setShowBusyMessages] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    submittedRef.current = false;
    setShowBusyMessages(false);
  }, [call?.id]);

  if (!call) return null;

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
  const isRingUrgent = ringLeft <= 4;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1E1008]/60 backdrop-blur-sm safe-area-pad pointer-events-auto"
    >
      <div
        className={`ticket-slide-in w-full max-w-sm max-h-[92vh] rounded-3xl bg-[#FFFDF9] border-2 shadow-2xl overflow-hidden flex flex-col transition-colors ${
          isRingUrgent
            ? 'border-[#EF4444] ring-4 ring-[#EF4444]/30'
            : 'border-[#E6A948]'
        }`}
      >
        {/* Animated Urgent Call Header */}
        <div
          className={`px-4 py-3 text-white shrink-0 transition-colors ${
            isRingUrgent
              ? 'bg-gradient-to-r from-[#B91C1C] via-[#DC2626] to-[#EA580C]'
              : 'bg-gradient-to-r from-[#C81E3A] via-[#D94668] to-[#EA580C]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
              <span
                className="call-ring-ripple absolute inset-0 rounded-2xl border-2 border-white/60 pointer-events-none"
                aria-hidden="true"
              />
              <div className="call-ring-wiggle relative w-11 h-11 rounded-2xl bg-white/20 border border-white/35 flex items-center justify-center">
                <PhoneCall className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider bg-black/20 px-2 py-0.5 rounded-full truncate">
                  <Truck className="w-3 h-3 shrink-0" />
                  {attemptNum > 1 ? `Calling Again (#${attemptNum})` : 'Express Delivery Call'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-mono-num font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                    isRingUrgent ? 'bg-red-950/60 text-amber-200 animate-pulse' : 'bg-black/25'
                  }`}
                >
                  <Timer className="w-3 h-3" />
                  {ringLeft}s
                </span>
              </div>
              <h3 className="font-display text-lg font-extrabold leading-tight truncate mt-0.5">
                {call.customer.name} is calling!
              </h3>
              <p className="text-[11px] text-white/90 truncate">
                {isRingUrgent ? 'Hurry! Caller is about to hang up...' : call.customer.title}
              </p>
            </div>
          </div>

          {/* Ring Timeout Countdown Bar */}
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-black/25 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isRingUrgent ? 'bg-[#FCA5A5] animate-pulse' : 'bg-amber-200'
              }`}
              style={{ width: `${ringPct}%` }}
            />
          </div>
        </div>

        {/* Call Details */}
        <div className="p-4 space-y-3 overflow-y-auto flex-1">
          <p className="text-xs sm:text-sm font-medium text-[#5A3A28] bg-[#FFF5E6] border border-[#F0D5B0] rounded-2xl p-3 leading-snug">
            &ldquo;{call.urgentNote}&rdquo;
          </p>

          {call.hasReferencePhoto && (
            <ReferencePhotoCard
              recipeId={call.recipeId}
              frostingId={call.frostingId}
              toppings={call.toppings}
              inscription={call.requestedInscription}
              source="phone_message"
            />
          )}

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF2E8] border border-[#EAD4BA]">
            <div className="w-12 h-12 rounded-xl bg-white border border-[#EAD4BA] flex items-center justify-center shrink-0">
              <RecipeIcon recipeId={call.recipeId} className="w-10 h-10" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-extrabold text-[#3B2317] truncate">{recipe.name}</div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7A5038] mt-0.5">
                <span
                  className="inline-block w-3 h-3 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: frosting.color }}
                />
                <span className="truncate">{frosting.name} Frosting</span>
              </div>
              {call.requestedInscription && (
                <div className="flex items-center gap-1 text-[11px] font-bold text-[#C23658] mt-0.5 truncate">
                  <PenLine className="w-3 h-3 shrink-0" />
                  <span className="truncate">Write: &ldquo;{call.requestedInscription}&rdquo;</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
            <span className="text-xs font-bold">Express Reward + Bonus</span>
            <span className="inline-flex items-center gap-1 text-sm font-extrabold">
              <Coins className="w-4 h-4 text-amber-500" />
              +{call.rewardCoins + call.bonusCoins}
            </span>
          </div>

          {/* Quick Busy Message Options */}
          {showBusyMessages && (
            <div className="rounded-2xl bg-[#FFF7EC] border border-[#E6C59C] p-2.5 space-y-2">
              <div className="text-[11px] font-extrabold text-[#7A4B2B] px-1">
                Send a polite quick message (no penalty):
              </div>
              <button
                type="button"
                onClick={() =>
                  runOnce(() => {
                    setShowBusyMessages(false);
                    onReplyBusy('call_back_soon');
                  })
                }
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white hover:bg-amber-50 border border-[#DFC5A4] text-left text-xs font-bold text-[#4A2511] transition active:scale-[0.98] cursor-pointer"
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
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white hover:bg-amber-50 border border-[#DFC5A4] text-left text-xs font-bold text-[#4A2511] transition active:scale-[0.98] cursor-pointer"
              >
                &ldquo;Handling a rush — please call us back in a few minutes!&rdquo;
              </button>
            </div>
          )}

          {/* Touch-friendly Action Buttons: Decline, Busy Message, Answer */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => runOnce(onDecline)}
              className="min-h-[46px] flex items-center justify-center gap-1.5 rounded-2xl bg-[#F4E6D6] hover:bg-[#EAD4BE] text-[#6B442C] font-bold text-sm transition active:scale-95 cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" />
              Decline
            </button>
            <button
              type="button"
              onClick={() => runOnce(onAnswer)}
              className="min-h-[46px] flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#16A34A] to-[#15803D] hover:brightness-105 text-white font-extrabold text-sm shadow-md transition active:scale-95 cursor-pointer"
            >
              <PhoneCall className="w-4 h-4" />
              Answer Order
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowBusyMessages((v) => !v)}
            className="w-full min-h-[44px] flex items-center justify-center gap-1.5 rounded-2xl bg-[#FFF3DF] hover:bg-[#FDE6C4] border border-[#E5BE84] text-[#7A441B] font-extrabold text-xs sm:text-sm transition active:scale-[0.98] cursor-pointer"
          >
            <MessageSquareText className="w-4 h-4 shrink-0" />
            <span>
              {showBusyMessages
                ? 'Hide Quick Busy Replies'
                : 'Message: Busy, Call Back Later'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
