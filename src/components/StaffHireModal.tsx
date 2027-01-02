import React, { useState } from 'react';
import {
  ArrowUpCircle,
  ChefHat,
  ClipboardCheck,
  Coins,
  Lock,
  MessageCircle,
  PawPrint,
  Power,
  Sparkles,
  Star,
  UserPlus,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  STAFF_ROSTER,
  STAFF_ROLE_ORDER,
  getDailyTeamBriefing,
  getStaffChatDialogue,
} from '../game/petsAndStaff';
import { SaveData, StaffRoleId } from '../game/types';

interface StaffHireModalProps {
  save: SaveData;
  totalStars: number;
  onHireStaff: (roleId: StaffRoleId) => void;
  onUpgradeStaff: (roleId: StaffRoleId) => void;
  onToggleStaffActive: (roleId: StaffRoleId) => void;
  onToggleChefAutoHelp: () => void;
  onTalkToStaff: (roleId: StaffRoleId) => void;
  onDailyBriefing: () => void;
  onClose: () => void;
}

const STAFF_PORTRAIT_META: Record<
  StaffRoleId,
  {
    skin: string;
    skinShadow: string;
    hair: string;
    eye: string;
    coat: string;
    accent: string;
    hat: 'toque' | 'beret' | 'none';
    male: boolean;
  }
> = {
  salesman: {
    skin: '#D6A17B',
    skinShadow: '#B47C57',
    hair: '#241812',
    eye: '#3E2A1E',
    coat: '#2B4162',
    accent: '#C84B66',
    hat: 'none',
    male: true,
  },
  pet_attendant: {
    skin: '#F0C7A8',
    skinShadow: '#CC9A78',
    hair: '#6B3E26',
    eye: '#3E6B48',
    coat: '#FBF7F0',
    accent: '#236355',
    hat: 'beret',
    male: false,
  },
  assistant_baker: {
    skin: '#C48B65',
    skinShadow: '#9B6542',
    hair: '#1E1410',
    eye: '#3B2518',
    coat: '#FAF7F0',
    accent: '#C47A2B',
    hat: 'toque',
    male: false,
  },
  shift_manager: {
    skin: '#E8BFA0',
    skinShadow: '#C29372',
    hair: '#5A5550',
    eye: '#3D556E',
    coat: '#3A263C',
    accent: '#D4A14E',
    hat: 'none',
    male: true,
  },
};

