import React from 'react';
import { Coins, PhoneCall, PhoneOff, Truck } from 'lucide-react';
import { FROSTINGS, RECIPES } from '../game/recipes';
import { IncomingPhoneOrder } from '../game/types';
import { RecipeIcon } from './RecipeIcon';

interface Props {
  call: IncomingPhoneOrder | null;
  onAnswer: () => void;
  onDecline: () => void;
}

export const PhoneCallModal: React.FC<Props> = ({ call, onAnswer, onDecline }) => {
  if (!call) return null;

  const recipe = RECIPES[call.recipeId];
  const frosting = FROSTINGS[call.frostingId];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1E1008]/60 backdrop-blur-sm safe-area-pad">
      <div className="w-full max-w-sm rounded-3xl bg-[#FFFDF9] border-2 border-[#E6A948] shadow-2xl overflow-hidden">
        {/* Animated Urgent Call Header */}
        <div className="bg-gradient-to-r from-[#C81E3A] via-[#D94668] to-[#EA580C] px-4 py-3.5 text-white flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center animate-bounce shrink-0">
            <PhoneCall className="w-6 h-6 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider bg-black/20 px-2 py-0.5 rounded-full">
              <Truck className="w-3 h-3" /> Urgent Express Delivery Call
            </div>
            <h3 className="font-display text-lg font-extrabold leading-tight truncate mt-0.5">
              {call.customer.name} is calling!
            </h3>
            <p className="text-[11px] text-white/90 truncate">{call.customer.title}</p>
          </div>
        </div>

        {/* Call Details */}
        <div className="p-4 space-y-3">
          <p className="text-xs sm:text-sm font-medium text-[#5A3A28] bg-[#FFF5E6] border border-[#F0D5B0] rounded-2xl p-3 leading-snug">
            &ldquo;{call.urgentNote}&rdquo;
          </p>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF2E8] border border-[#EAD4BA]">
            <div className="w-12 h-12 rounded-xl bg-white border border-[#EAD4BA] flex items-center justify-center shrink-0">
              <RecipeIcon recipeId={call.recipeId} className="w-10 h-10" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-extrabold text-[#3B2317] truncate">{recipe.name}</div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7A5038] mt-0.5">
                <span
                  className="inline-block w-3 h-3 rounded-full border border-black/15"
                  style={{ backgroundColor: frosting.color }}
                />
                <span>{frosting.name} Frosting</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
            <span className="text-xs font-bold">Express Reward + Bonus</span>
            <span className="inline-flex items-center gap-1 text-sm font-extrabold">
              <Coins className="w-4 h-4 text-amber-500" />
              +{call.rewardCoins + call.bonusCoins}
            </span>
          </div>

          {/* Touch-friendly Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onDecline}
              className="min-h-[48px] flex items-center justify-center gap-1.5 rounded-2xl bg-[#F4E6D6] hover:bg-[#EAD4BE] text-[#6B442C] font-bold text-sm transition active:scale-95"
            >
              <PhoneOff className="w-4 h-4" />
              Decline
            </button>
            <button
              type="button"
              onClick={onAnswer}
              className="min-h-[48px] flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#16A34A] to-[#15803D] hover:brightness-105 text-white font-extrabold text-sm shadow-md transition active:scale-95"
            >
              <PhoneCall className="w-4 h-4" />
              Answer Order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
