import React, { useEffect, useRef, useState } from 'react';
import { Coins, Gift, Sparkles, Timer, X } from 'lucide-react';
import { sound } from '../game/audio';
import { getTodayDateKey } from '../game/challenges';
import { SPIN_WHEEL_SEGMENTS, SpinWheelSegment } from '../game/extras';
import { SaveData } from '../game/types';

interface SpinWheelModalProps {
  save: SaveData;
  onClaimSpin: (segment: SpinWheelSegment, todayKey: string) => void;
  onClose: () => void;
}

export const SpinWheelModal: React.FC<SpinWheelModalProps> = ({
  save,
  onClaimSpin,
  onClose,
}) => {
  const todayKey = getTodayDateKey();
  const alreadySpunToday = save.lastSpinDate === todayKey;

  const [spinning, setSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [wonSegment, setWonSegment] = useState<SpinWheelSegment | null>(null);
  const tickIntervalRef = useRef<number | null>(null);
  const spinTimeoutRef = useRef<number | null>(null);
  const spinLockedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (tickIntervalRef.current !== null) {
        clearInterval(tickIntervalRef.current);
        tickIntervalRef.current = null;
      }
      if (spinTimeoutRef.current !== null) {
        clearTimeout(spinTimeoutRef.current);
        spinTimeoutRef.current = null;
      }
    };
  }, []);

  const segCount = SPIN_WHEEL_SEGMENTS.length;
  const segAngle = 360 / segCount;

  const handleSpin = () => {
    if (spinLockedRef.current || spinning || alreadySpunToday || wonSegment) return;
    spinLockedRef.current = true;
    sound.unlock();
    sound.playClick();
    setSpinning(true);

    // Pick a winning segment index
    const targetIndex = Math.floor(Math.random() * segCount);
    const centerOfTarget = targetIndex * segAngle + segAngle / 2;
    const extraSpins = 5 * 360;
    const jitter = (Math.random() - 0.5) * (segAngle * 0.45);
    const finalAngle = extraSpins + (360 - centerOfTarget) + jitter;

    setRotationDeg(finalAngle);

    // Subtle ticking sound cadence while wheel decelerates
    let ticks = 0;
    tickIntervalRef.current = window.setInterval(() => {
      ticks++;
      if (ticks <= 18) {
        sound.playWheelTick();
      }
    }, 150);

    spinTimeoutRef.current = window.setTimeout(() => {
      spinTimeoutRef.current = null;
      if (tickIntervalRef.current !== null) {
        clearInterval(tickIntervalRef.current);
        tickIntervalRef.current = null;
      }
      const prize = SPIN_WHEEL_SEGMENTS[targetIndex];
      setSpinning(false);
      setWonSegment(prize);
      sound.playWheelWin();
      onClaimSpin(prize, todayKey);
    }, 3300);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (!spinning && e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] p-3 sm:p-4 safe-area-pad pointer-events-auto"
    >
      <div className="w-full max-w-md max-h-[92vh] bg-[#FFFDF9] border-2 border-[#E5D2BC] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#FFF6EB] via-[#FCE7F3] to-[#FEF3C7] border-b border-[#E5D2BC]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[#E11D48] text-white flex items-center justify-center shadow shrink-0">
              <Gift className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#4A2E20] leading-tight truncate">
                Daily Bakery Spin
              </h2>
              <p className="text-[11px] font-semibold text-[#7A5440] truncate">
                1 Free Lucky Spin every day at Fafa Bakery!
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={spinning}
            onClick={onClose}
            aria-label="Close spin wheel"
            className={`w-11 h-11 rounded-full bg-white border border-[#E5D2BC] text-[#5C3A28] flex items-center justify-center shrink-0 ${
              spinning ? 'opacity-40 cursor-not-allowed' : 'hover:bg-[#F7EFE4] cursor-pointer'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 flex flex-col items-center">
          {/* Wheel Container */}
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center my-1">
            {/* Top Pointer Triangle */}
            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 drop-shadow-md">
              <svg width="28" height="28" viewBox="0 0 28 28">
                <polygon
                  points="14,26 2,4 26,4"
                  fill="#E11D48"
                  stroke="#FFFDF9"
                  strokeWidth="2.5"
                />
              </svg>
            </div>

            {/* Rotating SVG Wheel */}
            <div
              className="w-full h-full rounded-full shadow-xl border-[6px] border-[#5C3A28] overflow-hidden relative"
              style={{
                transform: `rotate(${rotationDeg}deg)`,
                transition: spinning
                  ? 'transform 3.25s cubic-bezier(0.14, 0.85, 0.22, 1)'
                  : 'none',
              }}
            >
              <svg viewBox="0 0 200 200" className="w-full h-full">
                {SPIN_WHEEL_SEGMENTS.map((seg, i) => {
                  const startDeg = i * segAngle - 90;
                  const endDeg = (i + 1) * segAngle - 90;
                  const startRad = (startDeg * Math.PI) / 180;
                  const endRad = (endDeg * Math.PI) / 180;
                  const x1 = 100 + 100 * Math.cos(startRad);
                  const y1 = 100 + 100 * Math.sin(startRad);
                  const x2 = 100 + 100 * Math.cos(endRad);
                  const y2 = 100 + 100 * Math.sin(endRad);
                  const midDeg = startDeg + segAngle / 2;
                  const midRad = (midDeg * Math.PI) / 180;
                  const tx = 100 + 62 * Math.cos(midRad);
                  const ty = 100 + 62 * Math.sin(midRad);

                  return (
                    <g key={seg.id}>
                      <path
                        d={`M100,100 L${x1},${y1} A100,100 0 0,1 ${x2},${y2} Z`}
                        fill={seg.color}
                        stroke="#FFFDF9"
                        strokeWidth="2"
                      />
                      <text
                        x={tx}
                        y={ty}
                        fill={seg.textColor}
                        fontSize="11.5"
                        fontWeight="800"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${midDeg + 90}, ${tx}, ${ty})`}
                      >
                        {seg.shortLabel}
                      </text>
                    </g>
                  );
                })}
                <circle cx="100" cy="100" r="21" fill="#4A2E20" stroke="#FCD34D" strokeWidth="3.5" />
                <text
                  x="100"
                  y="101"
                  fill="#FEF3C7"
                  fontSize="9"
                  fontWeight="900"
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  FAFA
                </text>
              </svg>
            </div>
          </div>

          {/* Prize Result Banner OR Action Button */}
          {wonSegment ? (
            <div className="w-full mt-3 bg-gradient-to-r from-[#FFF7DB] via-[#FCE7F3] to-[#ECFDF5] border-2 border-[#E5B869] rounded-2xl p-3.5 text-center shadow-sm">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#B45309] mb-1">
                <Sparkles className="w-4 h-4 text-[#D97706]" />
                You Won Today’s Prize!
              </div>
              <div className="font-display text-2xl font-bold text-[#4A2E20]">
                {wonSegment.label}
              </div>
              <p className="text-xs text-[#6B4A37] mt-0.5">{wonSegment.description}</p>
              <button
                onClick={onClose}
                className="mt-3 w-full min-h-[46px] rounded-xl bg-[#C85A32] hover:bg-[#B24B26] text-white font-bold text-sm shadow cursor-pointer"
              >
                Awesome! Back to Bakery
              </button>
            </div>
          ) : alreadySpunToday ? (
            <div className="w-full mt-3 bg-[#FFF8F0] border border-[#E5D2BC] rounded-2xl p-3.5 text-center">
              <p className="text-sm font-bold text-[#4A2E20]">
                You already claimed today’s spin!
              </p>
              <p className="text-xs text-[#7A5440] mt-0.5">
                Come back tomorrow for another free spin at Fafa Bakery.
              </p>
              <button
                onClick={onClose}
                className="mt-3 w-full min-h-[44px] rounded-xl bg-[#4A2E20] text-white font-bold text-sm cursor-pointer"
              >
                Got It
              </button>
            </div>
          ) : (
            <button
              onClick={handleSpin}
              disabled={spinning}
              className={`mt-3 w-full min-h-[50px] rounded-2xl font-extrabold text-base shadow-lg flex items-center justify-center gap-2 transition cursor-pointer ${
                spinning
                  ? 'bg-[#D6C5B2] text-[#7A5440] cursor-wait'
                  : 'bg-gradient-to-r from-[#E11D48] via-[#C85A32] to-[#D97706] text-white hover:brightness-105 active:scale-[0.98]'
              }`}
            >
              <Sparkles className="w-5 h-5" />
              {spinning ? 'Spinning the Wheel…' : 'Spin Now (Free Daily Reward!)'}
            </button>
          )}

          {/* Active Boost Inventory Summary */}
          <div className="w-full mt-3.5 pt-3 border-t border-[#EFE3D5]">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8C664F] mb-1.5 text-center">
              Your Saved Boost Pantry (Usable During Orders)
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl py-1.5 px-2">
                <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-[#047857]">
                  <Timer className="w-3.5 h-3.5" />
                  {save.boosts?.patienceBoosts ?? 0}
                </div>
                <div className="text-[10px] font-bold text-[#065F46]">+20s Patience</div>
              </div>
              <div className="bg-[#F5F3FF] border border-[#DDD6FE] rounded-xl py-1.5 px-2">
                <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-[#6D28D9]">
                  <Sparkles className="w-3.5 h-3.5" />
                  {save.boosts?.freeFrostingCoats ?? 0}
                </div>
                <div className="text-[10px] font-bold text-[#5B21B6]">Free Frosting</div>
              </div>
              <div className="bg-[#FFF7ED] border border-[#FED7AA] rounded-xl py-1.5 px-2">
                <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-[#C2410C]">
                  <Coins className="w-3.5 h-3.5" />
                  {save.boosts?.freeSprinkles ?? 0}
                </div>
                <div className="text-[10px] font-bold text-[#9A3412]">Free Sprinkles</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
