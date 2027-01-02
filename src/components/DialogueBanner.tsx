import React from 'react';
import { ChefHat, PhoneCall, User, Users, Volume2 } from 'lucide-react';
import { DialogueMessage } from '../game/types';
import { cleanQuoteRedundancy } from '../game/nameManager';

interface Props {
  dialogue: DialogueMessage | null;
  onReplay: () => void;
}

export const DialogueBanner: React.FC<Props> = ({ dialogue, onReplay }) => {
  if (!dialogue) return null;

  const isChef = dialogue.role === 'chef';
  const isStaff = dialogue.role === 'staff';
  const isPhone = dialogue.role === 'phone';
  const isUrgent = dialogue.mood === 'urgent';
  const isUpset = dialogue.mood === 'upset';

  const borderCls = isChef
    ? 'border-[#157A58]/50 bg-[#F3FCF7]/95 text-[#184435]'
    : isStaff
    ? 'border-[#0F766E]/55 bg-[#F0FDFA]/95 text-[#134E4A]'
    : isUrgent || isPhone
    ? 'border-[#D97706]/60 bg-[#FFF9EB]/95 text-[#693209]'
    : isUpset
    ? 'border-[#DC2626]/55 bg-[#FFF1F2]/95 text-[#7F1D1D]'
    : 'border-[#E6CCB2] bg-[#FFFDF8]/95 text-[#3B2317]';

  const badgeCls = isChef
    ? 'bg-[#157A58] text-white'
    : isStaff
    ? 'bg-[#0F766E] text-white'
    : isPhone
    ? 'bg-[#DC2626] text-white'
    : isUrgent
    ? 'bg-[#D97706] text-white'
    : 'bg-[#D94668] text-white';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[64px] sm:top-[74px] z-20 flex justify-center px-2.5 sm:px-3">
      <button
        type="button"
        onClick={onReplay}
        title="Tap to replay voice"
        className={`pointer-events-auto flex items-center gap-2 max-w-[360px] sm:max-w-md w-full sm:w-auto px-2.5 sm:px-3 py-1.5 rounded-2xl border shadow-md backdrop-blur-md text-left transition active:scale-[0.98] cursor-pointer ${borderCls}`}
      >
        <div
          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 shadow-xs ${badgeCls}`}
        >
          {isChef ? (
            <ChefHat className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          ) : isStaff ? (
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          ) : isPhone ? (
            <PhoneCall className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          ) : (
            <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-extrabold tracking-wide opacity-80 truncate">
              {dialogue.speaker}
            </span>
            {isUrgent && (
              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-800 shrink-0">
                Hurry
              </span>
            )}
          </div>
          <p className="text-xs font-semibold leading-snug line-clamp-1 sm:line-clamp-2">
            &ldquo;{cleanQuoteRedundancy(dialogue.speaker, dialogue.text)}&rdquo;
          </p>
        </div>
        <div className="w-7 h-7 rounded-full bg-black/5 flex items-center justify-center shrink-0">
          <Volume2 className="w-3.5 h-3.5 opacity-70" />
        </div>
      </button>
    </div>
  );
};