const StaffPortraitSvg: React.FC<{ roleId: StaffRoleId }> = ({ roleId }) => {
  const m = STAFF_PORTRAIT_META[roleId];
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      <defs>
        <clipPath id={`staffClip-${roleId}`}>
          <circle cx="32" cy="32" r="29" />
        </clipPath>
      </defs>
      <circle cx="32" cy="32" r="29" fill="#F8EFE0" stroke="#D4A14E" strokeWidth="1.8" />
      <g clipPath={`url(#staffClip-${roleId})`}>
        {/* Shoulders & uniform */}
        <path d="M10 64 C12 52 20 48 26 47 L38 47 C44 48 52 52 54 64 Z" fill={m.coat} />
        {roleId === 'pet_attendant' ? (
          <>
            <rect x="21" y="51" width="22" height="14" rx="2" fill={m.accent} />
            <line x1="23" y1="47" x2="23" y2="53" stroke="#7C4A27" strokeWidth="2.2" />
            <line x1="41" y1="47" x2="41" y2="53" stroke="#7C4A27" strokeWidth="2.2" />
          </>
        ) : roleId === 'assistant_baker' ? (
          <>
            <path d="M25 47 Q32 53 39 47 L37 52 Q32 56 27 52 Z" fill={m.accent} />
            <circle cx="27.5" cy="57" r="1.3" fill="#D4A14E" />
            <circle cx="36.5" cy="57" r="1.3" fill="#D4A14E" />
          </>
        ) : (
          <>
            <polygon points="26,47 32,59 38,47" fill="#FFFDF9" />
            {roleId === 'salesman' ? (
              <>
                <polygon points="28,50 32,52 28,54" fill={m.accent} />
                <polygon points="36,50 32,52 36,54" fill={m.accent} />
              </>
            ) : (
              <polygon points="30.5,50 33.5,50 34,58 32,60 30,58" fill={m.accent} />
            )}
          </>
        )}

        {/* Neck */}
        <path d="M27.5 41 L36.5 41 L37 49 Q32 51.5 27 49 Z" fill={m.skinShadow} />

        {/* Back hair */}
        <ellipse cx="32" cy="31" rx="14.5" ry="13.5" fill={m.hair} />

        {/* Face */}
        <path
          d="M20 31 C20 20 44 20 44 31 C44 40 38.5 45.5 32 46.5 C25.5 45.5 20 40 20 31 Z"
          fill={m.skin}
        />

        {/* Eyes with sclera + colored iris + catchlight */}
        <path d="M24 33.2 Q26.8 30.8 29.6 33.2 Q26.8 35 24 33.2 Z" fill="#FFFDF9" />
        <circle cx="26.8" cy="33.1" r="1.6" fill={m.eye} />
        <circle cx="26.8" cy="33.1" r="0.85" fill="#140D0A" />
        <circle cx="26.3" cy="32.5" r="0.5" fill="#FFFFFF" />
        <path d="M23.8 33.2 Q26.8 30.6 29.8 33.2" fill="none" stroke="#1E120D" strokeWidth="1.25" />

        <path d="M34.4 33.2 Q37.2 30.8 40 33.2 Q37.2 35 34.4 33.2 Z" fill="#FFFDF9" />
        <circle cx="37.2" cy="33.1" r="1.6" fill={m.eye} />
        <circle cx="37.2" cy="33.1" r="0.85" fill="#140D0A" />
        <circle cx="36.7" cy="32.5" r="0.5" fill="#FFFFFF" />
        <path d="M34.2 33.2 Q37.2 30.6 40.2 33.2" fill="none" stroke="#1E120D" strokeWidth="1.25" />

        {/* Eyebrows */}
        <path d="M24 29.8 Q26.8 28.5 29.5 29.8" fill="none" stroke={m.hair} strokeWidth={m.male ? 1.5 : 1.15} strokeLinecap="round" />
        <path d="M34.5 29.8 Q37.2 28.5 40 29.8" fill="none" stroke={m.hair} strokeWidth={m.male ? 1.5 : 1.15} strokeLinecap="round" />

        {/* Nose & smile */}
        <path d="M32.3 32 Q33 35.5 32.2 36.8" fill="none" stroke={m.skinShadow} strokeWidth="1" strokeLinecap="round" />
        {roleId === 'shift_manager' && (
          <path d="M27.5 39.2 Q30 37.2 32 38.4 Q34 37.2 36.5 39.2 Q34 39.6 32 39.2 Q30 39.6 27.5 39.2 Z" fill={m.hair} />
        )}
        <path d="M28.2 40.8 Q32 43.2 35.8 40.8" fill="none" stroke="#8C4845" strokeWidth="1.35" strokeLinecap="round" />

        {/* Front hair */}
        <path
          d="M19.5 31 C19.5 19.5 44.5 19.5 44.5 31 Q38 25 32.5 24.5 L30.5 23 Q24 25.5 19.5 31 Z"
          fill={m.hair}
        />

        {/* Role Headwear */}
        {m.hat === 'toque' && (
          <>
            <path d="M21 22 C17 14 21 7 28 8 C30 5 34 5 36 8 C43 7 47 14 43 22 Z" fill="#FAF6EE" stroke="#C9B8A0" strokeWidth="1" />
            <rect x="20.5" y="19" width="23" height="4.8" rx="1.5" fill="#FCF8F0" stroke="#C9B8A0" strokeWidth="0.9" />
          </>
        )}
        {m.hat === 'beret' && (
          <ellipse cx="31" cy="20" rx="15" ry="5.5" transform="rotate(-8 31 20)" fill="#236355" />
        )}
      </g>
    </svg>
  );
};

