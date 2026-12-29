import React, { useEffect, useRef } from 'react';
import { Camera, Smartphone } from 'lucide-react';
import { FROSTINGS, INSCRIPTION_INKS, RECIPES } from '../game/recipes';
import {
  drawDecoratedCakeTopDown,
  getPastryDecorZones,
  getPastryVisualKind,
  TURNTABLE_CENTER,
} from '../game/renderer';
import {
  CakeInscription,
  FrostingId,
  FrostingDot,
  PlacedTopping,
  RecipeId,
  RequiredTopping,
} from '../game/types';

interface ReferencePhotoCardProps {
  recipeId: RecipeId;
  frostingId: FrostingId;
  toppings: RequiredTopping[];
  inscription?: string;
  source?: 'phone_message' | 'in_shop';
  compact?: boolean;
  onExpand?: () => void;
}

function buildReferencePreviewData(
  recipeId: RecipeId,
  frostingId: FrostingId,
  toppings: RequiredTopping[],
  inscriptionText?: string
): {
  dots: FrostingDot[];
  placed: PlacedTopping[];
  inscription: CakeInscription | null;
} {
  const recipe = RECIPES[recipeId];
  const f = FROSTINGS[frostingId];
  const kind = getPastryVisualKind(recipe);
  const zones = getPastryDecorZones(recipe);
  const dots: FrostingDot[] = [];

  if (kind === 'croissants') {
    for (const z of zones) {
      const steps = 16;
      for (let i = 0; i < steps; i++) {
        const u = i / (steps - 1) - 0.5;
        const zigzag = Math.sin(i * 1.45) * (z.ry * 0.42);
        const rot = z.rot ?? 0;
        const bx = u * (z.rx * 1.38);
        const by = zigzag;
        const lx = z.lx + bx * Math.cos(rot) - by * Math.sin(rot);
        const ly = z.ly + bx * Math.sin(rot) + by * Math.cos(rot);
        dots.push({
          lx,
          ly,
          color: f.color,
          highlight: f.highlight,
          shadow: f.shadow,
          radius: 9.5,
          frostingId: f.id,
        });
      }
    }
  } else if (kind === 'cookies' || kind === 'cupcakes') {
    for (const z of zones) {
      const maxR = Math.max(12, z.rx - 13);
      const pts = 22;
      for (let i = 0; i < pts; i++) {
        const t = i / (pts - 1);
        const r = t * maxR;
        const a = t * Math.PI * 5.5;
        dots.push({
          lx: z.lx + Math.cos(a) * r,
          ly: z.ly + Math.sin(a) * r,
          color: f.color,
          highlight: f.highlight,
          shadow: f.shadow,
          radius: kind === 'cookies' ? 14 : 15.5,
          frostingId: f.id,
        });
      }
    }
  } else if (kind === 'tea_cake') {
    // Artisan zig-zag glaze across the rectangular Dry Tea Cake loaf
    const steps = 42;
    for (let i = 0; i < steps; i++) {
      const u = i / (steps - 1) - 0.5;
      dots.push({
        lx: u * 252,
        ly: Math.sin(i * 1.15) * 44,
        color: f.color,
        highlight: f.highlight,
        shadow: f.shadow,
        radius: 13.5,
        frostingId: f.id,
      });
    }
  } else {
    const z = zones[0];
    const maxR = Math.max(60, z.rx - 20);
    const totalPoints = 108;
    for (let i = 0; i < totalPoints; i++) {
      const t = i / (totalPoints - 1);
      const r = t * maxR;
      const a = t * Math.PI * 10.5;
      dots.push({
        lx: z.lx + Math.cos(a) * r,
        ly: z.ly + Math.sin(a) * r,
        color: f.color,
        highlight: f.highlight,
        shadow: f.shadow,
        radius: 22,
        frostingId: f.id,
      });
    }
  }

  // Place requested toppings neatly along outer perimeter (leaving room for inscription on cakes!)
  const placed: PlacedTopping[] = [];
  const flatToppings: RequiredTopping['id'][] = [];
  for (const req of toppings) {
    for (let c = 0; c < req.count; c++) {
      flatToppings.push(req.id);
    }
  }

  const isTray = kind === 'cookies' || kind === 'croissants' || kind === 'cupcakes';
  flatToppings.forEach((tid, idx) => {
    if (isTray) {
      const z = zones[idx % zones.length];
      const offsetA = idx * 1.8;
      const offsetR = idx >= zones.length ? 12 : 0;
      placed.push({
        id: tid,
        lx: z.lx + Math.cos(offsetA) * offsetR,
        ly: z.ly + Math.sin(offsetA) * offsetR,
        rot: ((idx % 3) - 1) * 0.16,
        scale: 1,
        seed: idx * 0.37,
      });
    } else if (kind === 'tea_cake') {
      const frac = flatToppings.length <= 1 ? 0.5 : idx / (flatToppings.length - 1);
      placed.push({
        id: tid,
        lx: -102 + frac * 204,
        ly: (idx % 2 === 0 ? -1 : 1) * (inscriptionText ? 42 : 22),
        rot: ((idx % 3) - 1) * 0.15,
        scale: 0.92,
        seed: idx * 0.39,
      });
    } else {
      const angle = (idx / Math.max(1, flatToppings.length)) * Math.PI * 2 - Math.PI / 2;
      const ringR = inscriptionText ? 102 : 78;
      placed.push({
        id: tid,
        lx: Math.cos(angle) * ringR,
        ly: Math.sin(angle) * ringR,
        rot: ((idx % 3) - 1) * 0.18,
        scale: 1,
        seed: idx * 0.41,
      });
    }
  });

  let inscription: CakeInscription | null = null;
  if (inscriptionText && inscriptionText.trim().length > 0) {
    const inkId = frostingId === 'chocolate' ? 'white_icing' : 'chocolate';
    const ink = INSCRIPTION_INKS[inkId];
    inscription = {
      text: inscriptionText.trim(),
      inkId,
      color: ink.color,
      highlight: ink.highlight,
      shadow: ink.shadow,
    };
  }

  return { dots, placed, inscription };
}

