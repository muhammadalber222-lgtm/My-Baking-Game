import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Timer, Zap } from 'lucide-react';
import { sound } from '../game/audio';
import { DietaryRequirement } from '../game/types';

interface FallingItem {
  id: number;
  label: string;
  emoji: string;
  good: boolean;
  x: number; // percentage 12..88
  y: number; // percentage -10..105
  speed: number; // % per sec
  caught?: 'good' | 'bad';
}

const GOOD_POOL = [
  { label: 'Flour', emoji: '🌾' },
  { label: 'Fresh Egg', emoji: '🥚' },
  { label: 'Berries', emoji: '🍓' },
  { label: 'Butter', emoji: '🧈' },
  { label: 'Cocoa', emoji: '🍫' },
];

const GOOD_POOL_GF = [
  { label: 'Almond Flour', emoji: '🌰' },
  { label: 'Rice Flour', emoji: '🍚' },
  { label: 'GF Oat Flour', emoji: '🥣' },
  { label: 'Pure Cocoa', emoji: '🍫' },
  { label: 'GF Dark Choc', emoji: '🍫' },
  { label: 'Berries', emoji: '🍓' },
];

const GOOD_POOL_GF_DF = [
  { label: 'Almond Flour', emoji: '🌰' },
  { label: 'Oat Milk', emoji: '🥛' },
  { label: 'Coco Cream', emoji: '🥥' },
  { label: 'Plant Butter', emoji: '🧈' },
  { label: 'Pure Cocoa', emoji: '🍫' },
  { label: 'GF Dark Choc', emoji: '🍫' },
];

const BAD_POOL = [
  { label: 'Chili!', emoji: '🌶️' },
  { label: 'Onion!', emoji: '🧅' },
  { label: 'Tin Can', emoji: '🥫' },
];

const BAD_POOL_GF = [
  { label: 'Wheat!', emoji: '🥖' },
  { label: 'Malt Choc!', emoji: '⚠️' },
  { label: 'Onion!', emoji: '🧅' },
];

const BAD_POOL_GF_DF = [
  { label: 'Wheat!', emoji: '🥖' },
  { label: 'Malt Choc!', emoji: '⚠️' },
  { label: 'Milk Choc!', emoji: '🥛' },
];

interface IngredientGrabOverlayProps {
  recipeName: string;
  dietaryRequirement?: DietaryRequirement;
  isPaused?: boolean;
  onComplete: (caughtCount: number, wrongTaps: number) => void;
}

