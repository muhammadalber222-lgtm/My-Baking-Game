import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Sparkles } from 'lucide-react';

interface FafaMascotProps {
  tip: string;
  mood?: 'happy' | 'cheer' | 'oops';
  compact?: boolean;
  collapsible?: boolean;
  className?: string;
}

export const FafaAvatarSvg: React.FC<{ mood?: 'happy' | 'cheer' | 'oops'; size?: number }> = ({
  mood = 'happy',
  size = 44,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    className={`shrink-0 ${mood === 'cheer' ? 'animate-bounce' : ''}`}
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="fafaBgGrad" cx="50%" cy="42%" r="54%">
        <stop offset="0%" stopColor="#FFFBF2" />
        <stop offset="100%" stopColor="#EAD7BC" />
      </radialGradient>
      <radialGradient id="fafaSkinGrad" cx="40%" cy="35%" r="62%">
        <stop offset="0%" stopColor="#F8DEC6" />
        <stop offset="68%" stopColor="#ECC1A1" />
        <stop offset="100%" stopColor="#CE9874" />
      </radialGradient>
      <linearGradient id="fafaToqueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="65%" stopColor="#F5EFE6" />
        <stop offset="100%" stopColor="#D9CBB7" />
      </linearGradient>
      <linearGradient id="fafaCoatGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#E6DDD1" />
      </linearGradient>
      <linearGradient id="fafaHairGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#523324" />
        <stop offset="55%" stopColor="#3A2318" />
        <stop offset="100%" stopColor="#22130C" />
      </linearGradient>
      <clipPath id="fafaCircleClip">
        <circle cx="32" cy="32" r="30" />
      </clipPath>
    </defs>

    {/* Warm framed medallion backdrop */}
    <circle cx="32" cy="32" r="30" fill="url(#fafaBgGrad)" stroke="#D4A14E" strokeWidth="1.8" />

    <g clipPath="url(#fafaCircleClip)">
      {/* Tailored double-breasted white chef jacket shoulders */}
      <path
        d="M10 64 C11 53 19 49 26 48 L38 48 C45 49 53 53 54 64 Z"
        fill="url(#fafaCoatGrad)"
        stroke="#C9B8A3"
        strokeWidth="1"
      />
      {/* Double-breasted lapel & brass buttons */}
      <path d="M25 49 L35 54 L35 64" fill="none" stroke="#C5B49F" strokeWidth="1.1" />
      <circle cx="27.5" cy="57" r="1.4" fill="#D4A14E" />
      <circle cx="36.5" cy="57" r="1.4" fill="#D4A14E" />
      {/* Burgundy silk chef neckerchief */}
      <path d="M25 47 Q32 53 39 47 L37 52 Q32 57 27 52 Z" fill="#9F2640" />
      <path d="M30 53 L28 59 L32 57 L35 60 L34 53 Z" fill="#821D33" />

      {/* Shaded anatomical neck */}
      <path d="M27.5 42 L36.5 42 L37 49 Q32 52 27 49 Z" fill="#DDA984" />
      <ellipse cx="32" cy="43.5" rx="5.2" ry="2.2" fill="#B57E5B" opacity="0.45" />

      {/* Back hair & low chef chignon bun */}
      <circle cx="21" cy="40" r="5" fill="#2A170F" />
      <ellipse cx="32" cy="31" rx="14.5" ry="13.5" fill="#2A170F" />

      {/* Ears */}
      <ellipse cx="19.2" cy="34.5" rx="2.2" ry="3.8" fill="#E6B693" />
      <ellipse cx="44.8" cy="34.5" rx="2.2" ry="3.8" fill="#E6B693" />

      {/* Sculpted oval face */}
      <path
        d="M20 31 C20 20 44 20 44 31 C44 40 38.5 45.5 32 46.5 C25.5 45.5 20 40 20 31 Z"
        fill="url(#fafaSkinGrad)"
      />
      {/* Soft warm cheekbone blush */}
      <ellipse cx="24.5" cy="37" rx="3.4" ry="1.7" fill="#D6686C" opacity="0.22" />
      <ellipse cx="39.5" cy="37" rx="3.4" ry="1.7" fill="#D6686C" opacity="0.22" />

      {/* Sculpted subtle nose */}
      <path d="M32.4 31.5 Q33.2 35.5 32.5 36.8" fill="none" stroke="#BA8564" strokeWidth="1" strokeLinecap="round" />
      <ellipse cx="32" cy="37.2" rx="1.8" ry="0.7" fill="#BA8564" opacity="0.5" />

      {/* Expressive realistic almond eyes */}
      {mood === 'cheer' ? (
        <>
          <path d="M24 33.5 Q26.8 30.8 29.6 33.5" fill="none" stroke="#241611" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M34.4 33.5 Q37.2 30.8 40 33.5" fill="none" stroke="#241611" strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          {/* Left eye */}
          <path d="M24 33.2 Q26.8 30.6 29.6 33.2 Q26.8 35.2 24 33.2 Z" fill="#FFFDF9" />
          <circle cx="26.8" cy="33.1" r={mood === 'oops' ? 1.8 : 1.7} fill="#5B3A24" />
          <circle cx="26.8" cy="33.1" r="0.9" fill="#140D0A" />
          <circle cx="26.2" cy="32.5" r="0.55" fill="#FFFFFF" />
          <path d="M23.8 33.2 Q26.8 30.5 29.8 33.2" fill="none" stroke="#1E120D" strokeWidth="1.35" strokeLinecap="round" />
          {/* Right eye */}
          <path d="M34.4 33.2 Q37.2 30.6 40 33.2 Q37.2 35.2 34.4 33.2 Z" fill="#FFFDF9" />
          <circle cx="37.2" cy="33.1" r={mood === 'oops' ? 1.8 : 1.7} fill="#5B3A24" />
          <circle cx="37.2" cy="33.1" r="0.9" fill="#140D0A" />
          <circle cx="36.6" cy="32.5" r="0.55" fill="#FFFFFF" />
          <path d="M34.2 33.2 Q37.2 30.5 40.2 33.2" fill="none" stroke="#1E120D" strokeWidth="1.35" strokeLinecap="round" />
        </>
      )}

      {/* Shaped eyebrows */}
      <path d="M23.8 29.8 Q26.8 28.4 29.6 29.8" fill="none" stroke="#2C1A11" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M34.4 29.8 Q37.2 28.4 40.2 29.8" fill="none" stroke="#2C1A11" strokeWidth="1.2" strokeLinecap="round" />

      {/* Natural sculpted lips */}
      {mood === 'oops' ? (
        <ellipse cx="32" cy="41.4" rx="2.3" ry="2.6" fill="#8C363C" />
      ) : mood === 'cheer' ? (
        <>
          <path d="M27.6 40.2 Q32 39 36.4 40.2 Q32 45.2 27.6 40.2 Z" fill="#9E3B42" />
          <path d="M29 40.4 Q32 39.8 35 40.4 L34.5 41.8 Q32 42.2 29.5 41.8 Z" fill="#FFFDF9" />
        </>
      ) : (
        <>
          <path d="M28 40.6 Q30.5 39.4 32 40.1 Q33.5 39.4 36 40.6 Q32 43.2 28 40.6 Z" fill="#C57072" />
          <path d="M28 40.6 Q32 42.2 36 40.6" fill="none" stroke="#8C3D42" strokeWidth="0.9" strokeLinecap="round" />
        </>
      )}

      {/* Sculpted parted front hair with soft highlight */}
      <path
        d="M19.5 31 C19.5 19.5 44.5 19.5 44.5 31 Q38 25 33 24.5 L31 23 Q24 25.5 19.5 31 Z"
        fill="url(#fafaHairGrad)"
      />
      <path d="M20.2 29 Q19 35 20.6 39" fill="none" stroke="#3A2318" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M43.8 29 Q45 35 43.4 39" fill="none" stroke="#3A2318" strokeWidth="2.1" strokeLinecap="round" />

      {/* Authentic pleated Michelin French Chef Toque */}
      <path
        d="M20.5 21 C16.5 13 20.5 5 27.5 6 C30 2.5 34.5 2.5 37 6 C44 5 47.5 13 43.5 21 Z"
        fill="url(#fafaToqueGrad)"
        stroke="#C9B8A0"
        strokeWidth="1.1"
      />
      {/* Toque vertical pleats */}
      <line x1="26" y1="20" x2="27" y2="8.5" stroke="#B7A68F" strokeWidth="0.85" opacity="0.65" />
      <line x1="32" y1="20" x2="32" y2="6.5" stroke="#B7A68F" strokeWidth="0.85" opacity="0.65" />
      <line x1="38" y1="20" x2="37" y2="8.5" stroke="#B7A68F" strokeWidth="0.85" opacity="0.65" />
      {/* Starched toque headband with thin gold chef trim */}
      <rect x="20" y="18.5" width="24" height="5.2" rx="1.6" fill="#FCF8F0" stroke="#C9B8A0" strokeWidth="1" />
      <line x1="21" y1="22.6" x2="43" y2="22.6" stroke="#D4A14E" strokeWidth="1" />
    </g>
  </svg>
);

export const FafaMascot: React.FC<FafaMascotProps> = ({
  tip,
  mood = 'happy',
  compact = false,
  collapsible = false,
  className = '',
}) => {
  const [collapsed, setCollapsed] = useState(false);

  if (collapsible && collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        aria-label="Show Fafa tip"
        className={`min-h-[44px] px-2.5 py-1 rounded-2xl bg-[#FFFDF8]/95 border-2 border-[#E6C59C] shadow-md flex items-center gap-1.5 text-xs font-black text-[#5C3118] ${className}`}
      >
        <FafaAvatarSvg mood={mood} size={30} />
        <span>Fafa</span>
        <ChevronUp className="w-3.5 h-3.5" />
      </button>
    );
  }

  return (
    <div
      className={`rounded-2xl bg-[#FFFDF8]/95 border-2 shadow-md flex items-center gap-2.5 ${
        mood === 'cheer'
          ? 'border-amber-400 bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7]'
          : mood === 'oops'
          ? 'border-rose-400 bg-rose-50'
          : 'border-[#E6C59C]'
      } ${compact ? 'px-2.5 py-1.5' : 'px-3 py-2'} ${className}`}
    >
      <FafaAvatarSvg mood={mood} size={compact ? 38 : 46} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#B45309]">
          <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
          <span>Chef Fafa</span>
        </div>
        <p className="text-xs font-bold text-[#4A2511] leading-snug">{tip}</p>
      </div>
      {collapsible && (
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label="Hide Fafa tip"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-white/85 border border-[#E6C59C] flex items-center justify-center text-[#6E4023] shrink-0 cursor-pointer"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
