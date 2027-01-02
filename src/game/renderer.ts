import { getDisplayIngredient } from './dietary';
import { PET_RECIPES } from './petsAndStaff';
import { FROSTINGS, INGREDIENTS, TOPPINGS, TOPPING_ORDER } from './recipes';
import { BAKERY_THEMES, BakeryThemeDef } from './themes';
import {
  BakeryThemeId,
  CakeInscription,
  ChocolateOptionId,
  CounterStyleId,
  CustomerOrder,
  CustomerProfile,
  DairyFreeBaseId,
  DragItem,
  SafeFlourId,
  FestivalId,
  FrostingDot,
  FrostingId,
  GamePhase,
  IngredientId,
  KitchenActorState,
  LightingAccentId,
  MoodTimeId,
  Particle,
  PetOrder,
  PlacedTopping,
  RecipeDef,
  ScoreBreakdown,
  ShiftEventId,
  ToppingId,
  VenueId,
  WaitingCustomer,
  WallpaperId,
} from './types';
import { VENUES, WALLPAPERS } from './worlds';

export const VIRTUAL_W = 1280;
export const VIRTUAL_H = 720;

export interface SceneBubble {
  id: number;
  x: number;
  y: number;
  text: string;
  tone: 'warm' | 'happy' | 'urgent' | 'pet';
  life: number;
  maxLife: number;
}

export interface RenderState {
  time: number;
  phase: GamePhase;
  themeId: BakeryThemeId;
  venueId: VenueId;
  festivalId: FestivalId;
  wallpaperId: WallpaperId;
  moodTime: MoodTimeId;
  counterStyleId: CounterStyleId;
  lightingAccentId: LightingAccentId;
  feverActive: boolean;
  incomingCallRinging: boolean;
  propBounce?: {
    cake: number;
    phone: number;
    petStall: number;
    shelf: number;
    window: number;
    booth: number;
    boothSeatIdx: number;
  };
  actorBounce?: Record<string, number>;
  sceneBubbles?: SceneBubble[];
  waitingCustomers: WaitingCustomer[];
  order: CustomerOrder | null;
  recipe: RecipeDef;
  mixerLevel: number;
  ovenLevel: number;
  patienceLevel?: number;
  gfKitLevel?: number;
  petCounterLevel?: number;
  // Prep & mix
  ingredients: DragItem[];
  ingredientsAdded: IngredientId[];
  whisk: DragItem;
  whiskActive: boolean;
  smoothness: number; // 0..100
  batterAngle: number;
  eggCrackEffect: { active: boolean; progress: number; x: number; y: number };
  pourStreamEffect: { active: boolean; color: string; x: number; y: number; timer: number };
  prepGlutenFree?: boolean;
  prepDairyFree?: boolean;
  cleanPanVerified?: boolean;
  prepSafeFlour?: SafeFlourId;
  prepDairyFreeBase?: DairyFreeBaseId;
  prepChocolateOption?: ChocolateOptionId;
  // Pour
  pourBowl: DragItem;
  pourProgress: number; // 0..100
  isPouringBatter: boolean;
  // Bake
  ovenPan: DragItem;
  panInOven: boolean;
  ovenDoorClosed: boolean;
  ovenDoorAnim: number; // 0 = open, 1 = closed
  ovenTemp: 0 | 160 | 180 | 200;
  bakeProgress: number; // 0..1.35
  bakingActive: boolean;
  bakeFinished: boolean;
  bakeTimerSec: number;
  // Decorate
  turntableAngle: number;
  activeTool: 'pipe' | 'topping' | 'write';
  selectedFrosting: FrostingId;
  selectedTopping: ToppingId | null;
  frostingDots: FrostingDot[];
  placedToppings: PlacedTopping[];
  inscription: CakeInscription | null;
  draggingTopping: { id: ToppingId; x: number; y: number } | null;
  pointerX: number;
  pointerY: number;
  pointerDown: boolean;
  // Serve
  score: ScoreBreakdown | null;
  // Particles
  particles: Particle[];
  // Shift events, Pet Treats Counter & Walking Staff
  shiftEvent: ShiftEventId;
  petOrders: PetOrder[];
  kitchenActors: KitchenActorState[];
  // Visible virtual horizontal bounds for viewport-aware nameplate/pill clamping (mobile & desktop)
  visibleMinX?: number;
  visibleMaxX?: number;
}

// Performance Safeguard: Single reusable offscreen canvas cache for static wall/tile & rich wood-grain counter layers.
// Eliminates hundreds of per-frame pattern/plank draw calls on 360px-430px mobile GPUs with zero texture memory spikes.
interface StaticLayerCache {
  key: string;
  canvas: HTMLCanvasElement;
}
let cachedWallLayer: StaticLayerCache | null = null;
let cachedCounterLayer: StaticLayerCache | null = null;

function getOrBuildStaticLayer(
  slot: 'wall' | 'counter',
  key: string,
  w: number,
  h: number,
  painter: (offCtx: CanvasRenderingContext2D) => void
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const existing = slot === 'wall' ? cachedWallLayer : cachedCounterLayer;
  if (existing && existing.key === key && existing.canvas.width === w && existing.canvas.height === h) {
    return existing.canvas;
  }
  const canvas = existing?.canvas ?? document.createElement('canvas');
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const offCtx = canvas.getContext('2d');
  if (!offCtx) return null;
  offCtx.clearRect(0, 0, w, h);
  painter(offCtx);
  const next: StaticLayerCache = { key, canvas };
  if (slot === 'wall') cachedWallLayer = next;
  else cachedCounterLayer = next;
  return canvas;
}

// Naturalistic human blink helper: brief ~135ms blink every ~3.8-4.5s (irregular per-character cadence)
function isNaturalBlink(time: number, seed: number): boolean {
  const period = 3.7 + (Math.abs(Math.sin(seed * 4.3)) * 1.3);
  const phase = (time + seed * 1.73) % period;
  return phase > period - 0.135;
}

// Color utilities
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function lerpColor(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const b = Math.round(b1 + (b2 - b1) * clamped);
  return `rgb(${r}, ${g}, ${b})`;
}

export function getBakedCrustColor(recipe: RecipeDef, bakeProgress: number): string {
  if (bakeProgress <= 0.38) {
    return lerpColor(recipe.batterColorMixed, recipe.bakedColorLight, bakeProgress / 0.38);
  }
  if (bakeProgress <= 0.72) {
    return lerpColor(recipe.bakedColorLight, recipe.bakedColorPerfect, (bakeProgress - 0.38) / 0.34);
  }
  if (bakeProgress <= 1.0) {
    return lerpColor(recipe.bakedColorPerfect, recipe.bakedColorDark, (bakeProgress - 0.72) / 0.28);
  }
  return lerpColor(recipe.bakedColorDark, '#1B1412', Math.min(1, (bakeProgress - 1.0) / 0.3));
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

// Layout geometry constants shared with engine
export const BOWL_CENTER = { x: 640, y: 455, rx: 145, ry: 82 };
export const POUR_MOLD_CENTER = { x: 740, y: 505, rx: 155, ry: 88 };
export const OVEN_RECT = { x: 420, y: 155, w: 460, h: 410 };
export const OVEN_CHAMBER = { x: 465, y: 275, w: 370, h: 225 };
export const OVEN_HANDLE = { x: 550, y: 288, w: 200, h: 28 };
export const OVEN_DIAL = { x: 540, y: 210, r: 34 };
export const TURNTABLE_CENTER = { x: 550, y: 405, cakeRadius: 150, standRadius: 195 };

export type PastryVisualKind =
  | 'cookies'
  | 'croissants'
  | 'cupcakes'
  | 'tea_cake'
  | 'pudding'
  | 'tart'
  | 'cake';

export interface PastryDecorZone {
  lx: number;
  ly: number;
  rx: number;
  ry: number;
  rot?: number;
}

export function getPastryVisualKind(recipe: RecipeDef): PastryVisualKind {
  if (recipe.id === 'butter_croissant') return 'croissants';
  if (recipe.id === 'caramel_pudding') return 'pudding';
  if (recipe.id === 'dry_pound_cake') return 'tea_cake';
  if (recipe.mold === 'cookie_sheet') return 'cookies';
  if (recipe.mold === 'cupcake_tin') return 'cupcakes';
  if (recipe.mold === 'tart_tin') return 'tart';
  return 'cake';
}

export function getPastryShortNoun(recipe: RecipeDef): string {
  const kind = getPastryVisualKind(recipe);
  if (kind === 'cookies') return 'Cookies';
  if (kind === 'croissants') return 'Croissants';
  if (kind === 'cupcakes') return recipe.id === 'chocolate_muffin' ? 'Muffins' : 'Cupcakes';
  if (kind === 'tea_cake') return 'Tea Cake';
  if (kind === 'pudding') return 'Pudding';
  if (kind === 'tart') return 'Tart';
  return 'Cake';
}

export function getPastryDecorZones(recipe: RecipeDef): PastryDecorZone[] {
  const kind = getPastryVisualKind(recipe);
  if (kind === 'cookies') {
    return [
      { lx: -84, ly: -64, rx: 50, ry: 48 },
      { lx: 84, ly: -64, rx: 50, ry: 48 },
      { lx: 0, ly: 0, rx: 52, ry: 50 },
      { lx: -84, ly: 64, rx: 50, ry: 48 },
      { lx: 84, ly: 64, rx: 50, ry: 48 },
    ];
  }
  if (kind === 'croissants') {
    return [
      { lx: -72, ly: -62, rx: 66, ry: 40, rot: -0.16 },
      { lx: 72, ly: -62, rx: 66, ry: 40, rot: 0.14 },
      { lx: -72, ly: 62, rx: 66, ry: 40, rot: 0.14 },
      { lx: 72, ly: 62, rx: 66, ry: 40, rot: -0.16 },
    ];
  }
  if (kind === 'cupcakes') {
    return [
      { lx: -96, ly: -56, rx: 45, ry: 45 },
      { lx: 0, ly: -56, rx: 45, ry: 45 },
      { lx: 96, ly: -56, rx: 45, ry: 45 },
      { lx: -96, ly: 56, rx: 45, ry: 45 },
      { lx: 0, ly: 56, rx: 45, ry: 45 },
      { lx: 96, ly: 56, rx: 45, ry: 45 },
    ];
  }
  if (kind === 'tea_cake') {
    // Classic Rectangular Dry Tea Cake Loaf (292x156 top footprint)
    return [{ lx: 0, ly: 0, rx: 146, ry: 78 }];
  }
  if (kind === 'pudding') {
    return [{ lx: 0, ly: 0, rx: 112, ry: 112 }];
  }
  if (kind === 'tart') {
    return [{ lx: 0, ly: 0, rx: 144, ry: 144 }];
  }
  return [{ lx: 0, ly: 0, rx: TURNTABLE_CENTER.cakeRadius, ry: TURNTABLE_CENTER.cakeRadius }];
}

export function isLocalPointOnPastry(
  recipe: RecipeDef,
  lx: number,
  ly: number,
  pad = 4
): boolean {
  const kind = getPastryVisualKind(recipe);
  const zones = getPastryDecorZones(recipe);
  if (kind === 'tea_cake') {
    const z = zones[0];
    return Math.abs(lx - z.lx) <= z.rx + pad && Math.abs(ly - z.ly) <= z.ry + pad;
  }
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const dx = lx - z.lx;
    const dy = ly - z.ly;
    const rot = -(z.rot ?? 0);
    const rx = dx * Math.cos(rot) - dy * Math.sin(rot);
    const ry = dx * Math.sin(rot) + dy * Math.cos(rot);
    const ex = Math.max(8, z.rx + pad);
    const ey = Math.max(8, z.ry + pad);
    if ((rx * rx) / (ex * ex) + (ry * ry) / (ey * ey) <= 1) {
      return true;
    }
  }
  return false;
}

export function getToppingTrayPos(index: number): { x: number; y: number } {
  // 8 topping ramekins arranged cleanly in a 2-column × 4-row organizer rack on the right
  const col = index % 2;
  const row = Math.floor(index / 2);
  return {
    x: 978 + col * 144,
    y: 204 + row * 106,
  };
}

export function renderGame(ctx: CanvasRenderingContext2D, state: RenderState): void {
  ctx.save();
  const theme = BAKERY_THEMES[state.themeId] ?? BAKERY_THEMES.sakura_cafe;
  const isKitchenPhase =
    state.phase === 'PREP_MIX' ||
    state.phase === 'POUR' ||
    state.phase === 'BAKE' ||
    state.phase === 'DECORATE';

  if (isKitchenPhase) {
    // Authorized Staff-Only Commercial Kitchen — ZERO customers visible inside!
    drawCleanKitchenBackdrop(
      ctx,
      state.time,
      state.phase,
      theme,
      state.venueId,
      state.wallpaperId,
      state.counterStyleId,
      state.moodTime
    );
  } else {
    // Front café / restaurant / mall lounge + wallpapers + global festivals + 6-seat waiting area
    drawBakeryBackdrop(
      ctx,
      state.time,
      state.phase,
      theme,
      state.venueId,
      state.festivalId,
      state.wallpaperId,
      state.waitingCustomers,
      state.moodTime,
      state.counterStyleId,
      state.lightingAccentId,
      state.propBounce,
      state.visibleMinX ?? 0,
      state.visibleMaxX ?? VIRTUAL_W
    );
  }

  // Lifelike Head Chef & hired staff standing naturally behind the service counter (y <= 436)
  if (!isKitchenPhase) {
    drawKitchenActors(ctx, state.time, state.kitchenActors, state.actorBounce);
  }

  switch (state.phase) {
    case 'HUB':
      drawHubDisplayCounter(
        ctx,
        state.time,
        state.propBounce?.cake ?? 0
      );
      break;
    case 'ORDER':
      drawOrderCounterScene(ctx, state);
      break;
    case 'PREP_MIX':
      drawPrepMixScene(ctx, state);
      break;
    case 'POUR':
      drawPourScene(ctx, state);
      break;
    case 'BAKE':
      drawBakeScene(ctx, state);
      break;
    case 'DECORATE':
      drawDecorateScene(ctx, state);
      break;
    case 'SERVE':
      drawServeScene(ctx, state);
      break;
  }

  // Artisanal Walnut & Carrara Marble Pet Treats Counter in foreground left under the bakery window (HUB only so ORDER/SERVE customer stays unobstructed)
  if (!isKitchenPhase) {
    const vMinX = state.visibleMinX ?? 0;
    const vMaxX = state.visibleMaxX ?? VIRTUAL_W;
    if (state.phase === 'HUB') {
      drawPetTreatsCounter(
        ctx,
        state.time,
        state.petOrders,
        state.propBounce?.petStall ?? 0,
        state.moodTime,
        state.petCounterLevel ?? 1
      );
    }
    // Render crisp staff nameplates above counter lips so they stay legible, non-colliding & clamped inside viewport
    drawKitchenActorBadges(ctx, state.kitchenActors, vMinX, vMaxX);
    if (state.phase === 'HUB') {
      drawStationStatusIndicators(ctx, state, vMinX, vMaxX);
    }
    if (state.sceneBubbles && state.sceneBubbles.length > 0) {
      drawSceneBubbles(ctx, state.sceneBubbles, vMinX, vMaxX);
    }
  }

  // Shift Event atmospheric tint (Warm Lamp golden glow / Rush Hour energetic rose-gold pulse)
  if (state.shiftEvent === 'warm_lamp') {
    const lampGrad = ctx.createRadialGradient(VIRTUAL_W / 2, 0, 40, VIRTUAL_W / 2, 240, VIRTUAL_W * 0.65);
    lampGrad.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
    lampGrad.addColorStop(1, 'rgba(251, 146, 60, 0.04)');
    ctx.fillStyle = lampGrad;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
  } else if (state.shiftEvent === 'rush_hour') {
    const rushPulse = 0.12 + Math.sin(state.time * 6) * 0.05;
    const rushGrad = ctx.createRadialGradient(
      VIRTUAL_W / 2,
      VIRTUAL_H / 2,
      VIRTUAL_W * 0.34,
      VIRTUAL_W / 2,
      VIRTUAL_H / 2,
      VIRTUAL_W * 0.64
    );
    rushGrad.addColorStop(0, 'rgba(244, 63, 94, 0)');
    rushGrad.addColorStop(1, `rgba(244, 63, 94, ${rushPulse.toFixed(3)})`);
    ctx.fillStyle = rushGrad;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
  }

  // Fever Mode glowing warm golden bakery aura around viewport edges
  if (state.feverActive) {
    const pulse = 0.2 + Math.sin(state.time * 4.5) * 0.08;
    const aura = ctx.createRadialGradient(
      VIRTUAL_W / 2,
      VIRTUAL_H / 2,
      VIRTUAL_W * 0.28,
      VIRTUAL_W / 2,
      VIRTUAL_H / 2,
      VIRTUAL_W * 0.62
    );
    aura.addColorStop(0, 'rgba(251, 191, 36, 0)');
    aura.addColorStop(1, `rgba(245, 158, 11, ${pulse.toFixed(3)})`);
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
  }

  // Render crisp particles on top
  drawParticles(ctx, state.particles);
  ctx.restore();
}

function drawWallpaperPattern(
  ctx: CanvasRenderingContext2D,
  wallpaperId: WallpaperId,
  theme: BakeryThemeDef
): void {
  const wp = WALLPAPERS[wallpaperId] ?? WALLPAPERS.classic_stripe;
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 445);
  const topTint = theme.isNight
    ? lerpColor(wp.baseColor, theme.wallTop, 0.55)
    : lerpColor(wp.baseColor, theme.wallTop, 0.22);
  const botTint = theme.isNight
    ? lerpColor(wp.baseColor, theme.wallBottom, 0.55)
    : lerpColor(wp.baseColor, theme.wallBottom, 0.2);
  wallGrad.addColorStop(0, topTint);
  wallGrad.addColorStop(1, botTint);
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, VIRTUAL_W, 460);

  ctx.save();
  if (wallpaperId === 'classic_stripe') {
    ctx.fillStyle = wp.patternColor;
    for (let x = 0; x < VIRTUAL_W; x += 56) {
      ctx.fillRect(x, 0, 26, 445);
    }
  } else if (wallpaperId === 'floral_rose') {
    ctx.strokeStyle = wp.patternColor;
    ctx.lineWidth = 1.5;
    for (let x = -40; x < VIRTUAL_W + 40; x += 72) {
      for (let y = 20; y < 440; y += 72) {
        ctx.beginPath();
        ctx.moveTo(x, y - 34);
        ctx.lineTo(x + 34, y);
        ctx.lineTo(x, y + 34);
        ctx.lineTo(x - 34, y);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = 'rgba(226, 91, 132, 0.17)';
        ctx.beginPath();
        ctx.arc(x, y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(92, 166, 118, 0.16)';
        ctx.beginPath();
        ctx.ellipse(x + 8, y + 4, 5, 2.5, 0.5, 0, Math.PI * 2);
        ctx.ellipse(x - 8, y + 4, 5, 2.5, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (wallpaperId === 'royal_damask') {
    ctx.strokeStyle = wp.patternColor;
    ctx.lineWidth = 1.8;
    for (let x = 36; x < VIRTUAL_W; x += 84) {
      for (let y = 44; y < 430; y += 84) {
        ctx.beginPath();
        ctx.moveTo(x, y - 22);
        ctx.quadraticCurveTo(x + 18, y, x, y + 22);
        ctx.quadraticCurveTo(x - 18, y, x, y - 22);
        ctx.stroke();
        ctx.fillStyle = 'rgba(196, 152, 72, 0.16)';
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (wallpaperId === 'terracotta_tile') {
    ctx.strokeStyle = wp.patternColor;
    ctx.lineWidth = 2;
    for (let row = 0; row < 10; row++) {
      const y = row * 48;
      const offset = (row % 2) * 32;
      for (let x = -32 + offset; x < VIRTUAL_W + 40; x += 64) {
        ctx.beginPath();
        ctx.arc(x, y + 48, 30, Math.PI, 0);
        ctx.stroke();
      }
    }
  } else if (wallpaperId === 'sage_botanical') {
    ctx.fillStyle = wp.patternColor;
    for (let x = 28; x < VIRTUAL_W; x += 78) {
      for (let y = 32; y < 430; y += 78) {
        ctx.beginPath();
        ctx.ellipse(x - 8, y, 5, 13, -0.45, 0, Math.PI * 2);
        ctx.ellipse(x + 8, y + 5, 5, 13, 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (wallpaperId === 'starry_velvet') {
    for (let i = 0; i < 64; i++) {
      const sx = (i * 73 + 29) % VIRTUAL_W;
      const sy = (i * 47 + 19) % 415;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(252, 211, 77, 0.45)' : 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 2.6 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (wallpaperId === 'marble_gold') {
    ctx.strokeStyle = wp.patternColor;
    ctx.lineWidth = 2.2;
    for (let v = 0; v < 7; v++) {
      const sy = 36 + v * 60;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(320, sy + (v % 2 === 0 ? 28 : -24), 840, sy + (v % 2 === 0 ? -22 : 30), VIRTUAL_W, sy + 10);
      ctx.stroke();
    }
  } else if (wallpaperId === 'warm_brick') {
    ctx.strokeStyle = wp.patternColor;
    ctx.lineWidth = 2;
    for (let row = 0; row < 14; row++) {
      const y = row * 32;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIRTUAL_W, y);
      ctx.stroke();
      const offset = (row % 2) * 44;
      for (let x = -44 + offset; x < VIRTUAL_W; x += 88) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 32);
        ctx.stroke();
      }
    }
  } else if (wallpaperId === 'classic_cream') {
    ctx.fillStyle = wp.patternColor;
    for (let x = 0; x < VIRTUAL_W; x += 48) {
      ctx.fillRect(x, 0, 20, 445);
    }
    ctx.fillStyle = 'rgba(217, 179, 130, 0.28)';
    for (let x = 34; x < VIRTUAL_W; x += 48) {
      for (let y = 30; y < 430; y += 54) {
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (wallpaperId === 'pastel_pink') {
    ctx.fillStyle = wp.patternColor;
    for (let x = 0; x < VIRTUAL_W; x += 56) {
      ctx.fillRect(x, 0, 24, 445);
    }
    ctx.strokeStyle = 'rgba(226, 91, 132, 0.2)';
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 9; row++) {
      const y = 32 + row * 50;
      for (let x = 28; x < VIRTUAL_W; x += 56) {
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI);
        ctx.stroke();
      }
    }
  } else if (wallpaperId === 'cozy_cocoa') {
    ctx.fillStyle = wp.patternColor;
    for (let x = 0; x < VIRTUAL_W; x += 72) {
      ctx.fillRect(x, 0, 32, 445);
    }
    ctx.strokeStyle = 'rgba(245, 203, 148, 0.14)';
    ctx.lineWidth = 1.8;
    for (let x = 36; x < VIRTUAL_W; x += 72) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 445);
      ctx.stroke();
    }
  } else if (wallpaperId === 'mint_fresh') {
    ctx.fillStyle = wp.patternColor;
    for (let x = 0; x < VIRTUAL_W; x += 52) {
      ctx.fillRect(x, 0, 22, 445);
    }
    ctx.fillStyle = 'rgba(72, 169, 132, 0.16)';
    for (let x = 36; x < VIRTUAL_W; x += 64) {
      for (let y = 38; y < 430; y += 64) {
        ctx.beginPath();
        ctx.ellipse(x, y, 5, 9, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawFestivalDecorations(
  ctx: CanvasRenderingContext2D,
  time: number,
  festivalId: FestivalId
): void {
  if (festivalId === 'everyday') return;
  ctx.save();

  if (festivalId === 'christmas') {
    // Festive evergreen garland draped across top + twinkling red/gold/green fairy bulbs
    ctx.strokeStyle = '#1E6B42';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 44);
    for (let sx = 0; sx <= VIRTUAL_W; sx += 160) {
      ctx.quadraticCurveTo(sx + 80, 82, sx + 160, 44);
    }
    ctx.stroke();
    // Red ribbon bows & twinkling bulbs
    for (let i = 0; i < 16; i++) {
      const bx = 40 + i * 80;
      const segT = ((bx % 160) / 160) * 2 - 1;
      const by = 44 + (1 - segT * segT) * 20;
      const bulbColors = ['#EF4444', '#FCD34D', '#34D399', '#FFFFFF'];
      const pulse = 0.65 + Math.sin(time * 3.2 + i * 1.1) * 0.35;
      ctx.fillStyle = bulbColors[i % bulbColors.length];
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(bx, by + 6, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Decorated Christmas Tree resting neatly on the far-left floor corner (clear of window at x=120!)
    const tx = 54;
    const ty = 432;
    ctx.fillStyle = '#5A3622';
    ctx.fillRect(tx - 8, ty - 20, 16, 22);
    const tiers = [
      { y: ty - 18, w: 44, h: 46 },
      { y: ty - 50, w: 36, h: 42 },
      { y: ty - 80, w: 28, h: 38 },
    ];
    tiers.forEach((t) => {
      ctx.fillStyle = '#186A3B';
      ctx.beginPath();
      ctx.moveTo(tx, t.y - t.h);
      ctx.lineTo(tx - t.w, t.y);
      ctx.lineTo(tx + t.w, t.y);
      ctx.closePath();
      ctx.fill();
    });
    // Tree ornaments & golden topper star
    const orns = [
      [-14, -30, '#E11D48'], [14, -34, '#F59E0B'], [0, -48, '#38BDF8'],
      [-11, -64, '#FCD34D'], [11, -68, '#E11D48'], [0, -88, '#FFFFFF'],
    ] as const;
    orns.forEach(([ox, oy, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(tx + ox, ty + oy, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    // Shining Star on top
    ctx.fillStyle = '#FCD34D';
    ctx.beginPath();
    ctx.arc(tx, ty - 122, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Gentle Christmas snow motes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let fl = 0; fl < 18; fl++) {
      const fx = ((fl * 79 + Math.sin(time * 0.9 + fl) * 26) % (VIRTUAL_W - 40)) + 20;
      const fy = 40 + ((fl * 53 + time * 28) % 380);
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2 + (fl % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (festivalId === 'eid') {
    // Hanging Golden Crescent Moons & Glowing Fanoos Lanterns
    const anchors = [160, 420, 640, 860, 1120];
    anchors.forEach((ax, i) => {
      const cordLen = 36 + (i % 2) * 22;
      const sway = Math.sin(time * 1.4 + i) * 3;
      ctx.strokeStyle = '#D4A14E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax, 30);
      ctx.lineTo(ax + sway, 30 + cordLen);
      ctx.stroke();

      const lx = ax + sway;
      const ly = 30 + cordLen;
      if (i % 2 === 0) {
        // Warm glowing Fanoos lantern
        const halo = ctx.createRadialGradient(lx, ly + 18, 4, lx, ly + 18, 34);
        halo.addColorStop(0, 'rgba(252, 211, 77, 0.55)');
        halo.addColorStop(1, 'rgba(252, 211, 77, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(lx, ly + 18, 34, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#157A58';
        ctx.strokeStyle = '#EAB308';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 14, ly + 12);
        ctx.lineTo(lx + 10, ly + 34);
        ctx.lineTo(lx - 10, ly + 34);
        ctx.lineTo(lx - 14, ly + 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(lx - 5, ly + 13, 10, 14);
      } else {
        // Golden Crescent Moon
        ctx.fillStyle = '#FCD34D';
        ctx.beginPath();
        ctx.arc(lx, ly + 14, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#157A58';
        ctx.beginPath();
        ctx.arc(lx + 6, ly + 10, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  } else if (festivalId === 'diwali') {
    // Festive Marigold & Mango-leaf Toran Garland + Glowing Clay Diyas
    for (let x = 20; x < VIRTUAL_W; x += 28) {
      const droop = Math.sin(((x % 168) / 168) * Math.PI) * 26;
      ctx.fillStyle = (x / 28) % 2 === 0 ? '#F59E0B' : '#EA580C';
      ctx.beginPath();
      ctx.arc(x, 46 + droop, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.ellipse(x, 58 + droop, 4, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Glowing clay diyas perched neatly along the window sill & right shelf
    const diyaPts = [155, 240, 325, 910, 990, 1070, 1150];
    diyaPts.forEach((dx, idx) => {
      const dy = idx < 3 ? 298 : 176;
      const flicker = Math.sin(time * 8 + idx * 1.7) * 1.6;
      const glow = ctx.createRadialGradient(dx, dy - 10, 2, dx, dy - 10, 22);
      glow.addColorStop(0, 'rgba(255, 224, 110, 0.72)');
      glow.addColorStop(1, 'rgba(255, 160, 40, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(dx, dy - 10, 22, 0, Math.PI * 2);
      ctx.fill();
      // Terracotta cup
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.arc(dx, dy - 2, 12, 0, Math.PI);
      ctx.fill();
      // Flame
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.ellipse(dx + flicker * 0.4, dy - 10, 4.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (festivalId === 'lunar_new_year') {
    // Crimson & Gold Silk Lanterns swaying overhead
    const xs = [180, 410, 640, 870, 1100];
    xs.forEach((lx, idx) => {
      const sway = Math.sin(time * 1.5 + idx) * 4;
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 26);
      ctx.lineTo(lx + sway, 66);
      ctx.stroke();
      const cx = lx + sway;
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(cx, 88, 22, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FCD34D';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FCD34D';
      ctx.fillRect(cx - 12, 62, 24, 6);
      ctx.fillRect(cx - 12, 110, 24, 6);
      // Golden tassel
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, 116);
      ctx.lineTo(cx + sway * 0.5, 134);
      ctx.stroke();
    });
  } else if (festivalId === 'sakura_festival') {
    // Pink Hanami Paper Lanterns + Extra Blossom Garlands
    const xs = [200, 440, 680, 920, 1140];
    xs.forEach((lx, idx) => {
      const sway = Math.sin(time * 1.3 + idx) * 3;
      ctx.fillStyle = '#FCE7F3';
      ctx.strokeStyle = '#E25B84';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(lx + sway, 76, 17, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(lx + sway, 76, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (festivalId === 'halloween') {
    // Purple & Amber Festive String Lights + Glowing Carved Pumpkins
    for (let i = 0; i < 16; i++) {
      const bx = 40 + i * 80;
      const by = 52 + (i % 2) * 14;
      ctx.fillStyle = i % 2 === 0 ? '#F97316' : '#A855F7';
      ctx.beginPath();
      ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const pumpkins = [
      { x: 56, y: 418 },
      { x: 1185, y: 158 },
    ];
    pumpkins.forEach((p) => {
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 24, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15803D';
      ctx.fillRect(p.x - 3, p.y - 26, 6, 9);
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(p.x - 8, p.y - 4, 3.5, 0, Math.PI * 2);
      ctx.arc(p.x + 8, p.y - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y + 4, 9, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.fill();
    });
  } else if (festivalId === 'thanksgiving') {
    // Autumn Maple Garland + Harvest Wreath
    for (let x = 24; x < VIRTUAL_W; x += 36) {
      const droop = Math.sin(((x % 180) / 180) * Math.PI) * 22;
      ctx.fillStyle = (x / 36) % 2 === 0 ? '#D97706' : '#B45309';
      ctx.beginPath();
      ctx.ellipse(x, 48 + droop, 10, 6, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBakeryBackdrop(
  ctx: CanvasRenderingContext2D,
  time: number,
  phase: GamePhase,
  theme: BakeryThemeDef,
  venueId: VenueId,
  festivalId: FestivalId,
  wallpaperId: WallpaperId,
  waitingCustomers: WaitingCustomer[],
  moodTime: MoodTimeId,
  counterStyleId: CounterStyleId,
  lightingAccentId: LightingAccentId,
  propBounce?: RenderState['propBounce'],
  visibleMinX = 0,
  visibleMaxX = VIRTUAL_W
): void {
  // 1. Offscreen-Cached Custom Wallpaper, Soft Background Depth Veil & Wainscoting Base
  const wallCacheKey = `${theme.id}|${wallpaperId}|${moodTime}`;
  const wallImg = getOrBuildStaticLayer('wall', wallCacheKey, VIRTUAL_W, 450, (wctx) => {
    drawWallpaperPattern(wctx, wallpaperId, theme);
    // Subtle atmospheric depth veil softening far background wall so foreground stations pop forward
    const depthVeil = wctx.createLinearGradient(0, 0, 0, 445);
    depthVeil.addColorStop(
      0,
      theme.isNight ? 'rgba(18, 22, 42, 0.24)' : 'rgba(255, 246, 232, 0.16)'
    );
    depthVeil.addColorStop(
      0.65,
      theme.isNight ? 'rgba(16, 18, 34, 0.14)' : 'rgba(255, 243, 226, 0.08)'
    );
    depthVeil.addColorStop(1, 'rgba(42, 24, 14, 0.08)');
    wctx.fillStyle = depthVeil;
    wctx.fillRect(0, 0, VIRTUAL_W, 445);

    // Subtle warm radial ambient spotlight from ceiling center
    const ceilSpot = wctx.createRadialGradient(VIRTUAL_W * 0.56, 70, 30, VIRTUAL_W * 0.56, 180, 520);
    ceilSpot.addColorStop(0, theme.isNight ? 'rgba(255, 224, 150, 0.11)' : 'rgba(255, 244, 214, 0.22)');
    ceilSpot.addColorStop(1, 'rgba(255, 244, 214, 0)');
    wctx.fillStyle = ceilSpot;
    wctx.fillRect(0, 0, VIRTUAL_W, 445);

    // Wainscoting subway tiles (cached once per theme change — huge mobile FPS win!)
    const tileY = 294;
    const tileH = 146;
    wctx.fillStyle = theme.tileBg;
    wctx.fillRect(0, tileY, VIRTUAL_W, tileH);
    // Subtle vertical ceramic glaze gradient on tiles
    const tileSheen = wctx.createLinearGradient(0, tileY, 0, tileY + tileH);
    tileSheen.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
    tileSheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    tileSheen.addColorStop(1, 'rgba(43, 25, 14, 0.12)');
    wctx.fillStyle = tileSheen;
    wctx.fillRect(0, tileY, VIRTUAL_W, tileH);

    wctx.strokeStyle = theme.tileLine;
    wctx.lineWidth = 1.4;
    for (let row = 0; row < 6; row++) {
      const y = tileY + row * 25;
      wctx.beginPath();
      wctx.moveTo(0, y);
      wctx.lineTo(VIRTUAL_W, y);
      wctx.stroke();
      const offset = (row % 2) * 32;
      for (let x = -32 + offset; x < VIRTUAL_W; x += 64) {
        wctx.beginPath();
        wctx.moveTo(x, y);
        wctx.lineTo(x, y + 25);
        wctx.stroke();
      }
    }
  });
  if (wallImg) {
    ctx.drawImage(wallImg, 0, 0);
  } else {
    drawWallpaperPattern(ctx, wallpaperId, theme);
  }

  // 1B. Venue-Specific Grand Architecture (Map 2 Restaurant / Map 3 Luxury Mall)
  if (venueId === 'luxury_mall') {
    // Grand Glass Atrium Skylight Arch across top ceiling + Polished Marble Columns!
    const skyAtrium = ctx.createLinearGradient(0, 0, 0, 140);
    skyAtrium.addColorStop(0, '#DFF2FF');
    skyAtrium.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = skyAtrium;
    ctx.fillRect(0, 0, VIRTUAL_W, 130);

    // Glass dome steel ribs
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 3;
    for (let gx = 160; gx < VIRTUAL_W; gx += 160) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, 105);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 68);
    ctx.quadraticCurveTo(VIRTUAL_W / 2, 118, VIRTUAL_W, 68);
    ctx.stroke();

    // Luxury Mall Fluted Marble Columns (left & right pillars)
    [32, VIRTUAL_W - 76].forEach((cx) => {
      const colGrad = ctx.createLinearGradient(cx, 0, cx + 44, 0);
      colGrad.addColorStop(0, '#E2DDD5');
      colGrad.addColorStop(0.5, '#FFFFFF');
      colGrad.addColorStop(1, '#D5CEC2');
      ctx.fillStyle = colGrad;
      ctx.fillRect(cx, 0, 44, 435);
      ctx.fillStyle = '#D4A14E';
      ctx.fillRect(cx - 5, 36, 54, 10);
      ctx.fillRect(cx - 5, 332, 54, 10);
    });

    // Illuminated Luxury Flagship Signboard
    ctx.fillStyle = '#1E1B2E';
    roundRectPath(ctx, 430, 82, 420, 44, 10);
    ctx.fill();
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#FEF3C7';
    ctx.font = '800 17px "Fraunces", serif';
    ctx.textAlign = 'center';
    ctx.fillText('FAFA BAKERY · LUXURY MALL FLAGSHIP', 640, 110);
  } else if (venueId === 'grand_restaurant') {
    // Fine-Dining Grand Restaurant: Mahogany Wall Molding + Golden Crystal Chandelier!
    ctx.fillStyle = '#4A2B1D';
    ctx.fillRect(0, 0, VIRTUAL_W, 38);
    ctx.fillStyle = '#D4A14E';
    ctx.fillRect(0, 36, VIRTUAL_W, 5);

    // Ornate Crystal Chandelier hanging center-top
    const chX = 640;
    const chY = 92;
    ctx.strokeStyle = '#D4A14E';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(chX, 36);
    ctx.lineTo(chX, chY - 12);
    ctx.stroke();
    const glow = ctx.createRadialGradient(chX, chY + 8, 12, chX, chY + 12, 125);
    glow.addColorStop(0, 'rgba(255, 232, 160, 0.42)');
    glow.addColorStop(1, 'rgba(255, 224, 140, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(chX, chY + 10, 125, 0, Math.PI * 2);
    ctx.fill();
    // Chandelier arms & crystal candles
    [-72, -36, 0, 36, 72].forEach((ox) => {
      ctx.strokeStyle = '#D4A14E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(chX, chY - 6);
      ctx.quadraticCurveTo(chX + ox * 0.5, chY + 20, chX + ox, chY + 2);
      ctx.stroke();
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(chX + ox - 3, chY - 12, 6, 14);
      ctx.fillStyle = '#FCD34D';
      ctx.beginPath();
      ctx.arc(chX + ox, chY - 16, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 2. Arched Bakery Window with Theme-Specific Scenery
  const winX = phase === 'BAKE' ? 90 : 120;
  const winY = 64;
  const winW = 240;
  const winH = 235;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(winX, winY + winH);
  ctx.lineTo(winX, winY + 95);
  ctx.arc(winX + winW / 2, winY + 95, winW / 2, Math.PI, 0);
  ctx.lineTo(winX + winW, winY + winH);
  ctx.closePath();
  const skyGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
  if (moodTime === 'golden_evening') {
    skyGrad.addColorStop(0, '#7C3E66');
    skyGrad.addColorStop(0.55, '#E77B58');
    skyGrad.addColorStop(1, '#FCD385');
  } else if (moodTime === 'cozy_rainy') {
    skyGrad.addColorStop(0, '#4E6278');
    skyGrad.addColorStop(0.6, '#758DA3');
    skyGrad.addColorStop(1, '#A9BDCB');
  } else {
    skyGrad.addColorStop(0, theme.skyTop);
    skyGrad.addColorStop(0.62, theme.skyMid);
    skyGrad.addColorStop(1, theme.skyBottom);
  }
  ctx.fillStyle = skyGrad;
  ctx.fill();
  ctx.clip();

  if (theme.id === 'midnight_starry') {
    // Glowing crescent moon & twinkling stars
    ctx.fillStyle = '#FFF5D0';
    ctx.beginPath();
    ctx.arc(winX + 172, winY + 72, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.skyTop;
    ctx.beginPath();
    ctx.arc(winX + 181, winY + 66, 19, 0, Math.PI * 2);
    ctx.fill();

    for (let s = 0; s < 16; s++) {
      const sx = winX + 22 + ((s * 43) % 196);
      const sy = winY + 26 + ((s * 29) % 120);
      const twinkle = 0.45 + Math.sin(time * 2.6 + s * 1.3) * 0.45;
      ctx.fillStyle = `rgba(255, 246, 200, ${twinkle})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s % 3 === 0 ? 2.4 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Night city silhouette with tiny warm glowing windows
    ctx.fillStyle = '#181E3B';
    ctx.fillRect(winX, winY + 165, 92, 75);
    ctx.fillRect(winX + 115, winY + 148, 128, 92);
    ctx.fillStyle = '#FCD34D';
    for (let w = 0; w < 5; w++) {
      ctx.fillRect(winX + 16 + (w % 2) * 32, winY + 182 + Math.floor(w / 2) * 18, 12, 10);
      ctx.fillRect(winX + 136 + (w % 3) * 30, winY + 168 + Math.floor(w / 3) * 20, 11, 10);
    }
  } else if (theme.id === 'alpine_winter') {
    // Snowy alpine peaks & pine trees
    ctx.fillStyle = '#7AA0C4';
    ctx.beginPath();
    ctx.moveTo(winX - 10, winY + 235);
    ctx.lineTo(winX + 68, winY + 118);
    ctx.lineTo(winX + 148, winY + 235);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5E88B0';
    ctx.beginPath();
    ctx.moveTo(winX + 90, winY + 235);
    ctx.lineTo(winX + 178, winY + 106);
    ctx.lineTo(winX + 260, winY + 235);
    ctx.closePath();
    ctx.fill();
    // Snow caps
    ctx.fillStyle = '#F5FAFF';
    ctx.beginPath();
    ctx.moveTo(winX + 68, winY + 118);
    ctx.lineTo(winX + 46, winY + 150);
    ctx.lineTo(winX + 68, winY + 142);
    ctx.lineTo(winX + 90, winY + 150);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(winX + 178, winY + 106);
    ctx.lineTo(winX + 152, winY + 144);
    ctx.lineTo(winX + 178, winY + 135);
    ctx.lineTo(winX + 204, winY + 144);
    ctx.closePath();
    ctx.fill();
    // Falling snow inside window glass
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let fl = 0; fl < 18; fl++) {
      const fx = winX + ((fl * 37 + Math.sin(time + fl) * 14) % winW);
      const fy = winY + ((fl * 29 + time * 26) % winH);
      ctx.beginPath();
      ctx.arc(fx, fy, 2 + (fl % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Drifting clouds (Sakura, Parisian Sunset, Mint Garden)
    ctx.fillStyle = theme.id === 'parisian_sunset' ? 'rgba(255, 232, 198, 0.72)' : 'rgba(255, 255, 255, 0.76)';
    const cloudOffset = (time * 8) % 340;
    ctx.beginPath();
    ctx.arc(winX - 40 + cloudOffset, winY + 82, 26, 0, Math.PI * 2);
    ctx.arc(winX - 15 + cloudOffset, winY + 75, 32, 0, Math.PI * 2);
    ctx.arc(winX + 18 + cloudOffset, winY + 85, 22, 0, Math.PI * 2);
    ctx.fill();

    if (theme.id === 'parisian_sunset') {
      // Glowing setting sun & distant spire silhouette
      ctx.fillStyle = 'rgba(255, 236, 170, 0.88)';
      ctx.beginPath();
      ctx.arc(winX + 162, winY + 148, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#A86248';
      ctx.fillRect(winX, winY + 178, 92, 60);
      ctx.fillStyle = '#92523C';
      ctx.fillRect(winX + 122, winY + 164, 126, 76);
      // Tiny Eiffel-style lattice spire in distance
      ctx.beginPath();
      ctx.moveTo(winX + 94, winY + 190);
      ctx.lineTo(winX + 106, winY + 114);
      ctx.lineTo(winX + 118, winY + 190);
      ctx.closePath();
      ctx.fill();
    } else if (theme.id === 'sakura_cafe') {
      // Soft pink Tokyo rooftops + blossoming cherry branch peeking across window
      ctx.fillStyle = '#D999A8';
      ctx.fillRect(winX, winY + 180, 95, 60);
      ctx.fillStyle = '#C98395';
      ctx.fillRect(winX + 125, winY + 168, 125, 72);
      // Cherry blossom branch
      ctx.strokeStyle = '#6E453B';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(winX - 6, winY + 62);
      ctx.quadraticCurveTo(winX + 68, winY + 74, winX + 132, winY + 46);
      ctx.stroke();
      const blooms = [
        [24, 58], [52, 70], [78, 62], [104, 54], [126, 46], [62, 48], [92, 72],
      ];
      blooms.forEach(([bx, by], idx) => {
        ctx.fillStyle = idx % 2 === 0 ? '#FFB7CE' : '#FF8FB3';
        ctx.beginPath();
        ctx.arc(winX + bx, winY + by, 13 + (idx % 3) * 2, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      // Mint Garden: sunlit rolling botanical bushes & hanging ivy vines
      ctx.fillStyle = '#73B891';
      ctx.beginPath();
      ctx.arc(winX + 55, winY + 215, 62, Math.PI, 0);
      ctx.arc(winX + 150, winY + 210, 74, Math.PI, 0);
      ctx.arc(winX + 225, winY + 218, 52, Math.PI, 0);
      ctx.fill();
      // Hanging top vines
      ctx.fillStyle = '#4B9B72';
      for (let v = 0; v < 5; v++) {
        const vx = winX + 32 + v * 46;
        const len = 32 + (v % 3) * 18;
        ctx.beginPath();
        ctx.ellipse(vx, winY + len, 10, 18, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Mood-specific window effects (Golden Evening low sun / Cozy Rainy animated rain streaks!)
  if (moodTime === 'golden_evening') {
    const sunGlow = ctx.createRadialGradient(winX + 120, winY + 150, 8, winX + 120, winY + 150, 72);
    sunGlow.addColorStop(0, 'rgba(255, 240, 175, 0.9)');
    sunGlow.addColorStop(1, 'rgba(255, 160, 90, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(winX + 120, winY + 150, 72, 0, Math.PI * 2);
    ctx.fill();
  } else if (moodTime === 'cozy_rainy') {
    ctx.strokeStyle = 'rgba(218, 236, 250, 0.62)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let r = 0; r < 26; r++) {
      const rx = winX + ((r * 23 + time * 42) % (winW + 30)) - 15;
      const ry = winY + ((r * 37 + time * 175) % (winH + 30)) - 15;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 18);
      ctx.stroke();
    }
    // Soft beaded water droplets sliding slowly on window glass
    ctx.fillStyle = 'rgba(235, 246, 255, 0.55)';
    for (let d = 0; d < 12; d++) {
      const dx = winX + 18 + ((d * 41) % (winW - 36));
      const dy = winY + ((d * 53 + time * (11 + (d % 4) * 3)) % (winH - 12));
      ctx.beginPath();
      ctx.ellipse(dx, dy, 2.2, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle diagonal window glass specular reflections inside panes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
  ctx.beginPath();
  ctx.moveTo(winX + 24, winY + 12);
  ctx.lineTo(winX + 68, winY + 12);
  ctx.lineTo(winX + 18, winY + winH);
  ctx.lineTo(winX - 10, winY + winH);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.beginPath();
  ctx.moveTo(winX + 92, winY + 12);
  ctx.lineTo(winX + 114, winY + 12);
  ctx.lineTo(winX + 64, winY + winH);
  ctx.lineTo(winX + 44, winY + winH);
  ctx.closePath();
  ctx.fill();

  // Window mullions
  ctx.strokeStyle = theme.windowMullion;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(winX + winW / 2, winY);
  ctx.lineTo(winX + winW / 2, winY + winH);
  ctx.moveTo(winX, winY + 130);
  ctx.lineTo(winX + winW, winY + 130);
  ctx.stroke();
  ctx.restore();

  // Recessed shadow around arched window reveal + outer trim
  ctx.strokeStyle = 'rgba(38, 22, 14, 0.16)';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(winX, winY + winH);
  ctx.lineTo(winX, winY + 95);
  ctx.arc(winX + winW / 2, winY + 95, winW / 2, Math.PI, 0);
  ctx.lineTo(winX + winW, winY + winH);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = theme.windowTrim;
  ctx.lineWidth = 10;
  ctx.stroke();

  // Crisp window sill ledge with contact shadow underneath
  ctx.fillStyle = 'rgba(38, 22, 14, 0.22)';
  roundRectPath(ctx, winX - 10, winY + winH + 6, winW + 20, 8, 4);
  ctx.fill();
  ctx.fillStyle = theme.windowTrim;
  roundRectPath(ctx, winX - 12, winY + winH - 2, winW + 24, 11, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 250, 240, 0.42)';
  ctx.fillRect(winX - 8, winY + winH - 1, winW + 16, 2.5);

  // Layered directional window light shafts (primary warm shaft + inner soft volumetric ray!)
  ctx.save();
  const beamGrad = ctx.createLinearGradient(winX + 40, winY + 60, winX + 490, 620);
  if (moodTime === 'golden_evening') {
    beamGrad.addColorStop(0, 'rgba(255, 192, 110, 0.34)');
    beamGrad.addColorStop(0.55, 'rgba(255, 178, 92, 0.13)');
    beamGrad.addColorStop(1, 'rgba(255, 185, 102, 0)');
  } else if (moodTime === 'cozy_rainy') {
    beamGrad.addColorStop(0, 'rgba(182, 212, 238, 0.18)');
    beamGrad.addColorStop(0.6, 'rgba(176, 206, 232, 0.06)');
    beamGrad.addColorStop(1, 'rgba(176, 206, 232, 0)');
  } else {
    beamGrad.addColorStop(0, theme.beamColor);
    beamGrad.addColorStop(0.55, 'rgba(255, 244, 210, 0.11)');
    beamGrad.addColorStop(1, 'rgba(255, 246, 214, 0)');
  }
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(winX + 16, winY + 60);
  ctx.lineTo(winX + winW, winY + 38);
  ctx.lineTo(winX + winW + 290, 620);
  ctx.lineTo(winX + 115, 620);
  ctx.closePath();
  ctx.fill();

  // Secondary narrower sunlit ribbon for directional crispness
  const rayGrad = ctx.createLinearGradient(winX + 90, winY + 70, winX + 390, 520);
  rayGrad.addColorStop(
    0,
    moodTime === 'golden_evening'
      ? 'rgba(255, 224, 150, 0.24)'
      : moodTime === 'cozy_rainy'
      ? 'rgba(210, 230, 248, 0.1)'
      : 'rgba(255, 250, 226, 0.2)'
  );
  rayGrad.addColorStop(1, 'rgba(255, 250, 226, 0)');
  ctx.fillStyle = rayGrad;
  ctx.beginPath();
  ctx.moveTo(winX + 74, winY + 56);
  ctx.lineTo(winX + 172, winY + 48);
  ctx.lineTo(winX + 395, 520);
  ctx.lineTo(winX + 265, 520);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle glass shimmer pulse when player taps the bakery window to switch weather/time!
  const winBounce = propBounce?.window ?? 0;
  if (winBounce > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 248, 220, ${(winBounce * 0.85).toFixed(3)})`;
    ctx.lineWidth = 4 + winBounce * 3;
    ctx.beginPath();
    ctx.moveTo(winX, winY + winH);
    ctx.lineTo(winX, winY + 95);
    ctx.arc(winX + winW / 2, winY + 95, winW / 2, Math.PI, 0);
    ctx.lineTo(winX + winW, winY + winH);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // 3. Wooden Wall Shelf on Right Side with Pastry Cloche & Canisters (squash-and-stretch jiggle on tap!)
  const shelfX = 875;
  const shelfY = 178;
  const shelfBounce = propBounce?.shelf ?? 0;
  const shelfSpring = Math.sin(shelfBounce * Math.PI * 2.2) * shelfBounce;

  // Grounded wall drop shadow beneath shelf & brackets
  ctx.fillStyle = 'rgba(34, 18, 10, 0.16)';
  roundRectPath(ctx, shelfX + 4, shelfY + 14, 326, 14, 6);
  ctx.fill();

  // Wooden shelf plank with subtle wood-grain bevel
  const shelfGrad = ctx.createLinearGradient(shelfX, shelfY, shelfX, shelfY + 18);
  shelfGrad.addColorStop(0, lerpColor(theme.shelfWood, '#FFF3DF', 0.18));
  shelfGrad.addColorStop(0.45, theme.shelfWood);
  shelfGrad.addColorStop(1, lerpColor(theme.shelfWood, '#24120A', 0.28));
  ctx.fillStyle = shelfGrad;
  roundRectPath(ctx, shelfX, shelfY, 330, 18, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 248, 232, 0.28)';
  ctx.fillRect(shelfX + 6, shelfY + 1.5, 318, 2.5);
  ctx.fillStyle = theme.shelfBracket;
  ctx.fillRect(shelfX + 34, shelfY + 18, 16, 26);
  ctx.fillRect(shelfX + 275, shelfY + 18, 16, 26);

  // Glass cloche with mini cupcake, grounded contact shadow & crisp specular dome reflections
  ctx.save();
  ctx.translate(shelfX + 76, shelfY);
  ctx.scale(1 + shelfSpring * 0.08, 1 - shelfSpring * 0.09);
  ctx.translate(-(shelfX + 76), -shelfY);
  // Contact shadow on wooden shelf
  ctx.fillStyle = 'rgba(34, 18, 10, 0.22)';
  ctx.beginPath();
  ctx.ellipse(shelfX + 76, shelfY + 1, 40, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Walnut platter base
  const platterGrad = ctx.createLinearGradient(shelfX + 38, shelfY - 6, shelfX + 114, shelfY - 6);
  platterGrad.addColorStop(0, '#B99062');
  platterGrad.addColorStop(0.5, '#E3C39B');
  platterGrad.addColorStop(1, '#9E7346');
  ctx.fillStyle = platterGrad;
  roundRectPath(ctx, shelfX + 38, shelfY - 6, 76, 6.5, 3);
  ctx.fill();
  // Mini cupcake inside cloche
  ctx.fillStyle = '#E8A567';
  ctx.fillRect(shelfX + 58, shelfY - 26, 36, 20);
  ctx.fillStyle = '#F48FB1';
  ctx.beginPath();
  ctx.arc(shelfX + 76, shelfY - 28, 19, Math.PI, 0);
  ctx.fill();
  // Hand-blown glass dome + specular highlight arc + glass finial knob
  const domeGrad = ctx.createRadialGradient(
    shelfX + 64,
    shelfY - 26,
    4,
    shelfX + 76,
    shelfY - 12,
    38
  );
  domeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.44)');
  domeGrad.addColorStop(0.65, 'rgba(255, 252, 246, 0.14)');
  domeGrad.addColorStop(1, 'rgba(210, 224, 232, 0.34)');
  ctx.fillStyle = domeGrad;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(shelfX + 76, shelfY - 6, 35, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Glass finial knob
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.arc(shelfX + 76, shelfY - 44, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Curved specular reflection highlight on dome glass
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(shelfX + 76, shelfY - 6, 28, Math.PI * 1.12, Math.PI * 1.42);
  ctx.stroke();
  ctx.restore();

  // Glazed ceramic canisters (staggered lid hop, shaded cylinder volume & specular ceramic sheen)
  const canisters = [
    { x: shelfX + 145, w: 46, h: 64, color: '#E8D8C3', lid: theme.awningA },
    { x: shelfX + 204, w: 42, h: 52, color: '#D6E4DA', lid: theme.shelfWood },
    { x: shelfX + 258, w: 44, h: 72, color: '#F3D6D2', lid: theme.awningA },
  ];
  canisters.forEach((c, idx) => {
    const j = Math.sin(shelfBounce * Math.PI * 2.4 + idx * 0.7) * shelfBounce;
    const lidLift = shelfBounce > 0 ? Math.max(0, Math.sin(shelfBounce * Math.PI * 2 + idx * 0.5)) * 7 : 0;
    ctx.save();
    ctx.translate(c.x + c.w / 2, shelfY);
    ctx.scale(1 + j * 0.09, 1 - j * 0.1);
    ctx.translate(-(c.x + c.w / 2), -shelfY);
    // Grounded contact shadow on shelf
    ctx.fillStyle = 'rgba(34, 18, 10, 0.22)';
    ctx.beginPath();
    ctx.ellipse(c.x + c.w / 2, shelfY + 1, c.w * 0.54, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cylindrical shaded ceramic body
    const jarGrad = ctx.createLinearGradient(c.x, shelfY - c.h, c.x + c.w, shelfY - c.h);
    jarGrad.addColorStop(0, lerpColor(c.color, '#FFFFFF', 0.26));
    jarGrad.addColorStop(0.5, c.color);
    jarGrad.addColorStop(1, lerpColor(c.color, '#4A3022', 0.24));
    ctx.fillStyle = jarGrad;
    roundRectPath(ctx, c.x, shelfY - c.h, c.w, c.h, 8);
    ctx.fill();
    // Ceramic glaze specular streak
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    roundRectPath(ctx, c.x + 6, shelfY - c.h + 8, 5, c.h - 16, 2.5);
    ctx.fill();
    // Shadow under lid overhang
    ctx.fillStyle = 'rgba(34, 18, 10, 0.18)';
    ctx.fillRect(c.x, shelfY - c.h + 3, c.w, 4);
    // Lid with rounded highlight
    ctx.fillStyle = c.lid;
    roundRectPath(ctx, c.x - 3, shelfY - c.h - 8 - lidLift, c.w + 6, 12, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    roundRectPath(ctx, c.x + 1, shelfY - c.h - 6.5 - lidLift, c.w - 2, 3, 2);
    ctx.fill();
    ctx.restore();
  });

  // 4. Striped Café Awning Scallops Across Top Edge (Bakery Shop Map 1)
  if (venueId === 'bakery_shop') {
    const scallopCount = 16;
    const scallopW = VIRTUAL_W / scallopCount;
    for (let i = 0; i < scallopCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? theme.awningA : theme.awningB;
      ctx.beginPath();
      ctx.rect(i * scallopW, 0, scallopW, 30);
      ctx.arc(i * scallopW + scallopW / 2, 30, scallopW / 2, 0, Math.PI);
      ctx.fill();
    }
    const awningShadow = ctx.createLinearGradient(0, 40, 0, 74);
    awningShadow.addColorStop(0, 'rgba(43, 29, 22, 0.14)');
    awningShadow.addColorStop(1, 'rgba(43, 29, 22, 0)');
    ctx.fillStyle = awningShadow;
    ctx.fillRect(0, 36, VIRTUAL_W, 36);
  }

  // Cozy Café Fairy String Lights (for Midnight/Alpine OR player-equipped Fairy Lights cosmetic!)
  if (
    theme.id === 'midnight_starry' ||
    theme.id === 'alpine_winter' ||
    lightingAccentId === 'fairy_lights'
  ) {
    ctx.save();
    ctx.strokeStyle = 'rgba(65, 50, 40, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 56);
    for (let sx = 0; sx <= VIRTUAL_W; sx += 160) {
      ctx.quadraticCurveTo(sx + 80, 96, sx + 160, 56);
    }
    ctx.stroke();

    for (let b = 0; b < 16; b++) {
      const bx = 40 + b * 80;
      const segT = ((bx % 160) / 160) * 2 - 1;
      const by = 56 + (1 - segT * segT) * 22;
      const pulse = 0.72 + Math.sin(time * 2.4 + b * 0.9) * 0.25;
      const glow = ctx.createRadialGradient(bx, by, 2, bx, by, 24);
      glow.addColorStop(0, `rgba(255, 224, 130, ${0.88 * pulse})`);
      glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bx, by, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF3C4';
      ctx.beginPath();
      ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Player-equipped glowing "Fafa Bakery" Neon Sign!
  if (lightingAccentId === 'neon_sign') {
    ctx.save();
    const nx = 468;
    const ny = 104;
    const nw = 324;
    const nh = 74;
    const pulse = 0.86 + Math.sin(time * 3.1) * 0.14;
    // Soft pink-amber neon wall halo
    const halo = ctx.createRadialGradient(nx + nw / 2, ny + nh / 2, 18, nx + nw / 2, ny + nh / 2, 185);
    halo.addColorStop(0, `rgba(244, 114, 182, ${0.34 * pulse})`);
    halo.addColorStop(0.55, `rgba(251, 191, 36, ${0.14 * pulse})`);
    halo.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(nx - 60, ny - 40, nw + 120, nh + 80);

    // Dark acrylic backing plate
    ctx.fillStyle = 'rgba(26, 16, 28, 0.84)';
    roundRectPath(ctx, nx, ny, nw, nh, 18);
    ctx.fill();

    // Glowing double neon border
    ctx.shadowColor = '#FF5FA2';
    ctx.shadowBlur = 18 * pulse;
    ctx.strokeStyle = '#FF9ED2';
    ctx.lineWidth = 3.2;
    roundRectPath(ctx, nx + 5, ny + 5, nw - 10, nh - 10, 14);
    ctx.stroke();

    // Glowing "Fafa Bakery" neon script text
    ctx.fillStyle = '#FFF5FA';
    ctx.shadowColor = '#F43F8E';
    ctx.shadowBlur = 16 * pulse;
    ctx.font = '800 31px "Fraunces", serif';
    ctx.textAlign = 'center';
    ctx.fillText('Fafa Bakery', nx + nw / 2, ny + 47);

    // Tiny golden neon sparkle accent
    ctx.shadowColor = '#FCD34D';
    ctx.fillStyle = '#FEF08A';
    ctx.font = '700 12px sans-serif';
    ctx.fillText('★ FRESH & WARM ★', nx + nw / 2, ny + 64);
    ctx.restore();
  }

  // Player-equipped Brass Bistro Pendant Lamps!
  if (lightingAccentId === 'golden_lamps') {
    ctx.save();
    [470, 770].forEach((lx, idx) => {
      const sway = Math.sin(time * 1.1 + idx) * 2.5;
      ctx.strokeStyle = '#5A3A22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx, 24);
      ctx.lineTo(lx + sway, 108);
      ctx.stroke();

      const bx = lx + sway;
      const by = 114;
      // Warm downward bistro spotlight cone
      const cone = ctx.createRadialGradient(bx, by + 26, 6, bx, by + 64, 128);
      cone.addColorStop(0, 'rgba(255, 226, 145, 0.44)');
      cone.addColorStop(1, 'rgba(255, 210, 120, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.arc(bx, by + 48, 128, 0, Math.PI * 2);
      ctx.fill();

      // Brass dome shade
      ctx.fillStyle = '#C88D32';
      ctx.beginPath();
      ctx.arc(bx, by + 12, 28, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(bx, by + 13, 8, 0, Math.PI);
      ctx.fill();
    });
    ctx.restore();
  }

  // 4B. Active Global Cultural/National Festival Decorations & Arrangements!
  drawFestivalDecorations(ctx, time, festivalId);

  // 5. (Wainscoting subway tiles are already baked into the cached wall layer above!)

  // 6. BIGGER 6-SEAT LINE-WISE CUSTOMER WAITING LOUNGE (Front-of-House ONLY!)
  drawCustomerWaitingLounge(
    ctx,
    time,
    phase,
    theme,
    venueId,
    waitingCustomers,
    propBounce?.booth ?? 0,
    propBounce?.boothSeatIdx ?? -1,
    visibleMinX,
    visibleMaxX
  );

  // 7. Theme-Specific Floating Ambient Motes (Sakura petals, sunlit dust, fireflies, leaves, snowflakes)
  drawThemeAmbientParticles(ctx, time, theme);

  // 8. Offscreen-Cached Rich Wood-Grain / Marble / Velvet Countertop (lower 39% of screen)
  const counterTopY = 435;
  const counterH = VIRTUAL_H - counterTopY;
  const counterCacheKey = `${theme.id}|${venueId}|${counterStyleId}|${moodTime}`;
  const counterImg = getOrBuildStaticLayer(
    'counter',
    counterCacheKey,
    VIRTUAL_W,
    counterH,
    (cctx) => {
      const counterGrad = cctx.createLinearGradient(0, 0, 0, counterH);
      if (
        counterStyleId === 'marble_luxe' ||
        (counterStyleId === 'warm_oak' && venueId === 'luxury_mall')
      ) {
        counterGrad.addColorStop(0, '#FAF8F5');
        counterGrad.addColorStop(0.25, '#EFECE6');
        counterGrad.addColorStop(0.85, '#DDD6CA');
        counterGrad.addColorStop(1, '#C5BCB0');
      } else if (counterStyleId === 'gingham_rose') {
        counterGrad.addColorStop(0, '#FFF5F8');
        counterGrad.addColorStop(1, '#FDE2EB');
      } else if (counterStyleId === 'royal_velvet') {
        counterGrad.addColorStop(0, '#7B2440');
        counterGrad.addColorStop(0.35, '#5D1A30');
        counterGrad.addColorStop(1, '#3D1020');
      } else if (venueId === 'grand_restaurant') {
        counterGrad.addColorStop(0, '#7C4B32');
        counterGrad.addColorStop(0.2, '#623722');
        counterGrad.addColorStop(0.85, '#4A2717');
        counterGrad.addColorStop(1, '#361B0F');
      } else {
        counterGrad.addColorStop(0, theme.counterTop);
        counterGrad.addColorStop(0.14, theme.counterMid);
        counterGrad.addColorStop(0.84, theme.counterDark);
        counterGrad.addColorStop(1, theme.counterEdge);
      }
      cctx.fillStyle = counterGrad;
      cctx.fillRect(0, 0, VIRTUAL_W, counterH);

      if (counterStyleId === 'gingham_rose') {
        cctx.fillStyle = 'rgba(232, 121, 158, 0.22)';
        const sq = 44;
        for (let y = 0; y < counterH; y += sq) {
          for (let x = 0; x < VIRTUAL_W; x += sq * 2) {
            const shift = (Math.floor(y / sq) % 2) * sq;
            cctx.fillRect(x + shift, y, sq, sq);
          }
        }
        cctx.fillStyle = '#FFFFFF';
        for (let sx = 0; sx < VIRTUAL_W; sx += 28) {
          cctx.beginPath();
          cctx.arc(sx + 14, 12, 12, 0, Math.PI);
          cctx.fill();
        }
      } else if (counterStyleId === 'royal_velvet') {
        cctx.strokeStyle = 'rgba(234, 179, 8, 0.65)';
        cctx.lineWidth = 3;
        cctx.strokeRect(18, 16, VIRTUAL_W - 36, counterH - 28);
      } else if (counterStyleId === 'marble_luxe') {
        cctx.strokeStyle = 'rgba(202, 168, 102, 0.28)';
        cctx.lineWidth = 2.2;
        for (let i = 0; i < 4; i++) {
          const sy = 42 + i * 64;
          cctx.beginPath();
          cctx.moveTo(0, sy);
          cctx.bezierCurveTo(360, sy + 24, 880, sy - 22, VIRTUAL_W, sy + 12);
          cctx.stroke();
        }
      } else {
        // Rich organic oak/walnut wood-grain plank seams + subtle flowing grain fibers + knots (cached once!)
        const plankH = 54;
        for (let p = 0; p < 6; p++) {
          const py = 40 + p * plankH;
          // Plank seam groove + subtle top catchlight
          cctx.strokeStyle = 'rgba(32, 15, 6, 0.2)';
          cctx.lineWidth = 1.8;
          cctx.beginPath();
          cctx.moveTo(0, py);
          cctx.lineTo(VIRTUAL_W, py);
          cctx.stroke();
          cctx.strokeStyle = 'rgba(255, 232, 198, 0.1)';
          cctx.lineWidth = 1.2;
          cctx.beginPath();
          cctx.moveTo(0, py + 2);
          cctx.lineTo(VIRTUAL_W, py + 2);
          cctx.stroke();

          // Staggered vertical plank end-joints
          const jointX = 210 + ((p * 337) % 860);
          cctx.strokeStyle = 'rgba(32, 15, 6, 0.15)';
          cctx.lineWidth = 1.4;
          cctx.beginPath();
          cctx.moveTo(jointX, Math.max(10, py - plankH));
          cctx.lineTo(jointX, py);
          cctx.stroke();

          // Organic wavy wood-grain fibers within each plank
          for (let g = 0; g < 3; g++) {
            const gy = py - plankH + 13 + g * 14;
            if (gy < 10) continue;
            cctx.strokeStyle = g % 2 === 0 ? 'rgba(42, 20, 9, 0.085)' : 'rgba(255, 234, 202, 0.065)';
            cctx.lineWidth = 1.1;
            cctx.beginPath();
            cctx.moveTo(0, gy);
            cctx.bezierCurveTo(
              320,
              gy + Math.sin(p * 1.7 + g) * 6,
              860,
              gy - Math.cos(p * 1.3 + g) * 5,
              VIRTUAL_W,
              gy + (g - 1) * 2
            );
            cctx.stroke();
          }
        }
      }

      // Soft warm directional sunlight reflection pool cast from the bakery window across the polished counter
      const reflectPool = cctx.createRadialGradient(390, 68, 22, 430, 108, 360);
      reflectPool.addColorStop(
        0,
        moodTime === 'golden_evening'
          ? 'rgba(255, 210, 138, 0.24)'
          : moodTime === 'cozy_rainy'
          ? 'rgba(204, 228, 248, 0.11)'
          : 'rgba(255, 248, 224, 0.2)'
      );
      reflectPool.addColorStop(1, 'rgba(255, 248, 224, 0)');
      cctx.fillStyle = reflectPool;
      cctx.fillRect(0, 0, VIRTUAL_W, counterH);

      // Soft overhead specular varnish reflection along front-mid counter strip
      const varnishGrad = cctx.createLinearGradient(0, 12, 0, 82);
      varnishGrad.addColorStop(0, 'rgba(255, 250, 240, 0.14)');
      varnishGrad.addColorStop(1, 'rgba(255, 250, 240, 0)');
      cctx.fillStyle = varnishGrad;
      cctx.fillRect(0, 12, VIRTUAL_W, 70);

      // Countertop beveled edge highlight + crisp under-lip shadow
      cctx.fillStyle =
        counterStyleId === 'marble_luxe' ||
        counterStyleId === 'royal_velvet' ||
        venueId === 'luxury_mall'
          ? '#EAB308'
          : counterStyleId === 'gingham_rose'
          ? '#F48FB1'
          : theme.counterHighlight;
      cctx.fillRect(0, 0, VIRTUAL_W, 8);
      cctx.fillStyle = 'rgba(255, 252, 244, 0.32)';
      cctx.fillRect(0, 0, VIRTUAL_W, 2);
      cctx.fillStyle = 'rgba(32, 16, 10, 0.24)';
      cctx.fillRect(0, 8, VIRTUAL_W, 5);
    }
  );
  if (counterImg) {
    ctx.drawImage(counterImg, 0, counterTopY);
  }

  // 9. Mood / Time-of-Day Ambient Lighting Overlay across Front-of-House
  if (moodTime === 'golden_evening') {
    const sunsetWash = ctx.createLinearGradient(0, 0, 0, VIRTUAL_H);
    sunsetWash.addColorStop(0, 'rgba(249, 115, 22, 0.14)');
    sunsetWash.addColorStop(1, 'rgba(180, 83, 9, 0.16)');
    ctx.fillStyle = sunsetWash;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
  } else if (moodTime === 'cozy_rainy') {
    const rainWash = ctx.createLinearGradient(0, 0, 0, VIRTUAL_H);
    rainWash.addColorStop(0, 'rgba(51, 65, 85, 0.18)');
    rainWash.addColorStop(1, 'rgba(30, 41, 59, 0.14)');
    ctx.fillStyle = rainWash;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
  }
}

function drawCleanKitchenBackdrop(
  ctx: CanvasRenderingContext2D,
  _time: number,
  phase: GamePhase,
  theme: BakeryThemeDef,
  venueId: VenueId,
  wallpaperId: WallpaperId,
  counterStyleId: CounterStyleId,
  moodTime: MoodTimeId
): void {
  // 1. Clean Bright Commercial Authorized Kitchen Wall (ZERO customers visible inside!)
  const wp = WALLPAPERS[wallpaperId] ?? WALLPAPERS.classic_stripe;
  const baseWall = theme.isNight ? '#282E42' : lerpColor('#FAF8F5', wp.baseColor, 0.42);
  const wallBg =
    moodTime === 'golden_evening'
      ? lerpColor(baseWall, '#FDE3C2', 0.25)
      : moodTime === 'cozy_rainy'
      ? lerpColor(baseWall, '#CBD5E1', 0.28)
      : baseWall;
  ctx.fillStyle = wallBg;
  ctx.fillRect(0, 0, VIRTUAL_W, 435);

  // Clean horizontal subway tile grid with subtle glossy bevels
  const tileW = 72;
  const tileH = 34;
  ctx.strokeStyle = theme.isNight ? 'rgba(255,255,255,0.08)' : 'rgba(130, 114, 98, 0.16)';
  ctx.lineWidth = 1.4;
  void counterStyleId;
  for (let row = 0; row < 13; row++) {
    const ty = row * tileH;
    ctx.beginPath();
    ctx.moveTo(0, ty);
    ctx.lineTo(VIRTUAL_W, ty);
    ctx.stroke();
    const offset = (row % 2) * (tileW / 2);
    for (let tx = -tileW + offset; tx < VIRTUAL_W; tx += tileW) {
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx, ty + tileH);
      ctx.stroke();
      if ((row + Math.floor(tx / tileW)) % 3 === 0) {
        ctx.fillStyle = theme.isNight ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.42)';
        ctx.fillRect(tx + 4, ty + 4, tileW - 10, 6);
      }
    }
  }

  // 2. AUTHORIZED STAFF-ONLY FROSTED STEEL PARTITION (NO customers visible inside kitchen!)
  const panelX = phase === 'BAKE' ? 56 : 330;
  const panelY = 74;
  const panelW = phase === 'BAKE' ? 320 : 620;
  const panelH = 224;

  ctx.save();
  // Brushed stainless steel & frosted privacy glass wall panel
  const steelGrad = ctx.createLinearGradient(panelX, panelY, panelX, panelY + panelH);
  steelGrad.addColorStop(0, '#E2E8F0');
  steelGrad.addColorStop(0.5, '#F1F5F9');
  steelGrad.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = steelGrad;
  roundRectPath(ctx, panelX, panelY, panelW, panelH, 14);
  ctx.fill();

  // Subtle frosted glass diagonal privacy sheen
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(panelX + 40, panelY + panelH);
  ctx.lineTo(panelX + 160, panelY);
  ctx.moveTo(panelX + panelW - 180, panelY + panelH);
  ctx.lineTo(panelX + panelW - 60, panelY);
  ctx.stroke();

  // Official "STAFF ONLY · AUTHORIZED KITCHEN" security & hygiene plaque
  const badgeW = Math.min(340, panelW - 32);
  const badgeX = panelX + (panelW - badgeW) / 2;
  const badgeY = panelY + 34;
  ctx.fillStyle = '#1E293B';
  roundRectPath(ctx, badgeX, badgeY, badgeW, 56, 10);
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = '#FCD34D';
  ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AUTHORIZED STAFF ONLY · PRO KITCHEN', panelX + panelW / 2, badgeY + 24);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  const venueLabel = VENUES[venueId]?.shortName?.toUpperCase() ?? 'BAKERY SHOP';
  ctx.fillText(`${venueLabel} · HYGIENE GRADE A+`, panelX + panelW / 2, badgeY + 43);

  // Commercial Stainless Wall Rack with Mixing Bowls & Cake Pans (inside private kitchen)
  const shelfY = panelY + 154;
  ctx.fillStyle = '#64748B';
  roundRectPath(ctx, panelX + 26, shelfY, panelW - 52, 10, 4);
  ctx.fill();
  const bowlCount = phase === 'BAKE' ? 3 : 5;
  for (let i = 0; i < bowlCount; i++) {
    const bx = panelX + 68 + i * ((panelW - 136) / Math.max(1, bowlCount - 1));
    ctx.fillStyle = i % 2 === 0 ? '#94A3B8' : '#C97B53';
    ctx.beginPath();
    ctx.arc(bx, shelfY - 12, 20, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(bx - 21, shelfY - 14, 42, 4);
  }

  // Brushed steel partition outer frame & sanitary ledge
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 5;
  roundRectPath(ctx, panelX, panelY, panelW, panelH, 14);
  ctx.stroke();
  ctx.fillStyle = '#CBD5E1';
  roundRectPath(ctx, panelX - 12, panelY + panelH - 6, panelW + 24, 16, 6);
  ctx.fill();
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(panelX - 10, panelY + panelH + 8, panelW + 20, 4);
  ctx.restore();

  // 3. Left Kitchen Open Pantry Shelf (clean stainless & oak with neatly lined glass jars)
  if (phase !== 'BAKE') {
    const lx = 46;
    const ly = 165;
    ctx.fillStyle = '#D4B48C';
    roundRectPath(ctx, lx, ly, 232, 14, 5);
    ctx.fill();
    ctx.fillStyle = '#8C6239';
    ctx.fillRect(lx + 24, ly + 14, 10, 20);
    ctx.fillRect(lx + 196, ly + 14, 10, 20);

    // Neat spice/baking jars
    const jars = [
      { x: lx + 20, h: 46, fill: '#FAF4E8', cap: '#B87A4B' },
      { x: lx + 68, h: 52, fill: '#F5E1B8', cap: '#C9684B' },
      { x: lx + 116, h: 44, fill: '#6B3E28', cap: '#D4A14E' },
      { x: lx + 164, h: 50, fill: '#E8F3E8', cap: '#5A8F6B' },
    ];
    jars.forEach((j) => {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      roundRectPath(ctx, j.x, ly - j.h, 36, j.h, 7);
      ctx.fill();
      ctx.fillStyle = j.fill;
      roundRectPath(ctx, j.x + 4, ly - j.h + 12, 28, j.h - 15, 4);
      ctx.fill();
      ctx.fillStyle = j.cap;
      roundRectPath(ctx, j.x + 3, ly - j.h - 7, 30, 9, 3);
      ctx.fill();
    });
  }

  // 4. Right Kitchen Stainless Utensil Rail & Hanging Tools
  const rx = 995;
  const ry = 148;
  ctx.fillStyle = '#94A3B8';
  roundRectPath(ctx, rx, ry, 235, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(rx + 6, ry + 1, 223, 3);

  // Hanging copper saucepan, wooden spatula, silicone scraper, measuring cup
  const hooks = [rx + 36, rx + 96, rx + 154, rx + 204];
  hooks.forEach((hx, idx) => {
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(hx, ry + 8);
    ctx.lineTo(hx, ry + 20);
    ctx.stroke();

    if (idx === 0) {
      // Copper saucepan
      ctx.fillStyle = '#C97B53';
      ctx.beginPath();
      ctx.arc(hx, ry + 62, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E6A07C';
      ctx.beginPath();
      ctx.arc(hx - 6, ry + 56, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6B4226';
      roundRectPath(ctx, hx - 4, ry + 18, 8, 24, 3);
      ctx.fill();
    } else if (idx === 1) {
      // Wooden rolling spoon / spatula
      ctx.fillStyle = '#C6925C';
      roundRectPath(ctx, hx - 3, ry + 20, 6, 38, 3);
      ctx.fill();
      roundRectPath(ctx, hx - 12, ry + 54, 24, 32, 6);
      ctx.fill();
    } else if (idx === 2) {
      // Silicone pastry brush
      ctx.fillStyle = '#D4B48C';
      roundRectPath(ctx, hx - 4, ry + 20, 8, 36, 3);
      ctx.fill();
      ctx.fillStyle = theme.awningA;
      roundRectPath(ctx, hx - 11, ry + 54, 22, 24, 4);
      ctx.fill();
    } else {
      // Stainless measuring scoop
      ctx.fillStyle = '#CBD5E1';
      roundRectPath(ctx, hx - 3, ry + 20, 6, 32, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, ry + 62, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 5. Warm Overhead Kitchen Pendant Lamps (casts cozy spotlight onto prep counter)
  const lamps = [220, 640, 1060];
  lamps.forEach((lx) => {
    // Cord
    ctx.strokeStyle = '#33241E';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, 44);
    ctx.stroke();

    // Soft downward light cone
    const cone = ctx.createRadialGradient(lx, 62, 10, lx, 220, 210);
    cone.addColorStop(0, theme.isNight ? 'rgba(255, 224, 150, 0.24)' : 'rgba(255, 244, 214, 0.26)');
    cone.addColorStop(1, 'rgba(255, 244, 214, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.arc(lx, 180, 210, 0, Math.PI * 2);
    ctx.fill();

    // Matte ceramic/brass dome shade
    ctx.fillStyle = theme.awningA;
    ctx.beginPath();
    ctx.arc(lx, 56, 34, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FCD34D';
    ctx.beginPath();
    ctx.ellipse(lx, 56, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // 6. Clean Commercial White-Marble Pastry Prep Countertop (lower 40%)
  const counterTopY = 428;
  const marbleGrad = ctx.createLinearGradient(0, counterTopY, 0, VIRTUAL_H);
  marbleGrad.addColorStop(0, theme.isNight ? '#DDD8D0' : '#FAF7F2');
  marbleGrad.addColorStop(0.18, theme.isNight ? '#CFC9BF' : '#F2ECE4');
  marbleGrad.addColorStop(0.84, theme.isNight ? '#B8B0A4' : '#E3D9CB');
  marbleGrad.addColorStop(1, theme.isNight ? '#9C9387' : '#D2C5B4');
  ctx.fillStyle = marbleGrad;
  ctx.fillRect(0, counterTopY, VIRTUAL_W, VIRTUAL_H - counterTopY);

  // Delicate natural marble veining
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 122, 114, 0.13)';
  ctx.lineWidth = 2;
  for (let v = 0; v < 5; v++) {
    const vy = counterTopY + 38 + v * 54;
    ctx.beginPath();
    ctx.moveTo(0, vy);
    ctx.bezierCurveTo(320, vy + (v % 2 === 0 ? 18 : -16), 860, vy + (v % 2 === 0 ? -14 : 20), VIRTUAL_W, vy + 8);
    ctx.stroke();
  }
  ctx.restore();

  // Stainless steel backsplash lip & crisp front bevel
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, counterTopY - 8, VIRTUAL_W, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, counterTopY, VIRTUAL_W, 5);
  ctx.fillStyle = 'rgba(43, 29, 22, 0.12)';
  ctx.fillRect(0, counterTopY + 5, VIRTUAL_W, 4);
}

function drawThemeAmbientParticles(
  ctx: CanvasRenderingContext2D,
  time: number,
  theme: BakeryThemeDef
): void {
  ctx.save();
  for (let i = 0; i < 16; i++) {
    if (theme.ambientKind === 'petals') {
      const px = ((i * 89 + time * 24) % (VIRTUAL_W + 60)) - 30;
      const py = 55 + ((i * 47 + time * 18 + Math.sin(time * 1.4 + i) * 20) % 360);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(time * 1.1 + i);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 172, 198, 0.72)' : 'rgba(255, 210, 224, 0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (theme.ambientKind === 'snow') {
      const sx = ((i * 83 + Math.sin(time * 0.9 + i) * 22) % (VIRTUAL_W - 60)) + 30;
      const sy = 50 + ((i * 59 + time * 22) % 370);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 3) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme.ambientKind === 'stars') {
      const gx = ((i * 93 + Math.sin(time * 0.6 + i) * 18) % (VIRTUAL_W - 80)) + 40;
      const gy = 85 + ((i * 51 + Math.cos(time * 0.7 + i) * 16) % 280);
      const alpha = 0.25 + (Math.sin(time * 2.2 + i) * 0.5 + 0.5) * 0.45;
      ctx.fillStyle = `rgba(255, 225, 138, ${alpha})`;
      ctx.beginPath();
      ctx.arc(gx, gy, 2.2 + (i % 2) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme.ambientKind === 'leaves') {
      const lx = ((i * 91 + time * 14) % (VIRTUAL_W - 80)) + 40;
      const ly = 80 + ((i * 49 + Math.sin(time * 1.1 + i) * 24) % 290);
      ctx.fillStyle = 'rgba(138, 212, 174, 0.46)';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 4.5, 2.4, Math.sin(time + i) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const mx = ((i * 97 + time * 11) % (VIRTUAL_W - 100)) + 50;
      const my = 95 + ((i * 53 + Math.sin(time * 0.9 + i) * 28) % 240);
      const mr = 1.5 + (i % 3) * 0.9;
      ctx.fillStyle = 'rgba(255, 250, 232, 0.55)';
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCustomerWaitingLounge(
  ctx: CanvasRenderingContext2D,
  time: number,
  phase: GamePhase,
  theme: BakeryThemeDef,
  venueId: VenueId,
  waitingCustomers: WaitingCustomer[],
  boothBounce = 0,
  boothSeatIdx = -1,
  visibleMinX = 0,
  visibleMaxX = VIRTUAL_W
): void {
  // Recessed architectural 6-Seat Banquette Waiting Lounge positioned cleanly BEHIND the staff service lane
  // Elevated perspective (backTopY=278, tableY=358) + oak/brass partition rail at y=388 ensures seated guests
  // remain naturally behind booths/tables and NEVER poke or clip through foreground staff sprites.
  const startX = 532;
  const stepX = 132;
  const seatCount = 6;
  const banquetteLeft = startX - stepX / 2; // 466
  const banquetteW = stepX * seatCount; // 792 -> ends at 1258
  const chairRailY = 264;
  const backTopY = 278;
  const seatY = 334;
  const tableY = 358;
  const partitionY = 388;

  ctx.save();

  // 1. Subtle Recessed Lounge Floor Depth & Crisp Horizontal Chair-Rail Molding
  ctx.fillStyle =
    venueId === 'luxury_mall'
      ? 'rgba(196, 162, 92, 0.11)'
      : venueId === 'grand_restaurant'
      ? 'rgba(74, 43, 29, 0.15)'
      : theme.isNight
      ? 'rgba(18, 20, 34, 0.28)'
      : 'rgba(92, 58, 36, 0.07)';
  ctx.fillRect(0, chairRailY + 2, VIRTUAL_W, partitionY - chairRailY);

  // Clean horizontal wainscoting chair-rail separating upper wall from seating lounge
  ctx.fillStyle = venueId === 'luxury_mall' ? '#D4A14E' : theme.seatWood;
  ctx.fillRect(0, chairRailY, VIRTUAL_W, 5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(0, chairRailY, VIRTUAL_W, 1.8);

  // Small classy brass "LOUNGE" plaque neatly clamped inside visible viewport bounds
  const plaqueW = 92;
  const idealPlaqueCx = banquetteLeft + banquetteW / 2;
  const minPlaqueCx = Math.max(banquetteLeft + plaqueW / 2 + 8, visibleMinX + plaqueW / 2 + 12);
  const maxPlaqueCx = Math.min(
    banquetteLeft + banquetteW - plaqueW / 2 - 8,
    visibleMaxX - plaqueW / 2 - 12
  );
  const plaqueCx =
    minPlaqueCx <= maxPlaqueCx
      ? Math.max(minPlaqueCx, Math.min(maxPlaqueCx, idealPlaqueCx))
      : idealPlaqueCx;
  ctx.fillStyle = venueId === 'luxury_mall' ? '#1E1B2E' : '#3E2723';
  roundRectPath(ctx, plaqueCx - plaqueW / 2, chairRailY - 14, plaqueW, 20, 6);
  ctx.fill();
  ctx.strokeStyle = '#D4A14E';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#FEF3C7';
  ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LOUNGE', plaqueCx, chairRailY - 0.5);

  // 2. Continuous Tailored Upholstered Banquette Backrest Frame (recessed café sofa!)
  const woodColor = venueId === 'luxury_mall' ? '#C49A45' : theme.seatWood;
  const cushionColor =
    venueId === 'luxury_mall'
      ? '#6D4C9E'
      : venueId === 'grand_restaurant'
      ? '#8B2635'
      : theme.seatCushion;
  const cushionHighlight = lerpColor(cushionColor, '#FFFFFF', 0.16);
  const cushionShadow = lerpColor(cushionColor, '#1A0D0A', 0.24);

  // Soft floor drop shadow under banquette
  ctx.fillStyle = 'rgba(32, 18, 12, 0.14)';
  roundRectPath(ctx, banquetteLeft - 4, backTopY + 72, banquetteW + 8, 16, 8);
  ctx.fill();

  // Outer wooden/brass banquette frame
  ctx.fillStyle = woodColor;
  roundRectPath(ctx, banquetteLeft - 6, backTopY, banquetteW + 12, 76, 12);
  ctx.fill();

  // Inner plush continuous cushion gradient
  const cushGrad = ctx.createLinearGradient(0, backTopY + 7, 0, backTopY + 70);
  cushGrad.addColorStop(0, cushionHighlight);
  cushGrad.addColorStop(0.28, cushionColor);
  cushGrad.addColorStop(1, cushionShadow);
  ctx.fillStyle = cushGrad;
  roundRectPath(ctx, banquetteLeft + 2, backTopY + 7, banquetteW - 4, 64, 9);
  ctx.fill();

  // Subtle top highlight piping along banquette crest
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(banquetteLeft + 14, backTopY + 12);
  ctx.lineTo(banquetteLeft + banquetteW - 14, backTopY + 12);
  ctx.stroke();

  // Clean wooden/brass booth bay dividers + subtle quilted tufting per bay
  for (let i = 0; i < seatCount; i++) {
    const sx = startX + i * stepX;
    const occupant = waitingCustomers[i];
    const isVipSeat = Boolean(occupant?.isVip);
    const isUrgentSeat = Boolean(occupant && occupant.waitSec >= 42);

    // Warm gold glow behind VIP seat, soft amber behind #1 NEXT or urgent seat
    if (isVipSeat) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
      roundRectPath(ctx, sx - stepX / 2 + 4, backTopY + 9, stepX - 8, 60, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(234, 179, 8, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (isUrgentSeat) {
      const pulse = 0.14 + Math.sin(time * 3.8 + i) * 0.06;
      ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
      roundRectPath(ctx, sx - stepX / 2 + 4, backTopY + 9, stepX - 8, 60, 7);
      ctx.fill();
    } else if (i === 0) {
      ctx.fillStyle = 'rgba(252, 211, 77, 0.13)';
      roundRectPath(ctx, sx - stepX / 2 + 4, backTopY + 9, stepX - 8, 60, 7);
      ctx.fill();
    }

    // Subtle channel stitching inside each seat bay
    ctx.strokeStyle = 'rgba(26, 13, 10, 0.16)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(sx - 23, backTopY + 14);
    ctx.lineTo(sx - 23, backTopY + 62);
    ctx.moveTo(sx + 23, backTopY + 14);
    ctx.lineTo(sx + 23, backTopY + 62);
    ctx.stroke();

    // Brass / oak armrest divider between bays
    if (i > 0) {
      const divX = banquetteLeft + i * stepX;
      ctx.fillStyle = woodColor;
      roundRectPath(ctx, divX - 4, backTopY + 3, 8, 72, 4);
      ctx.fill();
      ctx.fillStyle = '#E6C27A';
      ctx.beginPath();
      ctx.arc(divX, backTopY + 7, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Neat single brass queue stanchion post cleanly to the LEFT of Seat #1 (zero overlap!)
  const postX = banquetteLeft - 14;
  ctx.fillStyle = '#D4A14E';
  ctx.fillRect(postX - 2.5, 344, 5, 44);
  ctx.beginPath();
  ctx.arc(postX, 342, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Deduplicate/stagger HURRY badges: show only on the most urgent visible seats with >=240px separation
  // so identical HURRY pills never stack together or clip off left/right viewport edges on narrow phones
  const hurryBadgeSeats = new Set<number>();
  const urgentVisibleCandidates: Array<{ idx: number; sx: number; waitSec: number }> = [];
  for (let i = 0; i < seatCount; i++) {
    const occ = waitingCustomers[i];
    const seatCenterX = startX + i * stepX;
    if (
      occ &&
      occ.waitSec >= 42 &&
      seatCenterX >= visibleMinX + 46 &&
      seatCenterX <= visibleMaxX - 46
    ) {
      urgentVisibleCandidates.push({ idx: i, sx: seatCenterX, waitSec: occ.waitSec });
    }
  }
  urgentVisibleCandidates.sort((a, b) => (a.idx === 0 ? -1 : b.idx === 0 ? 1 : b.waitSec - a.waitSec));
  const acceptedHurryX: number[] = [];
  for (const cand of urgentVisibleCandidates) {
    if (acceptedHurryX.length >= 2) break;
    if (acceptedHurryX.every((x) => Math.abs(x - cand.sx) >= 240)) {
      hurryBadgeSeats.add(cand.idx);
      acceptedHurryX.push(cand.sx);
    }
  }

  // 3. Seated Guests strictly clipped inside their booth bay & behind their tabletop + Individual Bistro Tables
  for (let i = 0; i < seatCount; i++) {
    const sx = startX + i * stepX;
    const occupant = waitingCustomers[i];
    const isNext = i === 0;
    const isVipSeat = Boolean(occupant?.isVip);
    const isUrgentSeat = Boolean(occupant && occupant.waitSec >= 42);
    const queueLabel = occupant
      ? isVipSeat
        ? `★ VIP #${occupant.queueNumber}`
        : isNext
        ? `#${occupant.queueNumber} NEXT`
        : `#${occupant.queueNumber}`
      : `#${i + 1}`;

    ctx.save();

    // A. Seated Customer — strictly clipped inside booth walls AND above tabletop height so ZERO leakage!
    const seatSpring =
      boothBounce > 0 && boothSeatIdx === i ? Math.sin(boothBounce * Math.PI * 2) * boothBounce : 0;
    const seatHopY =
      boothBounce > 0 && boothSeatIdx === i ? -Math.sin(boothBounce * Math.PI) * 6 : 0;

    const isServedSeat = Boolean(occupant && occupant.servedTimer && occupant.servedTimer > 0);
    const guestMood = isServedSeat ? 'happy' : isUrgentSeat ? 'mid' : 'neutral';

    if (occupant) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(sx - stepX / 2 + 10, backTopY - 10, stepX - 20, tableY - (backTopY - 10) - 2);
      ctx.clip();

      if (occupant.customer.partner) {
        // Cozy couple seated snugly side-by-side inside their single booth bay!
        ctx.save();
        ctx.translate(sx - 18, seatY + 7 + seatHopY);
        ctx.scale(0.24 * (1 + seatSpring * 0.08), 0.24 * (1 - seatSpring * 0.08));
        drawSingleCustomer(
          ctx,
          occupant.customer,
          0,
          0,
          time + occupant.seed * 6,
          guestMood
        );
        ctx.restore();

        ctx.save();
        ctx.translate(sx + 18, seatY + 8 + seatHopY);
        ctx.scale(0.23 * (1 + seatSpring * 0.08), 0.23 * (1 - seatSpring * 0.08));
        drawSingleCustomer(
          ctx,
          occupant.customer.partner,
          0,
          0,
          time + occupant.seed * 6 + 0.7,
          guestMood
        );
        ctx.restore();
      } else {
        // Solo guest seated comfortably centered behind their bistro table
        ctx.save();
        ctx.translate(sx, seatY + 4 + seatHopY);
        ctx.scale(0.3 * (1 + seatSpring * 0.08), 0.3 * (1 - seatSpring * 0.08));
        drawSingleCustomer(
          ctx,
          occupant.customer,
          0,
          0,
          time + occupant.seed * 6,
          guestMood
        );
        ctx.restore();
      }
      // Subtle warm atmospheric depth veil over recessed lounge guests so foreground staff stay crisp in front
      ctx.fillStyle = theme.isNight ? 'rgba(18, 16, 28, 0.14)' : 'rgba(54, 34, 20, 0.06)';
      ctx.fillRect(sx - stepX / 2 + 10, backTopY - 10, stepX - 20, tableY - (backTopY - 10) - 2);
      ctx.restore();
    }

    // B. Crisp Round Bistro Table in front of each seat bay (completely covers lower torso!)
    // Grounded dual-layer floor contact shadow under bistro pedestal
    ctx.fillStyle = 'rgba(34, 18, 10, 0.14)';
    ctx.beginPath();
    ctx.ellipse(sx + 2, tableY + 25, 28, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(28, 14, 8, 0.28)';
    ctx.beginPath();
    ctx.ellipse(sx, tableY + 24, 16, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shaded turned pedestal leg
    const legGrad = ctx.createLinearGradient(sx - 5, tableY + 5, sx + 5, tableY + 5);
    legGrad.addColorStop(0, lerpColor(woodColor, '#FFF2DC', 0.22));
    legGrad.addColorStop(0.55, woodColor);
    legGrad.addColorStop(1, lerpColor(woodColor, '#1A0D08', 0.34));
    ctx.fillStyle = legGrad;
    ctx.fillRect(sx - 4.5, tableY + 5, 9, 19);

    // Tabletop rim + softly lit porcelain/marble surface
    const tableBase = venueId === 'luxury_mall' ? '#FFFFFF' : theme.tableTop;
    const topGrad = ctx.createLinearGradient(sx - 42, tableY - 8, sx + 42, tableY + 9);
    topGrad.addColorStop(0, lerpColor(tableBase, '#FFFFFF', 0.28));
    topGrad.addColorStop(0.55, tableBase);
    topGrad.addColorStop(1, lerpColor(tableBase, '#6E4C36', 0.14));
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.ellipse(sx, tableY, 44, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isVipSeat
      ? '#D4A14E'
      : venueId === 'luxury_mall'
      ? '#D4A14E'
      : theme.seatWood;
    ctx.lineWidth = isVipSeat ? 2.5 : 2;
    ctx.stroke();

    // Subtle tabletop specular sheen arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(sx - 6, tableY - 2, 26, 4.2, -0.05, Math.PI * 1.1, Math.PI * 1.75);
    ctx.stroke();

    // Tiny porcelain teacup neatly on left side of tabletop with contact shadow
    ctx.fillStyle = 'rgba(38, 22, 12, 0.18)';
    ctx.beginPath();
    ctx.ellipse(sx - 20.5, tableY + 0.5, 8, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(sx - 21, tableY - 1, 7.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.awningA;
    roundRectPath(ctx, sx - 25.5, tableY - 7.5, 9, 6.5, 2.8);
    ctx.fill();

    // Freshly served mini pastry plate on the customer's bistro table when staff delivers their order!
    if (isServedSeat && occupant?.servedPastryColor) {
      const px = sx + 15;
      const py = tableY - 2;
      // Grounded plate shadow
      ctx.fillStyle = 'rgba(34, 18, 10, 0.2)';
      ctx.beginPath();
      ctx.ellipse(px, py + 2.5, 13, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Porcelain saucer
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.ellipse(px, py + 1, 12.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#D4B799';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      // Sponge base
      ctx.fillStyle = '#E6B980';
      roundRectPath(ctx, px - 7.5, py - 7, 15, 7.5, 2.5);
      ctx.fill();
      // Frosted top dome
      ctx.fillStyle = occupant.servedPastryColor;
      ctx.beginPath();
      ctx.ellipse(px, py - 6.8, 8.2, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tiny red berry crown
      ctx.fillStyle = '#E11D48';
      ctx.beginPath();
      ctx.arc(px, py - 10.2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // C. Crisp Line-Order / VIP / Urgent Tabletop Number Stand
      const badgeW = isVipSeat ? 54 : isNext ? 48 : 26;
      const badgeX = sx - 2;
      const badgeY = tableY - 13;
      if (isVipSeat || isNext || isUrgentSeat) {
        const glowPulse = 0.24 + Math.sin(time * 3.6 + i) * 0.12;
        ctx.fillStyle = isVipSeat
          ? `rgba(250, 204, 21, ${glowPulse + 0.1})`
          : isUrgentSeat
          ? `rgba(244, 63, 94, ${glowPulse + 0.08})`
          : `rgba(252, 211, 77, ${glowPulse})`;
        roundRectPath(ctx, badgeX - 3, badgeY - 3, badgeW + 6, 21, 6);
        ctx.fill();
      }
      ctx.fillStyle = isVipSeat
        ? '#92400E'
        : isUrgentSeat
        ? '#E11D48'
        : isNext
        ? '#D94668'
        : '#FFF8EC';
      ctx.strokeStyle = isVipSeat
        ? '#FCD34D'
        : isUrgentSeat
        ? '#881337'
        : isNext
        ? '#9F1239'
        : theme.seatWood;
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, badgeX, badgeY, badgeW, 15, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isVipSeat ? '#FEF3C7' : isNext || isUrgentSeat ? '#FFFFFF' : '#5C3B28';
      ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(queueLabel, badgeX + badgeW / 2, badgeY + 10.5);
    }

    // D. Deduplicated, viewport-clamped Urgent Alert Pill tucked cleanly inside the booth crest
    // (strictly below the WAITING LOUNGE header rail and strictly above tabletop #1-#6 badges)
    if (hurryBadgeSeats.has(i)) {
      const bob = Math.sin(time * 4.0 + i) * 1.5;
      const py = backTopY + 14 + bob;
      const pillW = 40;
      const minPillX = Math.max(banquetteLeft + 8, visibleMinX + 12);
      const maxPillX = Math.min(banquetteLeft + banquetteW - pillW - 8, visibleMaxX - pillW - 12);
      const rawPillX = sx - stepX / 2 + 12;
      const pillX =
        minPillX <= maxPillX ? Math.max(minPillX, Math.min(maxPillX, rawPillX)) : rawPillX;
      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, pillX, py - 7, pillW, 14, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B91C1C';
      ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HURRY', pillX + pillW / 2, py + 2);
    }

    ctx.restore();
  }

  // 4. Architectural Café Partition Rail & Staff Service Walkway Strip (clean depth separation from foreground staff!)
  ctx.save();
  // Soft depth floor walkway between lounge and service counter
  const walkwayGrad = ctx.createLinearGradient(0, partitionY, 0, 435);
  walkwayGrad.addColorStop(0, theme.isNight ? 'rgba(14, 16, 28, 0.34)' : 'rgba(54, 30, 18, 0.14)');
  walkwayGrad.addColorStop(0.55, theme.isNight ? 'rgba(14, 16, 28, 0.14)' : 'rgba(54, 30, 18, 0.05)');
  walkwayGrad.addColorStop(1, 'rgba(54, 30, 18, 0)');
  ctx.fillStyle = walkwayGrad;
  ctx.fillRect(0, partitionY, VIRTUAL_W, 435 - partitionY);

  // Low oak & brushed-brass divider rail cleanly closing off the Waiting Lounge floor
  ctx.fillStyle = venueId === 'luxury_mall' ? '#C49A45' : theme.seatWood;
  ctx.fillRect(banquetteLeft - 16, partitionY - 3, banquetteW + 24, 5.5);
  ctx.fillStyle = '#E6C27A';
  ctx.fillRect(banquetteLeft - 16, partitionY - 3, banquetteW + 24, 1.6);
  ctx.restore();

  // Subtle atmospheric depth separation during Order/Serve so the foreground counter customer pops cleanly
  if (phase === 'ORDER' || phase === 'SERVE') {
    ctx.save();
    ctx.fillStyle = theme.isNight
      ? 'rgba(18, 22, 38, 0.18)'
      : 'rgba(255, 249, 240, 0.16)';
    ctx.fillRect(banquetteLeft - 12, chairRailY - 16, banquetteW + 24, partitionY - chairRailY + 18);
    ctx.restore();
  }
}

function drawHubDisplayCounter(
  ctx: CanvasRenderingContext2D,
  time: number,
  cakeBounce = 0
): void {
  // Re-anchored Showcase Cake Stand resting cleanly on a real Oak & Carrara Marble Pastry Display Table
  // Positioned neatly on the right bakery display lane (x=1018, y=506) — zero stray floor cupcakes, zero floor phone!
  const cx = 1018;
  const cy = 502;
  const tableW = 194;
  const tableLeft = cx - tableW / 2;
  const tableTopY = cy + 54; // y = 556
  const tableFloorY = 620;

  ctx.save();
  // Grounded floor shadow directly beneath the display table legs
  const tableFloorShadow = ctx.createRadialGradient(cx + 8, tableFloorY + 4, 16, cx + 8, tableFloorY + 4, tableW * 0.62);
  tableFloorShadow.addColorStop(0, 'rgba(26, 13, 6, 0.42)');
  tableFloorShadow.addColorStop(0.6, 'rgba(30, 16, 8, 0.18)');
  tableFloorShadow.addColorStop(1, 'rgba(30, 16, 8, 0)');
  ctx.fillStyle = tableFloorShadow;
  ctx.beginPath();
  ctx.ellipse(cx + 8, tableFloorY + 4, tableW * 0.6, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tapered oiled-oak display table legs + brass cross-stretcher rail
  const legPositions = [tableLeft + 18, tableLeft + tableW - 28];
  legPositions.forEach((lx) => {
    // Tight leg contact shadow
    ctx.fillStyle = 'rgba(20, 10, 4, 0.48)';
    ctx.beginPath();
    ctx.ellipse(lx + 5, tableFloorY + 1, 10, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const legGrad = ctx.createLinearGradient(lx, tableTopY + 14, lx + 10, tableTopY + 14);
    legGrad.addColorStop(0, '#8A5A37');
    legGrad.addColorStop(0.5, '#684125');
    legGrad.addColorStop(1, '#442815');
    ctx.fillStyle = legGrad;
    roundRectPath(ctx, lx, tableTopY + 12, 10, tableFloorY - (tableTopY + 11), 3);
    ctx.fill();
    // Brass foot ferrule
    ctx.fillStyle = '#D4A14E';
    ctx.fillRect(lx + 1, tableFloorY - 6, 8, 6);
  });

  // Lower brass stretcher bar & warm oak apron
  ctx.fillStyle = '#B8873D';
  roundRectPath(ctx, tableLeft + 24, tableFloorY - 18, tableW - 48, 4.5, 2);
  ctx.fill();
  const apronGrad = ctx.createLinearGradient(tableLeft, tableTopY + 10, tableLeft, tableTopY + 28);
  apronGrad.addColorStop(0, '#6F462A');
  apronGrad.addColorStop(1, '#4A2C18');
  ctx.fillStyle = apronGrad;
  roundRectPath(ctx, tableLeft + 8, tableTopY + 10, tableW - 16, 17, 4);
  ctx.fill();

  // Polished Cream Marble Tabletop Slab anchoring the brass cake pedestal
  const slabGrad = ctx.createLinearGradient(tableLeft, tableTopY, tableLeft + tableW, tableTopY + 14);
  slabGrad.addColorStop(0, '#FFFDF8');
  slabGrad.addColorStop(0.5, '#F4EBDC');
  slabGrad.addColorStop(1, '#DDD0BC');
  ctx.fillStyle = slabGrad;
  roundRectPath(ctx, tableLeft, tableTopY, tableW, 14, 6);
  ctx.fill();
  ctx.strokeStyle = '#B59B7C';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tableLeft + 6, tableTopY + 2.2);
  ctx.lineTo(tableLeft + tableW - 6, tableTopY + 2.2);
  ctx.stroke();
  ctx.restore();

  // Sleekly scaled hero cake stand resting solidly on the marble pastry display table
  const cakeSpring = Math.sin(cakeBounce * Math.PI * 2) * cakeBounce * 0.075;
  ctx.save();
  ctx.translate(cx, cy + 40);
  ctx.scale(0.68 * (1 + cakeSpring), 0.68 * (1 - cakeSpring * 0.6));
  ctx.translate(-cx, -(cy + 40));

  // Grounded contact shadow directly on the marble display tabletop
  const standAmbGrad = ctx.createRadialGradient(cx + 8, cy + 88, 22, cx + 8, cy + 88, 168);
  standAmbGrad.addColorStop(0, 'rgba(32, 16, 8, 0.34)');
  standAmbGrad.addColorStop(0.55, 'rgba(38, 20, 10, 0.16)');
  standAmbGrad.addColorStop(1, 'rgba(38, 20, 10, 0)');
  ctx.fillStyle = standAmbGrad;
  ctx.beginPath();
  ctx.ellipse(cx + 8, cy + 88, 168, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tight contact occlusion shadow directly under brass pedestal foot
  ctx.fillStyle = 'rgba(24, 12, 6, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 82, 74, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  // Soft warm reflected glint on counter right in front of pedestal
  ctx.fillStyle = 'rgba(255, 232, 178, 0.13)';
  ctx.beginPath();
  ctx.ellipse(cx - 18, cy + 94, 52, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shaded Brushed-Brass Pedestal Stand with metallic cylindrical sheen
  const footGrad = ctx.createLinearGradient(cx - 72, cy + 78, cx + 72, cy + 78);
  footGrad.addColorStop(0, '#9E6B2C');
  footGrad.addColorStop(0.35, '#F2CF84');
  footGrad.addColorStop(0.65, '#C9964C');
  footGrad.addColorStop(1, '#7D511E');
  ctx.fillStyle = footGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 78, 72, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  const stemGrad = ctx.createLinearGradient(cx - 16, cy + 25, cx + 16, cy + 25);
  stemGrad.addColorStop(0, '#8E5F25');
  stemGrad.addColorStop(0.38, '#F6DA98');
  stemGrad.addColorStop(0.7, '#B57F39');
  stemGrad.addColorStop(1, '#6E4518');
  ctx.fillStyle = stemGrad;
  ctx.fillRect(cx - 16, cy + 25, 32, 54);
  // Subtle collar shadow under platter
  ctx.fillStyle = 'rgba(42, 22, 10, 0.28)';
  ctx.fillRect(cx - 16, cy + 25, 32, 9);

  const rimGrad = ctx.createLinearGradient(cx - 136, cy + 24, cx + 136, cy + 24);
  rimGrad.addColorStop(0, '#B57F39');
  rimGrad.addColorStop(0.35, '#F8DFA2');
  rimGrad.addColorStop(0.7, '#D4A14E');
  rimGrad.addColorStop(1, '#8C5B22');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 24, 136, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  const plateGrad = ctx.createRadialGradient(cx - 26, cy + 12, 12, cx, cy + 18, 128);
  plateGrad.addColorStop(0, '#FFFFFF');
  plateGrad.addColorStop(0.75, '#FFF8EC');
  plateGrad.addColorStop(1, '#E8DAC2');
  ctx.fillStyle = plateGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 18, 126, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Layered showcase cake with warm directional lighting & contact shadow on porcelain plate
  const bob = Math.sin(time * 1.8) * 1.5;
  ctx.fillStyle = 'rgba(54, 29, 14, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx + 3, cy + 13, 98, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cylindrical shaded sponge body
  const spongeGrad = ctx.createLinearGradient(cx - 95, cy - 84, cx + 95, cy - 84);
  spongeGrad.addColorStop(0, '#F5CB84');
  spongeGrad.addColorStop(0.45, '#E8B468');
  spongeGrad.addColorStop(1, '#C48A42');
  ctx.fillStyle = spongeGrad;
  roundRectPath(ctx, cx - 95, cy - 84 + bob, 190, 96, 18);
  ctx.fill();
  // Cream filling stripe
  ctx.fillStyle = '#FFF6E6';
  ctx.fillRect(cx - 95, cy - 38 + bob, 190, 14);
  ctx.fillStyle = '#F48FB1';
  ctx.fillRect(cx - 95, cy - 26 + bob, 190, 8);

  // Glossy strawberry frosting drip top with sunlit highlight
  const frostGrad = ctx.createLinearGradient(cx - 96, cy - 102 + bob, cx + 96, cy - 62 + bob);
  frostGrad.addColorStop(0, '#F9ABC6');
  frostGrad.addColorStop(0.55, '#F48FB1');
  frostGrad.addColorStop(1, '#D8678F');
  ctx.fillStyle = frostGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 82 + bob, 98, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  // Frosting drips
  const drips = [-78, -46, -12, 24, 58, 82];
  drips.forEach((dx, i) => {
    const len = 24 + ((i * 19) % 26);
    ctx.beginPath();
    ctx.roundRect(cx + dx - 9, cy - 80 + bob, 18, len, 9);
    ctx.fill();
  });
  // Glossy frosting highlight rim
  ctx.strokeStyle = 'rgba(255, 245, 250, 0.5)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(cx - 12, cy - 84 + bob, 72, 16, -0.05, Math.PI * 1.08, Math.PI * 1.55);
  ctx.stroke();

  // Cream rosettes & fresh strawberries on top
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + time * 0.25;
    const rx = cx + Math.cos(a) * 64;
    const ry = cy - 86 + Math.sin(a) * 16 + bob;
    ctx.fillStyle = '#FFF6E6';
    ctx.beginPath();
    ctx.arc(rx, ry, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(rx - 3, ry - 4, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  drawToppingGraphic(ctx, 'strawberry', cx - 22, cy - 98 + bob, 1.15, -0.2, time);
  drawToppingGraphic(ctx, 'strawberry', cx + 22, cy - 96 + bob, 1.15, 0.2, time);
  drawToppingGraphic(ctx, 'candle', cx, cy - 114 + bob, 1.15, 0, time);

  // Rising warm aroma steam wisps
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.42)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const sx = cx - 45 + i * 45;
    const phase = (time * 0.7 + i * 0.6) % 1;
    const sy = cy - 145 - phase * 55;
    ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.55;
    ctx.beginPath();
    ctx.moveTo(sx, sy + 30);
    ctx.quadraticCurveTo(sx + Math.sin(time * 2 + i) * 14, sy + 12, sx, sy - 10);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawCustomer(
  ctx: CanvasRenderingContext2D,
  customer: CustomerProfile,
  cx: number,
  baseY: number,
  time: number,
  mood: 'neutral' | 'happy' | 'ecstatic' | 'mid' | 'shocked'
): void {
  if (customer.partner) {
    // Render young couple standing warmly side-by-side!
    ctx.save();
    ctx.translate(cx - 56, baseY + 12);
    ctx.scale(0.84, 0.84);
    drawSingleCustomer(ctx, customer, 0, 0, time, mood);
    ctx.restore();

    ctx.save();
    ctx.translate(cx + 56, baseY + 18);
    ctx.scale(0.82, 0.82);
    drawSingleCustomer(ctx, customer.partner, 0, 0, time + 0.7, mood);
    ctx.restore();
    return;
  }
  drawSingleCustomer(ctx, customer, cx, baseY, time, mood);
}

function drawSingleCustomer(
  ctx: CanvasRenderingContext2D,
  customer: Omit<CustomerProfile, 'partner'>,
  cx: number,
  baseY: number,
  time: number,
  mood: 'neutral' | 'happy' | 'ecstatic' | 'mid' | 'shocked'
): void {
  const isChild = customer.ageGroup === 'child';
  const isSenior = customer.ageGroup === 'senior';
  const faceShape = customer.faceShape ?? (customer.gender === 'male' ? 'angular' : 'oval');

  const breathe = Math.sin(time * 1.9) * 1.8;
  const headTilt =
    mood === 'mid'
      ? 0.045 + Math.sin(time * 1.4) * 0.012
      : mood === 'ecstatic'
      ? Math.sin(time * 3.1) * 0.025
      : Math.sin(time * 1.2) * 0.014;
  const y = baseY + breathe;

  const isMale = customer.gender === 'male';
  const skinBase = customer.skinColor;
  const skinLight = lerpColor(skinBase, '#FFF7EE', 0.3);
  const skinMidShadow = lerpColor(skinBase, '#8D4E34', 0.2);
  const skinDeepShadow = lerpColor(skinBase, '#5C2E1B', 0.36);
  const hairBase = customer.hairColor;
  const hairDark = lerpColor(hairBase, '#0E0907', isSenior ? 0.22 : 0.36);
  const hairSheen = lerpColor(hairBase, '#FFFFFF', isSenior ? 0.55 : 0.32);
  const outfitLight = lerpColor(customer.outfitColor, '#FFFFFF', 0.14);
  const outfitDark = lerpColor(customer.outfitColor, '#140C08', 0.34);
  const eyeColor = customer.eyeColor || '#4A3022';
  const lipBase = customer.lipColor || '#B86464';
  const lipDark = lerpColor(lipBase, '#5A1F24', 0.32);
  const lipLight = lerpColor(lipBase, '#FFE6E8', 0.34);

  const shoulderW = isChild ? 86 : isMale ? 112 : 98;
  const headW = isChild ? 41 : faceShape === 'round' ? 42 : isMale ? 43 : 40;

  ctx.save();
  if (isChild) {
    // Authentic youthful height & proportions standing nicely behind the counter
    ctx.translate(cx, baseY + 34);
    ctx.scale(0.84, 0.84);
    ctx.translate(-cx, -baseY);
  }

  // =========================================================================
  // 1. REALISTIC HUMAN TORSO, SHOULDERS, ARMS & TAILORED CAFÉ APPAREL
  // =========================================================================
  // Subtle drop shadow behind upper body for 2.5D separation from café room
  ctx.fillStyle = 'rgba(28, 16, 10, 0.12)';
  ctx.beginPath();
  ctx.ellipse(cx + 5, y + 72, shoulderW + 4, 78, 0, Math.PI, 0);
  ctx.fill();

  // Anatomical sloped shoulders & upper arms (trapezius -> deltoid -> sleeve)
  const coatGrad = ctx.createLinearGradient(cx - shoulderW, y + 12, cx + shoulderW, y + 124);
  coatGrad.addColorStop(0, outfitLight);
  coatGrad.addColorStop(0.45, customer.outfitColor);
  coatGrad.addColorStop(1, outfitDark);
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.moveTo(cx - shoulderW, y + 122);
  ctx.bezierCurveTo(cx - shoulderW - 2, y + 52, cx - shoulderW * 0.72, y + 20, cx - 28, y + 10);
  ctx.lineTo(cx + 28, y + 10);
  ctx.bezierCurveTo(cx + shoulderW * 0.72, y + 20, cx + shoulderW + 2, y + 52, cx + shoulderW, y + 122);
  ctx.closePath();
  ctx.fill();

  // Directional sunlit window rim light along left shoulder & upper sleeve
  ctx.strokeStyle = 'rgba(255, 245, 224, 0.3)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - shoulderW + 1, y + 86);
  ctx.bezierCurveTo(cx - shoulderW, y + 48, cx - shoulderW * 0.72, y + 21, cx - 30, y + 12);
  ctx.stroke();

  // Soft shoulder-seam & sleeve crease shading (makes fabric feel real & dimensional)
  ctx.strokeStyle = 'rgba(20, 12, 8, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - shoulderW * 0.68, y + 36);
  ctx.quadraticCurveTo(cx - shoulderW * 0.75, y + 76, cx - shoulderW * 0.72, y + 120);
  ctx.moveTo(cx + shoulderW * 0.68, y + 36);
  ctx.quadraticCurveTo(cx + shoulderW * 0.75, y + 76, cx + shoulderW * 0.72, y + 120);
  // Subtle diagonal fabric drape folds near waist/elbow
  ctx.moveTo(cx - shoulderW * 0.56, y + 84);
  ctx.quadraticCurveTo(cx - shoulderW * 0.44, y + 96, cx - shoulderW * 0.5, y + 114);
  ctx.moveTo(cx + shoulderW * 0.56, y + 82);
  ctx.quadraticCurveTo(cx + shoulderW * 0.44, y + 95, cx + shoulderW * 0.5, y + 112);
  ctx.stroke();

  // Inner shirt / blouse / chef double-breasted front
  const shirtGrad = ctx.createLinearGradient(cx, y + 8, cx, y + 116);
  shirtGrad.addColorStop(0, lerpColor(customer.accentColor, '#FFFFFF', 0.16));
  shirtGrad.addColorStop(1, lerpColor(customer.accentColor, '#6E5240', 0.14));
  ctx.fillStyle = shirtGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 26, y + 10);
  ctx.lineTo(cx + 26, y + 10);
  ctx.lineTo(cx + 16, y + 122);
  ctx.lineTo(cx - 16, y + 122);
  ctx.closePath();
  ctx.fill();

  // Tailored structured coat lapels with folded edges & cast shadow
  ctx.fillStyle = lerpColor(customer.outfitColor, '#FFFFFF', 0.08);
  ctx.strokeStyle = outfitDark;
  ctx.lineWidth = 1.6;
  // Left lapel
  ctx.beginPath();
  ctx.moveTo(cx - 26, y + 10);
  ctx.lineTo(cx - 48, y + 36);
  ctx.lineTo(cx - 32, y + 54);
  ctx.lineTo(cx - 38, y + 66);
  ctx.lineTo(cx - 6, y + 108);
  ctx.lineTo(cx - 22, y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Right lapel
  ctx.beginPath();
  ctx.moveTo(cx + 26, y + 10);
  ctx.lineTo(cx + 48, y + 36);
  ctx.lineTo(cx + 32, y + 54);
  ctx.lineTo(cx + 38, y + 66);
  ctx.lineTo(cx + 6, y + 108);
  ctx.lineTo(cx + 22, y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shirt buttons or Chef double-breasted brass buttons
  if (customer.hairStyle === 'chef') {
    [-16, 16].forEach((bx) => {
      [56, 78, 100].forEach((by) => {
        ctx.fillStyle = '#D9A75A';
        ctx.beginPath();
        ctx.arc(cx + bx, y + by, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF2C8';
        ctx.beginPath();
        ctx.arc(cx + bx - 1, y + by - 1, 1.1, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  } else {
    [48, 70, 92].forEach((by) => {
      ctx.fillStyle = 'rgba(255, 250, 242, 0.72)';
      ctx.beginPath();
      ctx.arc(cx, y + by, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // =========================================================================
  // 2. ANATOMICAL NECK, COLLARBONE SHADOWS & OPTIONAL WOVEN SCARF
  // =========================================================================
  const neckW = isMale ? 16 : 13.5;
  const neckGrad = ctx.createLinearGradient(cx - neckW, y - 18, cx + neckW, y + 22);
  neckGrad.addColorStop(0, skinMidShadow);
  neckGrad.addColorStop(0.42, skinBase);
  neckGrad.addColorStop(0.8, skinLight);
  neckGrad.addColorStop(1, skinMidShadow);
  ctx.fillStyle = neckGrad;
  ctx.beginPath();
  ctx.moveTo(cx - neckW, y - 16);
  ctx.lineTo(cx + neckW, y - 16);
  ctx.lineTo(cx + neckW + 6, y + 16);
  ctx.quadraticCurveTo(cx, y + 28, cx - neckW - 6, y + 16);
  ctx.closePath();
  ctx.fill();

  // Soft collarbone & neck tendon contours
  ctx.strokeStyle = skinMidShadow;
  ctx.lineWidth = 1.4;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(cx - 18, y + 17);
  ctx.quadraticCurveTo(cx - 7, y + 22, cx - 2, y + 20);
  ctx.moveTo(cx + 18, y + 17);
  ctx.quadraticCurveTo(cx + 7, y + 22, cx + 2, y + 20);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Cast shadow of jaw onto upper neck (crucial for lifelike 3D facial depth!)
  ctx.fillStyle = skinDeepShadow;
  ctx.globalAlpha = 0.42;
  ctx.beginPath();
  ctx.ellipse(cx, y - 8, neckW + 1, 10, 0, 0, Math.PI);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Optional cozy draped café scarf
  if (customer.accessory === 'scarf') {
    const scarfMain = customer.accentColor;
    const scarfShadow = lerpColor(scarfMain, '#2B1610', 0.3);
    const scarfGrad = ctx.createLinearGradient(cx - 32, y + 4, cx + 32, y + 36);
    scarfGrad.addColorStop(0, lerpColor(scarfMain, '#FFFFFF', 0.14));
    scarfGrad.addColorStop(0.55, scarfMain);
    scarfGrad.addColorStop(1, scarfShadow);
    ctx.fillStyle = scarfGrad;
    roundRectPath(ctx, cx - 32, y + 4, 64, 24, 12);
    ctx.fill();
    // Hanging scarf tail
    ctx.beginPath();
    ctx.moveTo(cx + 8, y + 22);
    ctx.lineTo(cx + 28, y + 22);
    ctx.lineTo(cx + 32, y + 74);
    ctx.lineTo(cx + 12, y + 74);
    ctx.closePath();
    ctx.fill();
    // Knit texture folds
    ctx.strokeStyle = scarfShadow;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(cx - 24, y + 12);
    ctx.quadraticCurveTo(cx, y + 19, cx + 24, y + 11);
    ctx.moveTo(cx - 20, y + 21);
    ctx.quadraticCurveTo(cx, y + 26, cx + 22, y + 20);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (customer.accessory === 'bowtie') {
    // Crisp tailored silk bow tie at the collar
    ctx.fillStyle = customer.accentColor;
    ctx.beginPath();
    ctx.moveTo(cx, y + 10);
    ctx.lineTo(cx - 15, y + 2);
    ctx.lineTo(cx - 15, y + 18);
    ctx.closePath();
    ctx.moveTo(cx, y + 10);
    ctx.lineTo(cx + 15, y + 2);
    ctx.lineTo(cx + 15, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = lerpColor(customer.accentColor, '#1A0E0A', 0.25);
    ctx.beginPath();
    ctx.arc(cx, y + 10, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // =========================================================================
  // 3. HEAD GROUP (Subtle organic head tilt for life & emotion)
  // =========================================================================
  ctx.save();
  ctx.translate(cx, y - 16);
  ctx.rotate(headTilt);
  ctx.translate(-cx, -(y - 16));

  // 3A. Back Hair Volume (rich multi-strand silhouettes, never flat geometric ovals)
  ctx.fillStyle = hairDark;
  if (customer.hairStyle === 'bun') {
    // Elegant high chignon bun with twisted strands + silk hair ribbon
    const bunGrad = ctx.createRadialGradient(cx - 6, y - 114, 4, cx, y - 108, 26);
    bunGrad.addColorStop(0, hairSheen);
    bunGrad.addColorStop(0.45, hairBase);
    bunGrad.addColorStop(1, hairDark);
    ctx.fillStyle = bunGrad;
    ctx.beginPath();
    ctx.ellipse(cx, y - 108, 24, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    // Silk hair tie accent
    ctx.strokeStyle = customer.accentColor;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx, y - 94, 20, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // Soft nape hair behind neck
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.ellipse(cx, y - 48, headW + 5, 42, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (customer.hairStyle === 'bob') {
    if (isMale) {
      // Natural tapered male back/side hair silhouette
      ctx.fillStyle = hairDark;
      ctx.beginPath();
      ctx.ellipse(cx, y - 62, headW + 6, 44, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Layered chin-length café bob curving softly inward
      const bobGrad = ctx.createLinearGradient(cx - 56, y - 80, cx + 56, y - 6);
      bobGrad.addColorStop(0, hairBase);
      bobGrad.addColorStop(0.5, hairDark);
      bobGrad.addColorStop(1, hairBase);
      ctx.fillStyle = bobGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 52, y - 58);
      ctx.bezierCurveTo(cx - 58, y - 22, cx - 50, y + 6, cx - 24, y + 8);
      ctx.lineTo(cx + 24, y + 8);
      ctx.bezierCurveTo(cx + 50, y + 6, cx + 58, y - 22, cx + 52, y - 58);
      ctx.bezierCurveTo(cx + 48, y - 104, cx - 48, y - 104, cx - 52, y - 58);
      ctx.closePath();
      ctx.fill();
    }
  } else if (customer.hairStyle === 'beret') {
    // Flowing Parisian chestnut waves cascading past shoulders
    const waveGrad = ctx.createLinearGradient(cx - 54, y - 70, cx + 54, y + 36);
    waveGrad.addColorStop(0, hairBase);
    waveGrad.addColorStop(0.5, hairDark);
    waveGrad.addColorStop(1, hairBase);
    ctx.fillStyle = waveGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 48, y - 54);
    ctx.bezierCurveTo(cx - 60, y - 10, cx - 58, y + 20, cx - 40, y + 40);
    ctx.quadraticCurveTo(cx - 20, y + 30, cx - 18, y + 10);
    ctx.lineTo(cx + 18, y + 10);
    ctx.quadraticCurveTo(cx + 20, y + 30, cx + 42, y + 40);
    ctx.bezierCurveTo(cx + 58, y + 20, cx + 60, y - 10, cx + 48, y - 54);
    ctx.closePath();
    ctx.fill();
  } else if (customer.hairStyle === 'curly') {
    // Lush layered natural curls with depth & highlight clusters
    const curlPts = isMale
      ? [
          [-38, -76, 17], [-24, -92, 19], [-4, -98, 20], [18, -94, 19],
          [36, -78, 17], [-43, -58, 14], [43, -58, 14],
        ]
      : [
          [-48, -68, 20], [-36, -90, 22], [-14, -100, 23], [12, -100, 23],
          [36, -90, 22], [48, -68, 20], [-52, -40, 19], [52, -40, 19],
          [-46, -16, 18], [46, -16, 18],
        ];
    curlPts.forEach(([ox, oy, r], i) => {
      ctx.fillStyle = i % 2 === 0 ? hairDark : hairBase;
      ctx.beginPath();
      ctx.arc(cx + ox, y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (customer.hairStyle === 'chef' || customer.hairStyle === 'silver_wave' || customer.hairStyle === 'short_messy') {
    ctx.fillStyle = hairBase;
    ctx.beginPath();
    ctx.ellipse(cx, y - 62, headW + 5, 42, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (customer.hairStyle === 'pigtails') {
    // Cheerful twin braided/fluffy pigtails with ribbons for young girls
    [-1, 1].forEach((side) => {
      const px = cx + side * 52;
      const py = y - 68;
      ctx.fillStyle = hairDark;
      ctx.beginPath();
      ctx.ellipse(px + side * 6, py + 24, 15, 28, side * -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hairBase;
      ctx.beginPath();
      ctx.ellipse(px + side * 4, py + 20, 12, 23, side * -0.22, 0, Math.PI * 2);
      ctx.fill();
      // Cute hair bow ribbon
      ctx.fillStyle = customer.outfitColor;
      ctx.beginPath();
      ctx.ellipse(px - side * 5, py - 2, 8, 5, side * 0.4, 0, Math.PI * 2);
      ctx.ellipse(px + side * 5, py + 3, 8, 5, side * -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = customer.accentColor;
      ctx.beginPath();
      ctx.arc(px, py + 1, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.ellipse(cx, y - 56, headW + 4, 40, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (customer.hairStyle === 'hijab') {
    // Graceful draped silk hijab wrap framing face & flowing warmly over shoulders
    const hijabColor = customer.accentColor;
    const hijabDark = lerpColor(hijabColor, '#1D1418', 0.28);
    const hijabGrad = ctx.createLinearGradient(cx - 56, y - 102, cx + 56, y + 36);
    hijabGrad.addColorStop(0, lerpColor(hijabColor, '#FFFFFF', 0.14));
    hijabGrad.addColorStop(0.5, hijabColor);
    hijabGrad.addColorStop(1, hijabDark);
    ctx.fillStyle = hijabGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 52, y - 56);
    ctx.bezierCurveTo(cx - 54, y - 108, cx + 54, y - 108, cx + 52, y - 56);
    ctx.bezierCurveTo(cx + 58, y - 10, cx + 50, y + 24, cx + 30, y + 36);
    ctx.quadraticCurveTo(cx, y + 42, cx - 30, y + 36);
    ctx.bezierCurveTo(cx - 50, y + 24, cx - 58, y - 10, cx - 52, y - 56);
    ctx.closePath();
    ctx.fill();
  } else if (customer.hairStyle === 'afro') {
    // Lush full rounded natural afro silhouette with textured curl rim
    const afroPts = [
      [-48, -76, 26], [-32, -98, 28], [0, -106, 30], [32, -98, 28],
      [48, -76, 26], [-52, -48, 24], [52, -48, 24], [-40, -24, 20], [40, -24, 20],
    ];
    afroPts.forEach(([ox, oy, r], i) => {
      ctx.fillStyle = i % 2 === 0 ? hairDark : hairBase;
      ctx.beginPath();
      ctx.arc(cx + ox, y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (customer.hairStyle === 'braids') {
    // Twin long textured braided plaits cascading warmly over shoulders
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.ellipse(cx, y - 62, headW + 5, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    [-1, 1].forEach((side) => {
      for (let b = 0; b < 5; b++) {
        ctx.fillStyle = b % 2 === 0 ? hairBase : hairDark;
        ctx.beginPath();
        ctx.ellipse(cx + side * (42 + b * 1.5), y - 28 + b * 16, 10, 9, side * 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = customer.accentColor;
      ctx.fillRect(cx + side * 46 - 5, y + 40, 10, 5);
    });
  } else if (customer.hairStyle === 'turban' || customer.hairStyle === 'pompadour') {
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.ellipse(cx, y - 62, headW + 4, 40, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3B. Anatomically Detailed Ears & Earrings
  [-1, 1].forEach((side) => {
    const ex = cx + side * (headW + 1);
    const ey = y - 48;
    ctx.fillStyle = skinBase;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 6.5, 11.5, side * 0.12, 0, Math.PI * 2);
    ctx.fill();
    // Ear helix shadow
    ctx.strokeStyle = skinMidShadow;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(ex - side * 1.2, ey - 1, 4.2, side > 0 ? -1.1 : 1.7, side > 0 ? 1.4 : 4.2);
    ctx.stroke();

    if (customer.accessory === 'earrings') {
      // Delicate pearl / gold drop earrings
      ctx.fillStyle = '#E5B95C';
      ctx.beginPath();
      ctx.arc(ex + side * 0.8, ey + 11, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.arc(ex + side * 0.8, ey + 15.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180, 145, 100, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  });

  // 3C. Realistic Facial Structure (distinct angular / round / oval silhouettes)
  const faceGrad = ctx.createRadialGradient(cx - 10, y - 64, 6, cx, y - 48, 56);
  faceGrad.addColorStop(0, skinLight);
  faceGrad.addColorStop(0.68, skinBase);
  faceGrad.addColorStop(1, skinMidShadow);
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.moveTo(cx - headW, y - 60);
  ctx.bezierCurveTo(cx - headW - 1, y - 102, cx + headW + 1, y - 102, cx + headW, y - 60);
  if (faceShape === 'round' || isChild) {
    // Full warm youthful / friendly cheeks
    ctx.bezierCurveTo(cx + headW + 2, y - 24, cx + 28, y - 6, cx, y - 4);
    ctx.bezierCurveTo(cx - 28, y - 6, cx - headW - 2, y - 24, cx - headW, y - 60);
  } else if (faceShape === 'angular') {
    // Defined sculpted jawline
    ctx.bezierCurveTo(cx + headW - 1, y - 30, cx + 32, y - 14, cx + 14, y - 6);
    ctx.quadraticCurveTo(cx, y - 2, cx - 14, y - 6);
    ctx.bezierCurveTo(cx - 32, y - 14, cx - headW + 1, y - 30, cx - headW, y - 60);
  } else {
    // Graceful oval cheekbones & tapered chin
    ctx.bezierCurveTo(cx + headW - 2, y - 28, cx + 24, y - 10, cx, y - 4);
    ctx.bezierCurveTo(cx - 24, y - 10, cx - headW + 2, y - 28, cx - headW, y - 60);
  }
  ctx.closePath();
  ctx.fill();

  // Subtle cheekbone blush & facial plane contouring
  const cheekAlpha = isChild ? 0.3 : mood === 'ecstatic' ? 0.28 : mood === 'happy' ? 0.2 : 0.13;
  ctx.fillStyle = `rgba(218, 104, 108, ${cheekAlpha})`;
  ctx.beginPath();
  ctx.ellipse(cx - 23, y - 37, 11, 5.5, -0.18, 0, Math.PI * 2);
  ctx.ellipse(cx + 23, y - 37, 11, 5.5, 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Cute freckles across cheeks & nose bridge (children)
  if (customer.freckles) {
    ctx.fillStyle = skinDeepShadow;
    ctx.globalAlpha = 0.42;
    const dots = [
      [-24, -39], [-19, -37], [-22, -34], [-15, -39],
      [24, -39], [19, -37], [22, -34], [15, -39],
      [-5, -40], [4, -40],
    ];
    dots.forEach(([fx, fy]) => {
      ctx.beginPath();
      ctx.arc(cx + fx, y + fy, 1.15, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  // Gentle realistic smile lines & crow's-feet for Senior customers (Grandpa Arthur, Grandma Mei, Chef Laurent)
  if (isSenior) {
    ctx.strokeStyle = skinMidShadow;
    ctx.lineWidth = 1.15;
    ctx.globalAlpha = 0.48;
    // Soft forehead expression lines
    ctx.beginPath();
    ctx.moveTo(cx - 16, y - 74);
    ctx.quadraticCurveTo(cx, y - 76, cx + 16, y - 74);
    // Warm nasolabial smile folds
    ctx.moveTo(cx - 14, y - 34);
    ctx.quadraticCurveTo(cx - 19, y - 24, cx - 15, y - 16);
    ctx.moveTo(cx + 14, y - 34);
    ctx.quadraticCurveTo(cx + 19, y - 24, cx + 15, y - 16);
    // Gentle crow's-feet at eye corners
    ctx.moveTo(cx - 27, y - 52);
    ctx.lineTo(cx - 32, y - 54);
    ctx.moveTo(cx - 27, y - 49);
    ctx.lineTo(cx - 32, y - 48);
    ctx.moveTo(cx + 27, y - 52);
    ctx.lineTo(cx + 32, y - 54);
    ctx.moveTo(cx + 27, y - 49);
    ctx.lineTo(cx + 32, y - 48);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Soft under-chin highlight, directional left-cheek window rim light & subtle hairline cast shadow
  ctx.strokeStyle = skinLight;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, y - 12, 10, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 246, 228, 0.34)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx - headW + 2, y - 64);
  ctx.quadraticCurveTo(cx - headW + 2.5, y - 34, cx - 20, y - 13);
  ctx.stroke();
  ctx.fillStyle = 'rgba(42, 22, 14, 0.13)';
  ctx.beginPath();
  ctx.ellipse(cx, y - 78, headW * 0.82, 7.5, 0, 0, Math.PI);
  ctx.fill();
  ctx.globalAlpha = 1;

  // =========================================================================
  // 4. REALISTIC SCULPTED NOSE (Bridge highlight, nasal tip, nostril shadows)
  // =========================================================================
  // Soft nose bridge side shadow
  ctx.strokeStyle = skinMidShadow;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.moveTo(cx + 2.2, y - 53);
  ctx.quadraticCurveTo(cx + 4.5, y - 41, cx + 2.8, y - 37);
  ctx.stroke();
  // Subtle nose bridge sunlit highlight
  ctx.strokeStyle = skinLight;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(cx - 0.5, y - 51);
  ctx.lineTo(cx - 0.8, y - 39);
  ctx.stroke();
  // Soft underside shadow & nostril wings
  ctx.fillStyle = skinMidShadow;
  ctx.globalAlpha = 0.52;
  ctx.beginPath();
  ctx.ellipse(cx, y - 36.2, 5.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = skinDeepShadow;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(cx - 3.6, y - 36.4, 1.8, 1.0, -0.2, 0, Math.PI * 2);
  ctx.ellipse(cx + 3.6, y - 36.4, 1.8, 1.0, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // =========================================================================
  // 5. REALISTIC ALMOND EYES (Upper crease, lashes, colored radial iris, blink)
  // =========================================================================
  const blinkSeed = (customer.name.charCodeAt(0) || 7) * 0.37 + cx * 0.013;
  const isBlinking = isNaturalBlink(time, blinkSeed) && mood !== 'shocked';
  const eyeSpacing = isMale ? 17.5 : 16.8;
  const eyeY = y - 51.5;

  [-1, 1].forEach((side) => {
    const ex = cx + side * eyeSpacing;
    // Soft upper eye-socket shading
    ctx.fillStyle = skinMidShadow;
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY - 2, 10.5, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (isBlinking) {
      // Natural closed curved lash line during blink
      ctx.strokeStyle = '#241712';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 7.8, eyeY);
      ctx.quadraticCurveTo(ex, eyeY + 3.2, ex + 7.8, eyeY);
      ctx.stroke();
    } else {
      const eyeOpenH =
        mood === 'shocked' ? 6.6 : mood === 'ecstatic' ? 4.4 : mood === 'mid' ? 4.3 : 5.0;

      // Upper eyelid crease line (instant lifelike realism!)
      ctx.strokeStyle = skinDeepShadow;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(ex - 8.2, eyeY - eyeOpenH - 1.5);
      ctx.quadraticCurveTo(ex, eyeY - eyeOpenH - 4.4, ex + 8.2, eyeY - eyeOpenH - 1.2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Almond-shaped sclera clipped tightly so iris looks genuinely seated under eyelids
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ex - 8.4, eyeY + 0.4);
      ctx.quadraticCurveTo(ex, eyeY - eyeOpenH - 1.8, ex + 8.4, eyeY + 0.2);
      ctx.quadraticCurveTo(ex, eyeY + eyeOpenH + 0.5, ex - 8.4, eyeY + 0.4);
      ctx.closePath();
      ctx.fillStyle = '#FDFBF8';
      ctx.fill();
      ctx.clip();

      // Soft upper-eyelid shadow cast across top of eyeball
      ctx.fillStyle = 'rgba(92, 65, 56, 0.16)';
      ctx.fillRect(ex - 10, eyeY - eyeOpenH - 2, 20, 3.2);

      // Detailed colored iris with dark limbal ring
      const irisR = mood === 'shocked' ? 3.8 : 4.6;
      const gazeX = mood === 'mid' ? 1.4 : 0;
      const irisGrad = ctx.createRadialGradient(
        ex + gazeX,
        eyeY + 1.2,
        1.2,
        ex + gazeX,
        eyeY,
        irisR
      );
      irisGrad.addColorStop(0, lerpColor(eyeColor, '#FFF4D8', 0.28));
      irisGrad.addColorStop(0.65, eyeColor);
      irisGrad.addColorStop(1, lerpColor(eyeColor, '#0D0806', 0.55));
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(ex + gazeX, eyeY + 0.2, irisR, 0, Math.PI * 2);
      ctx.fill();

      // Pupil
      ctx.fillStyle = '#140D0A';
      ctx.beginPath();
      ctx.arc(ex + gazeX, eyeY + 0.2, mood === 'shocked' ? 1.7 : 2.25, 0, Math.PI * 2);
      ctx.fill();

      // Dual natural window catchlights
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + gazeX - 1.5, eyeY - 1.3, 1.25, 0, Math.PI * 2);
      ctx.arc(ex + gazeX + 1.6, eyeY + 1.4, 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Crisp upper lash line (with graceful winged taper for female customers)
      ctx.strokeStyle = '#1D120E';
      ctx.lineWidth = isMale ? 2.1 : 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 8.4, eyeY + 0.4);
      ctx.quadraticCurveTo(ex, eyeY - eyeOpenH - 1.8, ex + 8.4, eyeY + 0.2);
      if (!isMale) {
        ctx.lineTo(ex + side * 9.8, eyeY - 1.1);
      }
      ctx.stroke();

      // Delicate lower lid rim
      ctx.strokeStyle = skinMidShadow;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(ex - 6.8, eyeY + 1.6);
      ctx.quadraticCurveTo(ex, eyeY + eyeOpenH + 0.2, ex + 6.8, eyeY + 1.5);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 5B. Expressive Shaped Eyebrows (distinct per mood!)
    ctx.strokeStyle = lerpColor(hairBase, '#1A110C', 0.25);
    ctx.lineWidth = isMale ? 3.2 : 2.3;
    ctx.lineCap = 'round';
    const bInnerY =
      mood === 'shocked'
        ? eyeY - 10.5
        : mood === 'mid'
        ? eyeY - (side < 0 ? 11.5 : 13.5)
        : mood === 'ecstatic'
        ? eyeY - 14.5
        : eyeY - 12.2;
    const bMidY =
      mood === 'shocked'
        ? eyeY - 14.5
        : mood === 'mid'
        ? eyeY - (side < 0 ? 12.5 : 15.8)
        : mood === 'ecstatic'
        ? eyeY - 16.5
        : eyeY - 14.4;
    const bOuterY =
      mood === 'shocked'
        ? eyeY - 10.2
        : mood === 'mid'
        ? eyeY - 11.5
        : eyeY - 12.0;

    ctx.beginPath();
    ctx.moveTo(ex - side * 8.2, bInnerY);
    ctx.quadraticCurveTo(ex, bMidY, ex + side * 9.2, bOuterY);
    ctx.stroke();
  });

  // =========================================================================
  // 6. NATURAL SCULPTED LIPS & GENUINE HUMAN EXPRESSIONS
  // =========================================================================
  const mouthY = y - 24.5;
  if (mood === 'ecstatic') {
    // Warm, radiant open human smile with natural teeth & rosy sculpted lips
    ctx.fillStyle = '#5E2428';
    ctx.beginPath();
    ctx.moveTo(cx - 12.5, mouthY - 0.5);
    ctx.quadraticCurveTo(cx, mouthY - 2.5, cx + 12.5, mouthY - 0.5);
    ctx.quadraticCurveTo(cx, mouthY + 10.5, cx - 12.5, mouthY - 0.5);
    ctx.closePath();
    ctx.fill();
    // Subtle natural upper teeth row
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.moveTo(cx - 9.5, mouthY - 0.3);
    ctx.quadraticCurveTo(cx, mouthY - 1.5, cx + 9.5, mouthY - 0.3);
    ctx.lineTo(cx + 8.5, mouthY + 3.2);
    ctx.quadraticCurveTo(cx, mouthY + 4.0, cx - 8.5, mouthY + 3.2);
    ctx.closePath();
    ctx.fill();
    // Sculpted Cupid's bow upper lip
    ctx.strokeStyle = lipBase;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 12.5, mouthY - 0.5);
    ctx.quadraticCurveTo(cx - 4.5, mouthY - 3.6, cx, mouthY - 2.0);
    ctx.quadraticCurveTo(cx + 4.5, mouthY - 3.6, cx + 12.5, mouthY - 0.5);
    ctx.stroke();
    // Full lower lip
    ctx.strokeStyle = lipBase;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 10.5, mouthY + 1.5);
    ctx.quadraticCurveTo(cx, mouthY + 10.5, cx + 10.5, mouthY + 1.5);
    ctx.stroke();
  } else if (mood === 'happy') {
    // Gentle genuine human smile with Cupid's bow & lower-lip specular sheen
    ctx.fillStyle = lipBase;
    ctx.beginPath();
    ctx.moveTo(cx - 11, mouthY);
    ctx.quadraticCurveTo(cx - 4, mouthY - 3.4, cx, mouthY - 1.8);
    ctx.quadraticCurveTo(cx + 4, mouthY - 3.4, cx + 11, mouthY);
    ctx.quadraticCurveTo(cx, mouthY + 6.4, cx - 11, mouthY);
    ctx.closePath();
    ctx.fill();
    // Smile crease line
    ctx.strokeStyle = lipDark;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 11.2, mouthY - 0.2);
    ctx.quadraticCurveTo(cx, mouthY + 3.6, cx + 11.2, mouthY - 0.2);
    ctx.stroke();
    // Soft lower lip gloss highlight
    ctx.strokeStyle = lipLight;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(cx - 3.5, mouthY + 3.4);
    ctx.quadraticCurveTo(cx, mouthY + 4.4, cx + 3.5, mouthY + 3.4);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (mood === 'mid') {
    // Polite unsure "it's okay / mid" crooked half-smile
    ctx.fillStyle = lipBase;
    ctx.beginPath();
    ctx.moveTo(cx - 9.5, mouthY + 1.2);
    ctx.quadraticCurveTo(cx - 2, mouthY - 1.5, cx + 9.5, mouthY - 1.4);
    ctx.quadraticCurveTo(cx + 1, mouthY + 4.2, cx - 9.5, mouthY + 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = lipDark;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 10, mouthY + 1.4);
    ctx.quadraticCurveTo(cx, mouthY + 0.8, cx + 9.8, mouthY - 1.4);
    ctx.stroke();
  } else if (mood === 'shocked') {
    // Dismayed grimace / frown for a burnt or messed-up cake
    ctx.fillStyle = '#6A2A2D';
    ctx.beginPath();
    ctx.moveTo(cx - 9.5, mouthY + 3.5);
    ctx.quadraticCurveTo(cx, mouthY - 3.8, cx + 9.5, mouthY + 3.5);
    ctx.quadraticCurveTo(cx, mouthY + 6.5, cx - 9.5, mouthY + 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = lipDark;
    ctx.lineWidth = 2.0;
    ctx.stroke();
  } else {
    // Calm relaxed neutral lips (seated waiting customers)
    ctx.fillStyle = lipBase;
    ctx.beginPath();
    ctx.moveTo(cx - 9.2, mouthY + 0.5);
    ctx.quadraticCurveTo(cx - 3.5, mouthY - 2.4, cx, mouthY - 1.2);
    ctx.quadraticCurveTo(cx + 3.5, mouthY - 2.4, cx + 9.2, mouthY + 0.5);
    ctx.quadraticCurveTo(cx, mouthY + 4.4, cx - 9.2, mouthY + 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = lipDark;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - 9.2, mouthY + 0.5);
    ctx.quadraticCurveTo(cx, mouthY + 1.6, cx + 9.2, mouthY + 0.5);
    ctx.stroke();
  }

  // Optional Full Neatly-Trimmed Senior Beard (Grandpa Arthur) or Mustache (Chef Laurent)
  if (customer.beard === 'full') {
    const beardGrad = ctx.createLinearGradient(cx, mouthY - 12, cx, mouthY + 28);
    beardGrad.addColorStop(0, lerpColor(hairBase, '#FFFFFF', 0.24));
    beardGrad.addColorStop(0.6, hairBase);
    beardGrad.addColorStop(1, hairDark);
    ctx.fillStyle = beardGrad;
    ctx.beginPath();
    ctx.moveTo(cx - headW + 4, y - 38);
    ctx.bezierCurveTo(cx - headW + 6, y - 8, cx - 22, y + 6, cx, y + 8);
    ctx.bezierCurveTo(cx + 22, y + 6, cx + headW - 6, y - 8, cx + headW - 4, y - 38);
    ctx.quadraticCurveTo(cx + 24, y - 20, cx + 14, y - 18);
    ctx.quadraticCurveTo(cx, y - 12, cx - 14, y - 18);
    ctx.quadraticCurveTo(cx - 24, y - 20, cx - headW + 4, y - 38);
    ctx.closePath();
    ctx.fill();
    // Warm mustache above mouth
    ctx.beginPath();
    ctx.moveTo(cx, mouthY - 6);
    ctx.bezierCurveTo(cx - 10, mouthY - 9, cx - 20, mouthY - 2, cx - 21, mouthY + 2);
    ctx.quadraticCurveTo(cx - 10, mouthY + 1, cx, mouthY - 2);
    ctx.quadraticCurveTo(cx + 10, mouthY + 1, cx + 21, mouthY + 2);
    ctx.bezierCurveTo(cx + 20, mouthY - 2, cx + 10, mouthY - 9, cx, mouthY - 6);
    ctx.closePath();
    ctx.fill();
  } else if (customer.accessory === 'mustache' || customer.beard === 'mustache') {
    const stacheGrad = ctx.createLinearGradient(cx - 18, mouthY - 9, cx + 18, mouthY);
    stacheGrad.addColorStop(0, hairDark);
    stacheGrad.addColorStop(0.5, lerpColor(hairBase, '#EAE6E1', 0.28));
    stacheGrad.addColorStop(1, hairDark);
    ctx.fillStyle = stacheGrad;
    ctx.beginPath();
    ctx.moveTo(cx, mouthY - 6.5);
    ctx.bezierCurveTo(cx - 8, mouthY - 9, cx - 18, mouthY - 4, cx - 21, mouthY - 1.5);
    ctx.quadraticCurveTo(cx - 12, mouthY + 1.2, cx, mouthY - 2.2);
    ctx.quadraticCurveTo(cx + 12, mouthY + 1.2, cx + 21, mouthY - 1.5);
    ctx.bezierCurveTo(cx + 18, mouthY - 4, cx + 8, mouthY - 9, cx, mouthY - 6.5);
    ctx.closePath();
    ctx.fill();
    // Subtle trim chin tuft
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + 12, 6, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Optional slim modern wire-frame eyeglasses (Amélie & Kenji)
  if (customer.accessory === 'glasses') {
    ctx.save();
    ctx.strokeStyle = '#3B2B22';
    ctx.lineWidth = 1.9;
    [-1, 1].forEach((side) => {
      const gx = cx + side * eyeSpacing;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.ellipse(gx, eyeY + 0.5, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Diagonal glass lens reflection glint
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx - 6, eyeY - 4);
      ctx.lineTo(gx - 2, eyeY + 4);
      ctx.stroke();
      ctx.strokeStyle = '#3B2B22';
      ctx.lineWidth = 1.9;
    });
    // Nose bridge & temples
    ctx.beginPath();
    ctx.moveTo(cx - 4.2, eyeY - 0.5);
    ctx.quadraticCurveTo(cx, eyeY - 2.4, cx + 4.2, eyeY - 0.5);
    ctx.moveTo(cx - eyeSpacing - 13, eyeY - 0.5);
    ctx.lineTo(cx - headW - 1, eyeY - 1.5);
    ctx.moveTo(cx + eyeSpacing + 13, eyeY - 0.5);
    ctx.lineTo(cx + headW + 1, eyeY - 1.5);
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // 7. LAYERED FRONT HAIR, FACE-FRAMING STRANDS & ANISOTROPIC SHEEN
  // =========================================================================
  const frontHairGrad = ctx.createLinearGradient(cx - 44, y - 102, cx + 44, y - 54);
  frontHairGrad.addColorStop(0, hairDark);
  frontHairGrad.addColorStop(0.35, hairBase);
  frontHairGrad.addColorStop(0.55, lerpColor(hairBase, hairSheen, 0.35));
  frontHairGrad.addColorStop(1, hairDark);
  ctx.fillStyle = frontHairGrad;

  if (customer.hairStyle === 'hijab') {
    // Front hijab inner trim & graceful draped chin fold
    const hijabColor = customer.accentColor;
    const hijabDark = lerpColor(hijabColor, '#1D1418', 0.25);
    ctx.strokeStyle = hijabColor;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, y - 52, headW + 4, Math.PI * 0.92, Math.PI * 2.08);
    ctx.stroke();
    ctx.strokeStyle = hijabDark;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - headW + 2, y - 14);
    ctx.quadraticCurveTo(cx, y + 6, cx + headW - 2, y - 14);
    ctx.stroke();
  } else if (customer.hairStyle === 'turban') {
    // Neatly wrapped royal pleated turban
    const turbCol = customer.accentColor;
    const turbDark = lerpColor(turbCol, '#1A110C', 0.3);
    const turbLight = lerpColor(turbCol, '#FFFFFF', 0.22);
    const tGrad = ctx.createLinearGradient(cx - 46, y - 118, cx + 46, y - 72);
    tGrad.addColorStop(0, turbLight);
    tGrad.addColorStop(0.55, turbCol);
    tGrad.addColorStop(1, turbDark);
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.ellipse(cx, y - 92, headW + 10, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    // Overlapping wrap folds
    ctx.strokeStyle = turbDark;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - headW - 2, y - 78);
    ctx.quadraticCurveTo(cx - 4, y - 108, cx + headW + 4, y - 82);
    ctx.moveTo(cx - headW + 4, y - 92);
    ctx.quadraticCurveTo(cx + 6, y - 118, cx + headW, y - 92);
    ctx.stroke();
    // Subtle gold crest pin at center
    ctx.fillStyle = '#FCD34D';
    ctx.beginPath();
    ctx.arc(cx, y - 98, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (customer.hairStyle === 'pompadour') {
    // Stylish sculpted swept-up pompadour wave
    ctx.fillStyle = frontHairGrad;
    ctx.beginPath();
    ctx.moveTo(cx - headW - 1, y - 58);
    ctx.bezierCurveTo(cx - headW - 8, y - 112, cx + headW + 12, y - 122, cx + headW + 1, y - 62);
    ctx.quadraticCurveTo(cx + 16, y - 82, cx - headW - 1, y - 58);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = hairSheen;
    ctx.globalAlpha = 0.44;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 24, y - 86);
    ctx.quadraticCurveTo(cx + 6, y - 108, cx + 30, y - 84);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (customer.hairStyle === 'afro') {
    // Soft rounded natural curls framing upper forehead
    const topCurls = [[-26, -86, 15], [-8, -92, 16], [12, -92, 16], [28, -86, 15]];
    topCurls.forEach(([ox, oy, r], i) => {
      ctx.fillStyle = i % 2 === 0 ? hairBase : hairDark;
      ctx.beginPath();
      ctx.arc(cx + ox, y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (customer.hairStyle === 'curly') {
    // Textured curly fringe locks across forehead
    const fringe = isMale
      ? [[-28, -82, 13], [-12, -88, 14], [6, -89, 14], [24, -84, 13], [-36, -68, 10], [36, -68, 10]]
      : [[-30, -80, 14], [-12, -88, 15], [10, -88, 15], [30, -80, 14], [-38, -62, 11], [38, -62, 11]];
    fringe.forEach(([ox, oy, r], i) => {
      ctx.fillStyle = i % 2 === 0 ? hairBase : hairDark;
      ctx.beginPath();
      ctx.arc(cx + ox, y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (customer.hairStyle === 'short_messy') {
    // Tousled youthful boy / young-man textured layered fringe
    ctx.beginPath();
    ctx.moveTo(cx - headW - 2, y - 58);
    ctx.bezierCurveTo(cx - headW - 3, y - 106, cx + headW + 3, y - 106, cx + headW + 2, y - 58);
    ctx.lineTo(cx + 30, y - 74);
    ctx.lineTo(cx + 18, y - 66);
    ctx.lineTo(cx + 6, y - 78);
    ctx.lineTo(cx - 8, y - 67);
    ctx.lineTo(cx - 22, y - 78);
    ctx.lineTo(cx - 34, y - 68);
    ctx.closePath();
    ctx.fill();
    // Playful crown hair tufts
    ctx.strokeStyle = hairSheen;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx - 4, y - 72, 26, Math.PI * 1.15, Math.PI * 1.65);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (customer.hairStyle === 'silver_wave') {
    // Distinguished swept-back silver gentleman wave
    ctx.beginPath();
    ctx.moveTo(cx - headW - 1, y - 56);
    ctx.bezierCurveTo(cx - headW - 2, y - 104, cx + headW + 2, y - 104, cx + headW + 1, y - 56);
    ctx.quadraticCurveTo(cx + 28, y - 82, cx, y - 84);
    ctx.quadraticCurveTo(cx - 28, y - 82, cx - headW - 1, y - 56);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx - 24, y - 84);
    ctx.quadraticCurveTo(cx, y - 96, cx + 26, y - 80);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    // Swept parted natural hairline with soft temple locks framing the cheekbones
    ctx.beginPath();
    ctx.moveTo(cx - headW - 2, y - 56);
    ctx.bezierCurveTo(cx - headW - 4, y - 106, cx + headW + 4, y - 106, cx + headW + 2, y - 56);
    ctx.quadraticCurveTo(cx + 34, y - 74, cx + 10, y - 82);
    ctx.lineTo(cx + 4, y - 88);
    ctx.quadraticCurveTo(cx - 22, y - 76, cx - headW - 2, y - 56);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = hairBase;
    ctx.lineWidth = isMale ? 3.5 : 5.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - headW + 2, y - 64);
    ctx.quadraticCurveTo(cx - headW - 3, y - 44, cx - headW + 2, y - (isMale ? 44 : 26));
    ctx.moveTo(cx + headW - 2, y - 64);
    ctx.quadraticCurveTo(cx + headW + 3, y - 44, cx + headW - 2, y - (isMale ? 44 : 26));
    ctx.stroke();

    ctx.strokeStyle = hairSheen;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx - 2, y - 64, 34, Math.PI * 1.18, Math.PI * 1.46);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 2, y - 64, 34, Math.PI * 1.56, Math.PI * 1.82);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Optional Satin Headband
  if (customer.accessory === 'headband') {
    ctx.strokeStyle = customer.accentColor;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(cx, y - 56, headW + 3, Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();
  }

  // 7B. Signature Headwear (Tailored Wool Beret or Pleated Michelin Toque)
  if (customer.hairStyle === 'beret') {
    const beretGrad = ctx.createLinearGradient(cx - 50, y - 114, cx + 44, y - 80);
    beretGrad.addColorStop(0, '#C94B65');
    beretGrad.addColorStop(0.55, '#9F2F48');
    beretGrad.addColorStop(1, '#6E1E31');
    ctx.fillStyle = beretGrad;
    ctx.beginPath();
    ctx.ellipse(cx - 6, y - 96, 52, 20, -0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6E1E31';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 10, y - 115);
    ctx.quadraticCurveTo(cx - 14, y - 122, cx - 8, y - 125);
    ctx.stroke();
  } else if (customer.hairStyle === 'chef') {
    const toqueGrad = ctx.createLinearGradient(cx - 38, y - 140, cx + 38, y - 88);
    toqueGrad.addColorStop(0, '#FFFFFF');
    toqueGrad.addColorStop(0.7, '#F5EFE5');
    toqueGrad.addColorStop(1, '#DDD1BF');
    ctx.fillStyle = toqueGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 36, y - 92);
    ctx.bezierCurveTo(cx - 46, y - 116, cx - 36, y - 144, cx - 14, y - 142);
    ctx.bezierCurveTo(cx - 6, y - 152, cx + 10, y - 152, cx + 16, y - 142);
    ctx.bezierCurveTo(cx + 38, y - 144, cx + 46, y - 116, cx + 36, y - 92);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#CFC0AB';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(155, 138, 118, 0.42)';
    ctx.lineWidth = 1.4;
    [-18, -6, 6, 18].forEach((px) => {
      ctx.beginPath();
      ctx.moveTo(cx + px * 0.85, y - 94);
      ctx.lineTo(cx + px, y - 134);
      ctx.stroke();
    });
    ctx.fillStyle = '#FAF5EC';
    roundRectPath(ctx, cx - 36, y - 102, 72, 16, 4);
    ctx.fill();
    ctx.strokeStyle = '#D5C6B2';
    ctx.stroke();
  }

  ctx.restore(); // End head tilt group
  ctx.restore();
}

function drawOrderCounterScene(ctx: CanvasRenderingContext2D, state: RenderState): void {
  if (!state.order) return;
  // Customer stands cheerfully behind the wooden bakery counter on the left
  drawCustomer(ctx, state.order.customer, 340, 368, state.time, 'happy');

  // Counter bell & wooden tray on counter
  ctx.fillStyle = 'rgba(54, 29, 14, 0.25)';
  ctx.beginPath();
  ctx.ellipse(215, 512, 34, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D4A14E';
  ctx.beginPath();
  ctx.arc(215, 505, 26, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#F6D98B';
  ctx.beginPath();
  ctx.arc(206, 494, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5A3622';
  ctx.fillRect(184, 504, 62, 7);
  ctx.fillStyle = '#D4A14E';
  ctx.fillRect(211, 474, 8, 6);
}

// =============================================================================
// STEP 2: PREP & MIXING BOWL
// =============================================================================
function drawPrepMixScene(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const { x: bx, y: by, rx, ry } = BOWL_CENTER;
  const required = state.recipe.ingredients;

  // Clean Organized Prep Trays on Left & Right of Mixing Bowl (desktop landscape layout)
  const hasDesktopLeft = state.ingredients.some((i) => i.homeX < 400);
  if (hasDesktopLeft) {
    // Left Dry Ingredients Prep Tray
    ctx.save();
    ctx.fillStyle = 'rgba(43, 29, 22, 0.14)';
    roundRectPath(ctx, 74, 386, 322, 266, 20);
    ctx.fill();
    ctx.fillStyle = '#EFE3D1';
    roundRectPath(ctx, 68, 380, 322, 266, 20);
    ctx.fill();
    ctx.strokeStyle = '#C9AD88';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#7A5B44';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DRY & PANTRY TRAY', 229, 398);

    // Right Fresh & Wet Ingredients Prep Tray
    ctx.fillStyle = 'rgba(43, 29, 22, 0.14)';
    roundRectPath(ctx, 896, 386, 322, 266, 20);
    ctx.fill();
    ctx.fillStyle = '#EFE3D1';
    roundRectPath(ctx, 890, 380, 322, 266, 20);
    ctx.fill();
    ctx.strokeStyle = '#C9AD88';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#7A5B44';
    ctx.fillText('FRESH & WET TRAY', 1051, 398);
    ctx.restore();
  }

  // Clean silicone pastry mat under mixing bowl (subtle botanical-sage edge when Clean Pan is verified)
  ctx.fillStyle = state.cleanPanVerified
    ? 'rgba(244, 249, 245, 0.78)'
    : 'rgba(255, 255, 255, 0.62)';
  roundRectPath(ctx, bx - 196, by - 88, 392, 212, 24);
  ctx.fill();
  ctx.strokeStyle = state.cleanPanVerified
    ? 'rgba(47, 107, 87, 0.62)'
    : 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = state.cleanPanVerified ? 3 : 2.5;
  ctx.stroke();

  // Bowl drop shadow
  ctx.fillStyle = 'rgba(43, 24, 12, 0.28)';
  ctx.beginPath();
  ctx.ellipse(bx, by + 100, 132, 32, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mixing Bowl exterior (ceramic cream + warm terracotta stripe)
  const bowlBodyGrad = ctx.createLinearGradient(bx - rx, by, bx + rx, by);
  bowlBodyGrad.addColorStop(0, '#E8D9C5');
  bowlBodyGrad.addColorStop(0.32, '#FFF8EE');
  bowlBodyGrad.addColorStop(0.78, '#EFE1CD');
  bowlBodyGrad.addColorStop(1, '#CCB79B');
  ctx.fillStyle = bowlBodyGrad;
  ctx.beginPath();
  ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI, true);
  ctx.bezierCurveTo(bx - rx, by + 102, bx - 95, by + 112, bx, by + 112);
  ctx.bezierCurveTo(bx + 95, by + 112, bx + rx, by + 102, bx + rx, by);
  ctx.closePath();
  ctx.fill();

  // Decorative terracotta stripe on bowl
  ctx.strokeStyle = '#C9684B';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(bx, by + 42, rx - 14, 48, 0, 0.14 * Math.PI, 0.86 * Math.PI);
  ctx.stroke();

  // Bowl interior hollow
  ctx.fillStyle = '#DFCBB2';
  ctx.beginPath();
  ctx.ellipse(bx, by, rx - 10, ry - 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Clip interior to draw ingredients & swirling batter cleanly
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(bx, by + 6, rx - 16, ry - 14, 0, 0, Math.PI * 2);
  ctx.clip();

  const addedCount = state.ingredientsAdded.length;
  const smoothT = state.smoothness / 100;

  if (addedCount > 0) {
    // Base liquid/batter fill level rises with added ingredients
    const fillFrac = Math.min(1, addedCount / required.length);
    const fillY = by + 46 - fillFrac * 36;
    const batterColor = lerpColor(state.recipe.batterColorRaw, state.recipe.batterColorMixed, smoothT);

    ctx.fillStyle = batterColor;
    ctx.beginPath();
    ctx.ellipse(bx, fillY + 12, rx - 18, ry - 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Before fully smooth, show unblended ingredient blobs rotating around center
    if (smoothT < 0.92) {
      ctx.save();
      ctx.translate(bx, fillY + 6);
      ctx.rotate(state.batterAngle);
      ctx.globalAlpha = 1 - smoothT * 0.95;

      if (state.ingredientsAdded.includes('flour')) {
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.ellipse(-34, -8, 42, 22, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (state.ingredientsAdded.includes('milk')) {
        ctx.fillStyle = 'rgba(248, 252, 255, 0.85)';
        ctx.beginPath();
        ctx.ellipse(32, 12, 48, 24, -0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      if (state.ingredientsAdded.includes('cocoa')) {
        ctx.fillStyle = '#5D3525';
        ctx.beginPath();
        ctx.ellipse(14, -18, 36, 18, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (state.ingredientsAdded.includes('butter')) {
        ctx.fillStyle = '#FCE38A';
        roundRectPath(ctx, -56, 8, 28, 18, 5);
        ctx.fill();
        roundRectPath(ctx, -20, 18, 24, 16, 5);
        ctx.fill();
      }
      if (state.ingredientsAdded.includes('eggs')) {
        // Sunny yolks + glossy egg white
        ctx.fillStyle = 'rgba(255, 251, 232, 0.72)';
        ctx.beginPath();
        ctx.ellipse(18, 2, 34, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(8, 2, 15, 0, Math.PI * 2);
        ctx.arc(34, -4, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(4, -2, 4, 0, Math.PI * 2);
        ctx.arc(30, -8, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (state.ingredientsAdded.includes('sugar')) {
        ctx.fillStyle = '#FFFFFF';
        for (let i = 0; i < 16; i++) {
          const sx = Math.cos(i * 1.7) * (20 + (i % 4) * 16);
          const sy = Math.sin(i * 1.7) * (10 + (i % 3) * 8);
          ctx.fillRect(sx, sy, 4, 4);
        }
      }
      if (state.ingredientsAdded.includes('vanilla')) {
        ctx.fillStyle = 'rgba(122, 62, 24, 0.72)';
        ctx.beginPath();
        ctx.ellipse(-6, 16, 18, 9, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (state.ingredientsAdded.includes('baking_powder')) {
        ctx.fillStyle = '#FFFDF8';
        ctx.beginPath();
        ctx.ellipse(4, -22, 24, 12, -0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (state.ingredientsAdded.includes('cream')) {
        ctx.fillStyle = '#FFF8E6';
        ctx.beginPath();
        ctx.ellipse(-16, 18, 36, 18, 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      if (state.ingredientsAdded.includes('berries')) {
        [[-22, -16, '#D62849'], [26, -12, '#3B4F9E'], [0, 18, '#E13B56'], [-38, 12, '#4338CA']].forEach(([bx2, by2, col]) => {
          ctx.fillStyle = col as string;
          ctx.beginPath();
          ctx.arc(bx2 as number, by2 as number, 8, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();
    }

    // Swirl ribbons when whisking
    if (smoothT > 0.04) {
      ctx.save();
      ctx.translate(bx, fillY + 6);
      ctx.rotate(state.batterAngle);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      for (let s = 0; s < 3; s++) {
        const a0 = (s * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, 38 + s * 22, 18 + s * 11, 0, a0, a0 + 1.8);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Glossy surface reflection when batter gets smooth
    if (smoothT > 0.4) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(smoothT - 0.4) * 0.35})`;
      ctx.beginPath();
      ctx.ellipse(bx - 36, fillY - 12, 44, 12, -0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Bowl crisp front ceramic rim (subtle botanical-sage dedicated GF glazed band when GF mode & gfKitLevel >= 2)
  const showDedicatedGfRim = Boolean(state.prepGlutenFree && (state.gfKitLevel ?? 1) >= 2);
  ctx.strokeStyle = showDedicatedGfRim ? '#E9F4EE' : '#FFF9F2';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(bx, by, rx - 4, ry - 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (showDedicatedGfRim) {
    ctx.strokeStyle = (state.gfKitLevel ?? 1) >= 3 ? '#2F7D5E' : '#4C8B72';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(bx, by, rx - 1, ry - 1, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.stroke();
  }
  ctx.strokeStyle = showDedicatedGfRim ? 'rgba(47, 125, 94, 0.42)' : 'rgba(139, 90, 56, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Circular whisk guide indicator once all ingredients are in
  const allAdded = required.every((id) => state.ingredientsAdded.includes(id));
  if (allAdded && state.smoothness < 99) {
    ctx.save();
    ctx.strokeStyle = 'rgba(217, 70, 104, 0.55)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([12, 10]);
    ctx.lineDashOffset = -state.time * 42;
    ctx.beginPath();
    ctx.ellipse(bx, by, rx - 38, ry - 26, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Active liquid/powder pour stream
  if (state.pourStreamEffect.active) {
    ctx.save();
    ctx.strokeStyle = state.pourStreamEffect.color;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(state.pourStreamEffect.x, state.pourStreamEffect.y);
    ctx.quadraticCurveTo(
      (state.pourStreamEffect.x + bx) * 0.5,
      state.pourStreamEffect.y + 40,
      bx,
      by + 8
    );
    ctx.stroke();
    ctx.restore();
  }

  // Egg crack animation right above the bowl rim
  if (state.eggCrackEffect.active) {
    const p = state.eggCrackEffect.progress;
    const ex = state.eggCrackEffect.x;
    const ey = state.eggCrackEffect.y;
    const split = p * 34;
    ctx.save();
    // Falling yolk
    if (p > 0.25) {
      const dropY = ey + (p - 0.25) * 140;
      ctx.fillStyle = 'rgba(255, 250, 224, 0.85)';
      ctx.beginPath();
      ctx.ellipse(ex, dropY, 18, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(ex, dropY + 5, 13, 0, Math.PI * 2);
      ctx.fill();
    }
    // Left half shell
    ctx.save();
    ctx.translate(ex - split, ey);
    ctx.rotate(-0.4 - p * 0.6);
    ctx.fillStyle = '#F2CFA6';
    ctx.beginPath();
    ctx.arc(0, 0, 22, Math.PI * 0.5, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Right half shell
    ctx.save();
    ctx.translate(ex + split, ey);
    ctx.rotate(0.4 + p * 0.6);
    ctx.fillStyle = '#F2CFA6';
    ctx.beginPath();
    ctx.arc(0, 0, 22, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // Draw all counter ingredients (non-dragged first, dragged on top)
  const sortedIngredients = [...state.ingredients].sort((a, b) => {
    const aMoving = Math.hypot(a.x - a.homeX, a.y - a.homeY) > 4 ? 1 : 0;
    const bMoving = Math.hypot(b.x - b.homeX, b.y - b.homeY) > 4 ? 1 : 0;
    return aMoving - bMoving;
  });

  const dietaryPrefs = {
    glutenFree: Boolean(state.prepGlutenFree),
    dairyFree: Boolean(state.prepDairyFree),
    safeFlour: state.prepSafeFlour ?? ('almond' as SafeFlourId),
    dairyFreeBase: state.prepDairyFreeBase ?? ('oat_milk' as DairyFreeBaseId),
    chocolateOption: state.prepChocolateOption ?? ('pure_cocoa' as ChocolateOptionId),
  };

  sortedIngredients.forEach((item) => {
    const id = item.id as IngredientId;
    const isRequired = required.includes(id);
    const isAdded = state.ingredientsAdded.includes(id);
    drawIngredientSprite(ctx, item, isRequired, isAdded, state.time, dietaryPrefs);
  });

  // Draw Electric Egg Beater / Hand Mixer (spins smoothly when active, scales cleanly with mixerLevel 1..5)
  drawWhiskSprite(ctx, state.whisk, allAdded, state.mixerLevel, state.time, state.whiskActive);
}

function drawIngredientSprite(
  ctx: CanvasRenderingContext2D,
  item: DragItem,
  isRequired: boolean,
  isAdded: boolean,
  time: number,
  dietaryPrefs: {
    glutenFree: boolean;
    dairyFree: boolean;
    safeFlour: SafeFlourId;
    dairyFreeBase: DairyFreeBaseId;
    chocolateOption: ChocolateOptionId;
  }
): void {
  const id = item.id as IngredientId;
  const def = getDisplayIngredient(id, dietaryPrefs);

  ctx.save();
  ctx.translate(item.x, item.y);

  // Subtle glow ring under required unadded ingredients
  if (isRequired && !isAdded) {
    const pulse = 0.72 + Math.sin(time * 4.2) * 0.28;
    ctx.strokeStyle = `rgba(252, 211, 77, ${pulse})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 34, 46, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(43, 24, 12, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 36, 40, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(item.tilt);
  ctx.globalAlpha = isAdded ? 0.42 : 1;

  if (id === 'flour') {
    // Kraft paper flour bag (Almond-Rice GF Blend when Gluten-Free is active)
    ctx.fillStyle = dietaryPrefs.glutenFree ? '#E5DEC7' : '#E8D2B5';
    roundRectPath(ctx, -34, -44, 68, 78, 12);
    ctx.fill();
    ctx.fillStyle = dietaryPrefs.glutenFree ? '#CFC5A7' : '#D5BA96';
    roundRectPath(ctx, -30, -52, 60, 16, 5);
    ctx.fill();
    ctx.fillStyle = dietaryPrefs.glutenFree ? '#254B41' : '#C9684B';
    roundRectPath(ctx, -28, -16, 56, 28, 6);
    ctx.fill();
    ctx.fillStyle = '#FFF9F0';
    ctx.font = dietaryPrefs.glutenFree
      ? '700 8.5px "Plus Jakarta Sans", sans-serif'
      : '700 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dietaryPrefs.glutenFree ? def.canvasBadge : 'FLOUR', 0, 2);
  } else if (id === 'eggs') {
    // Cozy carton holding 2 farm eggs
    ctx.fillStyle = '#D8B78E';
    roundRectPath(ctx, -40, 2, 80, 30, 8);
    ctx.fill();
    [-16, 16].forEach((ex) => {
      ctx.fillStyle = '#F5D5AE';
      ctx.beginPath();
      ctx.ellipse(ex, -8, 18, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(ex - 5, -15, 5, 8, -0.3, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id === 'sugar') {
    // Glass jar with pink ribbon & white sparkling sugar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    roundRectPath(ctx, -30, -34, 60, 68, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 196, 210, 0.9)';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Cork lid
    ctx.fillStyle = '#B87A4B';
    roundRectPath(ctx, -22, -48, 44, 16, 5);
    ctx.fill();
    // Pink label
    ctx.fillStyle = '#E17A94';
    roundRectPath(ctx, -24, -10, 48, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SUGAR', 0, 6);
  } else if (id === 'milk') {
    // Classic milk carton (Oat / Almond Milk when Dairy-Free is active)
    ctx.fillStyle = dietaryPrefs.dairyFree ? '#F9F4E8' : '#F7FBFF';
    roundRectPath(ctx, -27, -34, 54, 68, 6);
    ctx.fill();
    ctx.fillStyle = dietaryPrefs.dairyFree ? '#4E7A5D' : '#4A8BC2';
    ctx.beginPath();
    ctx.moveTo(-27, -34);
    ctx.lineTo(0, -56);
    ctx.lineTo(27, -34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = dietaryPrefs.dairyFree ? '#395E47' : '#366FA1';
    roundRectPath(ctx, -18, -60, 36, 9, 3);
    ctx.fill();
    ctx.fillStyle = dietaryPrefs.dairyFree ? '#4E7A5D' : '#4A8BC2';
    ctx.fillRect(-27, -10, 54, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = dietaryPrefs.dairyFree
      ? '700 8.5px "Plus Jakarta Sans", sans-serif'
      : '700 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dietaryPrefs.dairyFree ? def.canvasBadge : 'MILK', 0, 5);
  } else if (id === 'butter') {
    // Porcelain butter dish + golden butter block
    ctx.fillStyle = '#FFF9F0';
    ctx.beginPath();
    ctx.ellipse(0, 22, 44, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FCE38A';
    roundRectPath(ctx, -30, -14, 60, 32, 6);
    ctx.fill();
    ctx.fillStyle = '#F5CE57';
    ctx.fillRect(-30, 8, 60, 10);
    ctx.fillStyle = '#FFF4C4';
    ctx.fillRect(-26, -10, 52, 7);
  } else if (id === 'cocoa') {
    // Vintage cocoa powder / certified GF dark chocolate tin
    const isDietaryMode = dietaryPrefs.glutenFree || dietaryPrefs.dairyFree;
    const isSafe = def.swappedFor === 'safe_cocoa';
    const isWarn = def.swappedFor === 'risk_warn' || def.swappedFor === 'dairy_warn';
    ctx.fillStyle = isDietaryMode && isSafe ? '#3D2218' : '#5C3828';
    roundRectPath(ctx, -30, -38, 60, 72, 10);
    ctx.fill();
    ctx.fillStyle = isDietaryMode && isSafe ? '#3B6D5F' : isWarn ? '#D97706' : '#D4A14E';
    roundRectPath(ctx, -32, -46, 64, 12, 5);
    ctx.fill();
    ctx.fillStyle = isDietaryMode && isSafe ? '#EEF5EC' : '#F5E4C8';
    roundRectPath(ctx, -26, -14, 52, 26, 5);
    ctx.fill();
    ctx.fillStyle = isDietaryMode && isSafe ? '#1F4B3B' : isWarn ? '#9A3412' : '#4B281B';
    ctx.font = isDietaryMode
      ? '700 7.5px "Plus Jakarta Sans", sans-serif'
      : '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isDietaryMode ? def.canvasBadge : 'COCOA', 0, 3);
  } else if (id === 'vanilla') {
    // Amber glass vanilla extract bottle with black dropper cap
    ctx.fillStyle = '#7A3E18';
    roundRectPath(ctx, -22, -26, 44, 60, 10);
    ctx.fill();
    ctx.fillStyle = '#5E2E10';
    roundRectPath(ctx, -10, -44, 20, 20, 4);
    ctx.fill();
    // Black dropper cap
    ctx.fillStyle = '#2B1D16';
    roundRectPath(ctx, -13, -55, 26, 14, 4);
    ctx.fill();
    // Glass shine
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    roundRectPath(ctx, -16, -20, 6, 44, 3);
    ctx.fill();
    // Vintage cream label
    ctx.fillStyle = '#FFF6E6';
    roundRectPath(ctx, -19, -8, 38, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#7A3E18';
    ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VANILLA', 0, 7);
  } else if (id === 'baking_powder') {
    // Classic baking powder tin (sage-accented GF Baking Powder when GF is active)
    ctx.fillStyle = dietaryPrefs.glutenFree ? '#2F5D4E' : '#C93D3B';
    roundRectPath(ctx, -28, -36, 56, 70, 9);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    roundRectPath(ctx, -30, -44, 60, 11, 4);
    ctx.fill();
    ctx.fillStyle = '#FFF8EE';
    roundRectPath(ctx, -24, -14, 48, 30, 5);
    ctx.fill();
    ctx.fillStyle = dietaryPrefs.glutenFree ? '#254B41' : '#B91C1C';
    ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dietaryPrefs.glutenFree ? 'GF BAKING' : 'BAKING', 0, -1);
    ctx.fillText('POWDER', 0, 11);
  } else if (id === 'cream') {
    // Heavy whipping cream or Coconut Cream when Dairy-Free is active
    ctx.fillStyle = dietaryPrefs.dairyFree ? '#FAF5EB' : '#FFFDF7';
    roundRectPath(ctx, -26, -34, 52, 68, 7);
    ctx.fill();
    ctx.fillStyle = dietaryPrefs.dairyFree ? '#3B6D5F' : '#2B6CB0';
    ctx.beginPath();
    ctx.moveTo(-26, -34);
    ctx.lineTo(0, -54);
    ctx.lineTo(26, -34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = dietaryPrefs.dairyFree ? '#254B41' : '#1E4E8C';
    ctx.fillRect(-26, -12, 52, 24);
    ctx.fillStyle = '#FDE68A';
    ctx.font = dietaryPrefs.dairyFree
      ? '700 8.5px "Plus Jakarta Sans", sans-serif'
      : '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dietaryPrefs.dairyFree ? 'COCO CRM' : 'CREAM', 0, 4);
  } else if (id === 'berries') {
    // Ceramic prep bowl heaped with glossy berries
    ctx.fillStyle = '#E13B56';
    ctx.beginPath();
    ctx.arc(-15, -6, 12, 0, Math.PI * 2);
    ctx.arc(14, -6, 12, 0, Math.PI * 2);
    ctx.arc(0, -14, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3B4F9E';
    ctx.beginPath();
    ctx.arc(-20, 4, 8, 0, Math.PI * 2);
    ctx.arc(18, 4, 8, 0, Math.PI * 2);
    ctx.arc(6, -18, 7, 0, Math.PI * 2);
    ctx.fill();
    // Porcelain bowl base
    ctx.fillStyle = '#FFFBF5';
    ctx.beginPath();
    ctx.ellipse(0, 6, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EDE4D8';
    ctx.beginPath();
    ctx.arc(0, 6, 34, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#C9684B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 14, 24, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  ctx.rotate(-item.tilt);

  // Clean label beneath ingredient
  ctx.fillStyle = 'rgba(43, 29, 22, 0.85)';
  roundRectPath(ctx, -38, 42, 76, 22, 6);
  ctx.fill();
  ctx.fillStyle = isAdded ? '#9AE6B4' : isRequired ? '#FFF8EE' : '#C9B5A3';
  ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isAdded ? `${def.shortLabel} ✓` : def.shortLabel, 0, 57);

  ctx.restore();
}

function drawWhiskSprite(
  ctx: CanvasRenderingContext2D,
  whisk: DragItem,
  ready: boolean,
  mixerLevel: number,
  time: number,
  activeMixing = false
): void {
  ctx.save();
  // Subtle ergonomic motor vibration while actively mixing batter
  const vibX = activeMixing ? Math.sin(time * 58) * (1.1 + mixerLevel * 0.16) : 0;
  const vibY = activeMixing ? Math.cos(time * 64) * 0.85 : 0;
  ctx.translate(whisk.x + vibX, whisk.y + vibY);

  if (ready && !activeMixing) {
    const pulse = 0.58 + Math.sin(time * 4.8) * 0.34;
    ctx.strokeStyle = `rgba(217, 70, 104, ${pulse.toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -4, 52, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.rotate(whisk.tilt * 0.72);

  // Tiered Electric Hand Mixer finishes (Lv.1 Pearl Cream -> Lv.2 Rose -> Lv.3 Copper -> Lv.4 Brass -> Lv.5 Master Espresso & Gold)
  const bodyPalette: Record<number, { top: string; mid: string; dark: string; accent: string }> = {
    1: { top: '#FFFDF9', mid: '#F0E4D4', dark: '#C6B39B', accent: '#D94668' },
    2: { top: '#FCE1E7', mid: '#E38A9E', dark: '#B8556E', accent: '#FDE68A' },
    3: { top: '#F6CBAE', mid: '#CE7E54', dark: '#944D2C', accent: '#FFF7ED' },
    4: { top: '#FAF0C8', mid: '#D6A64F', dark: '#986C24', accent: '#3B2316' },
    5: { top: '#583A2B', mid: '#3A2318', dark: '#21120B', accent: '#F2C96B' },
  };
  const pal = bodyPalette[Math.min(5, Math.max(1, mixerLevel))] ?? bodyPalette[1];
  const beaterColor = mixerLevel >= 4 ? '#F3D487' : mixerLevel === 3 ? '#E7B08A' : '#CBD5E1';
  const beaterHighlight = mixerLevel >= 4 ? '#FFF7D6' : '#F8FAFC';

  // 1. Dual Spinning Stainless Beaters (3D foreshortened dual blades spinning rapidly during mixing)
  const spinSpeed = activeMixing ? 22 + mixerLevel * 5 : ready ? 3.5 : 0;
  const beaterOffsets = [-12, 12];
  beaterOffsets.forEach((bx, idx) => {
    const phase = time * spinSpeed + idx * Math.PI * 0.5;
    const wA = Math.max(2.2, Math.abs(Math.cos(phase)) * 10.5);
    const wB = Math.max(2.2, Math.abs(Math.sin(phase)) * 10.5);

    // Center drive shaft
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(bx, -6);
    ctx.lineTo(bx, 52);
    ctx.stroke();

    // Subtle motion-blur halo around fast-spinning beaters while active
    if (activeMixing) {
      ctx.fillStyle = 'rgba(255, 252, 245, 0.22)';
      ctx.beginPath();
      ctx.ellipse(bx, 38, 12.5, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dual crossed wire beater cages
    ctx.strokeStyle = beaterColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(bx, 38, wA, 19, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = beaterHighlight;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(bx, 38, wB, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 2. Chrome Beater Sockets / Lower Collar
  ctx.fillStyle = '#64748B';
  roundRectPath(ctx, -20, -14, 40, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-16, -12, 32, 3);

  // 3. Ergonomic Rounded Electric Mixer Housing Body (compact & balanced)
  const bodyGrad = ctx.createLinearGradient(-26, -68, 28, -12);
  bodyGrad.addColorStop(0, pal.top);
  bodyGrad.addColorStop(0.55, pal.mid);
  bodyGrad.addColorStop(1, pal.dark);
  ctx.fillStyle = bodyGrad;
  roundRectPath(ctx, -26, -64, 52, 52, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(43, 29, 22, 0.34)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Top arched ergonomic grip handle cutout
  ctx.strokeStyle = pal.dark;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, -60);
  ctx.quadraticCurveTo(0, -86, 18, -60);
  ctx.stroke();
  ctx.strokeStyle = pal.top;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-15, -61);
  ctx.quadraticCurveTo(0, -84, 17, -61);
  ctx.stroke();

  // Specular enamel gleam & cooling louver slots
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  roundRectPath(ctx, -19, -56, 38, 7, 3.5);
  ctx.fill();

  ctx.strokeStyle = 'rgba(35, 22, 16, 0.36)';
  ctx.lineWidth = 2;
  for (let v = 0; v < 3; v++) {
    const vy = -40 + v * 6.5;
    ctx.beginPath();
    ctx.moveTo(-16, vy);
    ctx.lineTo(-4, vy);
    ctx.stroke();
  }

  // Speed selector slider & active power LED indicator
  ctx.fillStyle = 'rgba(32, 20, 14, 0.25)';
  roundRectPath(ctx, 5, -45, 14, 22, 5);
  ctx.fill();
  ctx.fillStyle = pal.accent;
  const sliderY = activeMixing ? -42 : -32;
  roundRectPath(ctx, 7, sliderY, 10, 8, 3);
  ctx.fill();
  // Subtle LED dot (glows warm emerald when mixing)
  ctx.fillStyle = activeMixing ? '#4ADE80' : ready ? '#FBBF24' : '#94A3B8';
  ctx.beginPath();
  ctx.arc(12, -26, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(-whisk.tilt * 0.72);
  // Crisp compact label beneath beaters
  ctx.fillStyle = ready ? '#D94668' : 'rgba(43, 29, 22, 0.76)';
  roundRectPath(ctx, -44, 65, 88, 21, 6);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(activeMixing ? 'Auto Mix' : ready ? 'Drop in Bowl' : 'Mixer', 0, 79);

  ctx.restore();
}

// =============================================================================
// STEP 3: POURING & MOLDING
// =============================================================================
function drawPourScene(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const { x: mx, y: my } = POUR_MOLD_CENTER;
  const fillT = state.pourProgress / 100;

  // Draw baking mold on right-center counter
  drawMoldWithBatter(ctx, state.recipe, mx, my, fillT, 0, 1.12);

  // Subtle target arc over mold when not yet pouring
  if (!state.isPouringBatter && state.pourProgress < 96) {
    const pulse = 0.5 + Math.sin(state.time * 4) * 0.35;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 248, 232, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(mx - 70, my - 145, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(43, 29, 22, 0.78)';
    roundRectPath(ctx, mx - 150, my - 235, 165, 28, 7);
    ctx.fill();
    ctx.fillStyle = '#FFF8EE';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Hold Bowl Here', mx - 68, my - 216);
    ctx.restore();
  }

  // Viscous batter ribbon stream pouring into mold
  if (state.isPouringBatter && state.pourProgress < 100) {
    const bx = state.pourBowl.x + 86;
    const by = state.pourBowl.y + 18;
    const wobble = Math.sin(state.time * 16) * 6;
    ctx.save();
    ctx.strokeStyle = state.recipe.batterColorMixed;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + 26 + wobble, (by + my) * 0.5, mx, my - 6);
    ctx.stroke();

    // Glossy highlight along stream
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(bx - 4, by + 4);
    ctx.quadraticCurveTo(bx + 20 + wobble, (by + my) * 0.5, mx - 4, my - 10);
    ctx.stroke();
    ctx.restore();
  }

  // Draggable & tiltable mixing bowl filled with smooth batter
  const bowl = state.pourBowl;
  ctx.save();
  ctx.translate(bowl.x, bowl.y);
  ctx.rotate(bowl.tilt);

  // Bowl shadow if near counter
  ctx.fillStyle = 'rgba(43, 24, 12, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 74, 86, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bowl exterior
  const grad = ctx.createLinearGradient(-105, 0, 105, 0);
  grad.addColorStop(0, '#E8D9C5');
  grad.addColorStop(0.35, '#FFF8EE');
  grad.addColorStop(1, '#CCB79B');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 105, 56, 0, 0, Math.PI, true);
  ctx.bezierCurveTo(-105, 72, -68, 82, 0, 82);
  ctx.bezierCurveTo(68, 82, 105, 72, 105, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#C9684B';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 32, 92, 34, 0, 0.14 * Math.PI, 0.86 * Math.PI);
  ctx.stroke();

  // Interior & remaining batter
  ctx.fillStyle = '#DFCBB2';
  ctx.beginPath();
  ctx.ellipse(0, 0, 96, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  const remaining = Math.max(0.08, 1 - fillT * 0.92);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 2, 90, 44, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = state.recipe.batterColorMixed;
  ctx.beginPath();
  ctx.ellipse(14 * bowl.tilt, 28 - remaining * 26, 92, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#FFF9F2';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 100, 52, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export function drawMoldWithBatter(
  ctx: CanvasRenderingContext2D,
  recipe: RecipeDef,
  cx: number,
  cy: number,
  fillT: number, // 0..1
  bakeProgress: number, // 0 = raw batter, >0 = rising & browning
  scale = 1
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const crustColor = bakeProgress > 0 ? getBakedCrustColor(recipe, bakeProgress) : recipe.batterColorMixed;
  const risePx = Math.min(1, bakeProgress / 0.8) * 28;

  const kind = getPastryVisualKind(recipe);

  // Soft realistic contact shadow beneath pan/sheet
  const shGrad = ctx.createRadialGradient(0, 44, 18, 0, 44, 152);
  shGrad.addColorStop(0, 'rgba(32, 18, 10, 0.34)');
  shGrad.addColorStop(1, 'rgba(32, 18, 10, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(0, 44, 150, 40, 0, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'cupcakes') {
    // Realistic 6-cup brushed dark steel muffin pan with unbleached parchment liners
    const panGrad = ctx.createLinearGradient(-138, -48, 138, 44);
    panGrad.addColorStop(0, '#5A6573');
    panGrad.addColorStop(0.45, '#8A96A5');
    panGrad.addColorStop(1, '#414B56');
    ctx.fillStyle = panGrad;
    roundRectPath(ctx, -138, -42, 276, 86, 14);
    ctx.fill();
    const topGrad = ctx.createLinearGradient(-134, -48, 134, 32);
    topGrad.addColorStop(0, '#A6B1BE');
    topGrad.addColorStop(0.5, '#C4CDD6');
    topGrad.addColorStop(1, '#798594');
    ctx.fillStyle = topGrad;
    roundRectPath(ctx, -134, -48, 268, 80, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const cups = [
      { x: -82, y: -22 },
      { x: 0, y: -22 },
      { x: 82, y: -22 },
      { x: -82, y: 12 },
      { x: 0, y: 12 },
      { x: 82, y: 12 },
    ];
    const isChocoMuffin = recipe.id === 'chocolate_muffin';
    cups.forEach((cup, idx) => {
      // Dark metallic cup cavity
      ctx.fillStyle = '#333C47';
      ctx.beginPath();
      ctx.ellipse(cup.x, cup.y, 33, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      // Natural fluted parchment / tulip paper cup liner rim
      ctx.strokeStyle = isChocoMuffin ? '#E5D3B3' : '#F3D6DC';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cup.x, cup.y, 28, 13.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (fillT > 0.02) {
        const cupRise = risePx * 0.78;
        const rX = 26 * Math.min(1, 0.5 + fillT * 0.5);
        const rY = 12 + cupRise * 0.52;
        const cyCup = cup.y - cupRise * 0.48;
        const domeG = ctx.createRadialGradient(cup.x - 7, cyCup - 5, 2, cup.x, cyCup, rX + 4);
        domeG.addColorStop(0, lerpColor(crustColor, '#FFF4DE', 0.22));
        domeG.addColorStop(0.68, crustColor);
        domeG.addColorStop(1, lerpColor(crustColor, '#331A0C', 0.34));
        ctx.fillStyle = domeG;
        ctx.beginPath();
        ctx.ellipse(cup.x, cyCup, rX, rY, 0, 0, Math.PI * 2);
        ctx.fill();

        // Melted chocolate chips peeking on Double Choco Muffins
        if (isChocoMuffin && fillT > 0.35) {
          ctx.fillStyle = '#241109';
          [
            [-8, -2],
            [7, -3],
            [1, 4],
          ].forEach(([ox, oy]) => {
            ctx.beginPath();
            ctx.ellipse(cup.x + ox, cyCup + oy, 3.2, 2.2, idx * 0.4, 0, Math.PI * 2);
            ctx.fill();
          });
        }
      }
    });
  } else if (kind === 'pudding') {
    // Authentic white fluted porcelain soufflé ramekin for Caramel Crème Pudding
    const ramGrad = ctx.createLinearGradient(-84, 0, 84, 0);
    ramGrad.addColorStop(0, '#D4CCC0');
    ramGrad.addColorStop(0.32, '#FFFFFF');
    ramGrad.addColorStop(0.76, '#F2ECE2');
    ramGrad.addColorStop(1, '#BEB4A6');
    ctx.fillStyle = ramGrad;
    ctx.beginPath();
    ctx.ellipse(0, 26, 78, 30, 0, 0, Math.PI);
    ctx.lineTo(-82, -22);
    ctx.ellipse(0, -22, 82, 31, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();

    // Vertical ceramic ramekin ribs
    ctx.strokeStyle = 'rgba(130, 118, 102, 0.25)';
    ctx.lineWidth = 2;
    for (let r = -5; r <= 5; r++) {
      const rx = r * 14;
      ctx.beginPath();
      ctx.moveTo(rx, -12);
      ctx.lineTo(rx * 0.94, 34);
      ctx.stroke();
    }

    // Inner ramekin well
    ctx.fillStyle = '#DFD7CB';
    ctx.beginPath();
    ctx.ellipse(0, -22, 74, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    if (fillT > 0.02) {
      const levelY = -8 - fillT * 12 - risePx * 0.25;
      const custGrad = ctx.createRadialGradient(-16, levelY - 5, 4, 0, levelY, 74);
      custGrad.addColorStop(0, lerpColor(crustColor, '#FFFBE6', 0.3));
      custGrad.addColorStop(0.75, crustColor);
      custGrad.addColorStop(1, '#8C4310');
      ctx.fillStyle = custGrad;
      ctx.beginPath();
      ctx.ellipse(0, levelY, 71, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      // Glossy custard reflection
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-22, levelY - 6, 20, 6, -0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Porcelain rim lip
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, -22, 78, 29, 0, 0, Math.PI);
    ctx.stroke();
  } else if (kind === 'tea_cake') {
    // Authentic Rectangular Dark-Steel Bakery Loaf Pan with Parchment Lift Ears (Classic Dry Tea Cake!)
    const loafBody = ctx.createLinearGradient(-136, -30, 136, 40);
    loafBody.addColorStop(0, '#3D4652');
    loafBody.addColorStop(0.35, '#647182');
    loafBody.addColorStop(0.75, '#4A5564');
    loafBody.addColorStop(1, '#2B333D');
    ctx.fillStyle = loafBody;
    ctx.beginPath();
    ctx.moveTo(-136, -24);
    ctx.lineTo(136, -24);
    ctx.lineTo(122, 36);
    ctx.lineTo(-122, 36);
    ctx.closePath();
    ctx.fill();

    // Unbleached parchment sling tabs overhanging front & back edges
    ctx.fillStyle = '#F5EBD6';
    roundRectPath(ctx, -108, -32, 216, 16, 4);
    ctx.fill();

    // Inner dark baking well
    ctx.fillStyle = '#252C35';
    roundRectPath(ctx, -126, -28, 252, 40, 8);
    ctx.fill();

    if (fillT > 0.02) {
      const topY = -6 - fillT * 18 - risePx * 0.92;
      const domeH = 26 + risePx * 0.55;
      // Golden domed tea cake loaf rising out of rectangular tin
      const domeG = ctx.createLinearGradient(0, topY - domeH * 0.65, 0, topY + 22);
      domeG.addColorStop(0, lerpColor(crustColor, '#FFF2D0', bakeProgress > 0.25 ? 0.2 : 0.12));
      domeG.addColorStop(0.55, crustColor);
      domeG.addColorStop(1, lerpColor(crustColor, '#4A2611', 0.36));
      ctx.fillStyle = domeG;
      roundRectPath(ctx, -118, topY - domeH * 0.45, 236, domeH + 14, 18);
      ctx.fill();

      // Authentic center-length baked Tea Cake crest crack revealing warm golden crumb!
      if (bakeProgress > 0.22) {
        const crackAlpha = Math.min(1, (bakeProgress - 0.22) / 0.38);
        ctx.save();
        ctx.globalAlpha = crackAlpha;
        ctx.fillStyle = lerpColor(crustColor, '#FCE6A4', 0.56);
        ctx.beginPath();
        ctx.moveTo(-92, topY - 2);
        ctx.quadraticCurveTo(-30, topY - 10, 0, topY - 6);
        ctx.quadraticCurveTo(38, topY - 10, 92, topY - 2);
        ctx.quadraticCurveTo(34, topY + 5, 0, topY + 3);
        ctx.quadraticCurveTo(-36, topY + 5, -92, topY - 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = lerpColor(crustColor, '#4D260F', 0.55);
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Rolled metallic loaf-pan front flange lip
    const lipGrad = ctx.createLinearGradient(-142, 0, 142, 0);
    lipGrad.addColorStop(0, '#7B8796');
    lipGrad.addColorStop(0.45, '#CFD7E0');
    lipGrad.addColorStop(1, '#586472');
    ctx.fillStyle = lipGrad;
    roundRectPath(ctx, -142, -28, 284, 9, 4.5);
    ctx.fill();
    // Front pan wall sheen
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(-114, -14, 228, 8);
  } else if (kind === 'cake') {
    // Round brushed aluminum springform cake pan
    const panGrad = ctx.createLinearGradient(-115, 0, 115, 0);
    panGrad.addColorStop(0, '#64748B');
    panGrad.addColorStop(0.35, '#CBD5E1');
    panGrad.addColorStop(0.8, '#94A3B8');
    panGrad.addColorStop(1, '#475569');
    ctx.fillStyle = panGrad;
    ctx.beginPath();
    ctx.ellipse(0, 26, 112, 42, 0, 0, Math.PI);
    ctx.lineTo(-112, -24);
    ctx.ellipse(0, -24, 112, 42, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();

    // Inner dark cavity
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(0, -24, 104, 37, 0, 0, Math.PI * 2);
    ctx.fill();

    if (fillT > 0.02) {
      const levelY = 6 - fillT * 26 - risePx;
      const sideGrad = ctx.createLinearGradient(-102, 0, 102, 0);
      sideGrad.addColorStop(0, lerpColor(crustColor, '#3A2112', 0.34));
      sideGrad.addColorStop(0.28, lerpColor(crustColor, '#FFFFFF', 0.1));
      sideGrad.addColorStop(0.72, crustColor);
      sideGrad.addColorStop(1, lerpColor(crustColor, '#2C180C', 0.42));
      ctx.fillStyle = sideGrad;
      ctx.beginPath();
      ctx.ellipse(0, levelY + 14, 102, 36, 0, 0, Math.PI);
      ctx.lineTo(-102, levelY);
      ctx.ellipse(0, levelY, 102, 36 + risePx * 0.32, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();

      const domeGrad = ctx.createRadialGradient(-24, levelY - 12, 8, 0, levelY, 108);
      domeGrad.addColorStop(0, lerpColor(crustColor, '#FFF4DC', bakeProgress > 0.2 ? 0.22 : 0.14));
      domeGrad.addColorStop(0.68, crustColor);
      domeGrad.addColorStop(1, lerpColor(crustColor, '#4A2611', bakeProgress > 0.25 ? 0.36 : 0.16));
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.ellipse(0, levelY, 102, 36 + risePx * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(0, -24, 108, 39, 0, 0, Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#CBD5E1';
    roundRectPath(ctx, 102, -26, 12, 26, 4);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (kind === 'tart') {
    // Realistic dark carbon-steel / antique-brass fluted French tart ring
    const ringGrad = ctx.createLinearGradient(-118, 0, 118, 0);
    ringGrad.addColorStop(0, '#6B4E26');
    ringGrad.addColorStop(0.35, '#C99B52');
    ringGrad.addColorStop(0.75, '#9C7032');
    ringGrad.addColorStop(1, '#543A1B');
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.ellipse(0, 12, 118, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#523B1D';
    ctx.beginPath();
    ctx.ellipse(0, -6, 114, 43, 0, 0, Math.PI * 2);
    ctx.fill();

    // Scalloped fluted metal rim
    ctx.fillStyle = '#D6AA62';
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 112, -6 + Math.sin(a) * 41, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (fillT > 0.02) {
      const levelY = -2 - fillT * 9 - risePx * 0.4;
      const fillG = ctx.createRadialGradient(-24, levelY - 8, 6, 0, levelY, 104);
      fillG.addColorStop(0, lerpColor(crustColor, '#FFF4DA', 0.2));
      fillG.addColorStop(0.75, crustColor);
      fillG.addColorStop(1, lerpColor(crustColor, '#4A2510', 0.35));
      ctx.fillStyle = fillG;
      ctx.beginPath();
      ctx.ellipse(
        0,
        levelY,
        104 * Math.min(1, 0.4 + fillT * 0.6),
        37 * Math.min(1, 0.4 + fillT * 0.6),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  } else if (kind === 'croissants') {
    // Dark seasoned steel baking sheet + unbleached parchment + 4 crescent laminated French croissants!
    const sheetGrad = ctx.createLinearGradient(-144, -46, 144, 46);
    sheetGrad.addColorStop(0, '#363D47');
    sheetGrad.addColorStop(0.5, '#55606E');
    sheetGrad.addColorStop(1, '#2B313A');
    ctx.fillStyle = sheetGrad;
    roundRectPath(ctx, -144, -48, 288, 96, 10);
    ctx.fill();
    ctx.fillStyle = '#F6ECDC';
    roundRectPath(ctx, -132, -39, 264, 78, 4);
    ctx.fill();

    const slots = [
      { x: -64, y: -15, rot: -0.1 },
      { x: 64, y: -15, rot: 0.1 },
      { x: -60, y: 18, rot: 0.08 },
      { x: 60, y: 18, rot: -0.08 },
    ];
    if (fillT > 0.02) {
      const s = Math.min(1, 0.4 + fillT * 0.6);
      const puff = 1 + (risePx / 28) * 0.22;
      slots.forEach((slot) => {
        ctx.save();
        ctx.translate(slot.x, slot.y - risePx * 0.22);
        ctx.rotate(slot.rot);
        ctx.scale(s * puff, s * puff);
        // Crescent shadow
        ctx.fillStyle = 'rgba(42, 24, 12, 0.2)';
        ctx.beginPath();
        ctx.ellipse(0, 7, 40, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        // Curved laminated segments (outer tips -> middle roll)
        const segs = [
          [-26, 4, 12, 8, -0.35],
          [26, 4, 12, 8, 0.35],
          [-14, 0, 15, 11, -0.18],
          [14, 0, 15, 11, 0.18],
          [0, -3, 18, 14, 0],
        ];
        segs.forEach(([ox, oy, rx, ry, a]) => {
          ctx.save();
          ctx.translate(ox, oy);
          ctx.rotate(a);
          const cg = ctx.createRadialGradient(-4, -5, 1, 0, 0, rx + 3);
          cg.addColorStop(0, lerpColor(crustColor, '#FFF4D8', 0.28));
          cg.addColorStop(0.65, crustColor);
          cg.addColorStop(1, lerpColor(crustColor, '#4D220A', 0.42));
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = lerpColor(crustColor, '#3E1B08', 0.38);
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        });
        ctx.restore();
      });
    }
  } else {
    // Dark seasoned steel baking sheet + unbleached parchment + 5 real artisan cookies!
    const sheetGrad = ctx.createLinearGradient(-144, -46, 144, 46);
    sheetGrad.addColorStop(0, '#363D47');
    sheetGrad.addColorStop(0.5, '#55606E');
    sheetGrad.addColorStop(1, '#2B313A');
    ctx.fillStyle = sheetGrad;
    roundRectPath(ctx, -144, -48, 288, 96, 10);
    ctx.fill();
    ctx.fillStyle = '#F6ECDC';
    roundRectPath(ctx, -132, -39, 264, 78, 4);
    ctx.fill();

    const cookies = [
      { x: -80, y: -14 },
      { x: 0, y: -18 },
      { x: 80, y: -14 },
      { x: -42, y: 18 },
      { x: 44, y: 18 },
    ];
    if (fillT > 0.02) {
      const rScale = Math.min(1, 0.38 + fillT * 0.62);
      const spread = 1 + (risePx / 28) * 0.14;
      cookies.forEach((c) => {
        const rx = 29 * rScale * spread;
        const ry = 15 * rScale * spread;
        const cyC = c.y - risePx * 0.2;
        ctx.fillStyle = 'rgba(42, 24, 12, 0.2)';
        ctx.beginPath();
        ctx.ellipse(c.x, cyC + 4, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        const ckGrad = ctx.createRadialGradient(c.x - 6, cyC - 3, 2, c.x, cyC, rx + 2);
        ckGrad.addColorStop(0, lerpColor(crustColor, '#FFF5DE', 0.22));
        ckGrad.addColorStop(0.7, crustColor);
        ckGrad.addColorStop(1, lerpColor(crustColor, '#4A250E', 0.42));
        ctx.fillStyle = ckGrad;
        ctx.beginPath();
        ctx.ellipse(c.x, cyC, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  ctx.restore();
}

// =============================================================================
// STEP 4: REALISTIC 2.5D COMMERCIAL CONVECTION OVEN & BAKING PHYSICS
// =============================================================================
function drawBakeScene(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const { x: ox, y: oy, w: ow, h: oh } = OVEN_RECT;
  const { x: cx, y: cy, w: cw, h: ch } = OVEN_CHAMBER;
  // Realistic safety interlock: heating coils & convection fan NEVER engage while the oven door is open!
  const ovenHeating = state.ovenDoorClosed && state.ovenTemp > 0 && !state.bakeFinished;
  const heatIntensity = !ovenHeating
    ? 0
    : state.ovenTemp === 160
    ? 0.55
    : state.ovenTemp === 180
    ? 0.8
    : 1.0;

  // 1. Deep contact shadow & heavy rubber leveling feet resting on marble counter
  ctx.fillStyle = 'rgba(18, 12, 10, 0.38)';
  ctx.beginPath();
  ctx.ellipse(ox + ow / 2, oy + oh + 10, ow * 0.52, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  [ox + 34, ox + ow - 64].forEach((fx) => {
    const footG = ctx.createLinearGradient(fx, oy + oh - 4, fx + 30, oy + oh - 4);
    footG.addColorStop(0, '#1E2228');
    footG.addColorStop(0.5, '#47505C');
    footG.addColorStop(1, '#14171C');
    ctx.fillStyle = footG;
    roundRectPath(ctx, fx, oy + oh - 6, 30, 16, 5);
    ctx.fill();
  });

  // 2. Dimensional 2.5D top bevel roof of commercial stainless oven (upgrades to warm copper/brass trim at Lv.4+)
  const ovenLv = state.ovenLevel ?? 1;
  const roofGrad = ctx.createLinearGradient(ox, oy - 16, ox, oy + 6);
  if (ovenLv >= 4) {
    roofGrad.addColorStop(0, '#9A633C');
    roofGrad.addColorStop(0.55, '#E4B88E');
    roofGrad.addColorStop(1, '#B88358');
  } else {
    roofGrad.addColorStop(0, '#9DA8B4');
    roofGrad.addColorStop(0.55, '#E4EAF0');
    roofGrad.addColorStop(1, '#C5CED8');
  }
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(ox + 18, oy - 14);
  ctx.lineTo(ox + ow - 18, oy - 14);
  ctx.lineTo(ox + ow - 4, oy + 6);
  ctx.lineTo(ox + 4, oy + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = ovenLv >= 4 ? '#8A5632' : '#7C8794';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Subtle Warm Lamp halogen glow along top edge when Warm Lamp & Lounge upgrade is purchased (Lv.2+)
  if ((state.patienceLevel ?? 1) >= 2) {
    const warmStrength = Math.min(0.24, 0.08 + ((state.patienceLevel ?? 1) - 1) * 0.05);
    const warmGrad = ctx.createRadialGradient(ox + ow / 2, oy - 18, 12, ox + ow / 2, oy + 32, ow * 0.56);
    warmGrad.addColorStop(0, `rgba(253, 214, 118, ${warmStrength.toFixed(3)})`);
    warmGrad.addColorStop(1, 'rgba(253, 214, 118, 0)');
    ctx.fillStyle = warmGrad;
    ctx.fillRect(ox - 24, oy - 28, ow + 48, 86);
  }

  // Top exhaust heat-vent louver slots
  for (let i = 0; i < 11; i++) {
    const vx = ox + 58 + i * 32;
    ctx.fillStyle = '#252B33';
    roundRectPath(ctx, vx, oy - 9, 20, 4.5, 2);
    ctx.fill();
  }

  // Subtle thermal shimmer rising out of the top oven vent when hot
  if (heatIntensity > 0) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const sx = ox + 115 + i * 76 + Math.sin(state.time * 3.4 + i) * 7;
      const rise = ((state.time * 28 + i * 19) % 44);
      const alpha = (1 - rise / 44) * 0.16 * heatIntensity;
      ctx.strokeStyle = `rgba(255, 240, 220, ${alpha})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx, oy - 14 - rise * 0.4);
      ctx.quadraticCurveTo(sx + Math.sin(state.time * 5 + i) * 9, oy - 28 - rise * 0.7, sx - 3, oy - 42 - rise);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Brushed Stainless-Steel Main Oven Chassis with specular vertical & horizontal sheen
  const bodyGrad = ctx.createLinearGradient(ox, oy, ox + ow, oy);
  bodyGrad.addColorStop(0, '#8D97A3');
  bodyGrad.addColorStop(0.08, '#CFD6DE');
  bodyGrad.addColorStop(0.24, '#EEF2F6');
  bodyGrad.addColorStop(0.52, '#D3DBE3');
  bodyGrad.addColorStop(0.84, '#E7ECF2');
  bodyGrad.addColorStop(0.95, '#B4BEC9');
  bodyGrad.addColorStop(1, '#7D8793');
  ctx.fillStyle = bodyGrad;
  roundRectPath(ctx, ox, oy, ow, oh, 18);
  ctx.fill();

  // Subtle brushed-steel hairline texture + top-edge specular chamfer
  ctx.save();
  roundRectPath(ctx, ox, oy, ow, oh, 18);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let ly = oy + 118; ly < oy + oh; ly += 6) {
    ctx.beginPath();
    ctx.moveTo(ox, ly);
    ctx.lineTo(ox + ow, ly);
    ctx.stroke();
  }
  // Bottom steel shadow lip
  const botGrad = ctx.createLinearGradient(0, oy + oh - 22, 0, oy + oh);
  botGrad.addColorStop(0, 'rgba(20, 26, 34, 0)');
  botGrad.addColorStop(1, 'rgba(20, 26, 34, 0.28)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(ox, oy + oh - 22, ow, 22);
  ctx.restore();

  ctx.strokeStyle = ovenLv >= 3 ? '#C89B4C' : '#6D7784';
  ctx.lineWidth = ovenLv >= 3 ? 2.8 : 2.5;
  roundRectPath(ctx, ox, oy, ow, oh, 18);
  ctx.stroke();

  // 4. Recessed Matte-Black Anodized Glass Control Fascia
  const panelX = ox + 14;
  const panelY = oy + 14;
  const panelW = ow - 28;
  const panelH = 96;
  const panelGrad = ctx.createLinearGradient(panelX, panelY, panelX, panelY + panelH);
  panelGrad.addColorStop(0, '#272D36');
  panelGrad.addColorStop(0.45, '#191D24');
  panelGrad.addColorStop(1, '#12151B');
  ctx.fillStyle = panelGrad;
  roundRectPath(ctx, panelX, panelY, panelW, panelH, 12);
  ctx.fill();
  ctx.strokeStyle = ovenLv >= 2 ? '#C99642' : '#4B5563';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle top glass specular strip across control panel
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  roundRectPath(ctx, panelX + 4, panelY + 3, panelW - 8, 22, 8);
  ctx.fill();

  // 4 tiny corner stainless hex screws on fascia
  [
    [panelX + 10, panelY + 10],
    [panelX + panelW - 10, panelY + 10],
    [panelX + 10, panelY + panelH - 10],
    [panelX + panelW - 10, panelY + panelH - 10],
  ].forEach(([sx, sy]) => {
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // 5. Realistic Machined Knurled Stainless Thermostat Dial (`OVEN_DIAL`)
  const dial = OVEN_DIAL;
  const temps: Array<0 | 160 | 180 | 200> = [0, 160, 180, 200];
  const dialAngles = [-Math.PI * 0.78, -Math.PI * 0.3, Math.PI * 0.15, Math.PI * 0.62];
  const activeIdx = temps.indexOf(state.ovenTemp);

  // Printed radial tick marks & crisp engraved °C markings
  ctx.font = '600 10.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  temps.forEach((t, i) => {
    const a = dialAngles[i] - Math.PI / 2;
    const tx0 = dial.x + Math.cos(a) * (dial.r + 3);
    const ty0 = dial.y + Math.sin(a) * (dial.r + 3);
    const tx1 = dial.x + Math.cos(a) * (dial.r + 8);
    const ty1 = dial.y + Math.sin(a) * (dial.r + 8);
    const isTarget = state.order && t === state.order.targetTemp;
    ctx.strokeStyle = t === state.ovenTemp ? '#FDE68A' : isTarget ? '#4ADE80' : '#64748B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx0, ty0);
    ctx.lineTo(tx1, ty1);
    ctx.stroke();

    const lx = dial.x + Math.cos(a) * (dial.r + 20);
    const ly = dial.y + Math.sin(a) * (dial.r + 20) + 3.5;
    ctx.fillStyle = t === state.ovenTemp ? '#FDE68A' : isTarget ? '#86EFAC' : '#94A3B8';
    ctx.fillText(t === 0 ? 'OFF' : `${t}°`, lx, ly);
  });

  // Cast shadow beneath 3D protruding knob
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.arc(dial.x + 2, dial.y + 4, dial.r + 1, 0, Math.PI * 2);
  ctx.fill();

  // Outer knurled stainless-steel bezel ring
  const knobBezel = ctx.createLinearGradient(dial.x - dial.r, dial.y - dial.r, dial.x + dial.r, dial.y + dial.r);
  knobBezel.addColorStop(0, '#F1F5F9');
  knobBezel.addColorStop(0.45, '#94A3B8');
  knobBezel.addColorStop(0.75, '#475569');
  knobBezel.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = knobBezel;
  ctx.beginPath();
  ctx.arc(dial.x, dial.y, dial.r, 0, Math.PI * 2);
  ctx.fill();

  // Subtle radial knurling notches around metallic grip
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 24; k++) {
    const ka = (k / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(dial.x + Math.cos(ka) * (dial.r - 4), dial.y + Math.sin(ka) * (dial.r - 4));
    ctx.lineTo(dial.x + Math.cos(ka) * dial.r, dial.y + Math.sin(ka) * dial.r);
    ctx.stroke();
  }

  // Brushed dark-anodized knob face with radial sheen
  const capGrad = ctx.createRadialGradient(dial.x - 8, dial.y - 8, 2, dial.x, dial.y, dial.r - 5);
  capGrad.addColorStop(0, '#47505C');
  capGrad.addColorStop(0.6, '#232830');
  capGrad.addColorStop(1, '#14171C');
  ctx.fillStyle = capGrad;
  ctx.beginPath();
  ctx.arc(dial.x, dial.y, dial.r - 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Engraved metallic pointer ridge
  const pointerA = dialAngles[Math.max(0, activeIdx)] - Math.PI / 2;
  ctx.strokeStyle = state.ovenTemp > 0 ? '#FB923C' : '#E2E8F0';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(dial.x + Math.cos(pointerA) * 5, dial.y + Math.sin(pointerA) * 5);
  ctx.lineTo(dial.x + Math.cos(pointerA) * (dial.r - 8), dial.y + Math.sin(pointerA) * (dial.r - 8));
  ctx.stroke();

  // Glowing Pilot Indicator Lamp ("HEAT") right beside the dial
  const ledX = ox + 178;
  const ledY = oy + 46;
  ctx.fillStyle = '#0F1318';
  ctx.beginPath();
  ctx.arc(ledX, ledY, 7.5, 0, Math.PI * 2);
  ctx.fill();
  if (heatIntensity > 0) {
    const ledGlow = ctx.createRadialGradient(ledX, ledY, 1, ledX, ledY, 16);
    ledGlow.addColorStop(0, 'rgba(255, 130, 50, 0.9)');
    ledGlow.addColorStop(0.5, 'rgba(239, 68, 68, 0.35)');
    ledGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = ledGlow;
    ctx.beginPath();
    ctx.arc(ledX, ledY, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = heatIntensity > 0 ? '#FF6B2B' : '#3E2723';
  ctx.beginPath();
  ctx.arc(ledX, ledY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(ledX - 1.5, ledY - 1.5, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 8px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HEAT', ledX, ledY + 17);

  // 6. Recessed LED Oven Timer & Doneness Thermometer Readout
  const gaugeX = ox + 202;
  const gaugeY = oy + 28;
  const gaugeW = 234;

  // Dark glass LED timer window
  ctx.fillStyle = '#0B0E12';
  roundRectPath(ctx, gaugeX, gaugeY, 102, 30, 6);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = state.bakingActive ? '#FBBF24' : '#64748B';
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  const secs = Math.floor(state.bakeTimerSec);
  const tenths = Math.floor((state.bakeTimerSec - secs) * 10);
  ctx.fillText(`${String(secs).padStart(2, '0')}.${tenths}s`, gaugeX + 51, gaugeY + 20);

  // Target baking style & temp readout
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'right';
  const targetTemp = state.order?.targetTemp ?? state.recipe.targetTemp;
  const bakeStyle = state.order?.bakingLabel ?? 'Golden Baked';
  ctx.fillText(`Target ${targetTemp}°C · ${bakeStyle}`, gaugeX + gaugeW, gaugeY + 19);

  // Doneness Meter Bar with stainless bevel
  const barY = gaugeY + 41;
  const barH = 15;
  ctx.fillStyle = '#0B0E12';
  roundRectPath(ctx, gaugeX, barY, gaugeW, barH, 7.5);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const perfMin = state.order?.perfectMin ?? 0.56;
  const perfMax = state.order?.perfectMax ?? 0.80;
  const maxProgress = 1.25;
  const xPerfMin = gaugeX + (perfMin / maxProgress) * gaugeW;
  const xPerfMax = gaugeX + (perfMax / maxProgress) * gaugeW;
  const xBurnt = gaugeX + (1.0 / maxProgress) * gaugeW;

  ctx.save();
  roundRectPath(ctx, gaugeX + 2, barY + 2, gaugeW - 4, barH - 4, 5.5);
  ctx.clip();
  ctx.fillStyle = '#C9A882';
  ctx.fillRect(gaugeX, barY, xPerfMin - gaugeX, barH);
  ctx.fillStyle = '#22C55E';
  ctx.fillRect(xPerfMin, barY, xPerfMax - xPerfMin, barH);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(xPerfMax, barY, xBurnt - xPerfMax, barH);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(xBurnt, barY, gaugeX + gaugeW - xBurnt, barH);
  ctx.restore();

  // Illuminated needle
  const needleX = gaugeX + Math.min(1, state.bakeProgress / maxProgress) * gaugeW;
  ctx.fillStyle = '#FFFFFF';
  roundRectPath(ctx, needleX - 2.5, barY - 3.5, 5, barH + 7, 2.5);
  ctx.fill();

  ctx.font = '600 9.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.textAlign = 'left';
  ctx.fillText('Raw', gaugeX, barY + 26);
  ctx.fillStyle = '#86EFAC';
  ctx.textAlign = 'center';
  ctx.fillText('PERFECT', (xPerfMin + xPerfMax) / 2, barY + 26);
  ctx.fillStyle = '#FCA5A5';
  ctx.textAlign = 'right';
  ctx.fillText('Burnt', gaugeX + gaugeW, barY + 26);

  // 7. Recessed Dark-Enamel Oven Cavity with True 2.5D Perspective Interior Walls!
  ctx.save();
  roundRectPath(ctx, cx, cy, cw, ch, 12);
  ctx.clip();

  // Back enamel wall (recessed inset rectangle)
  const insetX = 36;
  const insetY = 26;
  const bx = cx + insetX;
  const by = cy + insetY;
  const bw = cw - insetX * 2;
  const bh = ch - insetY * 2;

  // Base cavity fill
  ctx.fillStyle = '#15171C';
  ctx.fillRect(cx, cy, cw, ch);

  // Perspective Ceiling
  const ceilGrad = ctx.createLinearGradient(0, cy, 0, by);
  ceilGrad.addColorStop(0, '#2A2E36');
  ceilGrad.addColorStop(1, '#14171D');
  ctx.fillStyle = ceilGrad;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + cw, cy);
  ctx.lineTo(bx + bw, by);
  ctx.lineTo(bx, by);
  ctx.closePath();
  ctx.fill();

  // Perspective Floor (dark porcelain enamel deck)
  const floorGrad = ctx.createLinearGradient(0, by + bh, 0, cy + ch);
  floorGrad.addColorStop(0, '#1B1E24');
  floorGrad.addColorStop(1, '#2D323B');
  ctx.fillStyle = floorGrad;
  ctx.beginPath();
  ctx.moveTo(bx, by + bh);
  ctx.lineTo(bx + bw, by + bh);
  ctx.lineTo(cx + cw, cy + ch);
  ctx.lineTo(cx, cy + ch);
  ctx.closePath();
  ctx.fill();

  // Perspective Left & Right Interior Walls
  const leftWallGrad = ctx.createLinearGradient(cx, 0, bx, 0);
  leftWallGrad.addColorStop(0, '#2B3038');
  leftWallGrad.addColorStop(1, '#181B21');
  ctx.fillStyle = leftWallGrad;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(bx, by);
  ctx.lineTo(bx, by + bh);
  ctx.lineTo(cx, cy + ch);
  ctx.closePath();
  ctx.fill();

  const rightWallGrad = ctx.createLinearGradient(bx + bw, 0, cx + cw, 0);
  rightWallGrad.addColorStop(0, '#181B21');
  rightWallGrad.addColorStop(1, '#2B3038');
  ctx.fillStyle = rightWallGrad;
  ctx.beginPath();
  ctx.moveTo(bx + bw, by);
  ctx.lineTo(cx + cw, cy);
  ctx.lineTo(cx + cw, cy + ch);
  ctx.lineTo(bx + bw, by + bh);
  ctx.closePath();
  ctx.fill();

  // Embossed Rack Guide Rails on Left & Right Walls (3 shelf levels)
  [by + bh * 0.32, by + bh * 0.62, by + bh * 0.85].forEach((ry) => {
    const outerRy = cy + ((ry - by) / bh) * ch;
    ctx.strokeStyle = '#3E4552';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + 4, outerRy);
    ctx.lineTo(bx - 2, ry);
    ctx.moveTo(cx + cw - 4, outerRy);
    ctx.lineTo(bx + bw + 2, ry);
    ctx.stroke();
  });

  // Back Wall Convection Fan Housing & Spinning Blades!
  const fanCx = cx + cw / 2;
  const fanCy = by + bh * 0.48;
  const fanR = 34;
  ctx.fillStyle = '#0E1014';
  ctx.beginPath();
  ctx.arc(fanCx, fanCy, fanR, 0, Math.PI * 2);
  ctx.fill();

  // Spinning fan blades (turn ONLY when oven door is closed AND temperature is ON!)
  const fanSpeed = !ovenHeating ? 0 : state.ovenTemp === 160 ? 6 : state.ovenTemp === 180 ? 9 : 13;
  const fanAngle = state.time * fanSpeed;
  ctx.save();
  ctx.translate(fanCx, fanCy);
  ctx.rotate(fanAngle);
  ctx.fillStyle = '#3A424E';
  for (let b = 0; b < 5; b++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.ellipse(14, 0, 14, 5.5, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Circular perforated steel convection fan grille overlay
  ctx.strokeStyle = '#3B424D';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(fanCx, fanCy, fanR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(fanCx, fanCy, fanR * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  for (let g = 0; g < 6; g++) {
    const ga = (g / 6) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(fanCx - Math.cos(ga) * fanR, fanCy - Math.sin(ga) * fanR);
    ctx.lineTo(fanCx + Math.cos(ga) * fanR, fanCy + Math.sin(ga) * fanR);
    ctx.stroke();
  }

  // Warm Interior Halogen Oven Lamp (upper right corner — glows gently whenever door is open OR oven is ON!)
  const lampOn = !state.ovenDoorClosed || heatIntensity > 0;
  const lampX = bx + bw - 26;
  const lampY = by + 16;
  if (lampOn) {
    const lampCone = ctx.createRadialGradient(lampX, lampY, 4, cx + cw / 2, cy + ch * 0.58, cw * 0.72);
    lampCone.addColorStop(0, 'rgba(255, 232, 168, 0.42)');
    lampCone.addColorStop(0.45, 'rgba(255, 198, 110, 0.16)');
    lampCone.addColorStop(1, 'rgba(255, 160, 70, 0)');
    ctx.fillStyle = lampCone;
    ctx.fillRect(cx, cy, cw, ch);
  }
  ctx.fillStyle = lampOn ? '#FEF08A' : '#475569';
  ctx.beginPath();
  ctx.ellipse(lampX, lampY, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Radiant incandescent heat bloom from top & bottom coils
  if (heatIntensity > 0) {
    const pulse = 0.92 + Math.sin(state.time * 4.5) * 0.08;
    const topGlow = ctx.createRadialGradient(cx + cw / 2, cy + 16, 12, cx + cw / 2, cy + 36, cw * 0.56);
    topGlow.addColorStop(0, `rgba(255, 122, 42, ${0.46 * heatIntensity * pulse})`);
    topGlow.addColorStop(0.55, `rgba(234, 72, 22, ${0.18 * heatIntensity})`);
    topGlow.addColorStop(1, 'rgba(200, 40, 10, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(cx, cy, cw, ch);

    const botGlow = ctx.createRadialGradient(cx + cw / 2, cy + ch - 14, 12, cx + cw / 2, cy + ch - 26, cw * 0.55);
    botGlow.addColorStop(0, `rgba(255, 110, 36, ${0.42 * heatIntensity * pulse})`);
    botGlow.addColorStop(1, 'rgba(200, 40, 10, 0)');
    ctx.fillStyle = botGlow;
    ctx.fillRect(cx, cy, cw, ch);
  }

  // Serpentine Tubular Heating Elements (Top Broiler & Bottom Bake Coil)
  const drawHeatingCoil = (coilY: number) => {
    const coreColor = heatIntensity > 0 ? lerpColor('#525866', '#FF9F4A', heatIntensity) : '#3D434F';
    const outerColor = heatIntensity > 0 ? lerpColor('#3F4552', '#EA3E16', heatIntensity) : '#2B303A';

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const drawWave = () => {
      ctx.beginPath();
      ctx.moveTo(bx + 18, coilY);
      const segs = 6;
      const segW = (bw - 36) / segs;
      for (let i = 0; i < segs; i++) {
        const x0 = bx + 18 + i * segW;
        const midX = x0 + segW * 0.5;
        const x1 = x0 + segW;
        const yOff = i % 2 === 0 ? -5 : 5;
        ctx.quadraticCurveTo(midX, coilY + yOff, x1, coilY);
      }
      ctx.stroke();
    };
    if (heatIntensity > 0) {
      ctx.shadowColor = `rgba(255, 92, 28, ${0.85 * heatIntensity})`;
      ctx.shadowBlur = 14 * heatIntensity;
    }
    ctx.strokeStyle = outerColor;
    ctx.lineWidth = 7;
    drawWave();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 2.6;
    drawWave();
    ctx.restore();
  };
  drawHeatingCoil(cy + 17);
  drawHeatingCoil(cy + ch - 14);

  // 8. Realistic 2.5D Perspective Chrome-Wire Oven Rack Shelf
  const rackFrontY = cy + ch - 52;
  const rackBackY = by + bh - 34;

  // Back wire bar
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bx + 2, rackBackY);
  ctx.lineTo(bx + bw - 2, rackBackY);
  ctx.stroke();

  // Converging depth perspective wire rods (gives genuine 3D shelf surface!)
  const wireCount = 11;
  for (let i = 0; i <= wireCount; i++) {
    const t = i / wireCount;
    const xFront = cx + 14 + t * (cw - 28);
    const xBack = bx + 4 + t * (bw - 8);
    ctx.strokeStyle = i === 0 || i === wireCount ? '#CBD5E1' : '#94A3B8';
    ctx.lineWidth = i === 0 || i === wireCount ? 3.5 : 2;
    ctx.beginPath();
    ctx.moveTo(xBack, rackBackY);
    ctx.lineTo(xFront, rackFrontY);
    ctx.stroke();
  }

  // Mid cross brace + thick shiny chrome front lip bar
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + 22, (rackFrontY + rackBackY) * 0.5);
  ctx.lineTo(cx + cw - 22, (rackFrontY + rackBackY) * 0.5);
  ctx.stroke();

  const barGrad = ctx.createLinearGradient(0, rackFrontY - 3, 0, rackFrontY + 4);
  barGrad.addColorStop(0, '#F8FAFC');
  barGrad.addColorStop(0.5, '#94A3B8');
  barGrad.addColorStop(1, '#475569');
  ctx.strokeStyle = barGrad;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx + 12, rackFrontY);
  ctx.lineTo(cx + cw - 12, rackFrontY);
  ctx.stroke();

  // Highlight drop zone inside oven if pan isn't in yet
  if (!state.panInOven && !state.bakeFinished) {
    const pulse = 0.55 + Math.sin(state.time * 4.5) * 0.35;
    ctx.strokeStyle = `rgba(253, 224, 71, ${pulse})`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 7]);
    roundRectPath(ctx, cx + 68, rackFrontY - 82, cw - 136, 72, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#FEF08A';
    ctx.font = '600 13.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Drag Pan Onto Wire Rack', cx + cw / 2, rackFrontY - 40);
  }

  // Draw realistic baking pan sitting ON the chrome wire rack
  if (state.panInOven) {
    drawMoldWithBatter(ctx, state.recipe, cx + cw / 2, rackFrontY - 28, 1, state.bakeProgress, 0.86);
  }

  // Subtle curling baking steam & heat convection wisps inside cavity while baking
  if (state.bakingActive) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const hx = cx + 92 + i * 62;
      const cycle = (state.time * 0.6 + i * 0.27) % 1;
      const hy = rackFrontY - 40 - cycle * 95;
      const alpha = Math.sin(cycle * Math.PI) * 0.24;
      ctx.strokeStyle =
        state.bakeProgress > 0.9
          ? `rgba(120, 110, 105, ${alpha * 1.4})`
          : `rgba(255, 240, 210, ${alpha})`;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 24);
      ctx.quadraticCurveTo(hx + Math.sin(state.time * 4 + i * 2) * 11, hy + 10, hx - 3, hy - 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore(); // end cavity clip

  // Dark rubber thermal door gasket rim around chamber opening
  ctx.strokeStyle = '#1E232B';
  ctx.lineWidth = 6;
  roundRectPath(ctx, cx, cy, cw, ch, 12);
  ctx.stroke();

  // 9. Realistic Double-Pane Tempered Glass Oven Door & Tubular Stainless Handle
  const closedT = state.ovenDoorAnim; // 0 = open, 1 = closed
  if (closedT > 0.06) {
    ctx.save();
    const doorTopY = cy + (1 - closedT) * (ch - 22);
    const doorH = Math.max(26, ch * closedT);

    // Outer stainless steel door frame + black silkscreened ceramic glass border
    ctx.fillStyle = `rgba(15, 20, 28, ${0.18 * closedT})`;
    roundRectPath(ctx, cx - 8, doorTopY - 2, cw + 16, doorH + 4, 13);
    ctx.fill();

    // Inner black glass bezel
    ctx.strokeStyle = '#181C23';
    ctx.lineWidth = 14;
    roundRectPath(ctx, cx - 4, doorTopY + 1, cw + 8, doorH - 2, 11);
    ctx.stroke();

    // Outer stainless trim ring
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3;
    roundRectPath(ctx, cx - 10, doorTopY - 4, cw + 20, doorH + 8, 13);
    ctx.stroke();

    // Crisp dual diagonal studio glass reflections across tempered window
    ctx.save();
    roundRectPath(ctx, cx + 4, doorTopY + 8, cw - 8, Math.max(8, doorH - 16), 7);
    ctx.clip();
    ctx.fillStyle = `rgba(255, 255, 255, ${0.14 * closedT})`;
    ctx.beginPath();
    ctx.moveTo(cx + 28, doorTopY);
    ctx.lineTo(cx + 96, doorTopY);
    ctx.lineTo(cx + 38, doorTopY + doorH);
    ctx.lineTo(cx - 12, doorTopY + doorH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(255, 255, 255, ${0.07 * closedT})`;
    ctx.beginPath();
    ctx.moveTo(cx + 114, doorTopY);
    ctx.lineTo(cx + 138, doorTopY);
    ctx.lineTo(cx + 80, doorTopY + doorH);
    ctx.lineTo(cx + 58, doorTopY + doorH);
    ctx.closePath();
    ctx.fill();

    // Soft warm condensation mist near lower glass corners when baking
    if (state.bakingActive && state.bakeProgress > 0.25) {
      const mistA = Math.min(0.16, (state.bakeProgress - 0.25) * 0.24) * closedT;
      const mistG = ctx.createLinearGradient(0, doorTopY + doorH - 42, 0, doorTopY + doorH);
      mistG.addColorStop(0, 'rgba(255, 250, 240, 0)');
      mistG.addColorStop(1, `rgba(255, 250, 240, ${mistA})`);
      ctx.fillStyle = mistG;
      ctx.fillRect(cx, doorTopY + doorH - 42, cw, 42);
    }

    // Subtle golden perfect-zone shimmer OR pulsing amber/red near-burn warning glow on oven glass
    if (state.bakingActive && state.bakeProgress >= perfMin && state.bakeProgress <= perfMax) {
      const goldPulse = (0.12 + Math.sin(state.time * 7.5) * 0.06) * closedT;
      ctx.strokeStyle = `rgba(110, 231, 183, ${goldPulse * 3.2})`;
      ctx.lineWidth = 6;
      roundRectPath(ctx, cx + 6, doorTopY + 10, cw - 12, Math.max(8, doorH - 20), 6);
      ctx.stroke();
    } else if (state.bakingActive && state.bakeProgress > perfMax) {
      const dangerPulse = (0.18 + Math.abs(Math.sin(state.time * 11)) * 0.24) * closedT;
      ctx.fillStyle =
        state.bakeProgress > 1.0
          ? `rgba(220, 38, 38, ${dangerPulse * 0.65})`
          : `rgba(234, 88, 12, ${dangerPulse * 0.55})`;
      ctx.fillRect(cx + 4, doorTopY + 8, cw - 8, Math.max(8, doorH - 16));
      ctx.strokeStyle = `rgba(248, 113, 113, ${Math.min(0.95, dangerPulse * 2.2)})`;
      ctx.lineWidth = 7;
      roundRectPath(ctx, cx + 6, doorTopY + 10, cw - 12, Math.max(8, doorH - 20), 6);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle rising warm steam wisps escaping top oven vent while baking
    if (state.bakingActive && state.bakeProgress > 0.32 && closedT > 0.7) {
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const vx = cx + 82 + i * 110;
        const cycle = (state.time * 0.55 + i * 0.33) % 1;
        const vy = cy - 12 - cycle * 44;
        const a = Math.sin(cycle * Math.PI) * (state.bakeProgress > perfMax ? 0.34 : 0.22);
        ctx.strokeStyle =
          state.bakeProgress > 0.98
            ? `rgba(110, 100, 96, ${a * 1.4})`
            : `rgba(255, 248, 236, ${a})`;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(vx, vy + 14);
        ctx.quadraticCurveTo(vx + Math.sin(state.time * 3.8 + i * 2) * 8, vy + 4, vx - 2, vy - 8);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Heavy Pro-Style Tubular Stainless Handle with end standoff mounts & drop shadow
    const hY = doorTopY + 12;
    // Handle drop shadow onto glass
    ctx.fillStyle = `rgba(0, 0, 0, ${0.35 * closedT})`;
    roundRectPath(ctx, OVEN_HANDLE.x + 2, hY + 6, OVEN_HANDLE.w, 14, 7);
    ctx.fill();
    // Standoff mounts
    ctx.fillStyle = '#334155';
    roundRectPath(ctx, OVEN_HANDLE.x + 12, hY - 3, 14, 20, 4);
    ctx.fill();
    roundRectPath(ctx, OVEN_HANDLE.x + OVEN_HANDLE.w - 26, hY - 3, 14, 20, 4);
    ctx.fill();
    // Cylindrical brushed-steel handle bar
    const handleGrad = ctx.createLinearGradient(0, hY, 0, hY + 15);
    handleGrad.addColorStop(0, '#F8FAFC');
    handleGrad.addColorStop(0.32, '#FFFFFF');
    handleGrad.addColorStop(0.65, '#94A3B8');
    handleGrad.addColorStop(1, '#475569');
    ctx.fillStyle = handleGrad;
    roundRectPath(ctx, OVEN_HANDLE.x, hY, OVEN_HANDLE.w, 15, 7.5);
    ctx.fill();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  } else {
    // Open oven door folded flat forward in realistic 2.5D trapezoid perspective!
    ctx.save();
    // Door shadow on marble counter
    ctx.fillStyle = 'rgba(18, 12, 10, 0.34)';
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + ch + 4);
    ctx.lineTo(cx + cw + 10, cy + ch + 4);
    ctx.lineTo(cx + cw + 28, cy + ch + 46);
    ctx.lineTo(cx - 28, cy + ch + 46);
    ctx.closePath();
    ctx.fill();

    // Inner dark enamel door deck
    const deckG = ctx.createLinearGradient(0, cy + ch, 0, cy + ch + 38);
    deckG.addColorStop(0, '#1B2028');
    deckG.addColorStop(1, '#313946');
    ctx.fillStyle = deckG;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + ch + 2);
    ctx.lineTo(cx + cw + 8, cy + ch + 2);
    ctx.lineTo(cx + cw + 22, cy + ch + 36);
    ctx.lineTo(cx - 22, cy + ch + 36);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner glass window reflection on open door deck
    ctx.fillStyle = 'rgba(203, 213, 225, 0.16)';
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy + ch + 7);
    ctx.lineTo(cx + cw - 18, cy + ch + 7);
    ctx.lineTo(cx + cw - 8, cy + ch + 28);
    ctx.lineTo(cx + 8, cy + ch + 28);
    ctx.closePath();
    ctx.fill();

    // Stainless tubular handle resting at the front edge of the open door
    const openHGrad = ctx.createLinearGradient(0, cy + ch + 30, 0, cy + ch + 44);
    openHGrad.addColorStop(0, '#F8FAFC');
    openHGrad.addColorStop(0.5, '#94A3B8');
    openHGrad.addColorStop(1, '#475569');
    ctx.fillStyle = openHGrad;
    roundRectPath(ctx, OVEN_HANDLE.x, cy + ch + 30, OVEN_HANDLE.w, 13, 6.5);
    ctx.fill();
    ctx.restore();
  }

  // Clickable door action cue (compact 1-2 word visual-first tags)
  if (state.panInOven && !state.ovenDoorClosed && !state.bakeFinished) {
    const pulse = 0.86 + Math.sin(state.time * 6.5) * 0.14;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#D94668';
    roundRectPath(ctx, cx + cw / 2 - 72, cy + ch + 50, 144, 32, 9);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Close Door', cx + cw / 2, cy + ch + 71);
    ctx.restore();
  } else if (state.bakingActive && state.bakeProgress >= perfMin && state.bakeProgress <= perfMax) {
    const pulse = 0.82 + Math.sin(state.time * 9) * 0.18;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#1F8A5B';
    roundRectPath(ctx, cx + cw / 2 - 68, cy + ch + 20, 136, 34, 9);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PERFECT!', cx + cw / 2, cy + ch + 42);
    ctx.restore();
  } else if (state.bakingActive && state.bakeProgress > perfMax && state.bakeProgress <= 1.03) {
    const pulse = 0.78 + Math.abs(Math.sin(state.time * 12)) * 0.22;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#DC2626';
    roundRectPath(ctx, cx + cw / 2 - 72, cy + ch + 20, 144, 34, 9);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PULL NOW!', cx + cw / 2, cy + ch + 42);
    ctx.restore();
  }

  // 10. Draw pan outside oven (before placing OR after removing onto realistic footed chrome cooling rack)
  if (!state.panInOven) {
    if (state.bakeFinished) {
      const rx = state.ovenPan.homeX;
      const ry = state.ovenPan.homeY + 6;
      // Footed stainless cooling rack shadow
      ctx.fillStyle = 'rgba(20, 14, 10, 0.24)';
      roundRectPath(ctx, rx - 134, ry - 40, 268, 96, 10);
      ctx.fill();
      // Cooling rack chrome feet
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      [rx - 116, rx + 116].forEach((fx) => {
        ctx.beginPath();
        ctx.moveTo(fx, ry + 48);
        ctx.lineTo(fx, ry + 58);
        ctx.stroke();
      });
      // Outer steel wire frame + inner cooling grid
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3.5;
      roundRectPath(ctx, rx - 132, ry - 50, 264, 98, 10);
      ctx.stroke();
      ctx.lineWidth = 2;
      for (let gx = rx - 112; gx <= rx + 112; gx += 22) {
        ctx.beginPath();
        ctx.moveTo(gx, ry - 48);
        ctx.lineTo(gx, ry + 46);
        ctx.stroke();
      }
      ctx.strokeStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(rx - 130, ry);
      ctx.lineTo(rx + 130, ry);
      ctx.stroke();
    }
    drawMoldWithBatter(ctx, state.recipe, state.ovenPan.x, state.ovenPan.y, 1, state.bakeProgress, 0.9);

    // Warm freshly-baked aromatic steam rising off the cooled cake!
    if (state.bakeFinished && state.bakeProgress >= 0.45 && state.bakeProgress <= 0.96) {
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const sx = state.ovenPan.x - 36 + i * 36;
        const cycle = (state.time * 0.5 + i * 0.33) % 1;
        const sy = state.ovenPan.y - 34 - cycle * 72;
        const alpha = Math.sin(cycle * Math.PI) * 0.35;
        ctx.strokeStyle = `rgba(255, 250, 240, ${alpha})`;
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy + 20);
        ctx.quadraticCurveTo(sx + Math.sin(state.time * 3 + i) * 10, sy + 6, sx - 3, sy - 10);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

// =============================================================================
// STEP 5: TURNTABLE FROSTING & DECORATING
// =============================================================================
// STEP 5: REALISTIC PER-ITEM DECORATING STATION (COOKIES, CUPCAKES, CROISSANTS, TART, PUDDING, CAKE)
// =============================================================================
function drawDecorateScene(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const { x: tx, y: ty, standRadius } = TURNTABLE_CENTER;
  const kind = getPastryVisualKind(state.recipe);
  const isTrayItem =
    kind === 'cookies' ||
    kind === 'croissants' ||
    kind === 'cupcakes' ||
    kind === 'tea_cake';

  if (isTrayItem) {
    // Realistic Walnut Pastry Board (Cookies / Croissants) OR Glazed Ceramic Patisserie Tray (Cupcakes)
    const bw = 368;
    const bh = 312;
    const bx = tx - bw / 2;
    const by = ty - bh / 2;

    // Soft ambient shadow cast onto kitchen marble
    ctx.save();
    ctx.shadowColor = 'rgba(30, 16, 8, 0.28)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 12;
    roundRectPath(ctx, bx, by, bw, bh, 22);
    ctx.fillStyle = kind === 'cupcakes' ? '#F6F1E8' : '#7A4E2F';
    ctx.fill();
    ctx.restore();

    if (kind === 'cupcakes') {
      // Fine glazed porcelain bakery presentation tray with brushed brass side handles
      const trayGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
      trayGrad.addColorStop(0, '#FFFFFF');
      trayGrad.addColorStop(0.55, '#F6F0E6');
      trayGrad.addColorStop(1, '#E2D6C3');
      roundRectPath(ctx, bx, by, bw, bh, 22);
      ctx.fillStyle = trayGrad;
      ctx.fill();
      ctx.strokeStyle = '#C9B79C';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner recessed ceramic border
      roundRectPath(ctx, bx + 14, by + 14, bw - 28, bh - 28, 14);
      ctx.strokeStyle = 'rgba(182, 160, 132, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Brushed brass tray side handles
      [bx - 12, bx + bw - 2].forEach((hx) => {
        const hGrad = ctx.createLinearGradient(hx, ty - 40, hx + 14, ty + 40);
        hGrad.addColorStop(0, '#E8C57B');
        hGrad.addColorStop(0.5, '#C49140');
        hGrad.addColorStop(1, '#8C5F1F');
        roundRectPath(ctx, hx, ty - 38, 14, 76, 6);
        ctx.fillStyle = hGrad;
        ctx.fill();
      });
    } else {
      // Oiled Walnut Bakery Cooling Board + Crisp Unbleached Parchment Paper
      const woodGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
      woodGrad.addColorStop(0, '#8C5B38');
      woodGrad.addColorStop(0.5, '#6E4427');
      woodGrad.addColorStop(1, '#52311A');
      roundRectPath(ctx, bx, by, bw, bh, 20);
      ctx.fillStyle = woodGrad;
      ctx.fill();
      // Subtle walnut wood grain lines
      ctx.save();
      roundRectPath(ctx, bx, by, bw, bh, 20);
      ctx.clip();
      ctx.strokeStyle = 'rgba(36, 18, 8, 0.14)';
      ctx.lineWidth = 1.4;
      for (let gy = by + 12; gy < by + bh; gy += 16) {
        ctx.beginPath();
        ctx.moveTo(bx, gy);
        ctx.bezierCurveTo(bx + bw * 0.35, gy + 5, bx + bw * 0.7, gy - 4, bx + bw, gy + 2);
        ctx.stroke();
      }
      ctx.restore();

      // Unbleached bakery parchment sheet resting neatly on board
      const parchGrad = ctx.createLinearGradient(bx + 18, by + 18, bx + bw - 18, by + bh - 18);
      parchGrad.addColorStop(0, '#FBF5E9');
      parchGrad.addColorStop(0.6, '#F4E9D6');
      parchGrad.addColorStop(1, '#E9D9BF');
      roundRectPath(ctx, bx + 18, by + 18, bw - 36, bh - 36, 8);
      ctx.fillStyle = parchGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(180, 152, 118, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Subtle chrome wire cooling grid beneath cookies
      if (kind === 'cookies') {
        ctx.strokeStyle = 'rgba(120, 112, 102, 0.16)';
        ctx.lineWidth = 1.1;
        for (let gx = bx + 38; gx < bx + bw - 26; gx += 28) {
          ctx.beginPath();
          ctx.moveTo(gx, by + 24);
          ctx.lineTo(gx, by + bh - 24);
          ctx.stroke();
        }
        for (let gy = by + 38; gy < by + bh - 26; gy += 28) {
          ctx.beginPath();
          ctx.moveTo(bx + 24, gy);
          ctx.lineTo(bx + bw - 24, gy);
          ctx.stroke();
        }
      }
    }

    // Draw the real cookies / croissants / cupcakes on their stationary board/tray
    ctx.save();
    ctx.translate(tx, ty);
    drawDecoratedCakeTopDown(
      ctx,
      state.recipe,
      state.bakeProgress,
      TURNTABLE_CENTER.cakeRadius,
      state.frostingDots,
      state.placedToppings,
      state.time,
      state.inscription
    );
    ctx.restore();
  } else {
    // Round Ceramic & Brushed Brass Patisserie Turntable (for Cakes, Tarts & Bone-China Pudding Plate)
    ctx.fillStyle = 'rgba(35, 20, 10, 0.28)';
    ctx.beginPath();
    ctx.arc(tx, ty + 15, standRadius + 8, 0, Math.PI * 2);
    ctx.fill();

    // Brushed brass outer rim (or delicate gold-rimmed bone china for pudding)
    const rimGrad = ctx.createLinearGradient(tx - standRadius, ty - standRadius, tx + standRadius, ty + standRadius);
    rimGrad.addColorStop(0, '#E8C57B');
    rimGrad.addColorStop(0.5, '#C49142');
    rimGrad.addColorStop(1, '#8A5D20');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(tx, ty, standRadius, 0, Math.PI * 2);
    ctx.fill();

    const plateGrad = ctx.createRadialGradient(tx - 42, ty - 42, 18, tx, ty, standRadius - 9);
    plateGrad.addColorStop(0, '#FFFFFF');
    plateGrad.addColorStop(0.82, '#F7F1E7');
    plateGrad.addColorStop(1, '#E0D3BF');
    ctx.fillStyle = plateGrad;
    ctx.beginPath();
    ctx.arc(tx, ty, standRadius - 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(state.turntableAngle);

    // Subtle porcelain guide ticks so turntable rotation feels crisp
    ctx.strokeStyle = 'rgba(176, 144, 108, 0.32)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (standRadius - 26), Math.sin(a) * (standRadius - 26));
      ctx.lineTo(Math.cos(a) * (standRadius - 15), Math.sin(a) * (standRadius - 15));
      ctx.stroke();
    }

    drawDecoratedCakeTopDown(
      ctx,
      state.recipe,
      state.bakeProgress,
      TURNTABLE_CENTER.cakeRadius,
      state.frostingDots,
      state.placedToppings,
      state.time,
      state.inscription
    );

    ctx.restore();
  }

  // Right-side Toppings Tray (clean marble/wood organizer board + 8 porcelain ramekins)
  const trayX = 894;
  const trayY = 122;
  ctx.fillStyle = 'rgba(35, 20, 10, 0.2)';
  roundRectPath(ctx, trayX + 6, trayY + 8, 314, 488, 22);
  ctx.fill();
  const boardGrad = ctx.createLinearGradient(trayX, trayY, trayX, trayY + 488);
  boardGrad.addColorStop(0, '#FBF7F0');
  boardGrad.addColorStop(1, '#EFE5D6');
  ctx.fillStyle = boardGrad;
  roundRectPath(ctx, trayX, trayY, 314, 488, 22);
  ctx.fill();
  ctx.strokeStyle = '#D4BEA2';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#2B1D16';
  ctx.font = '700 15px "Fraunces", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Garnish ${getPastryShortNoun(state.recipe)}`, trayX + 20, trayY + 30);

  TOPPING_ORDER.forEach((id, idx) => {
    const pos = getToppingTrayPos(idx);
    const def = TOPPINGS[id];
    const reqEntry = state.order?.toppings.find((t) => t.id === id);
    const placedCount = state.placedToppings.filter((t) => t.id === id).length;
    const isRequired = Boolean(reqEntry);
    const isDone = Boolean(reqEntry && placedCount >= reqEntry.count);
    const isSelected = state.activeTool === 'topping' && state.selectedTopping === id;

    // Glazed porcelain ramekin dish with soft radial depth
    const ramG = ctx.createRadialGradient(pos.x - 10, pos.y - 10, 4, pos.x, pos.y, 38);
    ramG.addColorStop(0, isSelected ? '#FFF4F6' : isDone ? '#F0FDF4' : isRequired ? '#FFFBEB' : '#FFFFFF');
    ramG.addColorStop(1, isSelected ? '#F9DFE5' : isDone ? '#DCFCE7' : isRequired ? '#FEF3C7' : '#EFE7DB');
    ctx.fillStyle = ramG;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isSelected
      ? '#D94668'
      : isDone
      ? '#1F8A5B'
      : isRequired
      ? '#D98A1C'
      : '#D7C4AD';
    ctx.lineWidth = isSelected ? 3.5 : isRequired ? 2.8 : 1.8;
    ctx.stroke();

    // Cluster preview of topping inside ramekin
    drawToppingGraphic(ctx, id, pos.x - 8, pos.y - 3, 0.86, -0.2, state.time);
    drawToppingGraphic(ctx, id, pos.x + 10, pos.y + 4, 0.86, 0.25, state.time);

    if (reqEntry) {
      ctx.fillStyle = isDone ? '#1F8A5B' : '#2B1D16';
      roundRectPath(ctx, pos.x + 12, pos.y - 38, 32, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${placedCount}/${reqEntry.count}`, pos.x + 28, pos.y - 25);
    }

    ctx.fillStyle = isSelected ? '#D94668' : '#4B362C';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(def.shortName, pos.x, pos.y + 51);
  });

  // Check if pointer is over any pastry piece
  const dxPtr = state.pointerX - tx;
  const dyPtr = state.pointerY - ty;
  const angleInv = isTrayItem ? 0 : -state.turntableAngle;
  const localPtrX = dxPtr * Math.cos(angleInv) - dyPtr * Math.sin(angleInv);
  const localPtrY = dxPtr * Math.sin(angleInv) + dyPtr * Math.cos(angleInv);
  const pointerOverPastry = isLocalPointOnPastry(state.recipe, localPtrX, localPtrY, 6);
  const pointerDist = Math.hypot(dxPtr, dyPtr);

  if (state.draggingTopping) {
    const ddx = state.draggingTopping.x - tx;
    const ddy = state.draggingTopping.y - ty;
    const dlx = ddx * Math.cos(angleInv) - ddy * Math.sin(angleInv);
    const dly = ddx * Math.sin(angleInv) + ddy * Math.cos(angleInv);
    if (isLocalPointOnPastry(state.recipe, dlx, dly, 8)) {
      ctx.strokeStyle = 'rgba(217, 70, 104, 0.5)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(state.draggingTopping.x, state.draggingTopping.y, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawToppingGraphic(
      ctx,
      state.draggingTopping.id,
      state.draggingTopping.x,
      state.draggingTopping.y,
      1.3,
      0,
      state.time
    );
  } else if (state.activeTool === 'topping' && state.selectedTopping && pointerOverPastry) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    drawToppingGraphic(
      ctx,
      state.selectedTopping,
      state.pointerX,
      state.pointerY,
      1.1,
      0,
      state.time
    );
    ctx.restore();
  } else if (state.activeTool === 'pipe' && pointerDist < standRadius + 95) {
    drawPipingBagCursor(ctx, state.pointerX, state.pointerY, state.selectedFrosting, state.pointerDown);
  }
}

// Helper: paint organic golden baked cookie top-down with Maillard rim, natural cracks & sugar flecks
function drawRealisticCookieTopDown(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  crustColor: string,
  isGingerbread: boolean,
  seed: number
): void {
  const rimDark = lerpColor(crustColor, '#3E1D0A', 0.44);
  const centerLight = lerpColor(crustColor, '#FFF4DC', 0.24);
  const crackColor = lerpColor(crustColor, '#3A1A09', 0.5);

  ctx.save();
  ctx.translate(cx, cy);

  // Soft baked cookie shadow on parchment
  const sh = ctx.createRadialGradient(2, 5, radius * 0.35, 2, 5, radius + 7);
  sh.addColorStop(0, 'rgba(42, 24, 12, 0.28)');
  sh.addColorStop(1, 'rgba(42, 24, 12, 0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(2, 5, radius + 7, 0, Math.PI * 2);
  ctx.fill();

  // Slightly organic handcrafted cookie perimeter (18 subtle baked undulations)
  ctx.beginPath();
  const pts = 24;
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const wobble = Math.sin(a * 5 + seed * 3) * 1.8 + Math.cos(a * 7 - seed) * 1.1;
    const r = radius + wobble;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  const cookGrad = ctx.createRadialGradient(-radius * 0.22, -radius * 0.22, radius * 0.1, 0, 0, radius + 2);
  cookGrad.addColorStop(0, centerLight);
  cookGrad.addColorStop(0.68, crustColor);
  cookGrad.addColorStop(0.92, lerpColor(crustColor, rimDark, 0.65));
  cookGrad.addColorStop(1, rimDark);
  ctx.fillStyle = cookGrad;
  ctx.fill();

  // Realistic baked cookie surface fissure cracks
  ctx.strokeStyle = crackColor;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    const a = seed + k * 1.25;
    const r0 = radius * 0.32;
    const r1 = radius * 0.78;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.quadraticCurveTo(
      Math.cos(a + 0.18) * ((r0 + r1) * 0.5),
      Math.sin(a + 0.18) * ((r0 + r1) * 0.5),
      Math.cos(a + 0.06) * r1,
      Math.sin(a + 0.06) * r1
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Fine baked crumb pores & sparkling coarse sugar crystals (or spice specks for gingerbread)
  for (let i = 0; i < 16; i++) {
    const a = i * 2.39996 + seed;
    const r = Math.sqrt((i + 1) / 16) * (radius - 9);
    ctx.fillStyle = i % 3 === 0 && !isGingerbread ? 'rgba(255, 252, 244, 0.55)' : 'rgba(54, 26, 12, 0.14)';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, i % 3 === 0 ? 1.2 : 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// Helper: paint realistic golden laminated French croissant top-down
function drawRealisticCroissantTopDown(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rot: number,
  crustColor: string,
  scale = 1
): void {
  const darkFold = lerpColor(crustColor, '#3A1706', 0.48);
  const brightEggWash = lerpColor(crustColor, '#FFF3D2', 0.34);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  // Soft parchment contact shadow
  const sh = ctx.createRadialGradient(2, 8, 8, 2, 8, 66);
  sh.addColorStop(0, 'rgba(38, 20, 8, 0.3)');
  sh.addColorStop(1, 'rgba(38, 20, 8, 0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(2, 8, 64, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // 5 overlapping curved laminated pastry segments forming a true French crescent silhouette
  const segments: Array<[number, number, number, number, number]> = [
    [-44, 14, 18, 12, -0.58],
    [44, 14, 18, 12, 0.58],
    [-24, 3, 24, 21, -0.32],
    [24, 3, 24, 21, 0.32],
    [0, -4, 30, 27, 0],
  ];

  segments.forEach(([ox, oy, rx, ry, a]) => {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(a);
    const segG = ctx.createRadialGradient(-rx * 0.25, -ry * 0.3, 2, 0, 0, Math.max(rx, ry) + 4);
    segG.addColorStop(0, brightEggWash);
    segG.addColorStop(0.58, crustColor);
    segG.addColorStop(1, darkFold);
    ctx.fillStyle = segG;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flaky laminated edge seam line
    ctx.strokeStyle = darkFold;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Glossy egg-wash pastry highlight along top ridge
    ctx.fillStyle = 'rgba(255, 250, 236, 0.26)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.16, -ry * 0.32, rx * 0.46, ry * 0.2, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  ctx.restore();
}

// Helper: paint realistic individual cupcake / bakery muffin top-down with fluted parchment liner
function drawRealisticCupcakeTopDown(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  crustColor: string,
  recipe: RecipeDef,
  seed: number
): void {
  const isMuffin = recipe.id === 'chocolate_muffin';
  const linerOuter = isMuffin ? '#D7BE96' : '#E8C5CC';
  const linerShadow = isMuffin ? '#9C7E54' : '#B88490';
  const rimDark = lerpColor(crustColor, '#261208', 0.38);
  const centerLight = lerpColor(crustColor, '#FFF5E0', 0.22);

  ctx.save();
  ctx.translate(cx, cy);

  // Soft ceramic tray contact shadow
  ctx.fillStyle = 'rgba(35, 20, 10, 0.22)';
  ctx.beginPath();
  ctx.arc(2, 4, radius + 3, 0, Math.PI * 2);
  ctx.fill();

  // Crisp pleated fluted paper baking liner peeking around sponge
  const pleats = 24;
  ctx.beginPath();
  for (let i = 0; i <= pleats * 2; i++) {
    const a = (i / (pleats * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? radius + 2.5 : radius - 2.5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const linerGrad = ctx.createRadialGradient(-8, -8, 6, 0, 0, radius + 3);
  linerGrad.addColorStop(0, '#FFFBF7');
  linerGrad.addColorStop(0.75, linerOuter);
  linerGrad.addColorStop(1, linerShadow);
  ctx.fillStyle = linerGrad;
  ctx.fill();

  // Domed porous golden sponge crown
  const spongeR = radius - 5.5;
  const spGrad = ctx.createRadialGradient(-spongeR * 0.25, -spongeR * 0.25, 3, 0, 0, spongeR);
  spGrad.addColorStop(0, centerLight);
  spGrad.addColorStop(0.68, crustColor);
  spGrad.addColorStop(1, rimDark);
  ctx.fillStyle = spGrad;
  ctx.beginPath();
  ctx.arc(0, 0, spongeR, 0, Math.PI * 2);
  ctx.fill();

  // Fine baked sponge crumb pores
  ctx.fillStyle = 'rgba(42, 22, 10, 0.14)';
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39996 + seed;
    const r = Math.sqrt((i + 1) / 12) * (spongeR - 7);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rich melted dark chocolate chips on Double Choco Muffins
  if (isMuffin) {
    ctx.fillStyle = '#1E0D06';
    [
      [-14, -10],
      [12, -12],
      [-6, 12],
      [15, 8],
      [0, -2],
    ].forEach(([mx, my]) => {
      ctx.beginPath();
      ctx.ellipse(mx, my, 4.2, 3.2, seed, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.beginPath();
      ctx.arc(mx - 1.2, my - 1, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E0D06';
    });
  }

  ctx.restore();
}

export function drawDecoratedCakeTopDown(
  ctx: CanvasRenderingContext2D,
  recipe: RecipeDef,
  bakeProgress: number,
  radius: number,
  frostingDots: FrostingDot[],
  placedToppings: PlacedTopping[],
  time: number,
  inscription?: CakeInscription | null
): void {
  const crustColor = getBakedCrustColor(recipe, bakeProgress);
  const darkerRim = lerpColor(crustColor, '#2B180E', 0.34);
  const kind = getPastryVisualKind(recipe);
  const zones = getPastryDecorZones(recipe);

  if (kind === 'cookies') {
    const isGinger = recipe.id === 'gingerbread_spice';
    zones.forEach((z, idx) => {
      drawRealisticCookieTopDown(ctx, z.lx, z.ly, z.rx, crustColor, isGinger, idx * 1.7 + 0.5);
    });
  } else if (kind === 'croissants') {
    zones.forEach((z) => {
      drawRealisticCroissantTopDown(ctx, z.lx, z.ly, z.rot ?? 0, crustColor, 1);
    });
  } else if (kind === 'cupcakes') {
    zones.forEach((z, idx) => {
      drawRealisticCupcakeTopDown(ctx, z.lx, z.ly, z.rx, crustColor, recipe, idx * 1.4);
    });
  } else if (kind === 'pudding') {
    // Glistening translucent amber liquid caramel sauce pool on bone-china plate
    const poolGrad = ctx.createRadialGradient(-20, -20, 12, 0, 0, 146);
    poolGrad.addColorStop(0, 'rgba(180, 88, 18, 0.88)');
    poolGrad.addColorStop(0.75, 'rgba(217, 132, 38, 0.72)');
    poolGrad.addColorStop(1, 'rgba(235, 168, 62, 0.08)');
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 144, 0, Math.PI * 2);
    ctx.fill();

    // Silky ivory-gold custard pudding rim
    const flanGrad = ctx.createRadialGradient(-26, -26, 8, 0, 0, 114);
    flanGrad.addColorStop(0, '#FFF8DA');
    flanGrad.addColorStop(0.72, '#F7DB8C');
    flanGrad.addColorStop(1, '#D49A42');
    ctx.fillStyle = flanGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 112, 0, Math.PI * 2);
    ctx.fill();

    // Rich glossy mahogany caramelized glaze cap on top of flan
    const glazeGrad = ctx.createRadialGradient(-24, -24, 10, 0, 0, 96);
    glazeGrad.addColorStop(0, '#C96D1E');
    glazeGrad.addColorStop(0.65, '#8C3F0E');
    glazeGrad.addColorStop(1, '#592306');
    ctx.fillStyle = glazeGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 94, 0, Math.PI * 2);
    ctx.fill();

    // Wet mirror-like specular glaze highlight
    ctx.fillStyle = 'rgba(255, 250, 232, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-32, -32, 30, 14, -0.68, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'tart') {
    // Authentic Fluted French Pâte Sucrée Tart Shell
    ctx.fillStyle = 'rgba(38, 20, 10, 0.26)';
    ctx.beginPath();
    ctx.arc(4, 6, radius + 2, 0, Math.PI * 2);
    ctx.fill();

    // Crisp fluted golden pastry crimp around outer ring
    const flutes = 28;
    ctx.beginPath();
    for (let i = 0; i <= flutes * 2; i++) {
      const a = (i / (flutes * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? radius : radius - 7;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    const shellGrad = ctx.createRadialGradient(-30, -30, 30, 0, 0, radius);
    shellGrad.addColorStop(0, lerpColor(crustColor, '#FFF1D4', 0.22));
    shellGrad.addColorStop(0.84, crustColor);
    shellGrad.addColorStop(1, darkerRim);
    ctx.fillStyle = shellGrad;
    ctx.fill();

    // Inner beveled pastry wall shadow
    ctx.fillStyle = darkerRim;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 17, 0, Math.PI * 2);
    ctx.fill();

    // Smooth glossy recessed tart filling (berry custard / lemon curd / salted caramel ganache)
    const fillBase =
      recipe.id === 'lemon_meringue'
        ? '#F4CE4C'
        : recipe.id === 'caramel_tart'
        ? '#A85E24'
        : '#E8A89A';
    const fillGrad = ctx.createRadialGradient(-30, -30, 10, 0, 0, radius - 20);
    fillGrad.addColorStop(0, lerpColor(fillBase, '#FFFDF5', 0.34));
    fillGrad.addColorStop(0.75, fillBase);
    fillGrad.addColorStop(1, lerpColor(fillBase, '#4A2410', 0.32));
    ctx.fillStyle = fillGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 21, 0, Math.PI * 2);
    ctx.fill();

    // Soft glossy filling reflection
    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.beginPath();
    ctx.ellipse(-42, -38, 36, 14, -0.65, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'tea_cake') {
    // Photorealistic Top-Down Classic Rectangular Dry Tea Cake Loaf!
    const lw = 292;
    const lh = 156;
    const lx = -lw / 2;
    const ly = -lh / 2;

    // Soft ambient shadow cast onto parchment paper
    ctx.fillStyle = 'rgba(36, 18, 8, 0.28)';
    roundRectPath(ctx, lx + 5, ly + 9, lw, lh, 24);
    ctx.fill();

    // Outer toasted golden-brown Maillard crust rim
    const crustG = ctx.createLinearGradient(lx, ly, lx + lw, ly + lh);
    crustG.addColorStop(0, lerpColor(crustColor, '#4D260F', 0.28));
    crustG.addColorStop(0.5, crustColor);
    crustG.addColorStop(1, darkerRim);
    ctx.fillStyle = crustG;
    roundRectPath(ctx, lx, ly, lw, lh, 22);
    ctx.fill();

    // Warm domed upper golden crust surface
    const topDome = ctx.createRadialGradient(-28, -18, 12, 0, 0, lw * 0.56);
    topDome.addColorStop(0, lerpColor(crustColor, '#FFF3D2', 0.28));
    topDome.addColorStop(0.62, crustColor);
    topDome.addColorStop(0.92, lerpColor(crustColor, darkerRim, 0.55));
    topDome.addColorStop(1, darkerRim);
    ctx.fillStyle = topDome;
    roundRectPath(ctx, lx + 8, ly + 8, lw - 16, lh - 16, 17);
    ctx.fill();

    // Subtle toasted vertical bakery-tin corner creases
    ctx.strokeStyle = 'rgba(72, 34, 12, 0.16)';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, lx + 12, ly + 12, lw - 24, lh - 24, 14);
    ctx.stroke();

    // Authentic center-length baked Tea Cake split revealing tender buttery yellow crumb!
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-116, 2);
    ctx.bezierCurveTo(-70, -18, -22, -16, 0, -12);
    ctx.bezierCurveTo(32, -16, 76, -15, 118, 1);
    ctx.bezierCurveTo(72, 16, 26, 14, 0, 12);
    ctx.bezierCurveTo(-28, 15, -74, 16, -116, 2);
    ctx.closePath();
    const crumbGrad = ctx.createLinearGradient(0, -16, 0, 16);
    crumbGrad.addColorStop(0, lerpColor(crustColor, '#FFF5C4', 0.62));
    crumbGrad.addColorStop(0.5, lerpColor(crustColor, '#FCE09B', 0.52));
    crumbGrad.addColorStop(1, lerpColor(crustColor, '#D4943A', 0.25));
    ctx.fillStyle = crumbGrad;
    ctx.fill();

    // Crisp caramelized crust edge along the split
    ctx.strokeStyle = lerpColor(crustColor, '#4A220C', 0.55);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Fine tender sponge pores inside the golden split
    ctx.fillStyle = 'rgba(130, 74, 24, 0.18)';
    for (let i = 0; i < 24; i++) {
      const px = -96 + i * 8.4 + Math.sin(i * 2.1) * 3;
      const py = Math.cos(i * 1.7) * 5.5;
      ctx.beginPath();
      ctx.arc(px, py, 1.3 + (i % 2) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Fine toasted butter-crust grain across the loaf shoulders
    ctx.fillStyle = 'rgba(48, 24, 10, 0.09)';
    for (let i = 0; i < 36; i++) {
      const px = -126 + ((i * 37) % 252);
      const py = (i % 2 === 0 ? -1 : 1) * (24 + ((i * 19) % 38));
      ctx.beginPath();
      ctx.arc(px, py, 1.4 + (i % 3) * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Classic Realistic Artisan Sponge Cake (photorealistic radial Maillard crust & porous crumb)
    ctx.fillStyle = 'rgba(35, 18, 8, 0.28)';
    ctx.beginPath();
    ctx.arc(5, 7, radius + 3, 0, Math.PI * 2);
    ctx.fill();

    const cakeGrad = ctx.createRadialGradient(-38, -38, 16, 0, 0, radius);
    cakeGrad.addColorStop(0, lerpColor(crustColor, '#FFF6E2', 0.22));
    cakeGrad.addColorStop(0.72, crustColor);
    cakeGrad.addColorStop(0.93, lerpColor(crustColor, darkerRim, 0.65));
    cakeGrad.addColorStop(1, darkerRim);
    ctx.fillStyle = cakeGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Fine realistic baked sponge crumb pores
    ctx.fillStyle = 'rgba(42, 22, 10, 0.1)';
    for (let i = 0; i < 42; i++) {
      const a = i * 2.39996;
      const r = Math.sqrt(i / 42) * (radius - 16);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.5 + (i % 3) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Render realistic painterly piped buttercream / royal icing / pastry glaze!
  // For multi-piece items & rectangular Tea Cake, clip icing softly inside the pastry silhouettes
  ctx.save();
  if (kind === 'cookies' || kind === 'croissants' || kind === 'cupcakes') {
    ctx.beginPath();
    zones.forEach((z) => {
      const rPad = kind === 'cupcakes' ? -2 : -3;
      ctx.moveTo(z.lx + z.rx + rPad, z.ly);
      ctx.ellipse(z.lx, z.ly, z.rx + rPad, z.ry + rPad, z.rot ?? 0, 0, Math.PI * 2);
    });
    ctx.clip();
  } else if (kind === 'tea_cake') {
    roundRectPath(ctx, -144, -76, 288, 152, 20);
    ctx.clip();
  }

  // Pass 1: Soft ambient drop shadow beneath whipped buttercream / royal icing
  for (let i = 0; i < frostingDots.length; i++) {
    const d = frostingDots[i];
    ctx.fillStyle = d.shadow;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(d.lx + 2, d.ly + 3.2, d.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Pass 2: Rich cream / icing body
  for (let i = 0; i < frostingDots.length; i++) {
    const d = frostingDots[i];
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.lx, d.ly, d.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pass 3: Soft specular whipped cream ridge sheen
  for (let i = 0; i < frostingDots.length; i++) {
    const d = frostingDots[i];
    ctx.fillStyle = d.highlight;
    ctx.globalAlpha = 0.62;
    ctx.beginPath();
    ctx.arc(d.lx - d.radius * 0.28, d.ly - d.radius * 0.28, d.radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Render placed toppings cleanly on top of frosting/pastry
  const toppingScaleMult = kind === 'cookies' || kind === 'cupcakes' ? 0.8 : 1;
  for (let i = 0; i < placedToppings.length; i++) {
    const t = placedToppings[i];
    drawToppingGraphic(ctx, t.id, t.lx, t.ly, t.scale * toppingScaleMult, t.rot, time);
  }

  // Render realistic piped calligraphy inscription ("Happy Birthday", "Happy Anniversary", custom note)
  if (inscription && inscription.text.trim().length > 0) {
    drawPipedInscriptionTopDown(ctx, inscription, kind);
  }
}

// Helper: Split inscription cleanly into 1 or 2 balanced lines for authentic bakery lettering
function splitInscriptionLines(raw: string): string[] {
  const clean = raw.trim().slice(0, 26);
  if (clean.length <= 12 || !clean.includes(' ')) return [clean];
  const words = clean.split(/\s+/);
  if (words.length === 2) return [words[0], words[1]];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

// Helper: Realistic piped royal-icing / melted-chocolate cursive lettering (top-down)
function drawPipedInscriptionTopDown(
  ctx: CanvasRenderingContext2D,
  inscription: CakeInscription,
  kind: PastryVisualKind
): void {
  const lines = splitInscriptionLines(inscription.text);
  const isTray = kind === 'cookies' || kind === 'croissants' || kind === 'cupcakes';

  ctx.save();
  if (isTray) {
    // Artisan cream/dark-chocolate bakery message plaque resting neatly on the tray!
    const pw = 164;
    const ph = lines.length > 1 ? 58 : 42;
    const py = 104;
    const useDarkPlaque = inscription.inkId === 'white_icing' || inscription.inkId === 'gold';
    ctx.fillStyle = 'rgba(28, 14, 6, 0.28)';
    roundRectPath(ctx, -pw / 2 + 2, py - ph / 2 + 4, pw, ph, 11);
    ctx.fill();

    const pqGrad = ctx.createLinearGradient(0, py - ph / 2, 0, py + ph / 2);
    if (useDarkPlaque) {
      pqGrad.addColorStop(0, '#4E2A1A');
      pqGrad.addColorStop(1, '#2D140A');
    } else {
      pqGrad.addColorStop(0, '#FFFDF7');
      pqGrad.addColorStop(1, '#F2E5CF');
    }
    ctx.fillStyle = pqGrad;
    roundRectPath(ctx, -pw / 2, py - ph / 2, pw, ph, 11);
    ctx.fill();
    ctx.strokeStyle = useDarkPlaque ? '#C9964C' : '#D2B58A';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.translate(0, py);
  }

  const maxLineLen = Math.max(...lines.map((l) => l.length));
  const baseFont = isTray
    ? maxLineLen > 14
      ? 16
      : 19
    : maxLineLen > 15
    ? 22
    : maxLineLen > 11
    ? 26
    : 30;
  const lineH = baseFont * 1.16;

  ctx.font = `italic 700 ${baseFont}px "Fraunces", "Playfair Display", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  lines.forEach((line, idx) => {
    const ly = (idx - (lines.length - 1) / 2) * lineH;
    // Pass 1: Soft contact shadow onto buttercream
    ctx.fillStyle = 'rgba(30, 14, 6, 0.34)';
    ctx.fillText(line, 1.8, ly + 2.8);

    // Pass 2: Raised outer piping depth edge
    ctx.strokeStyle = inscription.shadow;
    ctx.lineWidth = isTray ? 2.4 : 3.2;
    ctx.strokeText(line, 0.5, ly + 0.8);

    // Pass 3: Main glossy piped icing / ganache ribbon
    ctx.fillStyle = inscription.color;
    ctx.fillText(line, 0, ly);

    // Pass 4: Specular piped highlight glint along top ridge
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = inscription.highlight;
    ctx.fillText(line, -0.7, ly - 0.9);
    ctx.restore();
  });

  // Delicate piped flourish scroll beneath message on cakes/tarts/pudding
  if (!isTray) {
    const fy = (lines.length * lineH) * 0.5 + 8;
    ctx.strokeStyle = inscription.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-42, fy);
    ctx.quadraticCurveTo(-18, fy + 7, 0, fy);
    ctx.quadraticCurveTo(18, fy - 7, 42, fy);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawToppingGraphic(
  ctx: CanvasRenderingContext2D,
  id: ToppingId,
  x: number,
  y: number,
  scale: number,
  rot: number,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  if (id === 'strawberry') {
    // Soft realistic contact shadow
    ctx.fillStyle = 'rgba(40, 18, 10, 0.26)';
    ctx.beginPath();
    ctx.ellipse(2, 5, 13.5, 14.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Plump shaded ripe red strawberry with natural radial depth
    const sbGrad = ctx.createRadialGradient(-5, -5, 2, 0, 2, 18);
    sbGrad.addColorStop(0, '#FF6B7E');
    sbGrad.addColorStop(0.45, '#DC263F');
    sbGrad.addColorStop(1, '#7F1222');
    ctx.fillStyle = sbGrad;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.bezierCurveTo(-16, 4, -17, -14, 0, -14);
    ctx.bezierCurveTo(17, -14, 16, 4, 0, 16);
    ctx.fill();
    // Glossy berry highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-5.5, -5, 4.5, 2.6, -0.5, 0, Math.PI * 2);
    ctx.fill();
    // Tiny sunken golden achenes (seeds)
    [
      [-7, -4],
      [6, -4],
      [0, -2],
      [-5, 3],
      [5, 3],
      [0, 8],
    ].forEach(([sx, sy]) => {
      ctx.fillStyle = 'rgba(95, 16, 26, 0.5)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 0.5, 1.4, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F6D98B';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 0.9, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    // Feathered natural leafy green calyx
    for (let i = -2; i <= 2; i++) {
      const leafG = ctx.createLinearGradient(0, -16, i * 6, -10);
      leafG.addColorStop(0, '#46A364');
      leafG.addColorStop(1, '#1E5B34');
      ctx.fillStyle = leafG;
      ctx.beginPath();
      ctx.ellipse(i * 4.2, -13, 5.2, 2.3, i * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'cherry') {
    ctx.fillStyle = 'rgba(40, 16, 12, 0.26)';
    ctx.beginPath();
    ctx.arc(2, 4.5, 12, 0, Math.PI * 2);
    ctx.fill();
    // Natural curved woody-green stem
    ctx.strokeStyle = '#4B6E3A';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.quadraticCurveTo(5, -23, 14, -21);
    ctx.stroke();
    // Deep glossy ruby cherry sphere
    const chGrad = ctx.createRadialGradient(-4, -4, 1.5, 0, 0, 13);
    chGrad.addColorStop(0, '#F43F5E');
    chGrad.addColorStop(0.55, '#B91C32');
    chGrad.addColorStop(1, '#580B18');
    ctx.fillStyle = chGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    // Crisp window specular reflection
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-4.2, -4.4, 3.8, 2.2, -0.55, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'sprinkles') {
    const colors = ['#E14B6A', '#E89B2D', '#2E9E72', '#4D7EC9', '#D96EA6', '#E5C044'];
    const offsets = [
      [-14, -8, 0.4],
      [2, -12, -0.6],
      [14, -4, 0.8],
      [-8, 6, -0.3],
      [8, 10, 0.5],
      [0, 0, 1.1],
      [-16, 10, -0.9],
      [15, -12, 0.2],
    ];
    offsets.forEach(([ox, oy, a], i) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(a);
      ctx.fillStyle = 'rgba(40, 22, 12, 0.22)';
      roundRectPath(ctx, -5.5, -1.2, 11.5, 4.2, 2);
      ctx.fill();
      ctx.fillStyle = colors[i % colors.length];
      roundRectPath(ctx, -6, -2.2, 12, 4.2, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      roundRectPath(ctx, -4.5, -1.6, 8, 1.3, 0.8);
      ctx.fill();
      ctx.restore();
    });
  } else if (id === 'choco_chips') {
    const chips = [
      [-10, -6],
      [9, -4],
      [-2, 9],
      [11, 10],
    ];
    chips.forEach(([cx, cy]) => {
      ctx.fillStyle = 'rgba(24, 12, 6, 0.26)';
      ctx.beginPath();
      ctx.arc(cx + 1.2, cy + 2, 6.2, 0, Math.PI * 2);
      ctx.fill();
      const chG = ctx.createRadialGradient(cx - 2, cy - 2, 0.8, cx, cy, 6.5);
      chG.addColorStop(0, '#784730');
      chG.addColorStop(0.55, '#3E2012');
      chG.addColorStop(1, '#1E0D07');
      ctx.fillStyle = chG;
      ctx.beginPath();
      ctx.arc(cx, cy, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 240, 224, 0.35)';
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 2.2, 1.6, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id === 'candle') {
    ctx.fillStyle = 'rgba(43, 24, 12, 0.25)';
    ctx.beginPath();
    ctx.ellipse(2, 12, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    const waxGrad = ctx.createLinearGradient(-5, 0, 5, 0);
    waxGrad.addColorStop(0, '#E8DCD2');
    waxGrad.addColorStop(0.4, '#FFFDF9');
    waxGrad.addColorStop(1, '#D4C2B6');
    ctx.fillStyle = waxGrad;
    roundRectPath(ctx, -5, -22, 10, 34, 3);
    ctx.fill();
    ctx.fillStyle = '#D95D78';
    ctx.fillRect(-5, -16, 10, 4.5);
    ctx.fillRect(-5, -4, 10, 4.5);
    ctx.fillRect(-5, 6, 10, 4);
    ctx.fillStyle = '#2B1D16';
    ctx.fillRect(-0.9, -26, 1.8, 5);
    const flicker = Math.sin(time * 16 + x) * 1.4;
    const glowG = ctx.createRadialGradient(flicker * 0.4, -33, 2, flicker * 0.4, -33, 15);
    glowG.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
    glowG.addColorStop(0.5, 'rgba(249, 115, 22, 0.35)');
    glowG.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = glowG;
    ctx.beginPath();
    ctx.arc(flicker * 0.4, -33, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.ellipse(flicker * 0.4, -33, 4.8, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.ellipse(flicker * 0.2, -31, 2.5, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'blueberry') {
    const berries: Array<[number, number, number]> = [
      [-7, 3, 7.5],
      [7, 4, 7],
      [0, -6, 8],
    ];
    berries.forEach(([bx2, by2, r]) => {
      ctx.fillStyle = 'rgba(20, 25, 60, 0.25)';
      ctx.beginPath();
      ctx.arc(bx2 + 1.5, by2 + 2.5, r, 0, Math.PI * 2);
      ctx.fill();
      const bbGrad = ctx.createRadialGradient(bx2 - r * 0.3, by2 - r * 0.3, 1, bx2, by2, r);
      bbGrad.addColorStop(0, '#7289D4');
      bbGrad.addColorStop(0.55, '#33468F');
      bbGrad.addColorStop(1, '#19224D');
      ctx.fillStyle = bbGrad;
      ctx.beginPath();
      ctx.arc(bx2, by2, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#141B3E';
      ctx.beginPath();
      ctx.arc(bx2 + 1, by2 - 1, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id === 'macaron') {
    ctx.fillStyle = 'rgba(43, 24, 12, 0.24)';
    ctx.beginPath();
    ctx.ellipse(2, 8, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    const botG = ctx.createLinearGradient(-15, 0, 15, 0);
    botG.addColorStop(0, '#B84E75');
    botG.addColorStop(0.5, '#E47B9E');
    botG.addColorStop(1, '#9E3E61');
    ctx.fillStyle = botG;
    ctx.beginPath();
    ctx.ellipse(0, 5, 15, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF6E6';
    roundRectPath(ctx, -15, -2, 30, 6.5, 3);
    ctx.fill();
    const topG = ctx.createRadialGradient(-4, -7, 2, 0, -4, 16);
    topG.addColorStop(0, '#FFD4E3');
    topG.addColorStop(0.6, '#EC8FB2');
    topG.addColorStop(1, '#B85479');
    ctx.fillStyle = topG;
    ctx.beginPath();
    ctx.ellipse(0, -4, 15.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'mint_leaf') {
    const leaves: Array<[number, number, number]> = [
      [-6, 1, -0.45],
      [7, -1, 0.48],
    ];
    leaves.forEach(([lx2, ly2, ang]) => {
      ctx.save();
      ctx.translate(lx2, ly2);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(20, 50, 30, 0.2)';
      ctx.beginPath();
      ctx.ellipse(1.5, 2.5, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      const lfG = ctx.createLinearGradient(-10, -6, 10, 6);
      lfG.addColorStop(0, '#44A86D');
      lfG.addColorStop(0.6, '#267A4A');
      lfG.addColorStop(1, '#195432');
      ctx.fillStyle = lfG;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.quadraticCurveTo(0, -9, 12, 0);
      ctx.quadraticCurveTo(0, 9, -11, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(182, 240, 204, 0.65)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(9, 0);
      ctx.stroke();
      ctx.restore();
    });
  }

  ctx.restore();
}

function drawPipingBagCursor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frostingId: FrostingId,
  squeezing: boolean
): void {
  const f = FROSTINGS[frostingId];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.62);
  const squeezeScale = squeezing ? 0.92 : 1;
  ctx.scale(squeezeScale, 1 + (1 - squeezeScale) * 0.5);

  const nozzleGrad = ctx.createLinearGradient(-9, -20, 9, -20);
  nozzleGrad.addColorStop(0, '#64748B');
  nozzleGrad.addColorStop(0.45, '#E2E8F0');
  nozzleGrad.addColorStop(1, '#475569');
  ctx.fillStyle = nozzleGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-9, -20);
  ctx.lineTo(9, -20);
  ctx.closePath();
  ctx.fill();

  const bagGrad = ctx.createLinearGradient(-34, -64, 34, -64);
  bagGrad.addColorStop(0, '#EAE2D6');
  bagGrad.addColorStop(0.45, '#FFFDF9');
  bagGrad.addColorStop(1, '#D5C7B6');
  ctx.fillStyle = bagGrad;
  ctx.beginPath();
  ctx.moveTo(-10, -20);
  ctx.lineTo(-34, -108);
  ctx.lineTo(34, -108);
  ctx.lineTo(10, -20);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#C9B7A2';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = f.color;
  ctx.globalAlpha = 0.88;
  ctx.beginPath();
  ctx.moveTo(-8, -22);
  ctx.lineTo(-26, -86);
  ctx.lineTo(26, -86);
  ctx.lineTo(8, -22);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#B83A56';
  roundRectPath(ctx, -20, -114, 40, 10, 5);
  ctx.fill();

  ctx.restore();
}

// =============================================================================
// STEP 6: SERVING & CUSTOMER REACTION — AUTHENTIC PER-ITEM REALISTIC SHOWCASE
// =============================================================================
function drawServeScene(ctx: CanvasRenderingContext2D, state: RenderState): void {
  if (!state.order) return;
  const stars = state.score?.stars ?? 3;
  const mood =
    stars === 5 ? 'ecstatic' : stars === 4 ? 'happy' : stars === 3 ? 'mid' : 'shocked';
  const kind = getPastryVisualKind(state.recipe);

  // Customer standing behind the wooden bakery counter with realistic expression
  drawCustomer(ctx, state.order.customer, 345, 305, state.time, mood);

  const cx = 345;
  const standBaseY = 598;
  const plateY = kind === 'cake' ? 548 : 572;

  // Soft warm ambient café light behind the freshly served order
  const halo = ctx.createRadialGradient(cx, plateY - 36, 20, cx, plateY - 26, 210);
  halo.addColorStop(0, 'rgba(255, 246, 224, 0.3)');
  halo.addColorStop(1, 'rgba(255, 246, 224, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, plateY - 26, 210, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'cookies' || kind === 'croissants' || kind === 'tea_cake') {
    // Authentic Oiled Walnut Bakery Serving Board + Waxed Parchment Paper (NO wedding cake pedestal!)
    ctx.fillStyle = 'rgba(30, 16, 8, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, plateY + 26, 178, 36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Board side thickness
    const edgeGrad = ctx.createLinearGradient(cx - 172, 0, cx + 172, 0);
    edgeGrad.addColorStop(0, '#4A2B15');
    edgeGrad.addColorStop(0.5, '#6E4224');
    edgeGrad.addColorStop(1, '#3D2210');
    ctx.fillStyle = edgeGrad;
    roundRectPath(ctx, cx - 172, plateY - 12, 344, 44, 18);
    ctx.fill();

    // Board top walnut face
    const topWGrad = ctx.createLinearGradient(cx - 172, plateY - 26, cx + 172, plateY + 18);
    topWGrad.addColorStop(0, '#9A6740');
    topWGrad.addColorStop(0.5, '#7C4F2E');
    topWGrad.addColorStop(1, '#5E391F');
    ctx.fillStyle = topWGrad;
    ctx.beginPath();
    ctx.ellipse(cx, plateY + 4, 172, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp cream bakery parchment sheet angled neatly across walnut board
    ctx.save();
    ctx.translate(cx, plateY + 2);
    ctx.fillStyle = '#F8EFE0';
    ctx.beginPath();
    ctx.ellipse(0, 0, 146, 33, -0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(176, 148, 114, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  } else if (kind === 'cupcakes' || kind === 'tart' || kind === 'pudding') {
    // Low Glazed Fine Bone-China Patisserie Serving Platter with Subtle Gold Rim
    ctx.fillStyle = 'rgba(32, 18, 8, 0.3)';
    ctx.beginPath();
    ctx.ellipse(cx, plateY + 22, 172, 38, 0, 0, Math.PI * 2);
    ctx.fill();

    const platterRim = ctx.createLinearGradient(cx - 172, plateY, cx + 172, plateY);
    platterRim.addColorStop(0, '#B98A42');
    platterRim.addColorStop(0.45, '#F0D28E');
    platterRim.addColorStop(1, '#9E702E');
    ctx.fillStyle = platterRim;
    ctx.beginPath();
    ctx.ellipse(cx, plateY + 8, 170, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    const chinaGrad = ctx.createRadialGradient(cx - 40, plateY - 10, 12, cx, plateY, 164);
    chinaGrad.addColorStop(0, '#FFFFFF');
    chinaGrad.addColorStop(0.82, '#F7F1E7');
    chinaGrad.addColorStop(1, '#DFD3BF');
    ctx.fillStyle = chinaGrad;
    ctx.beginPath();
    ctx.ellipse(cx, plateY, 162, 38, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(196, 166, 122, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, plateY, 142, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Ornate Brushed Brass & Porcelain Cake Pedestal (exclusively for real Cakes!)
    ctx.fillStyle = 'rgba(35, 18, 8, 0.32)';
    ctx.beginPath();
    ctx.ellipse(cx, standBaseY + 12, 128, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#B8833A';
    ctx.beginPath();
    ctx.ellipse(cx, standBaseY + 4, 84, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D9A75A';
    ctx.beginPath();
    ctx.ellipse(cx, standBaseY, 74, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    const stemGrad = ctx.createLinearGradient(cx - 18, 0, cx + 18, 0);
    stemGrad.addColorStop(0, '#9E6B28');
    stemGrad.addColorStop(0.4, '#ECC97F');
    stemGrad.addColorStop(1, '#8C5B1F');
    ctx.fillStyle = stemGrad;
    ctx.fillRect(cx - 16, plateY + 10, 32, standBaseY - plateY - 6);

    ctx.fillStyle = '#C9964C';
    ctx.beginPath();
    ctx.ellipse(cx, plateY + 8, 168, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.ellipse(cx, plateY, 160, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E8DAC6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, plateY, 146, 32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Draw the Player's REAL finished item (Cookies / Croissants / Cupcakes / Pudding / Tart / Cake)
  drawRealisticServedCake25D(
    ctx,
    state.recipe,
    state.bakeProgress,
    state.frostingDots,
    state.placedToppings,
    cx,
    plateY,
    state.time,
    state.inscription
  );

  // Subtle warm fresh-baked aroma steam (or faint smoke if burnt)
  const isBurnt = state.score?.bakingStatus === 'Burnt';
  ctx.save();
  ctx.strokeStyle = isBurnt ? 'rgba(80, 72, 68, 0.35)' : 'rgba(255, 252, 244, 0.42)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const sx = cx - 48 + i * 48;
    const sp = (state.time * 0.65 + i * 0.34) % 1;
    const sy = plateY - (kind === 'cake' ? 125 : 88) - sp * 48;
    ctx.globalAlpha = Math.sin(sp * Math.PI) * 0.58;
    ctx.beginPath();
    ctx.moveTo(sx, sy + 22);
    ctx.quadraticCurveTo(sx + Math.sin(state.time * 2.2 + i) * 10, sy + 8, sx, sy - 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRealisticServedCake25D(
  ctx: CanvasRenderingContext2D,
  recipe: RecipeDef,
  bakeProgress: number,
  frostingDots: FrostingDot[],
  placedToppings: PlacedTopping[],
  cx: number,
  baseY: number,
  time: number,
  inscription?: CakeInscription | null
): void {
  const crustColor = getBakedCrustColor(recipe, bakeProgress);
  const crustDark = lerpColor(crustColor, '#26140A', 0.36);
  const crustLight = lerpColor(crustColor, '#FFF5E0', 0.24);
  const kind = getPastryVisualKind(recipe);

  // Dominant piped frosting from what the player actually used
  let primaryFrosting: FrostingDot | null = null;
  if (frostingDots.length > 0) {
    const counts = new Map<FrostingId, { count: number; sample: FrostingDot }>();
    for (const d of frostingDots) {
      const prev = counts.get(d.frostingId);
      if (prev) prev.count++;
      else counts.set(d.frostingId, { count: 1, sample: d });
    }
    let best = 0;
    counts.forEach((v) => {
      if (v.count > best) {
        best = v.count;
        primaryFrosting = v.sample;
      }
    });
  }

  // =========================================================================
  // 1. SERVED ARTISAN COOKIES (5 real individual cookies fanned on walnut board!)
  // =========================================================================
  if (kind === 'cookies') {
    const zones = getPastryDecorZones(recipe);
    // Perspective positions for the 5 cookies on the serving board (back row -> center -> front row)
    const serveSlots = [
      { x: cx - 78, y: baseY - 12, rx: 46, ry: 21 },
      { x: cx + 78, y: baseY - 12, rx: 46, ry: 21 },
      { x: cx, y: baseY - 4, rx: 48, ry: 22 },
      { x: cx - 54, y: baseY + 12, rx: 47, ry: 22 },
      { x: cx + 54, y: baseY + 12, rx: 47, ry: 22 },
    ];

    serveSlots.forEach((slot, idx) => {
      const z = zones[idx];
      const thickness = 11;

      // Cookie contact shadow
      ctx.fillStyle = 'rgba(32, 16, 8, 0.26)';
      ctx.beginPath();
      ctx.ellipse(slot.x, slot.y + 5, slot.rx + 2, slot.ry + 2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Baked cookie beveled side thickness
      const sideG = ctx.createLinearGradient(slot.x - slot.rx, 0, slot.x + slot.rx, 0);
      sideG.addColorStop(0, crustDark);
      sideG.addColorStop(0.5, crustColor);
      sideG.addColorStop(1, crustDark);
      ctx.fillStyle = sideG;
      ctx.beginPath();
      ctx.ellipse(slot.x, slot.y, slot.rx, slot.ry, 0, 0, Math.PI);
      ctx.lineTo(slot.x - slot.rx, slot.y - thickness);
      ctx.ellipse(slot.x, slot.y - thickness, slot.rx, slot.ry, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();

      // Cookie top golden surface with caramelized rim
      const topG = ctx.createRadialGradient(
        slot.x - 10,
        slot.y - thickness - 4,
        4,
        slot.x,
        slot.y - thickness,
        slot.rx + 2
      );
      topG.addColorStop(0, crustLight);
      topG.addColorStop(0.7, crustColor);
      topG.addColorStop(1, crustDark);
      ctx.fillStyle = topG;
      ctx.beginPath();
      ctx.ellipse(slot.x, slot.y - thickness, slot.rx, slot.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Project the player's actual frosting dots belonging to this cookie!
      const localDots = frostingDots.filter(
        (d) => Math.hypot(d.lx - z.lx, d.ly - z.ly) <= z.rx + 12
      );
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(slot.x, slot.y - thickness, slot.rx - 2, slot.ry - 1, 0, 0, Math.PI * 2);
      ctx.clip();
      for (const d of localDots) {
        const px = slot.x + ((d.lx - z.lx) / z.rx) * (slot.rx - 4);
        const py = slot.y - thickness + ((d.ly - z.ly) / z.ry) * (slot.ry - 2);
        const rX = Math.max(4, d.radius * (slot.rx / z.rx) * 0.9);
        const rY = Math.max(2.5, d.radius * (slot.ry / z.ry) * 1.15);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.ellipse(px, py, rX, rY, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = d.highlight;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.ellipse(px - rX * 0.25, py - rY * 0.25, rX * 0.35, rY * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // Project the player's upright toppings placed on this cookie!
      const localTops = placedToppings.filter((t) => {
        let bestIdx = 0;
        let bestD = Infinity;
        zones.forEach((zz, zi) => {
          const dd = Math.hypot(t.lx - zz.lx, t.ly - zz.ly);
          if (dd < bestD) {
            bestD = dd;
            bestIdx = zi;
          }
        });
        return bestIdx === idx;
      });
      for (const t of localTops) {
        const tx2 = slot.x + Math.max(-1, Math.min(1, (t.lx - z.lx) / z.rx)) * (slot.rx - 8);
        const ty2 = slot.y - thickness + Math.max(-1, Math.min(1, (t.ly - z.ly) / z.ry)) * (slot.ry - 4);
        drawToppingGraphic(ctx, t.id, tx2, ty2 - 4, t.scale * 0.68, t.rot * 0.3, time);
      }
    });
    if (inscription && inscription.text.trim().length > 0) {
      drawServedPlaque25D(ctx, inscription, cx, baseY + 34);
    }
    return;
  }

  // =========================================================================
  // 2. SERVED FRENCH BUTTER CROISSANTS (4 real flaky croissants on walnut board!)
  // =========================================================================
  if (kind === 'croissants') {
    const zones = getPastryDecorZones(recipe);
    const serveSlots = [
      { x: cx - 64, y: baseY - 14, rot: -0.14, scale: 0.92 },
      { x: cx + 64, y: baseY - 14, rot: 0.14, scale: 0.92 },
      { x: cx - 54, y: baseY + 12, rot: 0.1, scale: 0.96 },
      { x: cx + 54, y: baseY + 12, rot: -0.1, scale: 0.96 },
    ];
    serveSlots.forEach((slot, idx) => {
      const z = zones[idx];
      ctx.save();
      ctx.translate(slot.x, slot.y);
      ctx.scale(slot.scale, slot.scale * 0.68);
      drawRealisticCroissantTopDown(ctx, 0, 0, slot.rot, crustColor, 1);
      ctx.restore();

      // Drizzle player's piped glaze cleanly across each croissant
      const localDots = frostingDots.filter(
        (d) => Math.hypot(d.lx - z.lx, d.ly - z.ly) <= z.rx + 14
      );
      for (const d of localDots) {
        const px = slot.x + ((d.lx - z.lx) / z.rx) * 52;
        const py = slot.y + ((d.ly - z.ly) / z.ry) * 18 - 4;
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.ellipse(px, py, 6, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Player's toppings resting on the croissant
      const localTops = placedToppings.filter((t) => {
        let bestIdx = 0;
        let bestD = Infinity;
        zones.forEach((zz, zi) => {
          const dd = Math.hypot(t.lx - zz.lx, t.ly - zz.ly);
          if (dd < bestD) {
            bestD = dd;
            bestIdx = zi;
          }
        });
        return bestIdx === idx;
      });
      for (const t of localTops) {
        const tx2 = slot.x + Math.max(-1, Math.min(1, (t.lx - z.lx) / z.rx)) * 42;
        const ty2 = slot.y + Math.max(-1, Math.min(1, (t.ly - z.ly) / z.ry)) * 12 - 8;
        drawToppingGraphic(ctx, t.id, tx2, ty2, t.scale * 0.68, t.rot * 0.3, time);
      }
    });
    if (inscription && inscription.text.trim().length > 0) {
      drawServedPlaque25D(ctx, inscription, cx, baseY + 34);
    }
    return;
  }

  // =========================================================================
  // 3. SERVED BAKERY CUPCAKES / MUFFINS (5 real individual fluted cupcakes on platter!)
  // =========================================================================
  if (kind === 'cupcakes') {
    const zones = getPastryDecorZones(recipe);
    const isMuffin = recipe.id === 'chocolate_muffin';
    const serveCups = [
      { x: cx - 74, y: baseY - 12, zoneIdx: 0, s: 0.92 },
      { x: cx, y: baseY - 18, zoneIdx: 1, s: 0.92 },
      { x: cx + 74, y: baseY - 12, zoneIdx: 2, s: 0.92 },
      { x: cx - 44, y: baseY + 14, zoneIdx: 3, s: 1.0 },
      { x: cx + 44, y: baseY + 14, zoneIdx: 5, s: 1.0 },
    ];

    serveCups.forEach((cup) => {
      const z = zones[cup.zoneIdx];
      const s = cup.s;
      const cupW = 36 * s;
      const cupH = 38 * s;

      // Shadow under paper cup
      ctx.fillStyle = 'rgba(32, 18, 10, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cup.x, cup.y + 4, cupW * 0.88, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fluted pleated paper cup trapezoid
      const linerGrad = ctx.createLinearGradient(cup.x - cupW, 0, cup.x + cupW, 0);
      if (isMuffin) {
        linerGrad.addColorStop(0, '#9A7D58');
        linerGrad.addColorStop(0.35, '#E5D3B3');
        linerGrad.addColorStop(0.75, '#C8AD82');
        linerGrad.addColorStop(1, '#846845');
      } else {
        linerGrad.addColorStop(0, '#B56376');
        linerGrad.addColorStop(0.35, '#F5C4D0');
        linerGrad.addColorStop(0.75, '#DC8EA0');
        linerGrad.addColorStop(1, '#9E4D60');
      }
      ctx.fillStyle = linerGrad;
      ctx.beginPath();
      ctx.moveTo(cup.x - cupW, cup.y - cupH);
      ctx.lineTo(cup.x - cupW * 0.76, cup.y);
      ctx.ellipse(cup.x, cup.y, cupW * 0.76, 10 * s, 0, Math.PI, 0, true);
      ctx.lineTo(cup.x + cupW, cup.y - cupH);
      ctx.closePath();
      ctx.fill();

      // Paper cup vertical pleat folds
      ctx.strokeStyle = isMuffin ? 'rgba(90, 62, 32, 0.28)' : 'rgba(130, 44, 68, 0.26)';
      ctx.lineWidth = 1.4;
      for (let p = -3; p <= 3; p++) {
        ctx.beginPath();
        ctx.moveTo(cup.x + p * 9 * s, cup.y - cupH + 2);
        ctx.lineTo(cup.x + p * 7 * s, cup.y + 5 * s);
        ctx.stroke();
      }

      // Golden domed sponge muffin crown
      const crownY = cup.y - cupH - 4 * s;
      const domeG = ctx.createRadialGradient(
        cup.x - 10 * s,
        crownY - 6 * s,
        3,
        cup.x,
        crownY,
        cupW + 6 * s
      );
      domeG.addColorStop(0, crustLight);
      domeG.addColorStop(0.65, crustColor);
      domeG.addColorStop(1, crustDark);
      ctx.fillStyle = domeG;
      ctx.beginPath();
      ctx.ellipse(cup.x, crownY + 2 * s, cupW + 4 * s, 18 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Piped whipped buttercream swirl on this cupcake (if player piped on it or globally)
      const localDots = frostingDots.filter(
        (d) => Math.hypot(d.lx - z.lx, d.ly - z.ly) <= z.rx + 12
      );
      const swirlFrost = localDots[0] ?? primaryFrosting;
      if (swirlFrost && (localDots.length > 0 || frostingDots.length >= 25)) {
        // Layered piped buttercream rosette peak rising naturally off cupcake crown
        const tiers = [
          { yOff: -4 * s, rx: 32 * s, ry: 12 * s },
          { yOff: -13 * s, rx: 24 * s, ry: 10 * s },
          { yOff: -21 * s, rx: 14 * s, ry: 8 * s },
        ];
        tiers.forEach((tr) => {
          ctx.fillStyle = swirlFrost.shadow;
          ctx.beginPath();
          ctx.ellipse(cup.x, crownY + tr.yOff + 2.5, tr.rx, tr.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = swirlFrost.color;
          ctx.beginPath();
          ctx.ellipse(cup.x, crownY + tr.yOff, tr.rx, tr.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = swirlFrost.highlight;
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.ellipse(cup.x - tr.rx * 0.25, crownY + tr.yOff - tr.ry * 0.25, tr.rx * 0.42, tr.ry * 0.35, -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        });
      }

      // Upright toppings assigned to this cupcake
      const localTops = placedToppings.filter((t) => {
        let bestIdx = 0;
        let bestD = Infinity;
        zones.forEach((zz, zi) => {
          const dd = Math.hypot(t.lx - zz.lx, t.ly - zz.ly);
          if (dd < bestD) {
            bestD = dd;
            bestIdx = zi;
          }
        });
        const mapped = bestIdx === 4 ? 1 : bestIdx;
        return mapped === cup.zoneIdx;
      });
      localTops.forEach((t, ti) => {
        const spreadX = (ti - (localTops.length - 1) / 2) * 14 * s;
        drawToppingGraphic(
          ctx,
          t.id,
          cup.x + spreadX,
          crownY - (swirlFrost ? 24 : 10) * s,
          t.scale * 0.72 * s,
          t.rot * 0.3,
          time
        );
      });
    });
    if (inscription && inscription.text.trim().length > 0) {
      drawServedPlaque25D(ctx, inscription, cx, baseY + 36);
    }
    return;
  }

  // =========================================================================
  // 4. SERVED CARAMEL CRÈME PUDDING, FLUTED FRENCH TART, OR LAYERED CAKE
  // =========================================================================
  ctx.fillStyle = 'rgba(43, 24, 12, 0.24)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 4, 120, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  let topY = baseY - 76;
  let topRx = 114;
  let topRy = 34;

  if (kind === 'pudding') {
    // Authentic glistening unmolded Crème Caramel Custard Flan in liquid amber sauce
    topY = baseY - 62;
    topRx = 82;
    topRy = 25;

    // Liquid amber caramel pool on porcelain plate
    const poolG = ctx.createRadialGradient(cx - 18, baseY - 2, 10, cx, baseY, 134);
    poolG.addColorStop(0, 'rgba(176, 82, 16, 0.88)');
    poolG.addColorStop(0.7, 'rgba(218, 132, 34, 0.75)');
    poolG.addColorStop(1, 'rgba(235, 168, 62, 0)');
    ctx.fillStyle = poolG;
    ctx.beginPath();
    ctx.ellipse(cx, baseY, 132, 31, 0, 0, Math.PI * 2);
    ctx.fill();

    // Silky tapered custard body
    const flanG = ctx.createLinearGradient(cx - 104, 0, cx + 104, 0);
    flanG.addColorStop(0, '#D49A42');
    flanG.addColorStop(0.32, '#FFF5D2');
    flanG.addColorStop(0.72, '#F4CE74');
    flanG.addColorStop(1, '#BA802C');
    ctx.fillStyle = flanG;
    ctx.beginPath();
    ctx.moveTo(cx - topRx, topY);
    ctx.lineTo(cx - 104, baseY - 2);
    ctx.ellipse(cx, baseY - 2, 104, 27, 0, Math.PI, 0, true);
    ctx.lineTo(cx + topRx, topY);
    ctx.closePath();
    ctx.fill();

    // Dark mahogany caramelized top cap + glistening caramel rivulets dripping down sides
    const capG = ctx.createRadialGradient(cx - 18, topY - 4, 4, cx, topY, topRx + 4);
    capG.addColorStop(0, '#C86A1E');
    capG.addColorStop(0.65, '#8A3D0E');
    capG.addColorStop(1, '#542006');
    ctx.fillStyle = capG;
    ctx.beginPath();
    ctx.ellipse(cx, topY, topRx + 2, topRy + 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy caramel drips down custard wall
    ctx.fillStyle = 'rgba(138, 61, 14, 0.82)';
    [-54, -22, 16, 48].forEach((ox, i) => {
      const len = 18 + (i % 2) * 14;
      roundRectPath(ctx, cx + ox - 5, topY + 12, 10, len, 5);
      ctx.fill();
    });
  } else if (kind === 'tart') {
    // Low-profile Fluted Golden French Pastry Tart
    topY = baseY - 44;
    topRx = 118;
    topRy = 34;

    const tartGrad = ctx.createLinearGradient(cx - 122, 0, cx + 122, 0);
    tartGrad.addColorStop(0, crustDark);
    tartGrad.addColorStop(0.35, crustLight);
    tartGrad.addColorStop(0.7, crustColor);
    tartGrad.addColorStop(1, crustDark);
    ctx.fillStyle = tartGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 120, topY);
    ctx.lineTo(cx - 108, baseY - 2);
    ctx.ellipse(cx, baseY - 2, 108, 28, 0, Math.PI, 0, true);
    ctx.lineTo(cx + 120, topY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(65, 32, 12, 0.24)';
    ctx.lineWidth = 2.8;
    for (let r = -6; r <= 6; r++) {
      const rx = cx + r * 17;
      ctx.beginPath();
      ctx.moveTo(rx, topY + 12);
      ctx.lineTo(rx * 0.96 + cx * 0.04, baseY + 16);
      ctx.stroke();
    }

    ctx.fillStyle = crustLight;
    ctx.beginPath();
    ctx.ellipse(cx, topY, topRx + 4, topRy + 3, 0, 0, Math.PI * 2);
    ctx.fill();
    const fillBase =
      recipe.id === 'lemon_meringue'
        ? '#F4CE4C'
        : recipe.id === 'caramel_tart'
        ? '#A85E24'
        : '#E8A89A';
    ctx.fillStyle = fillBase;
    ctx.beginPath();
    ctx.ellipse(cx, topY, topRx - 10, topRy - 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'tea_cake') {
    // 2.5D Photorealistic Golden Rectangular Dry Tea Cake Loaf + 2 Freshly Cut Slices!
    const loafLeft = cx - 122;
    const loafW = 196;
    const loafH = 74;
    const loafTopY = baseY - loafH - 6;

    // Soft board shadow under loaf & slices
    ctx.fillStyle = 'rgba(32, 16, 8, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 6, 134, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Front toasted loaf wall
    const wallG = ctx.createLinearGradient(loafLeft, loafTopY, loafLeft, baseY);
    wallG.addColorStop(0, crustColor);
    wallG.addColorStop(0.65, lerpColor(crustColor, crustDark, 0.35));
    wallG.addColorStop(1, crustDark);
    ctx.fillStyle = wallG;
    roundRectPath(ctx, loafLeft, loafTopY + 14, loafW, loafH - 8, 12);
    ctx.fill();

    // Right-hand cut golden sponge crumb face of the loaf!
    const crumbFace = ctx.createLinearGradient(loafLeft + loafW - 22, loafTopY + 10, loafLeft + loafW + 10, baseY);
    crumbFace.addColorStop(0, '#FCE7A2');
    crumbFace.addColorStop(0.6, '#F2CE74');
    crumbFace.addColorStop(1, '#D8A64A');
    ctx.fillStyle = crumbFace;
    roundRectPath(ctx, loafLeft + loafW - 20, loafTopY + 16, 26, loafH - 12, 8);
    ctx.fill();
    ctx.strokeStyle = crustDark;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Domed golden top of the loaf
    const topLoafG = ctx.createLinearGradient(loafLeft, loafTopY - 8, loafLeft, loafTopY + 32);
    topLoafG.addColorStop(0, crustLight);
    topLoafG.addColorStop(0.55, crustColor);
    topLoafG.addColorStop(1, crustDark);
    ctx.fillStyle = topLoafG;
    roundRectPath(ctx, loafLeft - 2, loafTopY, loafW + 4, 34, 15);
    ctx.fill();

    // Signature golden center-split crack along top of the Tea Cake loaf
    ctx.fillStyle = '#FCE6A4';
    ctx.beginPath();
    ctx.moveTo(loafLeft + 18, loafTopY + 15);
    ctx.quadraticCurveTo(loafLeft + loafW * 0.48, loafTopY + 6, loafLeft + loafW - 22, loafTopY + 15);
    ctx.quadraticCurveTo(loafLeft + loafW * 0.48, loafTopY + 21, loafLeft + 18, loafTopY + 15);
    ctx.closePath();
    ctx.fill();

    // Two freshly cut golden Tea Cake slices resting neatly beside the loaf!
    [
      { x: loafLeft + loafW + 10, y: baseY - 46, rot: 0.12 },
      { x: loafLeft + loafW + 30, y: baseY - 36, rot: 0.26 },
    ].forEach((sl) => {
      ctx.save();
      ctx.translate(sl.x, sl.y);
      ctx.rotate(sl.rot);
      ctx.fillStyle = crustDark;
      roundRectPath(ctx, -4, -4, 32, 50, 7);
      ctx.fill();
      ctx.fillStyle = '#F7DC8C';
      roundRectPath(ctx, -1, 0, 26, 44, 5);
      ctx.fill();
      // Golden browned top arch of slice
      ctx.fillStyle = crustColor;
      roundRectPath(ctx, -4, -6, 32, 10, 5);
      ctx.fill();
      ctx.restore();
    });

    // Project player's piped glaze/frosting onto the rectangular loaf top + gentle drips!
    const mapLoafX = (lx: number) => loafLeft + 14 + ((lx + 146) / 292) * (loafW - 28);
    const mapLoafY = (ly: number) => loafTopY + 16 + (ly / 78) * 11;
    if (primaryFrosting) {
      const f = primaryFrosting as FrostingDot;
      ctx.fillStyle = f.color;
      [-76, -42, -8, 26, 60].forEach((ox, idx) => {
        const dropLen = 14 + ((idx * 9) % 16);
        roundRectPath(ctx, loafLeft + loafW * 0.5 + ox - 5, loafTopY + 24, 10, dropLen, 5);
        ctx.fill();
      });
    }
    for (let i = 0; i < frostingDots.length; i++) {
      const d = frostingDots[i];
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.ellipse(mapLoafX(d.lx), mapLoafY(d.ly), Math.max(4, d.radius * 0.55), Math.max(2.5, d.radius * 0.28), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < placedToppings.length; i++) {
      const t = placedToppings[i];
      drawToppingGraphic(ctx, t.id, mapLoafX(t.lx), mapLoafY(t.ly) - 5, t.scale * 0.78, t.rot * 0.3, time);
    }
    if (inscription && inscription.text.trim().length > 0) {
      drawServedPlaque25D(ctx, inscription, cx, baseY + 18);
    }
    return;
  } else {
    // Realistic Tall Layered Sponge Cake
    topY = baseY - 88;
    topRx = 114;
    topRy = 34;

    const cylGrad = ctx.createLinearGradient(cx - topRx, 0, cx + topRx, 0);
    cylGrad.addColorStop(0, crustDark);
    cylGrad.addColorStop(0.28, crustLight);
    cylGrad.addColorStop(0.65, crustColor);
    cylGrad.addColorStop(1, crustDark);
    ctx.fillStyle = cylGrad;
    ctx.beginPath();
    ctx.moveTo(cx - topRx, topY);
    ctx.lineTo(cx - topRx, baseY - 6);
    ctx.ellipse(cx, baseY - 6, topRx, topRy, 0, Math.PI, 0, true);
    ctx.lineTo(cx + topRx, topY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = primaryFrosting ? (primaryFrosting as FrostingDot).highlight : '#FFF6E6';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 46, topRx - 1, topRy - 2, 0, 0.04 * Math.PI, 0.96 * Math.PI);
    ctx.stroke();

    ctx.fillStyle = crustColor;
    ctx.beginPath();
    ctx.ellipse(cx, topY, topRx, topRy, 0, 0, Math.PI * 2);
    ctx.fill();

    if (primaryFrosting && frostingDots.length >= 18) {
      const f = primaryFrosting as FrostingDot;
      ctx.fillStyle = f.color;
      const dripAngles = [0.16, 0.3, 0.44, 0.58, 0.72, 0.85];
      dripAngles.forEach((frac, idx) => {
        const a = frac * Math.PI;
        const dx = cx + Math.cos(a) * (topRx - 4);
        const dy = topY + Math.sin(a) * (topRy - 2);
        const dropLen = 22 + ((idx * 17) % 24);
        roundRectPath(ctx, dx - 9, dy - 6, 18, dropLen, 9);
        ctx.fill();
        ctx.fillStyle = f.highlight;
        ctx.globalAlpha = 0.55;
        roundRectPath(ctx, dx - 4, dy, 4, dropLen * 0.55, 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = f.color;
      });
    }
  }

  // Project player's piped frosting & upright toppings onto Pudding / Tart / Cake top face
  const srcR = kind === 'pudding' ? 112 : TURNTABLE_CENTER.cakeRadius;
  const mapX = (lx: number) => cx + (lx / srcR) * (topRx - 6);
  const mapY = (ly: number) => topY + (ly / srcR) * (topRy - 3);
  const dotScaleX = (topRx - 6) / srcR;
  const dotScaleY = (topRy - 3) / srcR;

  const spin = Math.sin(time * 0.45) * 0.22;
  const cos = Math.cos(spin);
  const sin = Math.sin(spin);

  const projectedDots = frostingDots.map((d) => {
    const rx = d.lx * cos - d.ly * sin;
    const ry = d.lx * sin + d.ly * cos;
    return {
      x: mapX(rx),
      y: mapY(ry),
      rx: Math.max(4, d.radius * dotScaleX * 1.05),
      ry: Math.max(3, d.radius * dotScaleY * 1.4),
      color: d.color,
      highlight: d.highlight,
      shadow: d.shadow,
    };
  });

  for (let i = 0; i < projectedDots.length; i++) {
    const d = projectedDots[i];
    ctx.fillStyle = d.shadow;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(d.x + 1, d.y + 3, d.rx, d.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < projectedDots.length; i++) {
    const d = projectedDots[i];
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, d.rx, d.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < projectedDots.length; i++) {
    const d = projectedDots[i];
    ctx.fillStyle = d.highlight;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(d.x - d.rx * 0.26, d.y - d.ry * 0.28, d.rx * 0.36, d.ry * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const projectedToppings = placedToppings
    .map((t) => {
      const rx = t.lx * cos - t.ly * sin;
      const ry = t.lx * sin + t.ly * cos;
      return {
        ...t,
        sx: mapX(rx),
        sy: mapY(ry),
      };
    })
    .sort((a, b) => a.sy - b.sy);

  for (let i = 0; i < projectedToppings.length; i++) {
    const t = projectedToppings[i];
    drawToppingGraphic(ctx, t.id, t.sx, t.sy - 6, t.scale * 0.94, t.rot * 0.35, time);
  }

  // Project player's piped calligraphy onto the 2.5D top surface of cakes, tarts & pudding!
  if (inscription && inscription.text.trim().length > 0) {
    ctx.save();
    ctx.translate(cx, topY - 2);
    ctx.scale(0.86, 0.42);
    drawPipedInscriptionTopDown(ctx, inscription, 'cake');
    ctx.restore();
  }
}

// Helper: Resting artisan chocolate/cream greeting plaque in front of served cookie/croissant/cupcake platters
function drawServedPlaque25D(
  ctx: CanvasRenderingContext2D,
  inscription: CakeInscription,
  cx: number,
  cy: number
): void {
  const lines = splitInscriptionLines(inscription.text);
  const pw = 148;
  const ph = lines.length > 1 ? 42 : 30;
  const useDark = inscription.inkId === 'white_icing' || inscription.inkId === 'gold';

  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(24, 12, 6, 0.32)';
  roundRectPath(ctx, -pw / 2 + 2, -ph / 2 + 4, pw, ph, 8);
  ctx.fill();

  const g = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
  if (useDark) {
    g.addColorStop(0, '#522C1B');
    g.addColorStop(1, '#2B1309');
  } else {
    g.addColorStop(0, '#FFFDF7');
    g.addColorStop(1, '#EFE0C6');
  }
  ctx.fillStyle = g;
  roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 8);
  ctx.fill();
  ctx.strokeStyle = useDark ? '#C9964C' : '#CFAF82';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  const fontSize = lines.length > 1 ? 12.5 : 14.5;
  ctx.font = `italic 700 ${fontSize}px "Fraunces", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, idx) => {
    const ly = (idx - (lines.length - 1) / 2) * (fontSize * 1.15);
    ctx.fillStyle = 'rgba(25, 12, 6, 0.28)';
    ctx.fillText(line, 1, ly + 1.5);
    ctx.fillStyle = inscription.color;
    ctx.fillText(line, 0, ly);
  });
  ctx.restore();
}

// =============================================================================
// PARTICLE SYSTEM
// =============================================================================
function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);

    if (p.shape === 'circle' || p.shape === 'smoke') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'sparkle') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * p.size, Math.sin(a) * p.size);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * (p.size * 0.32), Math.sin(a + Math.PI / 4) * (p.size * 0.32));
      }
      ctx.closePath();
      ctx.fill();
    } else if (p.shape === 'heart') {
      ctx.fillStyle = p.color;
      const s = p.size;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.6);
      ctx.bezierCurveTo(-s, -s * 0.2, -s * 0.6, -s, 0, -s * 0.35);
      ctx.bezierCurveTo(s * 0.6, -s, s, -s * 0.2, 0, s * 0.6);
      ctx.fill();
    } else if (p.shape === 'confetti' || p.shape === 'crumb' || p.shape === 'shell') {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
    }
    ctx.restore();
  }
}

// =============================================================================
// REALISTIC ARTISANAL PET PATISSERIE COUNTER & FUR-SHADED PET CUSTOMERS
// =============================================================================
function drawRealisticPet(
  ctx: CanvasRenderingContext2D,
  species: PetOrder['species'],
  furColor: string,
  px: number,
  py: number,
  time: number,
  seed: number
): void {
  const furLight = lerpColor(furColor, '#FFFBF4', 0.34);
  const furMid = furColor;
  const furShadow = lerpColor(furColor, '#26140B', 0.36);
  const furDeep = lerpColor(furColor, '#170B06', 0.54);
  const breathe = Math.sin(time * 2.8 + seed) * 1.1;
  const headTilt = Math.sin(time * 1.7 + seed * 1.3) * 0.04;
  const isBlinking = Math.sin(time * 1.55 + seed * 2.7) > 0.965;

  ctx.save();
  ctx.translate(px, py);

  // Soft ambient ground contact shadow
  const shGrad = ctx.createRadialGradient(0, 32, 3, 0, 32, 30);
  shGrad.addColorStop(0, 'rgba(30, 16, 10, 0.36)');
  shGrad.addColorStop(1, 'rgba(30, 16, 10, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(0, 32, 30, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle animated wagging tail behind body (for puppy & kitten)
  if (species === 'puppy' || species === 'kitten') {
    const wag = Math.sin(time * (species === 'puppy' ? 9.5 : 3.2) + seed) * 0.35;
    ctx.save();
    ctx.translate(15, 22);
    ctx.rotate(wag);
    ctx.strokeStyle = furShadow;
    ctx.lineWidth = species === 'puppy' ? 6.5 : 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(12, -8, species === 'puppy' ? 14 : 17, species === 'puppy' ? -18 : -24);
    ctx.stroke();
    ctx.strokeStyle = furLight;
    ctx.lineWidth = species === 'puppy' ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.moveTo(2, -2);
    ctx.quadraticCurveTo(11, -9, species === 'puppy' ? 13 : 15, species === 'puppy' ? -16 : -21);
    ctx.stroke();
    ctx.restore();
  }

  // Shaded furry body torso
  const bodyGrad = ctx.createRadialGradient(-6, 10 + breathe, 4, 0, 16 + breathe, 26);
  bodyGrad.addColorStop(0, furLight);
  bodyGrad.addColorStop(0.62, furMid);
  bodyGrad.addColorStop(1, furShadow);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 15 + breathe, 20, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft cream chest ruff fur
  const chestGrad = ctx.createRadialGradient(0, 12 + breathe, 2, 0, 15 + breathe, 13);
  chestGrad.addColorStop(0, '#FFFBF5');
  chestGrad.addColorStop(0.7, lerpColor(furLight, '#FFF5E4', 0.55));
  chestGrad.addColorStop(1, 'rgba(255, 245, 228, 0)');
  ctx.fillStyle = chestGrad;
  ctx.beginPath();
  ctx.ellipse(0, 15 + breathe, 11, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Neat folded front paws with toe lines
  [-9.5, 9.5].forEach((ox) => {
    const pawGrad = ctx.createLinearGradient(ox - 5, 23, ox + 5, 32);
    pawGrad.addColorStop(0, furLight);
    pawGrad.addColorStop(1, furShadow);
    ctx.fillStyle = pawGrad;
    ctx.beginPath();
    ctx.ellipse(ox, 28, 6.2, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = furDeep;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ox - 1.8, 27);
    ctx.lineTo(ox - 1.8, 31.5);
    ctx.moveTo(ox + 1.8, 27);
    ctx.lineTo(ox + 1.8, 31.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
  });

  // Tailored leather collar & gleaming brass medallion tag (for puppy, kitten, bunny)
  if (species !== 'bird') {
    const collarColor =
      species === 'puppy' ? '#991B1B' : species === 'kitten' ? '#0F766E' : '#B45309';
    ctx.strokeStyle = collarColor;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 1 + breathe, 13.5, 0.22 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();
    // Tiny brass tag
    const tagGrad = ctx.createRadialGradient(-1, 14 + breathe, 0.5, 0, 15 + breathe, 4.2);
    tagGrad.addColorStop(0, '#FEF08A');
    tagGrad.addColorStop(0.65, '#D97706');
    tagGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = tagGrad;
    ctx.beginPath();
    ctx.arc(0, 15.5 + breathe, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head group with natural curiosity tilt
  ctx.save();
  ctx.translate(0, -10 + breathe * 0.7);
  ctx.rotate(headTilt);

  // Species-specific realistic shaded ears / crest
  if (species === 'puppy') {
    [-1, 1].forEach((side) => {
      const earGrad = ctx.createLinearGradient(side * 12, -14, side * 24, 10);
      earGrad.addColorStop(0, furShadow);
      earGrad.addColorStop(0.55, furDeep);
      earGrad.addColorStop(1, furShadow);
      ctx.fillStyle = earGrad;
      ctx.beginPath();
      ctx.moveTo(side * 12, -12);
      ctx.bezierCurveTo(side * 26, -12, side * 29, 8, side * 19, 13);
      ctx.bezierCurveTo(side * 13, 14, side * 11, 2, side * 12, -12);
      ctx.closePath();
      ctx.fill();
    });
  } else if (species === 'kitten') {
    [-1, 1].forEach((side) => {
      const earGrad = ctx.createLinearGradient(side * 6, -24, side * 18, -6);
      earGrad.addColorStop(0, furLight);
      earGrad.addColorStop(1, furShadow);
      ctx.fillStyle = earGrad;
      ctx.beginPath();
      ctx.moveTo(side * 17, -4);
      ctx.quadraticCurveTo(side * 18, -22, side * 12, -26);
      ctx.quadraticCurveTo(side * 5, -20, side * 3, -13);
      ctx.closePath();
      ctx.fill();
      // Soft velvet pink inner ear
      ctx.fillStyle = '#F2B8C6';
      ctx.beginPath();
      ctx.moveTo(side * 14, -7);
      ctx.quadraticCurveTo(side * 14.5, -18, side * 11.5, -21);
      ctx.quadraticCurveTo(side * 7.5, -17, side * 6.5, -12);
      ctx.closePath();
      ctx.fill();
    });
  } else if (species === 'bunny') {
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * 8.5, -18);
      ctx.rotate(side * 0.14);
      const earGrad = ctx.createLinearGradient(-5, -16, 5, 10);
      earGrad.addColorStop(0, furLight);
      earGrad.addColorStop(1, furShadow);
      ctx.fillStyle = earGrad;
      ctx.beginPath();
      ctx.ellipse(0, -4, 6, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F5C2D1';
      ctx.beginPath();
      ctx.ellipse(0, -3, 2.8, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  } else if (species === 'hamster') {
    [-1, 1].forEach((side) => {
      ctx.fillStyle = furShadow;
      ctx.beginPath();
      ctx.arc(side * 14, -12, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F2B8C6';
      ctx.beginPath();
      ctx.arc(side * 14, -12, 3.6, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (species === 'bird') {
    // Soft feathered crown tuft
    ctx.fillStyle = furLight;
    ctx.beginPath();
    ctx.moveTo(-2, -16);
    ctx.quadraticCurveTo(0, -26, 6, -21);
    ctx.quadraticCurveTo(2, -17, 4, -15);
    ctx.closePath();
    ctx.fill();
  }

  // Sculpted head with directional fur lighting
  const headGrad = ctx.createRadialGradient(-5, -7, 3, 0, 0, 21);
  headGrad.addColorStop(0, furLight);
  headGrad.addColorStop(0.65, furMid);
  headGrad.addColorStop(1, furShadow);
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, species === 'hamster' ? 19.5 : 17.5, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft plush muzzle & cheek pads (for mammals)
  if (species !== 'bird') {
    const muzzleGrad = ctx.createRadialGradient(0, 4, 1, 0, 5.5, 11);
    muzzleGrad.addColorStop(0, '#FFFDF9');
    muzzleGrad.addColorStop(0.7, lerpColor(furLight, '#FFF5E8', 0.65));
    muzzleGrad.addColorStop(1, 'rgba(255, 245, 232, 0)');
    ctx.fillStyle = muzzleGrad;
    ctx.beginPath();
    ctx.ellipse(0, 5.5, 10.5, 7.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Realistic glossy eyes with warm amber/hazel iris & dual window catchlights
  [-6.8, 6.8].forEach((ex) => {
    if (isBlinking) {
      ctx.strokeStyle = '#24140D';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 3.2, -2);
      ctx.quadraticCurveTo(ex, 0.2, ex + 3.2, -2);
      ctx.stroke();
    } else {
      // Soft dark eye rim
      ctx.fillStyle = '#1E120C';
      ctx.beginPath();
      ctx.ellipse(ex, -2.5, 3.6, 3.9, 0, 0, Math.PI * 2);
      ctx.fill();
      // Warm amber/emerald iris glow
      const irisColor = species === 'kitten' ? '#65A30D' : '#92400E';
      ctx.fillStyle = irisColor;
      ctx.beginPath();
      ctx.arc(ex, -2.1, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Glossy dark pupil
      ctx.fillStyle = '#0C0705';
      ctx.beginPath();
      ctx.arc(ex, -2.3, 1.7, 0, Math.PI * 2);
      ctx.fill();
      // Dual natural window specular catchlights
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 1.1, -3.6, 1.1, 0, Math.PI * 2);
      ctx.arc(ex + 1.1, -1.2, 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Realistic shiny wet nose & delicate mouth / curved beak
  if (species === 'bird') {
    const beakGrad = ctx.createLinearGradient(0, -1, 0, 8);
    beakGrad.addColorStop(0, '#FBBF24');
    beakGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = beakGrad;
    ctx.beginPath();
    ctx.moveTo(-4.8, 1);
    ctx.quadraticCurveTo(0, -1, 4.8, 1);
    ctx.quadraticCurveTo(0, 9.5, -4.8, 1);
    ctx.closePath();
    ctx.fill();
  } else {
    // Nose bridge subtle shadow
    ctx.fillStyle = species === 'bunny' ? '#E2899C' : '#261712';
    ctx.beginPath();
    ctx.moveTo(-3.6, 2.2);
    ctx.quadraticCurveTo(0, 0.6, 3.6, 2.2);
    ctx.quadraticCurveTo(0, 6.2, -3.6, 2.2);
    ctx.closePath();
    ctx.fill();
    // Wet nose specular shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-1, 2.2, 1.2, 0.6, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Natural gentle pet smile
    ctx.strokeStyle = '#3B2316';
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 5.2);
    ctx.lineTo(0, 7.2);
    ctx.moveTo(-4.2, 7.2);
    ctx.quadraticCurveTo(-2, 9.2, 0, 7.2);
    ctx.quadraticCurveTo(2, 9.2, 4.2, 7.2);
    ctx.stroke();

    // Fine realistic whiskers (kitten, bunny, hamster)
    if (species === 'kitten' || species === 'bunny' || species === 'hamster') {
      ctx.strokeStyle = 'rgba(60, 38, 24, 0.45)';
      ctx.lineWidth = 0.85;
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(side * 7, 4.2);
        ctx.quadraticCurveTo(side * 14, 3.4, side * 20, 2.2);
        ctx.moveTo(side * 7.2, 6.0);
        ctx.quadraticCurveTo(side * 14, 6.3, side * 19.5, 7.2);
        ctx.stroke();
      });
    }
  }

  ctx.restore(); // end head
  ctx.restore();
}

function drawPetTreatsCounter(
  ctx: CanvasRenderingContext2D,
  time: number,
  petOrders: PetOrder[],
  stallBounce = 0,
  moodTime: MoodTimeId = 'sunny_morning',
  petCounterLevel = 1
): void {
  ctx.save();
  // Positioned on the open left side directly beneath the arched bakery window (x = 112..328, center = 220)
  // Balances the right-side booths & cake stand with generous left-edge breathing room on desktop & 360px mobile
  const baseX = 112;
  const baseY = 438;
  const w = 216;
  const h = 148;
  if (stallBounce > 0) {
    const s = Math.sin(stallBounce * Math.PI * 2) * stallBounce * 0.035;
    ctx.translate(baseX + w / 2, baseY + h);
    ctx.scale(1 + s, 1 - s * 0.55);
    ctx.translate(-(baseX + w / 2), -(baseY + h));
  }

  const warmSunAlpha = moodTime === 'cozy_rainy' ? 0.14 : moodTime === 'golden_evening' ? 0.3 : 0.24;

  // Directional grounded floor shadow cast gently down-right to match the arched window light shaft
  const shadowGrad = ctx.createRadialGradient(
    baseX + w / 2 + 14,
    baseY + h + 11,
    18,
    baseX + w / 2 + 14,
    baseY + h + 11,
    w * 0.68
  );
  shadowGrad.addColorStop(0, 'rgba(30, 16, 8, 0.42)');
  shadowGrad.addColorStop(0.55, 'rgba(36, 20, 10, 0.2)');
  shadowGrad.addColorStop(1, 'rgba(36, 20, 10, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(baseX + w / 2 + 14, baseY + h + 11, w * 0.65, 20, 0.04, 0, Math.PI * 2);
  ctx.fill();
  // Tight contact occlusion strip directly beneath the oiled walnut baseboard
  ctx.fillStyle = 'rgba(22, 11, 6, 0.44)';
  roundRectPath(ctx, baseX + 4, baseY + h - 2, w - 6, 8, 4);
  ctx.fill();

  // Oiled Walnut Wood & Warm Botanical Sage Cabinetry Body (harmonized with bakery lighting — no neon teal)
  const cabinetGrad = ctx.createLinearGradient(baseX, baseY + 24, baseX + w, baseY + h);
  cabinetGrad.addColorStop(0, '#335B4F');
  cabinetGrad.addColorStop(0.45, '#25473E');
  cabinetGrad.addColorStop(1, '#19312B');
  roundRectPath(ctx, baseX, baseY + 24, w, h - 24, 12);
  ctx.fillStyle = cabinetGrad;
  ctx.fill();

  // Soft sunlit warmth from the arched window across the left shoulder of the cabinetry
  const sideSunGrad = ctx.createLinearGradient(baseX, baseY + 24, baseX + 86, baseY + h);
  sideSunGrad.addColorStop(0, `rgba(255, 240, 204, ${(warmSunAlpha * 0.72).toFixed(3)})`);
  sideSunGrad.addColorStop(1, 'rgba(255, 240, 204, 0)');
  ctx.fillStyle = sideSunGrad;
  roundRectPath(ctx, baseX, baseY + 24, w, h - 24, 12);
  ctx.fill();

  // Rich Walnut Frame Molding around cabinetry
  ctx.strokeStyle = '#5C3A24';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Recessed Architectural Wainscoting Panels on counter front
  ctx.strokeStyle = 'rgba(218, 184, 124, 0.36)';
  ctx.lineWidth = 1.4;
  roundRectPath(ctx, baseX + 12, baseY + 36, w - 24, h - 48, 7);
  ctx.stroke();

  // Subtle vertical wood trim flutes
  ctx.strokeStyle = 'rgba(14, 24, 20, 0.32)';
  ctx.lineWidth = 1.2;
  for (let fx = baseX + 26; fx < baseX + w - 20; fx += 24) {
    ctx.beginPath();
    ctx.moveTo(fx, baseY + 40);
    ctx.lineTo(fx, baseY + h - 16);
    ctx.stroke();
  }

  // Polished Warm Carrara Marble Countertop Slab with Sunlit Left Bevel
  const marbleGrad = ctx.createLinearGradient(baseX - 8, baseY + 10, baseX + w + 8, baseY + 30);
  marbleGrad.addColorStop(0, '#FFFDF7');
  marbleGrad.addColorStop(0.42, '#F6EFE3');
  marbleGrad.addColorStop(0.82, '#E5D9C8');
  marbleGrad.addColorStop(1, '#CFC0AB');
  roundRectPath(ctx, baseX - 8, baseY + 11, w + 16, 18, 6);
  ctx.fillStyle = marbleGrad;
  ctx.fill();
  ctx.strokeStyle = '#B29B80';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Subtle marble veining & warm window specular edge
  ctx.strokeStyle = 'rgba(168, 152, 134, 0.38)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(baseX + 12, baseY + 18);
  ctx.bezierCurveTo(baseX + 68, baseY + 23, baseX + 122, baseY + 14, baseX + 195, baseY + 21);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 252, 240, 0.88)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(baseX - 3, baseY + 13);
  ctx.lineTo(baseX + w * 0.62, baseY + 13);
  ctx.stroke();

  // Brushed Brass Canopy Posts (left & right) — elevated canopy gives Maya · Pets a wide sunlit window opening
  const awningY = baseY - 134; // y = 304; sleek valance ends at y = 330 well above Maya's eyes/face
  [baseX + 6, baseX + w - 12].forEach((px, idx) => {
    const postGrad = ctx.createLinearGradient(px, 0, px + 6, 0);
    postGrad.addColorStop(0, idx === 0 ? '#F6DC9A' : '#A67A34');
    postGrad.addColorStop(0.45, '#F2D28B');
    postGrad.addColorStop(1, '#78501C');
    ctx.fillStyle = postGrad;
    ctx.fillRect(px, awningY + 20, 6, baseY + 14 - (awningY + 20));
  });

  // Tailored French Linen Striped Canopy (Warm Botanical Sage & Bakery Cream) with Sleek Scalloped Valance
  const stripes = 7;
  const stripeW = (w + 14) / stripes;
  // Soft shadow underneath canopy
  ctx.fillStyle = 'rgba(28, 16, 10, 0.2)';
  roundRectPath(ctx, baseX - 5, awningY + 16, w + 10, 9, 4.5);
  ctx.fill();

  for (let i = 0; i < stripes; i++) {
    const sx = baseX - 7 + i * stripeW;
    const isSage = i % 2 === 0;
    const sGrad = ctx.createLinearGradient(sx, awningY, sx, awningY + 24);
    sGrad.addColorStop(0, isSage ? '#366D5E' : '#FFFDF7');
    sGrad.addColorStop(0.72, isSage ? '#275348' : '#F4E9D6');
    sGrad.addColorStop(1, isSage ? '#1C3E35' : '#DFD0B8');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.rect(sx, awningY, stripeW + 0.6, 14);
    ctx.arc(sx + stripeW / 2, awningY + 14, Math.min(12, stripeW / 2 + 0.3), 0, Math.PI);
    ctx.fill();
  }
  // Warm window sunlight catchlight across left top half of canopy
  const canopyGlow = ctx.createLinearGradient(baseX - 7, awningY, baseX + w * 0.65, awningY + 20);
  canopyGlow.addColorStop(0, `rgba(255, 245, 212, ${warmSunAlpha.toFixed(3)})`);
  canopyGlow.addColorStop(1, 'rgba(255, 245, 212, 0)');
  ctx.fillStyle = canopyGlow;
  ctx.fillRect(baseX - 7, awningY, w + 14, 16);

  // Fine brushed brass trim piping along canopy top
  ctx.strokeStyle = '#D4A853';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(baseX - 7, awningY + 1);
  ctx.lineTo(baseX + w + 7, awningY + 1);
  ctx.stroke();

  // Engraved Brass & Cream Boutique Nameplate ("PAW & PET PATISSERIE") cleanly below Maya's counter badge
  const plaqueX = baseX + 20;
  const plaqueY = baseY + 48;
  const plaqueW = w - 40;
  const plaqueH = 29;
  const plaqueGrad = ctx.createLinearGradient(plaqueX, plaqueY, plaqueX, plaqueY + plaqueH);
  plaqueGrad.addColorStop(0, '#FFFDF7');
  plaqueGrad.addColorStop(1, '#EFE4CF');
  roundRectPath(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 6);
  ctx.fillStyle = plaqueGrad;
  ctx.fill();
  ctx.strokeStyle = '#C99642';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Corner brass rivets
  ctx.fillStyle = '#B88430';
  [
    [plaqueX + 6, plaqueY + 6],
    [plaqueX + plaqueW - 6, plaqueY + 6],
    [plaqueX + 6, plaqueY + plaqueH - 6],
    [plaqueX + plaqueW - 6, plaqueY + plaqueH - 6],
  ].forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#243F38';
  ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAW & PET PATISSERIE', baseX + w / 2, plaqueY + plaqueH / 2 + 0.5);

  // Compact Hand-Blown Glass Apothecary Treat Jars tucked neatly on the far-left marble edge so Maya stays 100% clear
  const jarFills = [
    ['#C9853E', '#A86628'],
    ['#D9786C', '#B85B50'],
    ['#D8A143', '#B07B27'],
  ];
  for (let i = 0; i < 3; i++) {
    const jx = baseX + 11 + i * 23;
    const jy = baseY - 13;
    // Jar contact shadow on marble (angled slightly right with window light)
    ctx.fillStyle = 'rgba(40, 26, 18, 0.18)';
    ctx.beginPath();
    ctx.ellipse(jx + 11.5, baseY + 13, 11, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Glass cylinder body
    const glassGrad = ctx.createLinearGradient(jx, jy, jx + 21, jy);
    glassGrad.addColorStop(0, 'rgba(255, 253, 245, 0.78)');
    glassGrad.addColorStop(0.35, 'rgba(244, 240, 232, 0.3)');
    glassGrad.addColorStop(0.8, 'rgba(255, 252, 246, 0.52)');
    glassGrad.addColorStop(1, 'rgba(186, 178, 166, 0.54)');
    roundRectPath(ctx, jx, jy, 21, 26, 5.5);
    ctx.fillStyle = glassGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 128, 116, 0.58)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Artisan biscuits inside jar
    ctx.fillStyle = jarFills[i][1];
    ctx.beginPath();
    ctx.ellipse(jx + 7, jy + 19, 4, 2.8, 0.2, 0, Math.PI * 2);
    ctx.ellipse(jx + 14, jy + 20, 4, 2.8, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = jarFills[i][0];
    ctx.beginPath();
    ctx.ellipse(jx + 10.5, jy + 14, 4.2, 2.9, 0.1, 0, Math.PI * 2);
    ctx.ellipse(jx + 8.5, jy + 9.5, 3.6, 2.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Warm window glass specular highlight streaks
    ctx.strokeStyle = 'rgba(255, 254, 248, 0.9)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(jx + 4, jy + 4.5);
    ctx.lineTo(jx + 4, jy + 21);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(jx + 17, jy + 6);
    ctx.lineTo(jx + 17, jy + 19);
    ctx.stroke();

    // Natural tapered cork stopper (upgrades to brushed brass finial lids at Pet Counter Lv.2+)
    const corkGrad = ctx.createLinearGradient(jx + 4.5, jy - 5, jx + 16.5, jy - 5);
    if (petCounterLevel >= 2) {
      corkGrad.addColorStop(0, '#F7DC94');
      corkGrad.addColorStop(0.5, '#D4A14E');
      corkGrad.addColorStop(1, '#946722');
    } else {
      corkGrad.addColorStop(0, '#D49E66');
      corkGrad.addColorStop(0.5, '#C28A54');
      corkGrad.addColorStop(1, '#8E5D30');
    }
    roundRectPath(ctx, jx + 4.5, jy - 4.5, 12, 5.5, 2.2);
    ctx.fillStyle = corkGrad;
    ctx.fill();
    if (petCounterLevel >= 3) {
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(jx + 10.5, jy - 6.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Up to 2 lifelike fur-shaded pet customers sitting expectantly in front of the marble bar
  const visiblePets = petOrders.slice(0, 2);
  for (let i = 0; i < visiblePets.length; i++) {
    const p = visiblePets[i];
    const px = baseX + 58 + i * 102;
    const py = baseY + 128;
    const recipe = PET_RECIPES[p.recipeId];

    drawRealisticPet(ctx, p.species, p.furColor, px, py, time, i * 2.1 + 0.5);

    // Refined cream & brass order tag bubble with zero-blur mobile-fast offset shadow
    const ratio = Math.max(0, Math.min(1, p.patienceSec / Math.max(1, p.maxPatienceSec)));
    const bx = px - 36;
    const by = py - 58;
    ctx.fillStyle = 'rgba(30, 18, 12, 0.2)';
    roundRectPath(ctx, bx + 1, by + 3, 72, 24, 9);
    ctx.fill();
    roundRectPath(ctx, bx, by, 72, 24, 9);
    ctx.fillStyle = '#FFFDF9';
    ctx.fill();
    ctx.strokeStyle = ratio > 0.35 ? '#2F6F60' : '#DC2626';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Mini gourmet treat swatch with highlight
    ctx.fillStyle = recipe.colorPrimary;
    ctx.beginPath();
    ctx.arc(px - 22, by + 12, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(px - 24, by + 10, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Patience bar
    ctx.fillStyle = '#E7E2D8';
    roundRectPath(ctx, px - 11, by + 9, 39, 6, 3);
    ctx.fill();
    ctx.fillStyle = ratio > 0.4 ? '#15803D' : ratio > 0.2 ? '#D97706' : '#DC2626';
    roundRectPath(ctx, px - 11, by + 9, Math.max(4, 39 * ratio), 6, 3);
    ctx.fill();

    // Prep progress indicator when Chef or Maya is crafting their treat
    if (p.prepProgress > 2) {
      roundRectPath(ctx, px - 26, py + 37, 52, 7, 3.5);
      ctx.fillStyle = 'rgba(20, 42, 37, 0.88)';
      ctx.fill();
      roundRectPath(
        ctx,
        px - 25,
        py + 38,
        Math.max(4, 50 * Math.min(1, p.prepProgress / 100)),
        5,
        2.5
      );
      ctx.fillStyle = '#34D399';
      ctx.fill();
    }
  }

  // Subtle brass counter bell / queue count medallion when pet orders are active
  if (petOrders.length > 0) {
    const pulse = 1 + Math.sin(time * 4.5) * 0.06;
    ctx.save();
    ctx.translate(baseX + w - 14, awningY + 4);
    ctx.scale(pulse, pulse);
    const badgeGrad = ctx.createRadialGradient(-3, -4, 2, 0, 0, 15);
    badgeGrad.addColorStop(0, '#FDE68A');
    badgeGrad.addColorStop(0.6, '#D97706');
    badgeGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = badgeGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(petOrders.length), 0, 0.5);
    ctx.restore();
  }

  ctx.restore();
}

// =============================================================================
// LIFELIKE HEAD CHEF & HIRED BAKERY TEAM (MATCHING REALISTIC CUSTOMER ARTISTRY)
// =============================================================================
interface StaffAppearance {
  skin: string;
  hair: string;
  eyeColor: string;
  lipColor: string;
  gender: 'female' | 'male';
  hairStyle: 'chef_bun' | 'short_side' | 'bob_wave' | 'ponytail' | 'silver_classic';
  hatType: 'michelin_toque' | 'baker_toque' | 'sage_beret' | 'none';
  uniformStyle: 'chef_coat' | 'sales_vest' | 'pet_apron' | 'manager_blazer';
  jacketColor: string;
  accentColor: string;
  badgeTitle: string;
}

const STAFF_APPEARANCES: Record<string, StaffAppearance> = {
  head_chef: {
    skin: '#ECC1A1',
    hair: '#3A2318',
    eyeColor: '#5B3A24',
    lipColor: '#C57072',
    gender: 'female',
    hairStyle: 'chef_bun',
    hatType: 'michelin_toque',
    uniformStyle: 'chef_coat',
    jacketColor: '#FCFBF8',
    accentColor: '#9F2640',
    badgeTitle: 'Chef Fafa',
  },
  salesman: {
    skin: '#D6A17B',
    hair: '#241812',
    eyeColor: '#3E2A1E',
    lipColor: '#A86258',
    gender: 'male',
    hairStyle: 'short_side',
    hatType: 'none',
    uniformStyle: 'sales_vest',
    jacketColor: '#2B4162',
    accentColor: '#C84B66',
    badgeTitle: 'Leo · Clerk',
  },
  pet_attendant: {
    skin: '#F0C7A8',
    hair: '#6B3E26',
    eyeColor: '#3E6B48',
    lipColor: '#C97579',
    gender: 'female',
    hairStyle: 'ponytail',
    hatType: 'sage_beret',
    uniformStyle: 'pet_apron',
    jacketColor: '#FBF7F0',
    accentColor: '#236355',
    badgeTitle: 'Maya · Pets',
  },
  assistant_baker: {
    skin: '#C48B65',
    hair: '#1E1410',
    eyeColor: '#3B2518',
    lipColor: '#A65B5B',
    gender: 'female',
    hairStyle: 'bob_wave',
    hatType: 'baker_toque',
    uniformStyle: 'chef_coat',
    jacketColor: '#FAF7F0',
    accentColor: '#C47A2B',
    badgeTitle: 'Nora · Baker',
  },
  shift_manager: {
    skin: '#E8BFA0',
    hair: '#5A5550',
    eyeColor: '#3D556E',
    lipColor: '#B56E69',
    gender: 'male',
    hairStyle: 'silver_classic',
    hatType: 'none',
    uniformStyle: 'manager_blazer',
    jacketColor: '#3A263C',
    accentColor: '#D4A14E',
    badgeTitle: 'Henri · Mgr',
  },
};

function drawRealisticStaffPortrait(
  ctx: CanvasRenderingContext2D,
  actor: KitchenActorState,
  app: StaffAppearance,
  time: number,
  seed: number
): void {
  const isMale = app.gender === 'male';
  const skinBase = app.skin;
  const skinLight = lerpColor(skinBase, '#FFF7EE', 0.28);
  const skinMidShadow = lerpColor(skinBase, '#6C3D28', 0.25);
  const skinDeepShadow = lerpColor(skinBase, '#442014', 0.44);

  const hairBase = app.hair;
  const hairDark = lerpColor(hairBase, '#0D0806', 0.38);
  const hairSheen = lerpColor(hairBase, '#FFF4E2', 0.36);

  const jacketBase = app.jacketColor;
  const jacketLight = lerpColor(jacketBase, '#FFFFFF', 0.2);
  const jacketShadow = lerpColor(jacketBase, '#3A2A22', 0.22);

  const lipBase = app.lipColor;
  const lipDark = lerpColor(lipBase, '#4E1A1E', 0.34);

  const walkCycle = time * 8.5 + seed;
  const walkBob = actor.walking ? Math.abs(Math.sin(walkCycle)) * 4.2 : Math.sin(time * 2.2 + seed) * 1.4;
  const walkLean = actor.walking ? actor.facing * 0.045 : Math.sin(time * 1.4 + seed) * 0.015;
  const headTurn = actor.walking ? actor.facing * 3.5 : Math.sin(time * 1.1 + seed) * 1.8;

  // Local origin (0, 0) corresponds to waist/counter level (y = 435 in world space)
  // Scale matches real perspective standing behind the bakery service counter (~0.66 of foreground customer)
  ctx.save();
  ctx.translate(0, -walkBob);
  ctx.rotate(walkLean);

  // =========================================================================
  // 1. REALISTIC TAILORED SHOULDERS, ARMS & PATISSERIE UNIFORM
  // =========================================================================
  const shW = isMale ? 54 : 47;
  const torsoTopY = -12;
  const torsoGrad = ctx.createLinearGradient(-shW, torsoTopY, shW, 82);
  torsoGrad.addColorStop(0, jacketLight);
  torsoGrad.addColorStop(0.55, jacketBase);
  torsoGrad.addColorStop(1, jacketShadow);

  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(-shW - 6, 86);
  ctx.bezierCurveTo(-shW - 8, 22, -shW + 2, torsoTopY + 2, -22, torsoTopY - 8);
  ctx.lineTo(22, torsoTopY - 8);
  ctx.bezierCurveTo(shW - 2, torsoTopY + 2, shW + 8, 22, shW + 6, 86);
  ctx.closePath();
  ctx.fill();

  // Directional sunlit window rim highlight along left shoulder & upper sleeve
  ctx.strokeStyle = 'rgba(255, 246, 226, 0.36)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-shW - 4, 68);
  ctx.bezierCurveTo(-shW - 6, 22, -shW + 3, torsoTopY + 3, -23, torsoTopY - 6);
  ctx.stroke();

  // Subtle fabric shoulder seam & arm creases + draped waist folds
  ctx.strokeStyle = lerpColor(jacketBase, '#2A1D16', 0.24);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-shW + 10, torsoTopY + 12);
  ctx.quadraticCurveTo(-shW + 6, 46, -shW + 12, 82);
  ctx.moveTo(shW - 10, torsoTopY + 12);
  ctx.quadraticCurveTo(shW - 6, 46, shW - 12, 82);
  ctx.moveTo(-shW + 18, 48);
  ctx.quadraticCurveTo(-shW + 24, 58, -shW + 20, 74);
  ctx.moveTo(shW - 18, 46);
  ctx.quadraticCurveTo(shW - 24, 56, shW - 20, 72);
  ctx.stroke();

  if (app.uniformStyle === 'chef_coat') {
    // Double-breasted Michelin chef jacket placket overlap & soft fabric crease
    ctx.fillStyle = lerpColor(jacketBase, '#E8DFD3', 0.35);
    ctx.beginPath();
    ctx.moveTo(-20, torsoTopY - 6);
    ctx.lineTo(20, torsoTopY - 6);
    ctx.lineTo(15, 86);
    ctx.lineTo(-15, 86);
    ctx.closePath();
    ctx.fill();

    // Crisp double-breasted diagonal lapel seam
    ctx.strokeStyle = 'rgba(138, 120, 102, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-18, torsoTopY - 6);
    ctx.lineTo(14, torsoTopY + 12);
    ctx.lineTo(14, 86);
    ctx.stroke();

    // Two parallel rows of polished brass/pearl chef coat buttons
    [-11, 11].forEach((bx) => {
      [14, 34, 54].forEach((by) => {
        ctx.fillStyle = 'rgba(60, 42, 28, 0.22)';
        ctx.beginPath();
        ctx.arc(bx + 1, by + 1, 3.2, 0, Math.PI * 2);
        ctx.fill();
        const btnGrad = ctx.createRadialGradient(bx - 1, by - 1, 0.5, bx, by, 3.3);
        btnGrad.addColorStop(0, '#FFF6DA');
        btnGrad.addColorStop(0.65, '#D8A955');
        btnGrad.addColorStop(1, '#8C6223');
        ctx.fillStyle = btnGrad;
        ctx.beginPath();
        ctx.arc(bx, by, 3.1, 0, Math.PI * 2);
        ctx.fill();
      });
    });

    // Mandarin standing chef collar
    ctx.fillStyle = jacketLight;
    ctx.strokeStyle = 'rgba(138, 120, 102, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-18, torsoTopY - 10);
    ctx.quadraticCurveTo(0, torsoTopY + 3, 18, torsoTopY - 10);
    ctx.lineTo(16, torsoTopY - 2);
    ctx.quadraticCurveTo(0, torsoTopY + 11, -16, torsoTopY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Signature silk patisserie neckerchief tucked neatly at collar
    const scarfGrad = ctx.createLinearGradient(-16, torsoTopY - 6, 16, torsoTopY + 24);
    scarfGrad.addColorStop(0, lerpColor(app.accentColor, '#FFFFFF', 0.16));
    scarfGrad.addColorStop(0.55, app.accentColor);
    scarfGrad.addColorStop(1, lerpColor(app.accentColor, '#1A080C', 0.35));
    ctx.fillStyle = scarfGrad;
    ctx.beginPath();
    ctx.moveTo(-15, torsoTopY - 6);
    ctx.quadraticCurveTo(0, torsoTopY + 7, 15, torsoTopY - 6);
    ctx.lineTo(12, torsoTopY + 4);
    ctx.quadraticCurveTo(0, torsoTopY + 15, -12, torsoTopY + 4);
    ctx.closePath();
    ctx.fill();
    // Knotted scarf tails
    ctx.beginPath();
    ctx.moveTo(-4, torsoTopY + 8);
    ctx.lineTo(-10, torsoTopY + 24);
    ctx.lineTo(-1, torsoTopY + 21);
    ctx.lineTo(6, torsoTopY + 26);
    ctx.lineTo(4, torsoTopY + 8);
    ctx.closePath();
    ctx.fill();

    // Waist apron tie & top bib edge with subtle vertical cloth pleats
    const waistApronGrad = ctx.createLinearGradient(-32, 62, 32, 86);
    waistApronGrad.addColorStop(0, lerpColor(app.accentColor, '#FFFFFF', 0.1));
    waistApronGrad.addColorStop(0.6, app.accentColor);
    waistApronGrad.addColorStop(1, lerpColor(app.accentColor, '#120806', 0.24));
    ctx.fillStyle = waistApronGrad;
    ctx.fillRect(-32, 62, 64, 24);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-32, 66);
    ctx.lineTo(32, 66);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20, 10, 8, 0.22)';
    ctx.lineWidth = 1.1;
    [-18, -4, 12, 22].forEach((px) => {
      ctx.beginPath();
      ctx.moveTo(px, 67);
      ctx.lineTo(px + (px < 0 ? -1.5 : 1.5), 85);
      ctx.stroke();
    });
  } else if (app.uniformStyle === 'pet_apron') {
    // Crisp linen blouse under a tailored botanical sage canvas patisserie apron
    const apronGrad = ctx.createLinearGradient(-28, 8, 28, 86);
    apronGrad.addColorStop(0, lerpColor(app.accentColor, '#FFFFFF', 0.14));
    apronGrad.addColorStop(0.6, app.accentColor);
    apronGrad.addColorStop(1, lerpColor(app.accentColor, '#0A1E18', 0.28));
    ctx.fillStyle = apronGrad;
    roundRectPath(ctx, -28, 12, 56, 74, 8);
    ctx.fill();
    // Subtle canvas drape pleats & left-edge sunlit highlight
    ctx.strokeStyle = 'rgba(255, 252, 242, 0.22)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-26, 18);
    ctx.lineTo(-26, 80);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(8, 26, 20, 0.2)';
    ctx.lineWidth = 1.1;
    [-14, 10, 20].forEach((px) => {
      ctx.beginPath();
      ctx.moveTo(px, 50);
      ctx.quadraticCurveTo(px + 1.2, 68, px - 0.8, 84);
      ctx.stroke();
    });
    // Leather cross-back apron straps with brass eyelets
    ctx.strokeStyle = '#7C4A27';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-22, torsoTopY - 4);
    ctx.lineTo(-22, 16);
    ctx.moveTo(22, torsoTopY - 4);
    ctx.lineTo(22, 16);
    ctx.stroke();
    ctx.fillStyle = '#D4A853';
    ctx.beginPath();
    ctx.arc(-22, 16, 2.5, 0, Math.PI * 2);
    ctx.arc(22, 16, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Stitched chest pocket with soft underside pocket shadow
    ctx.fillStyle = 'rgba(10, 30, 24, 0.2)';
    roundRectPath(ctx, -11, 28, 24, 16, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, -12, 26, 24, 16, 3);
    ctx.stroke();
  } else {
    // Crisp white dress shirt V-neck + tailored café waistcoat / blazer lapels
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.moveTo(-16, torsoTopY - 8);
    ctx.lineTo(0, torsoTopY + 34);
    ctx.lineTo(16, torsoTopY - 8);
    ctx.closePath();
    ctx.fill();

    // Tailored lapel edges
    ctx.strokeStyle = lerpColor(jacketBase, '#0D090A', 0.36);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, torsoTopY - 8);
    ctx.lineTo(-24, torsoTopY + 14);
    ctx.lineTo(0, torsoTopY + 36);
    ctx.lineTo(24, torsoTopY + 14);
    ctx.lineTo(16, torsoTopY - 8);
    ctx.stroke();

    if (app.uniformStyle === 'sales_vest') {
      // Neat silk bow tie for Front Counter Salesman Leo
      ctx.fillStyle = app.accentColor;
      ctx.beginPath();
      ctx.moveTo(0, torsoTopY + 3);
      ctx.lineTo(-10, torsoTopY - 2);
      ctx.lineTo(-10, torsoTopY + 8);
      ctx.closePath();
      ctx.moveTo(0, torsoTopY + 3);
      ctx.lineTo(10, torsoTopY - 2);
      ctx.lineTo(10, torsoTopY + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = lerpColor(app.accentColor, '#FFFFFF', 0.2);
      ctx.beginPath();
      ctx.arc(0, torsoTopY + 3, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Gold silk tie & brass manager pin for Shift Manager Henri
      ctx.fillStyle = app.accentColor;
      ctx.beginPath();
      ctx.moveTo(-3.5, torsoTopY + 2);
      ctx.lineTo(3.5, torsoTopY + 2);
      ctx.lineTo(5, torsoTopY + 30);
      ctx.lineTo(0, torsoTopY + 35);
      ctx.lineTo(-5, torsoTopY + 30);
      ctx.closePath();
      ctx.fill();
      // Brass pocket square
      ctx.fillStyle = '#F6D98B';
      ctx.beginPath();
      ctx.moveTo(18, 30);
      ctx.lineTo(28, 26);
      ctx.lineTo(30, 32);
      ctx.closePath();
      ctx.fill();
    }
  }

  // =========================================================================
  // 2. ANATOMICAL NECK WITH CLAVICLE CONTOUR & JAW CAST SHADOW
  // =========================================================================
  const neckW = isMale ? 15.5 : 13;
  const neckGrad = ctx.createLinearGradient(-neckW, -28, neckW, -4);
  neckGrad.addColorStop(0, skinMidShadow);
  neckGrad.addColorStop(0.5, skinBase);
  neckGrad.addColorStop(1, skinMidShadow);
  ctx.fillStyle = neckGrad;
  ctx.beginPath();
  ctx.moveTo(-neckW, -28);
  ctx.lineTo(neckW, -28);
  ctx.lineTo(neckW + 2, -4);
  ctx.quadraticCurveTo(0, 5, -neckW - 2, -4);
  ctx.closePath();
  ctx.fill();

  // Jaw cast shadow under chin
  ctx.fillStyle = skinDeepShadow;
  ctx.globalAlpha = 0.36;
  ctx.beginPath();
  ctx.ellipse(0, -23, neckW + 1, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // =========================================================================
  // 3. REALISTIC HEAD, HAIR, EARS & NATURAL HUMAN FACE
  // =========================================================================
  const headW = isMale ? 34 : 32;
  ctx.save();
  ctx.translate(headTurn * 0.25, -56);

  // Back Hair Silhouette
  if (app.hairStyle === 'chef_bun') {
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.ellipse(0, -4, headW + 5, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    // Neat low chignon bun peeking gently behind nape
    ctx.fillStyle = hairBase;
    ctx.beginPath();
    ctx.ellipse(-28, 12, 11, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (app.hairStyle === 'ponytail') {
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.ellipse(0, -4, headW + 5, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hairBase;
    ctx.beginPath();
    ctx.moveTo(26, -6);
    ctx.bezierCurveTo(46, 2, 48, 34, 34, 48);
    ctx.quadraticCurveTo(26, 32, 22, 12);
    ctx.closePath();
    ctx.fill();
  } else if (app.hairStyle === 'bob_wave') {
    const bobGrad = ctx.createLinearGradient(-40, -26, 40, 32);
    bobGrad.addColorStop(0, hairBase);
    bobGrad.addColorStop(0.5, hairDark);
    bobGrad.addColorStop(1, hairBase);
    ctx.fillStyle = bobGrad;
    ctx.beginPath();
    ctx.moveTo(-38, -8);
    ctx.bezierCurveTo(-44, 18, -36, 36, -18, 36);
    ctx.lineTo(18, 36);
    ctx.bezierCurveTo(36, 36, 44, 18, 38, -8);
    ctx.bezierCurveTo(34, -42, -34, -42, -38, -8);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.ellipse(0, -8, headW + 4, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Anatomically shaded ears
  [-1, 1].forEach((side) => {
    const ex = side * (headW + 0.5);
    ctx.fillStyle = skinBase;
    ctx.beginPath();
    ctx.ellipse(ex, 2, 5.2, 9.2, side * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = skinMidShadow;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(ex - side, 1.5, 3.2, side > 0 ? -1 : 1.7, side > 0 ? 1.3 : 4.1);
    ctx.stroke();
  });

  // Sculpted Face Silhouette with Directional Skin Lighting
  const faceGrad = ctx.createRadialGradient(-8, -10, 5, 0, 2, 44);
  faceGrad.addColorStop(0, skinLight);
  faceGrad.addColorStop(0.68, skinBase);
  faceGrad.addColorStop(1, skinMidShadow);
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.moveTo(-headW, -8);
  ctx.bezierCurveTo(-headW - 1, -42, headW + 1, -42, headW, -8);
  if (isMale) {
    ctx.bezierCurveTo(headW - 1, 16, 24, 28, 11, 34);
    ctx.quadraticCurveTo(0, 38, -11, 34);
    ctx.bezierCurveTo(-24, 28, -headW + 1, 16, -headW, -8);
  } else {
    ctx.bezierCurveTo(headW - 2, 18, 19, 32, 0, 36);
    ctx.bezierCurveTo(-19, 32, -headW + 2, 18, -headW, -8);
  }
  ctx.closePath();
  ctx.fill();

  // Directional left-cheek warm window rim light & subtle chin/jaw highlight
  ctx.strokeStyle = 'rgba(255, 247, 228, 0.38)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-headW + 1.5, -10);
  ctx.quadraticCurveTo(-headW + 2, 12, -14, 28);
  ctx.stroke();

  // Subtle natural cheekbone warmth
  ctx.fillStyle = 'rgba(214, 102, 104, 0.17)';
  ctx.beginPath();
  ctx.ellipse(-17, 10, 8.5, 4.2, -0.15, 0, Math.PI * 2);
  ctx.ellipse(17, 10, 8.5, 4.2, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted Nose (bridge highlight + side shadow + soft nostrils)
  const nx = headTurn * 0.45;
  ctx.strokeStyle = skinMidShadow;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.moveTo(nx + 1.8, -3);
  ctx.quadraticCurveTo(nx + 3.4, 6, nx + 2, 9.5);
  ctx.stroke();
  ctx.strokeStyle = skinLight;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(nx - 0.5, -1);
  ctx.lineTo(nx - 0.7, 8);
  ctx.stroke();
  ctx.fillStyle = skinMidShadow;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(nx, 10.2, 4, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Realistic Almond Eyes (upper eyelid crease, sclera, radial iris, catchlights, natural blink)
  const isBlinking = isNaturalBlink(time, seed);
  const eyeSpacing = isMale ? 13.8 : 13.2;
  const eyeY = -1.5;

  [-1, 1].forEach((side) => {
    const ex = side * eyeSpacing + headTurn * 0.45;
    if (isBlinking) {
      ctx.strokeStyle = '#241611';
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 6, eyeY);
      ctx.quadraticCurveTo(ex, eyeY + 2.6, ex + 6, eyeY);
      ctx.stroke();
    } else {
      // Upper eyelid crease
      ctx.strokeStyle = skinDeepShadow;
      ctx.globalAlpha = 0.38;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ex - 6.4, eyeY - 4.8);
      ctx.quadraticCurveTo(ex, eyeY - 7.4, ex + 6.4, eyeY - 4.6);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Clipped sclera + radial colored iris + pupil + dual catchlights
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ex - 6.6, eyeY + 0.3);
      ctx.quadraticCurveTo(ex, eyeY - 5.2, ex + 6.6, eyeY + 0.2);
      ctx.quadraticCurveTo(ex, eyeY + 4.2, ex - 6.6, eyeY + 0.3);
      ctx.closePath();
      ctx.fillStyle = '#FDFBF8';
      ctx.fill();
      ctx.clip();

      const gazeX = actor.walking ? actor.facing * 1.1 : Math.sin(time * 0.72 + seed) * 0.65;
      const irisGrad = ctx.createRadialGradient(ex + gazeX, eyeY + 0.8, 0.8, ex + gazeX, eyeY, 3.6);
      irisGrad.addColorStop(0, lerpColor(app.eyeColor, '#FFF4D8', 0.26));
      irisGrad.addColorStop(0.65, app.eyeColor);
      irisGrad.addColorStop(1, lerpColor(app.eyeColor, '#0D0806', 0.55));
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(ex + gazeX, eyeY + 0.1, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#140D0A';
      ctx.beginPath();
      ctx.arc(ex + gazeX, eyeY + 0.1, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + gazeX - 1.1, eyeY - 1, 1, 0, Math.PI * 2);
      ctx.arc(ex + gazeX + 1.2, eyeY + 1.1, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Upper lash line
      ctx.strokeStyle = '#1D120E';
      ctx.lineWidth = isMale ? 1.8 : 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 6.6, eyeY + 0.3);
      ctx.quadraticCurveTo(ex, eyeY - 5.2, ex + 6.6, eyeY + 0.2);
      ctx.stroke();
    }

    // Shaped eyebrows
    ctx.strokeStyle = lerpColor(hairBase, '#1A110C', 0.22);
    ctx.lineWidth = isMale ? 2.6 : 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - side * 6.4, eyeY - 9.2);
    ctx.quadraticCurveTo(ex, eyeY - 11.4, ex + side * 7, eyeY - 9.0);
    ctx.stroke();
  });

  // Warm Natural Human Smile with Cupid's Bow Lips
  const mouthY = 20;
  const mx = headTurn * 0.35;
  ctx.fillStyle = lipBase;
  ctx.beginPath();
  ctx.moveTo(mx - 8.5, mouthY);
  ctx.quadraticCurveTo(mx - 3, mouthY - 2.6, mx, mouthY - 1.3);
  ctx.quadraticCurveTo(mx + 3, mouthY - 2.6, mx + 8.5, mouthY);
  ctx.quadraticCurveTo(mx, mouthY + 5.2, mx - 8.5, mouthY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = lipDark;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(mx - 8.8, mouthY - 0.1);
  ctx.quadraticCurveTo(mx, mouthY + 2.8, mx + 8.8, mouthY - 0.1);
  ctx.stroke();

  // Distinguished subtle mustache for Shift Manager Henri
  if (actor.id === 'shift_manager') {
    ctx.fillStyle = hairBase;
    ctx.beginPath();
    ctx.moveTo(mx - 10, mouthY - 1);
    ctx.quadraticCurveTo(mx - 4, mouthY - 6.5, mx, mouthY - 3.5);
    ctx.quadraticCurveTo(mx + 4, mouthY - 6.5, mx + 10, mouthY - 1);
    ctx.quadraticCurveTo(mx + 4, mouthY - 2.5, mx, mouthY - 1.2);
    ctx.quadraticCurveTo(mx - 4, mouthY - 2.5, mx - 10, mouthY - 1);
    ctx.closePath();
    ctx.fill();
  }

  // Soft hairline cast shadow onto upper forehead so bangs sit dimensionally over skin
  ctx.fillStyle = 'rgba(42, 22, 14, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, -24, headW * 0.84, 6.2, 0, 0, Math.PI);
  ctx.fill();

  // Front Sculpted Hairline with Specular Sheen
  const frontHairGrad = ctx.createLinearGradient(-headW, -44, headW, -8);
  frontHairGrad.addColorStop(0, hairDark);
  frontHairGrad.addColorStop(0.5, hairBase);
  frontHairGrad.addColorStop(1, hairDark);
  ctx.fillStyle = frontHairGrad;
  ctx.beginPath();
  ctx.moveTo(-headW - 1.5, -8);
  ctx.bezierCurveTo(-headW - 3, -44, headW + 3, -44, headW + 1.5, -8);
  if (isMale) {
    ctx.quadraticCurveTo(20, -26, 6, -29);
    ctx.lineTo(0, -33);
    ctx.quadraticCurveTo(-18, -26, -headW - 1.5, -8);
  } else {
    ctx.quadraticCurveTo(24, -22, 8, -28);
    ctx.lineTo(3, -32);
    ctx.quadraticCurveTo(-18, -23, -headW - 1.5, -8);
  }
  ctx.closePath();
  ctx.fill();

  // Soft side temple strands framing cheekbones
  ctx.strokeStyle = hairBase;
  ctx.lineWidth = isMale ? 2.6 : 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-headW + 1.5, -12);
  ctx.quadraticCurveTo(-headW - 2, 2, -headW + 2, isMale ? 4 : 16);
  ctx.moveTo(headW - 1.5, -12);
  ctx.quadraticCurveTo(headW + 2, 2, headW - 2, isMale ? 4 : 16);
  ctx.stroke();

  // Dual-ribbon hair gloss sheen & sunlit warm crown rim
  ctx.strokeStyle = hairSheen;
  ctx.globalAlpha = 0.44;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -14, 26, Math.PI * 1.18, Math.PI * 1.46);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 246, 224, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -14, 22.5, Math.PI * 1.52, Math.PI * 1.72);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // =========================================================================
  // 4. AUTHENTIC PLEATED FRENCH CHEF TOQUE / PATISSERIE BERET
  // =========================================================================
  if (app.hatType === 'michelin_toque' || app.hatType === 'baker_toque') {
    const tall = app.hatType === 'michelin_toque' ? 1 : 0.84;
    const toqueGrad = ctx.createLinearGradient(-32, -88 * tall, 32, -32);
    toqueGrad.addColorStop(0, '#FFFFFF');
    toqueGrad.addColorStop(0.65, '#F6F0E6');
    toqueGrad.addColorStop(1, '#DDD0BE');
    ctx.fillStyle = toqueGrad;
    ctx.beginPath();
    ctx.moveTo(-30, -34);
    ctx.bezierCurveTo(-40, -56 * tall, -30, -82 * tall, -12, -80 * tall);
    ctx.bezierCurveTo(-4, -90 * tall, 8, -90 * tall, 14, -80 * tall);
    ctx.bezierCurveTo(32, -82 * tall, 40, -56 * tall, 30, -34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#C9B8A0';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Realistic vertical French toque pleats
    ctx.strokeStyle = 'rgba(148, 130, 110, 0.44)';
    ctx.lineWidth = 1.2;
    [-15, -5, 5, 15].forEach((px) => {
      ctx.beginPath();
      ctx.moveTo(px * 0.85, -36);
      ctx.lineTo(px, -74 * tall);
      ctx.stroke();
    });

    // Crisp starched headband with subtle gold trim line for Head Chef Fafa
    ctx.fillStyle = '#FCF8F0';
    roundRectPath(ctx, -31, -43, 62, 13, 3.5);
    ctx.fill();
    ctx.strokeStyle = '#D0C0AA';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    if (app.hatType === 'michelin_toque') {
      ctx.strokeStyle = '#D4A14E';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-29, -32.5);
      ctx.lineTo(29, -32.5);
      ctx.stroke();
    }
  } else if (app.hatType === 'sage_beret') {
    const beretGrad = ctx.createLinearGradient(-38, -56, 36, -26);
    beretGrad.addColorStop(0, '#3C8875');
    beretGrad.addColorStop(0.55, '#236355');
    beretGrad.addColorStop(1, '#153F36');
    ctx.fillStyle = beretGrad;
    ctx.beginPath();
    ctx.ellipse(-4, -40, 39, 15, -0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#153F36';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -54);
    ctx.quadraticCurveTo(-9, -60, -4, -62);
    ctx.stroke();
  }

  ctx.restore(); // end head group
  ctx.restore(); // end torso lean/bob
}

function drawKitchenActors(
  ctx: CanvasRenderingContext2D,
  time: number,
  actors: KitchenActorState[],
  actorBounce?: Record<string, number>
): void {
  if (!actors || actors.length === 0) return;

  // Counter top horizon in drawBakeryBackdrop is y = 435.
  // Clipping staff cleanly at y = 437 seats them authentically behind the wooden/marble bakery counter!
  const counterHorizonY = 436;

  // Draw Head Chef slightly in front of assistant staff for clean layering
  const sortedActors = [...actors].sort((a, b) =>
    a.id === 'head_chef' ? 1 : b.id === 'head_chef' ? -1 : 0
  );

  for (let i = 0; i < sortedActors.length; i++) {
    const a = sortedActors[i];
    const app = STAFF_APPEARANCES[a.id] ?? STAFF_APPEARANCES.head_chef;
    const actorScale =
      a.id === 'head_chef' ? 0.68 : a.id === 'pet_attendant' ? 0.66 : 0.63;
    const bounce = actorBounce?.[a.id] ?? 0;
    const spring = Math.sin(bounce * Math.PI * 2) * bounce * 0.085;
    const hopY = bounce > 0 ? -Math.sin(bounce * Math.PI) * 10 : 0;
    // Give Nora & Maya clean vertical lift so Nora clears the cake stand and Maya's face sits clearly in the sunlit Pet Patisserie opening
    const verticalLift =
      a.id === 'assistant_baker' ? 7 : a.id === 'pet_attendant' ? 10 : 0;
    const anchorY = counterHorizonY - 34 - verticalLift + hopY;

    // 1. Clipped human portrait standing naturally behind the service counter
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIRTUAL_W, counterHorizonY + 1);
    ctx.clip();

    ctx.translate(a.x, anchorY);
    ctx.scale(actorScale * (1 + spring), actorScale * (1 - spring * 0.85));
    drawRealisticStaffPortrait(ctx, a, app, time, i * 1.7 + 0.4);
    ctx.restore();

    // 2. Grounded two-tier waist/counter contact shadow so staff never float behind the counter
    ctx.save();
    const rimGrad = ctx.createRadialGradient(a.x, counterHorizonY + 2, 4, a.x, counterHorizonY + 2, 38);
    rimGrad.addColorStop(0, 'rgba(34, 18, 10, 0.28)');
    rimGrad.addColorStop(1, 'rgba(34, 18, 10, 0)');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.ellipse(a.x, counterHorizonY + 2, 38, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tight occlusion crease right along the counter top rim
    ctx.fillStyle = 'rgba(28, 14, 8, 0.22)';
    ctx.beginPath();
    ctx.ellipse(a.x, counterHorizonY + 0.5, 22, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Gleaming Silver Patisserie Tray held slightly over the counter when carrying a pet treat
    if (a.carryingPetTreat) {
      const side = a.facing >= 0 ? 1 : -1;
      const trayX = a.x + side * 24;
      const trayY = counterHorizonY - 6 + Math.sin(time * 8 + i) * 1.5;

      // Tray shadow
      ctx.fillStyle = 'rgba(30, 16, 10, 0.22)';
      ctx.beginPath();
      ctx.ellipse(trayX, trayY + 9, 20, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Polished silver tray platter
      const silverGrad = ctx.createLinearGradient(trayX - 20, trayY, trayX + 20, trayY);
      silverGrad.addColorStop(0, '#9CA3AF');
      silverGrad.addColorStop(0.45, '#F9FAFB');
      silverGrad.addColorStop(0.75, '#D1D5DB');
      silverGrad.addColorStop(1, '#6B7280');
      ctx.fillStyle = silverGrad;
      ctx.beginPath();
      ctx.ellipse(trayX, trayY + 2, 21, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6B7280';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Artisan baked pet biscuit resting on lace doily
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(trayX, trayY + 1, 13, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      const treatGrad = ctx.createRadialGradient(trayX - 2, trayY - 4, 1, trayX, trayY - 2, 7);
      treatGrad.addColorStop(0, '#F5C17B');
      treatGrad.addColorStop(1, '#B46927');
      ctx.fillStyle = treatGrad;
      ctx.beginPath();
      ctx.ellipse(trayX, trayY - 2.5, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (a.carryingPastryColor) {
      // 3B. Gleaming Silver Patisserie Tray carrying a freshly baked lounge cake/pastry to seated guests!
      const side = a.facing >= 0 ? 1 : -1;
      const trayX = a.x + side * 24;
      const trayY = counterHorizonY - 7 + Math.sin(time * 9 + i) * 1.4;

      ctx.fillStyle = 'rgba(30, 16, 10, 0.22)';
      ctx.beginPath();
      ctx.ellipse(trayX, trayY + 9, 20, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const silverGrad = ctx.createLinearGradient(trayX - 20, trayY, trayX + 20, trayY);
      silverGrad.addColorStop(0, '#9CA3AF');
      silverGrad.addColorStop(0.45, '#F9FAFB');
      silverGrad.addColorStop(0.75, '#D1D5DB');
      silverGrad.addColorStop(1, '#6B7280');
      ctx.fillStyle = silverGrad;
      ctx.beginPath();
      ctx.ellipse(trayX, trayY + 2, 21, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6B7280';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Lace doily + mini frosted cake
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(trayX, trayY + 1, 13, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E5B47A';
      roundRectPath(ctx, trayX - 8, trayY - 7.5, 16, 8, 2.5);
      ctx.fill();
      ctx.fillStyle = a.carryingPastryColor;
      ctx.beginPath();
      ctx.ellipse(trayX, trayY - 7.5, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.ellipse(trayX - 2, trayY - 9.2, 3.2, 1.4, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E11D48';
      ctx.beginPath();
      ctx.arc(trayX, trayY - 11.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (a.serviceTask === 'prepping' && (a.serviceProgress ?? 0) > 0) {
      // Subtle circular prep meter beside staff hand while readying a seated guest's order
      const pct = Math.max(0, Math.min(1, (a.serviceProgress ?? 0) / 100));
      const ringX = a.x + 26;
      const ringY = counterHorizonY - 16;
      ctx.fillStyle = 'rgba(255, 251, 245, 0.92)';
      ctx.beginPath();
      ctx.arc(ringX, ringY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180, 145, 115, 0.45)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ringX, ringY, 7.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#1F8A5B';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(ringX, ringY, 7.5, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawKitchenActorBadges(
  ctx: CanvasRenderingContext2D,
  actors: KitchenActorState[],
  visibleMinX = 0,
  visibleMaxX = VIRTUAL_W
): void {
  if (!actors || actors.length === 0) return;

  const counterHorizonY = 436;
  // Anchor Chef Fafa & Maya · Pets dead-center first, then place remaining staff cleanly left-to-right
  const priorityOrder = (id: KitchenActorState['id']): number =>
    id === 'head_chef' ? 0 : id === 'pet_attendant' ? 1 : 2;
  const sortedActors = [...actors].sort((a, b) => {
    const pa = priorityOrder(a.id);
    const pb = priorityOrder(b.id);
    return pa !== pb ? pa - pb : a.x - b.x;
  });

  // Deduplicate actors by id so no staff member can ever render a double nameplate
  const uniqueActors: KitchenActorState[] = [];
  const seenActorIds = new Set<string>();
  for (const a of sortedActors) {
    if (seenActorIds.has(a.id)) continue;
    seenActorIds.add(a.id);
    uniqueActors.push(a);
  }

  // Track placed badge bounding boxes so NO two labels can ever collide or clip at viewport edges
  const placed: Array<{ x1: number; x2: number; y1: number; y2: number }> = [];

  for (let i = 0; i < uniqueActors.length; i++) {
    const a = uniqueActors[i];
    const app = STAFF_APPEARANCES[a.id] ?? STAFF_APPEARANCES.head_chef;
    const isChef = a.id === 'head_chef';

    // Skip actors completely outside the visible viewport (e.g. panned off-screen on portrait mobile)
    if (a.x < visibleMinX - 58 || a.x > visibleMaxX + 58) continue;

    ctx.save();
    ctx.font = '800 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
    const textW = Math.ceil(ctx.measureText(app.badgeTitle).width);
    const labelW = Math.max(isChef ? 94 : 90, textW + 20);
    const labelH = 24;

    const minCenter = Math.max(labelW / 2 + 12, visibleMinX + labelW / 2 + 12);
    const maxCenter = Math.min(VIRTUAL_W - labelW / 2 - 12, visibleMaxX - labelW / 2 - 12);
    const anchorCenterX =
      minCenter <= maxCenter
        ? Math.max(minCenter, Math.min(maxCenter, a.x))
        : (visibleMinX + visibleMaxX) * 0.5;
    const nearPetStall = a.id === 'pet_attendant' || anchorCenterX < 340;
    const aboveCakeStand = a.id === 'assistant_baker' || (anchorCenterX > 855 && anchorCenterX < 1045);

    const rowBase = counterHorizonY + 6;
    const rowCakeClear = counterHorizonY - 12; // y = 424..448 -> crisp clearance above hero cake candle
    const rowPetLip = counterHorizonY + 11; // y = 447..471 -> centered cleanly on Pet Patisserie marble lip above plaque
    const rowBelow = counterHorizonY + labelH + 12;
    const rowAbove = counterHorizonY - labelH - 6;
    const rowLower2 = counterHorizonY + (labelH + 6) * 2 + 6;

    const clampCx = (x: number) =>
      minCenter <= maxCenter ? Math.max(minCenter, Math.min(maxCenter, x)) : anchorCenterX;

    const candidatePositions: Array<{ cx: number; y: number }> = nearPetStall
      ? [
          { cx: anchorCenterX, y: rowPetLip },
          { cx: clampCx(anchorCenterX - 24), y: rowPetLip },
          { cx: clampCx(anchorCenterX + 24), y: rowPetLip },
          { cx: anchorCenterX, y: rowAbove },
          { cx: anchorCenterX, y: rowBase },
        ]
      : aboveCakeStand
      ? [
          { cx: anchorCenterX, y: rowCakeClear },
          { cx: clampCx(anchorCenterX - 24), y: rowCakeClear },
          { cx: clampCx(anchorCenterX + 24), y: rowCakeClear },
          { cx: anchorCenterX, y: rowAbove },
          { cx: anchorCenterX, y: rowBase },
        ]
      : [
          { cx: anchorCenterX, y: rowBase },
          { cx: clampCx(anchorCenterX - 22), y: rowBase },
          { cx: clampCx(anchorCenterX + 22), y: rowBase },
          { cx: anchorCenterX, y: rowBelow },
          { cx: clampCx(anchorCenterX - 26), y: rowBelow },
          { cx: clampCx(anchorCenterX + 26), y: rowBelow },
          { cx: anchorCenterX, y: rowAbove },
          { cx: anchorCenterX, y: rowLower2 },
        ];

    const collides = (cx: number, yTop: number) => {
      const x1 = cx - labelW / 2;
      const x2 = cx + labelW / 2;
      const y2 = yTop + labelH;
      return placed.some(
        (p) => x1 < p.x2 + 10 && x2 > p.x1 - 10 && yTop < p.y2 + 6 && y2 > p.y1 - 6
      );
    };

    let chosen = candidatePositions[0];
    for (const cand of candidatePositions) {
      if (!collides(cand.cx, cand.y)) {
        chosen = cand;
        break;
      }
    }

    const lx = chosen.cx - labelW / 2;
    const ly = chosen.y;
    placed.push({ x1: lx, x2: lx + labelW, y1: ly, y2: ly + labelH });

    // Mobile-fast crisp drop shadow (zero shadowBlur overhead)
    roundRectPath(ctx, lx + 1, ly + 2.5, labelW, labelH, 7.5);
    ctx.fillStyle = 'rgba(18, 9, 5, 0.34)';
    ctx.fill();

    roundRectPath(ctx, lx, ly, labelW, labelH, 7.5);
    ctx.fillStyle = isChef ? 'rgba(36, 18, 12, 0.96)' : 'rgba(32, 19, 13, 0.94)';
    ctx.fill();

    ctx.strokeStyle = isChef ? '#ECC169' : '#D9B574';
    ctx.lineWidth = isChef ? 1.8 : 1.5;
    ctx.stroke();

    // Subtle warm sunlit top inner highlight bevel
    ctx.strokeStyle = 'rgba(255, 246, 222, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx + 7, ly + 1.5);
    ctx.lineTo(lx + labelW - 7, ly + 1.5);
    ctx.stroke();

    ctx.fillStyle = '#FFFDF7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(app.badgeTitle, chosen.cx, ly + labelH / 2 + 0.5);
    ctx.restore();
  }
}

function drawStatusPill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  label: string,
  dotColor: string,
  bgColor: string,
  borderColor: string,
  textColor: string,
  pulse = 0,
  visibleMinX = 0,
  visibleMaxX = VIRTUAL_W
): void {
  if (cx < visibleMinX - 80 || cx > visibleMaxX + 80) return;

  ctx.save();
  ctx.font = '800 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
  const textW = Math.ceil(ctx.measureText(label).width);
  const w = textW + 24;
  const h = 20;
  // Mobile-safe edge padding (14px inside visible viewport) so PETS READY & READY never clip on 360px-430px screens
  const minX = Math.max(14, visibleMinX + 14);
  const maxX = Math.min(VIRTUAL_W - w - 14, visibleMaxX - w - 14);
  const x = minX <= maxX ? Math.max(minX, Math.min(maxX, cx - w / 2)) : minX;
  const y = cy - h / 2;

  // Mobile-fast offset shadow (avoids per-frame shadowBlur)
  roundRectPath(ctx, x + 0.8, y + 2, w, h, 10);
  ctx.fillStyle = 'rgba(24, 14, 9, 0.22)';
  ctx.fill();

  roundRectPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Live dot indicator
  const dotR = 3.2 + pulse * 0.9;
  ctx.fillStyle = dotColor;
  ctx.beginPath();
  ctx.arc(x + 10, cy, dotR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = textColor;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 17, cy + 0.5);
  ctx.restore();
}

function drawStationStatusIndicators(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  visibleMinX = 0,
  visibleMaxX = VIRTUAL_W
): void {
  const pulse = 0.5 + 0.5 * Math.sin(state.time * 5.2);

  // 1. Main Pastry Counter / Head Chef Station — cleanly ABOVE Chef Fafa's tall Michelin toque (y = 276)
  // (Incoming call notifications stay strictly in the HUD/toast layer, never projected onto the floor canvas)
  const chef = state.kitchenActors.find((a) => a.id === 'head_chef');
  const chefX = chef ? chef.x : 760;
  if (chef && chef.station === 'pet_counter') {
    drawStatusPill(
      ctx,
      chefX,
      276,
      'PET BAR',
      '#D97706',
      'rgba(255, 251, 240, 0.95)',
      '#DFB468',
      '#78350F',
      pulse * 0.6,
      visibleMinX,
      visibleMaxX
    );
  } else {
    drawStatusPill(
      ctx,
      chefX,
      276,
      'READY',
      '#2B6B4F',
      'rgba(255, 251, 245, 0.95)',
      '#CBB292',
      '#2B1D16',
      0,
      visibleMinX,
      visibleMaxX
    );
  }

  // 2. Paw & Pet Patisserie Station (left side under window) — centered neatly ABOVE the stall canopy roof (roof y = 304, pill y = 285)
  const petCount = state.petOrders.length;
  const petPrepping = petCount > 0 && state.petOrders[0].prepProgress > 0;
  if (petCount > 0) {
    drawStatusPill(
      ctx,
      220,
      285,
      petPrepping
        ? 'PREPPING'
        : `${petCount} PET${petCount > 1 ? 'S' : ''}`,
      petPrepping ? '#C87D20' : '#2C614E',
      petPrepping ? 'rgba(255, 248, 232, 0.96)' : 'rgba(252, 248, 240, 0.96)',
      petPrepping ? '#D9A14A' : '#8BA896',
      petPrepping ? '#78350F' : '#1F3F34',
      pulse,
      visibleMinX,
      visibleMaxX
    );
  } else {
    drawStatusPill(
      ctx,
      220,
      285,
      'READY',
      '#2C614E',
      'rgba(255, 251, 245, 0.95)',
      '#C6B092',
      '#244036',
      0,
      visibleMinX,
      visibleMaxX
    );
  }
}

function drawSceneBubbles(
  ctx: CanvasRenderingContext2D,
  bubbles: SceneBubble[],
  visibleMinX = 0,
  visibleMaxX = VIRTUAL_W
): void {
  const placed: Array<{ x1: number; x2: number; y1: number; y2: number }> = [];

  for (const b of bubbles) {
    const t = Math.max(0, Math.min(1, b.life / Math.max(0.2, b.maxLife)));
    // Snappy pop-in over first 14%, gentle fade-out over last 24%
    const popScale = t < 0.14 ? 0.72 + (t / 0.14) * 0.28 : 1;
    const alpha = t < 0.1 ? t / 0.1 : t > 0.76 ? Math.max(0, (1 - t) / 0.24) : 1;
    const floatY = -t * 14;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
    const textW = Math.ceil(ctx.measureText(b.text).width);
    const padX = 12;
    const maxBubbleW = Math.max(120, Math.min(232, visibleMaxX - visibleMinX - 28));
    const w = Math.min(maxBubbleW, Math.max(82, textW + padX * 2));
    const h = 28;
    // Clamp strictly inside active visible viewport bounds so bubbles never clip off 360px-430px edges
    const minCx = Math.max(w / 2 + 12, visibleMinX + w / 2 + 12);
    const maxCx = Math.min(VIRTUAL_W - w / 2 - 12, visibleMaxX - w / 2 - 12);
    const cx = minCx <= maxCx ? Math.max(minCx, Math.min(maxCx, b.x)) : (visibleMinX + visibleMaxX) * 0.5;
    let cy = Math.max(66, b.y + floatY);

    // Keep bubbles cleanly separated from the WAITING LOUNGE rail header (y=250..270)
    if (cy > 228 && cy < 276) {
      cy = 224;
    }

    // Stagger vertically if another active bubble already occupies this region
    let safety = 0;
    while (
      safety < 4 &&
      placed.some(
        (p) =>
          cx - w / 2 < p.x2 + 8 &&
          cx + w / 2 > p.x1 - 8 &&
          cy - h / 2 < p.y2 + 6 &&
          cy + h / 2 > p.y1 - 6
      )
    ) {
      cy = Math.max(64, cy - (h + 10));
      safety++;
    }
    placed.push({ x1: cx - w / 2, x2: cx + w / 2, y1: cy - h / 2, y2: cy + h / 2 });

    ctx.translate(cx, cy);
    ctx.scale(popScale, popScale);

    const palette =
      b.tone === 'urgent'
        ? { bg: '#FFF1F2', border: '#FB7185', text: '#9F1239' }
        : b.tone === 'pet'
        ? { bg: '#ECFDF5', border: '#34D399', text: '#065F46' }
        : b.tone === 'happy'
        ? { bg: '#FFFBEB', border: '#F59E0B', text: '#78350F' }
        : { bg: '#FFFDF8', border: '#D8BE9E', text: '#2B1D16' };

    ctx.shadowColor = 'rgba(28, 16, 10, 0.22)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 11);
    ctx.fillStyle = palette.bg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Small downward speech pointer tail
    ctx.beginPath();
    ctx.moveTo(-6, h / 2 - 1);
    ctx.lineTo(0, h / 2 + 6);
    ctx.lineTo(6, h / 2 - 1);
    ctx.closePath();
    ctx.fillStyle = palette.bg;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = palette.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.text, 0, 0.5, w - 16);
    ctx.restore();
  }
}