export const IngredientGrabOverlay: React.FC<IngredientGrabOverlayProps> = ({
  recipeName,
  dietaryRequirement = 'standard',
  isPaused = false,
  onComplete,
}) => {
  const goodPool =
    dietaryRequirement === 'gf_df'
      ? GOOD_POOL_GF_DF
      : dietaryRequirement === 'gluten_free'
      ? GOOD_POOL_GF
      : GOOD_POOL;
  const badPool =
    dietaryRequirement === 'gf_df'
      ? BAD_POOL_GF_DF
      : dietaryRequirement === 'gluten_free'
      ? BAD_POOL_GF
      : BAD_POOL;
  const DURATION = 5.0;
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [caught, setCaught] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [items, setItems] = useState<FallingItem[]>([]);
  const [feedback, setFeedback] = useState<{ text: string; good: boolean } | null>(null);

  const caughtRef = useRef(0);
  const wrongRef = useRef(0);
  const finishedRef = useRef(false);
  const pausedRef = useRef(isPaused);
  const nextIdRef = useRef(1);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    // Seed 4 initial items right away so the 5-second sprint feels instantly lively
    const seeded: FallingItem[] = Array.from({ length: 4 }).map((_, idx) => {
      const good = idx !== 2;
      const pick = good
        ? goodPool[Math.floor(Math.random() * goodPool.length)]
        : badPool[Math.floor(Math.random() * badPool.length)];
      return {
        id: nextIdRef.current++,
        label: pick.label,
        emoji: pick.emoji,
        good,
        x: 16 + idx * 22 + (Math.random() * 8 - 4),
        y: 8 + idx * 14,
        speed: 30 + Math.random() * 14,
      };
    });
    setItems(seeded);

    let lastTs = performance.now();
    let spawnAcc = 0;
    let remaining = DURATION;
    let rafId = 0;

    const tick = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      const dt = Number.isFinite(rawDt) ? Math.max(0, Math.min(0.05, rawDt)) : 0;
      lastTs = now;
      if (pausedRef.current) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      remaining = Math.max(0, remaining - dt);
      setTimeLeft(remaining);

      spawnAcc += dt;
      let shouldSpawn = false;
      if (spawnAcc >= 0.44) {
        spawnAcc = 0;
        shouldSpawn = true;
      }

      setItems((prev) => {
        const moved = prev
          .map((it) => ({ ...it, y: it.y + it.speed * dt }))
          .filter((it) => it.y < 102 && !it.caught);

        if (shouldSpawn && moved.length < 8) {
          const good = Math.random() < 0.72;
          const pick = good
            ? goodPool[Math.floor(Math.random() * goodPool.length)]
            : badPool[Math.floor(Math.random() * badPool.length)];
          moved.push({
            id: nextIdRef.current++,
            label: pick.label,
            emoji: pick.emoji,
            good,
            x: 14 + Math.random() * 72,
            y: -6,
            speed: 32 + Math.random() * 18,
          });
        }
        return moved;
      });

      if (remaining <= 0) {
        if (!finishedRef.current) {
          finishedRef.current = true;
          onComplete(caughtRef.current, wrongRef.current);
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete, goodPool, badPool]);

  const handleTap = (item: FallingItem) => {
    if (finishedRef.current || pausedRef.current) return;
    setItems((prev) => prev.filter((it) => it.id !== item.id));
    if (item.good) {
      caughtRef.current += 1;
      setCaught(caughtRef.current);
      setFeedback({ text: `+1 ${item.label}!`, good: true });
      sound.playCatchGood();
    } else {
      wrongRef.current += 1;
      setWrong(wrongRef.current);
      setFeedback({ text: `Oops! Avoid ${item.label}`, good: false });
      sound.playCatchWrong();
    }
  };

  const handleSkip = () => {
    if (finishedRef.current || pausedRef.current) return;
    finishedRef.current = true;
    onComplete(caughtRef.current, wrongRef.current);
  };

  const pct = Math.max(0, Math.min(100, (timeLeft / DURATION) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`5-Second Pantry Dash for ${recipeName}`}
      className={`fixed inset-0 z-40 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] p-3 safe-area-pad ${
        isPaused ? 'pointer-events-none opacity-40' : ''
      }`}
    >
      <div className="w-full max-w-md max-h-[calc(100dvh-1.5rem)] rounded-3xl bg-[#FFFDF8] border-2 border-[#E6C59C] shadow-2xl overflow-hidden flex flex-col">
        {/* Header — full untruncted recipe title + crisp timer */}
        <div className="px-4 py-3 bg-gradient-to-r from-[#FEF3C7] via-[#FDE68A] to-[#FED7AA] border-b border-[#E6C59C] flex items-center justify-between gap-2.5 shrink-0">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#9A3412]">
              <Zap className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
              <span>5-Second Pantry Dash · Grab Ingredients</span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-[#4A2511] leading-tight mt-0.5 break-words">
              {recipeName}
            </h3>
          </div>
          <div className="shrink-0 min-h-[40px] flex items-center gap-1.5 bg-white/95 border border-[#E6C59C] px-2.5 py-1 rounded-xl shadow-xs">
            <Timer className="w-4 h-4 text-[#C2410C] shrink-0" />
            <span className="font-black text-sm tabular-nums text-[#4A2511]">
              {timeLeft.toFixed(1)}s
            </span>
          </div>
        </div>

        {/* Countdown bar */}
        <div className="h-2 w-full bg-[#F3E3CE] shrink-0">
          <div
            className="h-full bg-gradient-to-r from-[#10B981] via-[#F59E0B] to-[#EF4444] transition-none"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Instruction strip */}
        <div className="px-4 py-2 bg-[#FFF7EC] border-b border-[#F3E3CE] flex items-center justify-between gap-2 text-xs font-bold text-[#6E4023] shrink-0">
          <span className="truncate">Tap 🌾🥚🍓🧈🍫 · Avoid 🌶️🧅🥫</span>
          <span className="flex items-center gap-2 shrink-0">
            <span className="text-emerald-700 font-black">✓ {caught}</span>
            {wrong > 0 && <span className="text-rose-600 font-black">✕ {wrong}</span>}
          </span>
        </div>

        {/* Falling catch playfield */}
        <div className="relative h-56 sm:h-72 min-h-[200px] flex-1 bg-gradient-to-b from-[#FFF9F0] to-[#FDEBD2] overflow-hidden select-none touch-manipulation">
          {/* Subtle shelf stripes */}
          <div className="absolute inset-x-0 top-1/3 border-t border-dashed border-[#E6C59C]/50 pointer-events-none" />
          <div className="absolute inset-x-0 top-2/3 border-t border-dashed border-[#E6C59C]/50 pointer-events-none" />

          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                handleTap(item);
              }}
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute min-w-[58px] min-h-[58px] px-2 py-1.5 rounded-2xl border-2 shadow-md flex flex-col items-center justify-center active:scale-90 transition-transform cursor-pointer ${
                item.good
                  ? 'bg-white border-emerald-400 hover:bg-emerald-50'
                  : 'bg-rose-50 border-rose-400 hover:bg-rose-100'
              }`}
            >
              <span className="text-2xl leading-none" aria-hidden="true">
                {item.emoji}
              </span>
              <span
                className={`text-[10px] font-black leading-tight mt-0.5 ${
                  item.good ? 'text-[#4A2511]' : 'text-rose-700'
                }`}
              >
                {item.label}
              </span>
            </button>
          ))}

          {feedback && (
            <div
              className={`pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-black shadow-md border ${
                feedback.good
                  ? 'bg-emerald-600 text-white border-emerald-300'
                  : 'bg-rose-600 text-white border-rose-300'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>

        {/* Footer — always reachable above mobile safe-area inset */}
        <div className="px-4 py-2.5 bg-[#FFFDF8] border-t border-[#E6C59C] flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#7A4B2B] min-w-0">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="leading-snug">Bonus tip coins &amp; smoother batter!</span>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            className="min-h-[44px] px-4 rounded-xl bg-[#2B1D16] hover:bg-[#3F2B21] text-[#FFFDF8] text-xs font-extrabold shadow-sm shrink-0 cursor-pointer active:scale-[0.98] transition-all"
          >
            Start Mixing
          </button>
        </div>
      </div>
    </div>
  );
};
