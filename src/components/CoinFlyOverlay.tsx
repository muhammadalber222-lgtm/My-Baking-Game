import React, { useEffect, useState } from 'react';

export interface CoinBurstEvent {
  id: number;
  amount: number;
}

interface FlyingCoin {
  key: string;
  startX: number;
  startY: number;
  midX: number;
  midY: number;
  endX: number;
  endY: number;
  delayMs: number;
}

interface CoinFlyOverlayProps {
  burst: CoinBurstEvent | null;
  onArrive?: () => void;
}

/**
 * Lightweight, pointer-events-none overlay that arcs earned coins from the bakery counter
 * into whichever Coins pill ([data-coin-pill="true"]) is currently visible on screen.
 */
export const CoinFlyOverlay: React.FC<CoinFlyOverlayProps> = ({ burst, onArrive }) => {
  const [coins, setCoins] = useState<FlyingCoin[]>([]);

  useEffect(() => {
    if (!burst || burst.amount <= 0) return;

    const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 760;

    // Locate the active visible Coins pill in HubOverlay or GameHUD
    let targetX = Math.min(115, vw * 0.28);
    let targetY = 34;
    if (typeof document !== 'undefined') {
      const candidates = Array.from(document.querySelectorAll<HTMLElement>('[data-coin-pill="true"]'));
      for (const el of candidates) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          targetX = rect.left + Math.min(36, rect.width * 0.3);
          targetY = rect.top + rect.height * 0.5;
          break;
        }
      }
    }

    const count = Math.max(4, Math.min(9, Math.round(burst.amount / 12) + 3));
    const originX = vw * 0.5;
    const originY = vh * 0.56;

    const nextCoins: FlyingCoin[] = Array.from({ length: count }, (_, idx) => {
      const spreadX = (idx - (count - 1) / 2) * 26 + ((idx % 2 === 0 ? 1 : -1) * 8);
      const spreadY = ((idx % 3) - 1) * 16;
      const sx = originX + spreadX;
      const sy = originY + spreadY;
      // Graceful upward curve midpoint toward top-left Coins pill
      const mx = (sx + targetX) * 0.5 + (idx % 2 === 0 ? -36 : 24);
      const my = Math.min(sy, targetY) - 48 - (idx % 3) * 14;
      return {
        key: `${burst.id}-${idx}`,
        startX: sx,
        startY: sy,
        midX: mx,
        midY: my,
        endX: targetX,
        endY: targetY,
        delayMs: idx * 45,
      };
    });

    setCoins(nextCoins);

    const arriveTimer = window.setTimeout(() => {
      onArrive?.();
    }, 520);

    const clearTimer = window.setTimeout(() => {
      setCoins([]);
    }, 980);

    return () => {
      window.clearTimeout(arriveTimer);
      window.clearTimeout(clearTimer);
    };
  }, [burst, onArrive]);

  if (coins.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
    >
      {coins.map((c) => (
        <span
          key={c.key}
          className="coin-fly-token fixed top-0 left-0 w-6 h-6 rounded-full flex items-center justify-center bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#B45309] border border-[#FFFBEB] shadow-md text-[11px] font-black text-[#78350F]"
          style={
            {
              '--coin-sx': `${c.startX}px`,
              '--coin-sy': `${c.startY}px`,
              '--coin-mx': `${c.midX}px`,
              '--coin-my': `${c.midY}px`,
              '--coin-ex': `${c.endX}px`,
              '--coin-ey': `${c.endY}px`,
              animationDelay: `${c.delayMs}ms`,
            } as React.CSSProperties
          }
        >
          $
        </span>
      ))}
    </div>
  );
};