export const ReferencePhotoCard: React.FC<ReferencePhotoCardProps> = ({
  recipeId,
  frostingId,
  toppings,
  inscription,
  source = 'in_shop',
  compact = false,
  onExpand,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = compact ? 160 : 240;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Warm tabletop studio photo backdrop (like a real customer photo snapped at a patisserie)
    const bg = ctx.createRadialGradient(size * 0.35, size * 0.3, 12, size * 0.5, size * 0.5, size * 0.72);
    bg.addColorStop(0, '#FBF6EE');
    bg.addColorStop(0.7, '#E8DAC6');
    bg.addColorStop(1, '#CEB99D');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Subtle wooden/porcelain surface plate behind pastry
    const recipe = RECIPES[recipeId];
    const kind = getPastryVisualKind(recipe);
    const isTray =
      kind === 'cookies' ||
      kind === 'croissants' ||
      kind === 'cupcakes' ||
      kind === 'tea_cake';

    ctx.save();
    ctx.translate(size / 2, size / 2);
    const scale = isTray ? size / 390 : size / 355;
    ctx.scale(scale, scale);

    if (isTray) {
      ctx.fillStyle = kind === 'cupcakes' ? '#FAF6EE' : '#73482B';
      ctx.beginPath();
      ctx.roundRect(-182, -154, 364, 308, 22);
      ctx.fill();
      if (kind !== 'cupcakes') {
        ctx.fillStyle = '#F7EFE0';
        ctx.beginPath();
        ctx.roundRect(-166, -138, 332, 276, 10);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 168, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#C9964C';
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    const { dots, placed, inscription: insObj } = buildReferencePreviewData(
      recipeId,
      frostingId,
      toppings,
      inscription
    );

    drawDecoratedCakeTopDown(
      ctx,
      recipe,
      0.7,
      TURNTABLE_CENTER.cakeRadius,
      dots,
      placed,
      0,
      insObj
    );
    ctx.restore();

    // Soft photographic vignette
    const vig = ctx.createRadialGradient(size / 2, size / 2, size * 0.32, size / 2, size / 2, size * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(34, 18, 8, 0.14)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, size, size);

    ctx.restore();
  }, [recipeId, frostingId, toppings, inscription, compact]);

  const isPhone = source === 'phone_message';

  if (compact) {
    return (
      <button
        type="button"
        onClick={onExpand}
        title="Tap to inspect customer's reference photo"
        className="group relative flex items-center gap-2 rounded-xl bg-[#FFFDF8] border border-[#D8C1A5] p-1.5 shadow-md hover:border-[#C23658] transition-all cursor-pointer text-left"
      >
        <canvas
          ref={canvasRef}
          className="w-14 h-14 rounded-lg object-cover shrink-0 border border-[#E5D3BC]"
        />
        <div className="min-w-0 pr-1">
          <div className="flex items-center gap-1 text-[10px] font-bold text-[#9A5A3A]">
            {isPhone ? <Smartphone className="w-3 h-3 shrink-0" /> : <Camera className="w-3 h-3 shrink-0" />}
            <span className="truncate">{isPhone ? 'Phone Photo' : 'Ref Photo'}</span>
          </div>
          <div className="text-[11px] font-bold text-[#2B1D16] leading-tight mt-0.5">
            Match Design
          </div>
          {inscription && (
            <div className="text-[10px] italic text-[#C23658] truncate max-w-[92px]">
              “{inscription}”
            </div>
          )}
        </div>
      </button>
    );
  }

  return (
    <div className="rounded-xl bg-[#FAF4EB] border border-[#DEC9AD] p-2.5 shadow-sm">
      <div className="flex items-center justify-between gap-2 mb-2 text-[11px] font-semibold text-[#6A4A35]">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          {isPhone ? (
            <Smartphone className="w-3.5 h-3.5 text-[#C23658] shrink-0" />
          ) : (
            <Camera className="w-3.5 h-3.5 text-[#9A5A3A] shrink-0" />
          )}
          <span className="truncate">
            {isPhone ? 'Photo sent to Fafa Bakery' : 'Customer showing reference photo'}
          </span>
        </span>
        <span className="text-[10px] font-mono-num text-[#1F8A5B] shrink-0">+18c Match</span>
      </div>
      <div className="flex items-center gap-3">
        <canvas
          ref={canvasRef}
          className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg border-2 border-white shadow-sm shrink-0"
        />
        <div className="min-w-0 flex-1 space-y-1 text-xs text-[#4D3628]">
          <p className="font-semibold text-[#2B1D16] leading-snug">
            “Please make it look just like this picture!”
          </p>
          <p className="text-[11px] text-[#7A5D4B]">
            {FROSTINGS[frostingId].name} frosting · {RECIPES[recipeId].name}
          </p>
          {inscription && (
            <p className="text-[11px] font-semibold text-[#C23658]">
              Write on top: “{inscription}”
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