export const StaffHireModal: React.FC<StaffHireModalProps> = ({
  save,
  totalStars,
  onHireStaff,
  onUpgradeStaff,
  onToggleStaffActive,
  onToggleChefAutoHelp,
  onTalkToStaff,
  onDailyBriefing,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'team' | 'report'>('team');
  const [chatPreview, setChatPreview] = useState<{
    speaker: string;
    chefLine: string;
    staffLine: string;
  } | null>(null);

  const hiredCount = STAFF_ROLE_ORDER.filter((id) => save.staff?.[id]?.hired).length;
  const r = save.dailyReport;

  const handleTalk = (roleId: StaffRoleId) => {
    const def = STAFF_ROSTER[roleId];
    const { chefLine, staffLine } = getStaffChatDialogue(roleId, save);
    setChatPreview({ speaker: `${def.name} · ${def.roleTitle}`, chefLine, staffLine });
    onTalkToStaff(roleId);
  };

  const handleBriefing = () => {
    const { chefLine, spokesperson, teamLine } = getDailyTeamBriefing(save);
    setChatPreview({
      speaker: `${spokesperson.name} (Today's Briefing)`,
      chefLine,
      staffLine: teamLine,
    });
    onDailyBriefing();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] safe-area-pad"
    >
      <div className="w-full max-w-lg max-h-[min(88dvh,calc(100dvh-2rem))] rounded-3xl bg-[#FFFDF8] border-2 border-[#E6C59C] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-[#4A2511] via-[#7C2D12] to-[#B45309] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-amber-200" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black leading-tight truncate">
                Staff &amp; Daily Check-In ({hiredCount}/4)
              </h2>
              <p className="text-[11px] font-bold text-amber-100 truncate">
                Cross-trained helpers · Talk &amp; review today&apos;s work
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Staff Team panel"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center text-white shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Resource + Chef Routing Bar */}
        <div className="px-3.5 sm:px-4 py-2.5 bg-[#FFF7EC] border-b border-[#E6C59C] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-xs font-black min-w-0">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-mono-num">
              <Coins className="w-3.5 h-3.5 shrink-0" /> {save.coins}c
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-yellow-100 text-yellow-900 border border-yellow-300 font-mono-num">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" /> {totalStars} ★
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleChefAutoHelp}
            className={`min-h-[44px] px-3 rounded-xl border-2 text-xs font-black flex items-center gap-1.5 cursor-pointer max-w-full ${
              save.chefAutoHelpPets
                ? 'bg-[#0F766E] text-white border-[#0F766E]'
                : 'bg-white text-[#5C3118] border-[#E6C59C]'
            }`}
          >
            <ChefHat className="w-4 h-4 shrink-0" />
            <span className="truncate">{save.chefAutoHelpPets ? 'Chef Auto-Helps Pets' : 'Manual Pet Focus'}</span>
          </button>
        </div>

        {/* Sub-Tabs: Team Roster & Talk vs Today's Full Progress Report */}
        <div className="px-3.5 sm:px-4 pt-3 flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('team')}
            className={`flex-1 min-w-0 min-h-[44px] rounded-2xl px-2 text-xs font-black border-2 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'team'
                ? 'bg-[#4A2511] text-white border-[#4A2511] shadow-sm'
                : 'bg-white text-[#5C3118] border-[#E6C59C]'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span className="truncate">Hire &amp; Talk ({hiredCount}/4)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('report')}
            className={`flex-1 min-w-0 min-h-[44px] rounded-2xl px-2 text-xs font-black border-2 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'report'
                ? 'bg-[#4A2511] text-white border-[#4A2511] shadow-sm'
                : 'bg-white text-[#5C3118] border-[#E6C59C]'
            }`}
          >
            <ClipboardCheck className="w-4 h-4 shrink-0" />
            <span className="truncate">Today&apos;s Report</span>
          </button>
        </div>

        {/* Live Spoken Chat Bubble (when Chef talks to staff or holds briefing) */}
        {chatPreview && (
          <div className="mx-3.5 sm:mx-4 mt-3 rounded-2xl bg-gradient-to-r from-[#ECFDF5] to-[#FFFBEB] border border-[#6EE7B7] p-3 space-y-1.5 shrink-0">
            <div className="text-[11px] font-black text-[#065F46] flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 truncate">
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                Chef Fafa → {chatPreview.speaker}
              </span>
              <button
                type="button"
                onClick={() => setChatPreview(null)}
                className="text-[10px] font-bold text-[#047857] underline cursor-pointer shrink-0"
              >
                Hide
              </button>
            </div>
            <p className="text-[11px] italic text-[#5C4436]">
              &ldquo;{chatPreview.chefLine}&rdquo;
            </p>
            <p className="text-xs font-bold text-[#184435] leading-snug">
              &ldquo;{chatPreview.staffLine}&rdquo;
            </p>
          </div>
        )}

        {/* Body */}
        <div className="p-3.5 sm:p-4 pb-8 overflow-y-auto flex-1 min-h-0 space-y-3">
          {activeTab === 'report' ? (
            <div className="space-y-3">
              {/* Spoken Team Briefing CTA */}
              <button
                type="button"
                onClick={handleBriefing}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#0F766E] to-[#15803D] text-white font-black text-xs sm:text-sm shadow flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
              >
                <Volume2 className="w-4 h-4 shrink-0" />
                <span>Take Spoken Daily Progress Briefing</span>
              </button>

              {/* Today's Metrics Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-white border border-[#E6C59C] p-3">
                  <div className="text-[11px] font-bold text-[#7A4B2B]">Bakery Orders Today</div>
                  <div className="text-xl font-black text-[#3B2317] font-mono-num mt-0.5">
                    {r.ordersServed}
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-700">
                    {r.perfectOrders} Perfect · {r.vipOrders} VIP
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-[#E6C59C] p-3">
                  <div className="text-[11px] font-bold text-[#7A4B2B]">Coins Earned Today</div>
                  <div className="text-xl font-black text-amber-700 font-mono-num mt-0.5 flex items-center gap-1">
                    <Coins className="w-4 h-4 text-amber-500" />
                    {r.coinsEarned}c
                  </div>
                  <div className="text-[11px] font-semibold text-[#7A4B2B]">
                    Team Assists: {r.staffAssistsUsed}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F6EFE3] border border-[#D8C2A4] p-3">
                  <div className="text-[11px] font-bold text-[#254B41] flex items-center gap-1">
                    <PawPrint className="w-3.5 h-3.5 text-[#3B6D5F]" /> Pet Treats Today
                  </div>
                  <div className="text-xl font-black text-[#1E3B33] font-mono-num mt-0.5">
                    {r.petOrdersServed}
                  </div>
                  <div className="text-[11px] font-semibold text-[#3B6D5F]">
                    All-time: {save.petOrdersServed} served
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-[#E6C59C] p-3">
                  <div className="text-[11px] font-bold text-[#7A4B2B]">Phone Desk Today</div>
                  <div className="text-xl font-black text-[#3B2317] font-mono-num mt-0.5">
                    {r.callsAnswered} <span className="text-xs font-bold text-[#7A4B2B]">answered</span>
                  </div>
                  <div className="text-[11px] font-semibold text-[#9A5A3A]">
                    {r.callsRepliedBusy} busy messages sent
                  </div>
                </div>
              </div>

              {/* Daily & Weekly Goal Progress */}
              <div className="rounded-2xl bg-[#FFF8EE] border border-[#E6C59C] p-3.5 space-y-2.5">
                <div className="text-xs font-black text-[#4A2511] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Active Daily &amp; Weekly Bakery Targets</span>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-[#5C3118]">
                    <span className="truncate">{save.dailyChallenge.title}</span>
                    <span className="font-mono-num shrink-0 ml-2">
                      {save.dailyChallenge.progress}/{save.dailyChallenge.target}
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-[#EFE0CC] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (save.dailyChallenge.progress /
                              Math.max(1, save.dailyChallenge.target)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-[#5C3118]">
                    <span className="truncate">{save.weeklyChallenge.title}</span>
                    <span className="font-mono-num shrink-0 ml-2">
                      {save.weeklyChallenge.progress}/{save.weeklyChallenge.target}
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-[#EFE0CC] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (save.weeklyChallenge.progress /
                              Math.max(1, save.weeklyChallenge.target)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2.5 text-xs font-bold text-[#065F46] flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-2">
                <span>
                  Every hired worker knows all stations! Tap <strong>Team Help</strong> during baking for instant help.
                </span>
                <button
                  type="button"
                  onClick={handleBriefing}
                  className="min-h-[44px] px-3 rounded-xl bg-[#0F766E] text-white text-xs font-black shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Briefing</span>
                </button>
              </div>

              {STAFF_ROLE_ORDER.map((roleId) => {
                const def = STAFF_ROSTER[roleId];
                const state = save.staff?.[roleId] ?? { hired: false, level: 1, active: false };
                const meetsStars = totalStars >= def.minStarsRequired;
                const canHire = !state.hired && meetsStars && save.coins >= def.hireCostCoins;
                const isMax = state.level >= 4;
                const upgradeCost = !isMax ? def.upgradeCosts[state.level - 1] ?? 999 : 0;
                const canUpgrade = state.hired && !isMax && save.coins >= upgradeCost;
                const nextDelta = !isMax ? def.nextDeltas[state.level - 1] : null;
                const coinsShort = Math.max(0, upgradeCost - save.coins);

                return (
                  <div
                    key={roleId}
                    className={`rounded-2xl border-2 p-3.5 transition-all ${
                      state.hired
                        ? state.active
                          ? 'bg-white border-emerald-400 shadow-sm'
                          : 'bg-stone-50 border-stone-300 opacity-85'
                        : 'bg-[#FFFDF8] border-[#E6C59C]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <StaffPortraitSvg roleId={roleId} />
                          {state.hired && (
                            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 text-[9px] font-black bg-[#3B2316] text-amber-200 px-1.5 py-0.5 rounded-full leading-none border border-amber-400/60 whitespace-nowrap">
                              Lv.{state.level}/4
                            </span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-black text-sm text-[#4A2511]">{def.name}</span>
                            <span className="text-[11px] font-extrabold text-[#9A3412]">
                              · {def.roleTitle}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#6E4023] leading-snug mt-0.5">
                            {def.description}
                          </p>
                          <p className="text-[11px] font-bold text-[#0F766E] mt-0.5">
                            All-Rounder: {def.allRounderNote}
                          </p>
                          <p className="text-[11px] font-black text-emerald-700 mt-1">
                            Active: {def.levelBenefits[(state.level || 1) - 1]}
                          </p>
                          {state.hired && nextDelta && (
                            <p className="text-[11px] font-bold text-[#155E3E] bg-[#E8F6EE] border border-[#BFE2CD] rounded-md px-1.5 py-0.5 inline-block mt-1">
                              Next Lv.{state.level + 1}: {nextDelta}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-3 pt-2.5 border-t border-[#F3E3CE] flex flex-wrap items-center justify-between gap-2">
                      {!state.hired ? (
                        <>
                          <div className="text-[11px] font-bold text-[#7A4B2B]">
                            {def.minStarsRequired > 0 ? (
                              <span className={meetsStars ? 'text-emerald-700' : 'text-rose-600'}>
                                Requires {def.minStarsRequired} ★ ({totalStars}/{def.minStarsRequired})
                              </span>
                            ) : (
                              <span className="text-emerald-700">Available right away!</span>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={!canHire}
                            onClick={() => onHireStaff(roleId)}
                            className={`min-h-[44px] px-4 rounded-xl text-xs font-black flex items-center gap-1.5 border-2 ${
                              canHire
                                ? 'bg-gradient-to-r from-[#D97706] to-[#EA580C] text-white border-[#B45309] shadow active:scale-95 cursor-pointer'
                                : 'bg-stone-200 text-stone-500 border-stone-300 cursor-not-allowed'
                            }`}
                          >
                            {meetsStars ? (
                              <UserPlus className="w-4 h-4" />
                            ) : (
                              <Lock className="w-4 h-4" />
                            )}
                            <span>Hire · {def.hireCostCoins}c</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onToggleStaffActive(roleId)}
                              className={`min-h-[44px] px-3 rounded-xl text-xs font-black flex items-center gap-1.5 border-2 transition-colors cursor-pointer ${
                                state.active
                                  ? 'bg-emerald-600 text-white border-emerald-700'
                                  : 'bg-white text-stone-600 border-stone-300'
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                              <span>{state.active ? 'On Shift' : 'Resting'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleTalk(roleId)}
                              className="min-h-[44px] px-3 rounded-xl text-xs font-black flex items-center gap-1.5 border-2 bg-[#FFF3DF] hover:bg-[#FDE6C4] text-[#7A441B] border-[#E5BE84] active:scale-95 transition cursor-pointer"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>Talk</span>
                            </button>
                          </div>

                          {isMax ? (
                            <span className="px-3 py-2 rounded-xl bg-amber-100 text-amber-900 text-xs font-black">
                              MAX LEVEL ★
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!canUpgrade}
                              onClick={() => onUpgradeStaff(roleId)}
                              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 border-2 ${
                                canUpgrade
                                  ? 'bg-[#4A2511] text-white border-[#4A2511] active:scale-95 cursor-pointer'
                                  : 'bg-stone-200 text-stone-500 border-stone-300 cursor-not-allowed'
                              }`}
                            >
                              {canUpgrade ? (
                                <ArrowUpCircle className="w-4 h-4 shrink-0" />
                              ) : (
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>
                                {canUpgrade
                                  ? `Lv.${state.level + 1} · ${upgradeCost}c`
                                  : `Need ${coinsShort}c (${upgradeCost}c)`}
                              </span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none h-6 -mt-6 relative z-10 bg-gradient-to-t from-[#FFFDF8] via-[#FFFDF8]/80 to-transparent shrink-0"
        />
      </div>
    </div>
  );
};
