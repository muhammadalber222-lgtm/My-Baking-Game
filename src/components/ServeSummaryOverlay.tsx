import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Camera,
  Check,
  ChefHat,
  Coins,
  Crown,
  Flame,
  Gift,
  Heart,
  Home,
  MapPin,
  MessageCircle,
  PenLine,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { GAME_SHARE_URL } from '../game/extras';
import { FROSTINGS, RECIPES } from '../game/recipes';
import { CustomerOrder, ScoreBreakdown } from '../game/types';
import { VENUES } from '../game/worlds';
import { FafaMascot } from './FafaMascot';

interface ServeSummaryOverlayProps {
  order: CustomerOrder;
  score: ScoreBreakdown;
  bakerLevel: number;
  endlessHighScore?: number;
  onNextCustomer: (overrideStageLevel?: number) => void;
  onNextEndlessOrder?: () => void;
  onRetryLevel: () => void;
  onReturnToHub: () => void;
  onOpenGiftCard?: (recipeName: string) => void;
}

export function ServeSummaryOverlay({
  order,
  score,
  bakerLevel,
  endlessHighScore = 0,
  onNextCustomer,
  onNextEndlessOrder,
  onRetryLevel,
  onReturnToHub,
  onOpenGiftCard,
}: ServeSummaryOverlayProps) {
  const [shareCopied, setShareCopied] = useState(false);
  const navSubmittedRef = useRef(false);
  const runOnce = (fn: () => void) => {
    if (navSubmittedRef.current) return;
    navSubmittedRef.current = true;
    fn();
  };
  const recipe = RECIPES[order.recipeId];
  const isEndless = Boolean(order.isEndless);
  const isEndlessOver = Boolean(score.endlessGameOver);

  const toppingsLabel =
    score.wrongToppingsPenalty > 0
      ? `Toppings Match (-${score.wrongToppingsPenalty}% extra)`
      : 'Toppings Match';

  const rows = [
    { label: 'Mixing Smoothness', value: `${score.mixingPct}%`, pct: score.mixingPct },
    {
      label: `Baking Precision (${score.bakingStatus})`,
      value: `${score.bakingPct}%`,
      pct: score.bakingPct,
    },
    {
      label: score.frostingColorMatch ? 'Frosting Coverage' : 'Frosting (Wrong Flavor)',
      value: `${score.frostingPct}%`,
      pct: score.frostingPct,
    },
    { label: toppingsLabel, value: `${score.toppingsPct}%`, pct: score.toppingsPct },
  ];

  const tierStyle = isEndlessOver
    ? {
        verdict: 'Endless Rush Complete!',
        verdictColor: 'text-[#C23658]',
        quoteClass: 'bg-[#FFF5F7] border-[#FBCFE8] text-[#701A3C]',
      }
    : score.qualityTier === 'great'
    ? {
        verdict: isEndless
          ? 'Endless Order Cleared!'
          : score.stars === 5
          ? 'Level Passed · Masterpiece'
          : 'Level Passed · Great Bake',
        verdictColor: 'text-[#1F8A5B]',
        quoteClass: 'bg-[#F1FAF5] border-[#B6E2CA] text-[#234736]',
      }
    : score.qualityTier === 'mid'
    ? {
        verdict: isEndless ? 'Endless Order Cleared!' : 'Level Passed · Solid Bake',
        verdictColor: 'text-[#B45309]',
        quoteClass: 'bg-[#FFF9EB] border-[#EED39C] text-[#5C4426]',
      }
    : {
        verdict: isEndless
          ? 'Lost 1 Heart · Keep Baking!'
          : 'Order Failed · Score 3+ Stars to Pass',
        verdictColor: 'text-[#DC2626]',
        quoteClass: 'bg-[#FEF4F4] border-[#F6B8B8] text-[#6B2626]',
      };

  const nextLevelLabel = isEndless
    ? isEndlessOver
      ? 'Play Endless Again'
      : 'Next Rush Order'
    : score.unlockedNextStage
    ? `Next · Level ${score.unlockedNextStage}`
    : score.passedLevel
    ? `Next Order`
    : `Retry Level ${order.stageLevel}`;

  const handleShareScore = async () => {
    const starText = '★'.repeat(score.stars) + '☆'.repeat(Math.max(0, 5 - score.stars));
    const shareText = isEndless
      ? `I scored ${score.endlessRunScore ?? 0} pts (${score.endlessOrdersTotal ?? 0} orders served) in Endless Rush on Fafa Bakery! Can you beat my bakery streak? 🧁🔥 ${GAME_SHARE_URL}`
      : `I baked a ${score.totalPct}% (${starText}) ${recipe.name} on Level ${order.stageLevel} in Fafa Bakery! ${
          score.feverActive ? '🔥 x3 Fever Mode! ' : ''
        }Play here: ${GAME_SHARE_URL}`;

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'Fafa Bakery Score Card',
          text: shareText,
          url: GAME_SHARE_URL,
        });
        return;
      }
    } catch {
      // Fall through to clipboard copy if user cancels or share fails
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
        setShareCopied(true);
        window.setTimeout(() => setShareCopied(false), 2400);
      }
    } catch {
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2400);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order Result Summary"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#160D08]/86 backdrop-blur-[4px] safe-area-pad p-3 sm:p-6 modal-enter"
    >
      <div className="w-full max-w-md max-h-[min(88dvh,calc(100dvh-1.5rem))] overflow-y-auto bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl p-4 sm:p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className={`text-xs font-bold ${tierStyle.verdictColor}`}>
              {tierStyle.verdict}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16] mt-0.5 truncate">
              {isEndlessOver ? 'Fafa Bakery · Endless Rush' : recipe.name}
            </h2>
            <p className="text-xs text-[#7D6352]">
              {isEndless
                ? `Orders Served: ${score.endlessOrdersTotal ?? 0} · Best: ${Math.max(endlessHighScore, score.endlessRunScore ?? 0)} pts`
                : `Level ${order.stageLevel} · ${order.difficulty}`}
              {score.isNewHighScore && (
                <span className="font-semibold text-[#1F8A5B]"> · New Best!</span>
              )}
            </p>
          </div>
          <span className="font-mono-num text-2xl font-bold text-[#2B1D16] shrink-0">
            {isEndlessOver ? `${score.endlessRunScore ?? 0}` : `${score.totalPct}%`}
          </span>
        </div>

        {/* Endless Rush Hearts & Run Score Bar */}
        {isEndless && (
          <div className="mt-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FFF1F2] border border-[#FECDD3]">
            <div className="flex items-center gap-1">
              {[0, 1, 2].map((idx) => (
                <Heart
                  key={idx}
                  className={`w-4 h-4 ${
                    idx < (score.endlessHeartsLeft ?? 0)
                      ? 'fill-[#E11D48] text-[#E11D48]'
                      : 'text-[#FDA4AF]'
                  }`}
                />
              ))}
              <span className="ml-1 text-xs font-bold text-[#9F1239]">
                {score.endlessHeartsLeft ?? 0}/3 Hearts
              </span>
            </div>
            <div className="font-mono-num text-xs font-extrabold text-[#9F1239]">
              Score: {score.endlessRunScore ?? 0}
              {score.endlessPointsEarned ? ` (+${score.endlessPointsEarned})` : ''}
            </div>
          </div>
        )}

        {/* Fafa Mascot Win Celebration Bounce */}
        {!isEndlessOver && score.stars >= 4 && (
          <div className="mt-2.5">
            <FafaMascot
              compact
              mood="cheer"
              tip={
                score.secretRecipeDiscovered
                  ? `WHOA! You discovered ${score.secretRecipeDiscovered.title}!`
                  : score.goldenCrustBonus
                  ? 'Golden Crust perfection! Look at that warm bakery glow!'
                  : 'Woohoo! That pastry smells heavenly — keep that streak alive!'
              }
            />
          </div>
        )}

        {/* Special Bonus Banners: VIP 2x, Combo / Fever, Golden Crust, Calligraphy, Photo Match, Allergen-Safe & Secret Recipe */}
        {(score.vipDoubleCoins ||
          (score.comboMultiplier ?? 1) > 1 ||
          score.goldenCrustBonus ||
          (score.inscriptionBonusCoins ?? 0) > 0 ||
          (score.photoMatchBonusCoins ?? 0) > 0 ||
          (score.dietaryBonusCoins ?? 0) > 0 ||
          Boolean(score.secretRecipeDiscovered)) && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {score.vipDoubleCoins && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#FEF3C7] to-[#FDE68A] border border-[#F59E0B] text-[11px] font-extrabold text-[#92400E]">
                <Crown className="w-3.5 h-3.5 text-[#D97706]" />
                VIP Bonus: 2× Coins + ★!
              </span>
            )}
            {(score.comboMultiplier ?? 1) > 1 && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
                  score.feverActive
                    ? 'bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white shadow-sm'
                    : 'bg-[#FFF3DF] border border-[#F59E0B] text-[#B45309]'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                {score.feverActive ? 'FEVER MODE ×3 Coins!' : 'Combo Streak ×2 Coins!'}
              </span>
            )}
            {score.goldenCrustBonus && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 border border-amber-400 text-[11px] font-extrabold text-amber-900">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                Golden Crust +{score.goldenCrustCoins ?? 12}c!
              </span>
            )}
            {(score.inscriptionBonusCoins ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 border border-rose-300 text-[11px] font-extrabold text-rose-900">
                <PenLine className="w-3.5 h-3.5 text-rose-600" />
                Calligraphy +{score.inscriptionBonusCoins}c!
              </span>
            )}
            {(score.photoMatchBonusCoins ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F3ECE0] border border-[#C9B08A] text-[11px] font-extrabold text-[#254B41]">
                <Camera className="w-3.5 h-3.5 text-[#3B6D5F]" />
                Photo Match +{score.photoMatchBonusCoins}c!
              </span>
            )}
            {(score.dietaryBonusCoins ?? 0) > 0 && score.dietarySummaryLabel && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#254B41] border border-[#C9B08A] text-[11px] font-extrabold text-[#FFFBF5]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#E8D2AA]" />
                {score.dietarySummaryLabel}
              </span>
            )}
            {score.secretRecipeDiscovered && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600 text-white text-[11px] font-extrabold shadow-sm">
                <Award className="w-3.5 h-3.5" />
                Secret Unlocked: {score.secretRecipeDiscovered.title} (+{score.secretRecipeDiscovered.bonusCoins}c)
              </span>
            )}
          </div>
        )}

        {/* 1-5 Star Rating Row */}
        {!isEndlessOver && (
          <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`w-6 h-6 sm:w-7 sm:h-7 transition-transform ${
                    n <= score.stars
                      ? 'text-[#E5A024] fill-[#E5A024]'
                      : 'text-[#DECBB5]'
                  }`}
                />
              ))}
            </div>
            <span className="font-mono-num text-xs font-bold text-[#6E5646]">
              {score.stars} / 5 Stars
            </span>
          </div>
        )}

        {/* Customer Comment Box */}
        <div className={`mt-3 rounded-xl border p-3 ${tierStyle.quoteClass}`}>
          <div className="flex items-center gap-1.5 text-[11px] font-bold opacity-85">
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{order.customer.name} · {order.customer.title}</span>
          </div>
          <p className="mt-1 text-xs sm:text-sm italic leading-relaxed">
            “{score.customerReaction}”
          </p>
        </div>

        {/* Clear Order Mismatch Callout (especially helpful for Express Call Orders) */}
        {!isEndlessOver &&
          (() => {
            const mismatches: string[] = [];
            if (!score.frostingColorMatch) {
              const reqFrosting = FROSTINGS[order.frostingId]?.name ?? 'requested';
              mismatches.push(`Wrong frosting (asked for ${reqFrosting})`);
            }
            if (score.wrongToppingsPenalty > 0 || score.toppingsPct < 60) {
              mismatches.push(
                score.wrongToppingsPenalty > 0
                  ? 'Extra or wrong toppings added'
                  : 'Missing requested toppings'
              );
            }
            if (
              score.bakingStatus === 'Burnt' ||
              score.bakingStatus === 'Raw' ||
              score.bakingStatus === 'Underbaked'
            ) {
              mismatches.push(`Oven bake was ${score.bakingStatus.toLowerCase()}`);
            }
            if (score.inscriptionRequested && !score.inscriptionMatched) {
              mismatches.push(`Missing cake writing "${score.inscriptionRequested}"`);
            }
            if (mismatches.length === 0) return null;
            return (
              <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2.5 text-xs text-[#991B1B]">
                <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-extrabold leading-tight">
                    {order.isPhoneDelivery ? 'Call Order Mismatch:' : 'Order Check:'}
                  </div>
                  <p className="mt-0.5 leading-snug font-medium">{mismatches.join(' · ')}</p>
                </div>
              </div>
            );
          })()}

        {/* Gentle Gluten-Free / Dairy-Free Mismatch Feedback (encouraging, never harsh) */}
        {!isEndlessOver && score.dietaryFeedback && (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-[#F6EFE3] border border-[#D8C2A4] px-3 py-2.5 text-xs text-[#254B41]">
            <ShieldCheck className="w-4 h-4 text-[#3B6D5F] shrink-0 mt-0.5" />
            <div className="min-w-0 leading-snug font-medium">{score.dietaryFeedback}</div>
          </div>
        )}

        {/* Better Luck Next Time Banner (shown on rough/burnt/raw cakes) */}
        {score.betterLuckMessage && (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-[#FFF3E6] border border-[#EAB885] px-3 py-2.5 text-xs text-[#7C3A12]">
            <RefreshCw className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
            <p className="leading-snug font-semibold">{score.betterLuckMessage}</p>
          </div>
        )}

        {/* Head Chef's Comment Box */}
        <div className="mt-2.5 rounded-xl bg-[#F6EFE6] border border-[#DECBB3] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#7A4B2E]">
            <ChefHat className="w-3.5 h-3.5 text-[#C97B4B] shrink-0" />
            <span>Head Chef’s Comment</span>
          </div>
          <p className="mt-1 text-xs text-[#4A3529] leading-relaxed">
            {score.chefComment}
          </p>
        </div>

        {/* Transparent Accuracy Breakdown */}
        {!isEndlessOver && (
          <div className="mt-3.5 space-y-2 bg-[#FAF2E6] border border-[#E5D3BC] rounded-xl p-3.5">
            {rows.map((r) => (
              <div key={r.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#5C4436]">{r.label}</span>
                  <span className="font-mono-num font-semibold text-[#2B1D16]">{r.value}</span>
                </div>
                <div className="h-1.5 bg-[#E6D5C0] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      r.pct >= 80
                        ? 'bg-[#1F8A5B]'
                        : r.pct >= 50
                        ? 'bg-[#D99B26]'
                        : 'bg-[#DC2626]'
                    }`}
                    style={{ width: `${Math.max(4, r.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Rewards Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 py-3 px-4 bg-[#F5E9D8] rounded-xl text-sm">
          <div className="flex items-center gap-2 font-semibold text-[#2B1D16] font-mono-num">
            <Coins className="w-4 h-4 text-[#C98A2E]" />
            <span>+{score.coinsEarned} Coins</span>
          </div>
          {score.beatRushTimer && score.speedBonusCoins > 0 && (
            <div className="flex items-center gap-1 text-xs font-semibold text-[#1F8A5B] font-mono-num">
              <Zap className="w-3.5 h-3.5" />
              <span>+{score.speedBonusCoins} Patience</span>
            </div>
          )}
          {score.festivalBonusCoins > 0 && (
            <div className="flex items-center gap-1 text-xs font-semibold text-[#C81E3A] font-mono-num">
              <Gift className="w-3.5 h-3.5" />
              <span>+{score.festivalBonusCoins} Festival</span>
            </div>
          )}
          {score.expressBonusCoins > 0 && (
            <div className="flex items-center gap-1 text-xs font-semibold text-[#B45309] font-mono-num">
              <Truck className="w-3.5 h-3.5" />
              <span>+{score.expressBonusCoins} Express</span>
            </div>
          )}
          {(score.grabBonusCoins ?? 0) > 0 && (
            <div className="flex items-center gap-1 text-xs font-semibold text-[#047857] font-mono-num">
              <Zap className="w-3.5 h-3.5" />
              <span>+{score.grabBonusCoins} Pantry</span>
            </div>
          )}
          {(score.rushHourBonusCoins ?? 0) > 0 && (
            <div className="flex items-center gap-1 text-xs font-semibold text-[#E11D48] font-mono-num">
              <Flame className="w-3.5 h-3.5" />
              <span>+{score.rushHourBonusCoins} Rush</span>
            </div>
          )}
          {(score.oopsRecoveryCoins ?? 0) > 0 && (
            <div className="flex items-center gap-1 text-xs font-semibold text-[#7C3AED] font-mono-num">
              <Sparkles className="w-3.5 h-3.5" />
              <span>+{score.oopsRecoveryCoins} Save</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 font-semibold text-[#9A5A3A] font-mono-num">
            <Sparkles className="w-4 h-4 text-[#D94668]" />
            <span>+{score.xpEarned} XP</span>
          </div>
        </div>

        {score.unlockedVenue && (
          <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FEF3C7] to-[#FCE7F3] border border-[#EAB308] px-3 py-2.5 text-xs font-bold text-[#6B21A8]">
            <MapPin className="w-4 h-4 shrink-0 text-[#D94668]" />
            <span>
              NEW MAP UNLOCKED! Your shop expanded into {VENUES[score.unlockedVenue].shortName}!
            </span>
          </div>
        )}

        {score.unlockedRecipeName && (
          <div className="mt-2 flex items-center gap-2 rounded-xl bg-[#ECFDF5] border border-[#86EFAC] px-3 py-2 text-xs font-bold text-[#166534]">
            <Sparkles className="w-4 h-4 shrink-0 text-[#15803D]" />
            <span>New Recipe Unlocked: {score.unlockedRecipeName}!</span>
          </div>
        )}

        {score.unlockedNextStage && (
          <div className="mt-2 flex items-center justify-center gap-1.5 text-xs font-bold text-[#1F8A5B]">
            <Award className="w-4 h-4" />
            <span>Level {score.unlockedNextStage} Unlocked! Harder challenges &amp; bigger rewards await.</span>
          </div>
        )}

        {score.leveledUp && (
          <div className="mt-1.5 text-center text-xs font-semibold text-[#9A5A3A]">
            Baker Rank Up! You are now a Level {bakerLevel} Patissier.
          </div>
        )}

        {/* Shareable Score Card + Gift Cake Card Row */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleShareScore}
            className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[#4A2E20] bg-[#FFF4DC] hover:bg-[#FDE8BD] border border-[#E5BE74] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            {shareCopied ? (
              <>
                <Check className="w-4 h-4 text-[#15803D] shrink-0" />
                <span className="text-[#15803D] truncate">Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-[#C85A32] shrink-0" />
                <span className="truncate">Share Score</span>
              </>
            )}
          </button>
          {onOpenGiftCard && (
            <button
              type="button"
              onClick={() => onOpenGiftCard(recipe.name)}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#E11D48] to-[#F59E0B] hover:opacity-95 active:scale-[0.98] rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <Gift className="w-4 h-4 shrink-0" />
              <span className="truncate">Gift Cake Card</span>
            </button>
          )}
        </div>

        {/* Next Loop Actions — Home, Retry, and Next Level / Next Endless Order */}
        <div className="mt-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => runOnce(onReturnToHub)}
            aria-label="Home / Level Select"
            className="min-w-[46px] min-h-[46px] flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-semibold text-[#2B1D16] bg-[#F3E5D3] hover:bg-[#E8D5BC] active:scale-[0.97] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#9A5A3A]" />
            <span className="hidden sm:inline">Home</span>
          </button>

          {!isEndless && score.passedLevel && (
            <button
              type="button"
              onClick={() => runOnce(onRetryLevel)}
              className="min-h-[46px] flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#2B1D16] bg-[#FAF2E6] hover:bg-[#EFE1CE] border border-[#DFCBB0] active:scale-[0.97] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#9A5A3A]" />
              <span>Retry</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              runOnce(() => {
                if (isEndless) {
                  if (isEndlessOver) {
                    onRetryLevel();
                  } else if (onNextEndlessOrder) {
                    onNextEndlessOrder();
                  } else {
                    onNextCustomer();
                  }
                } else if (score.passedLevel) {
                  onNextCustomer(score.unlockedNextStage ?? order.stageLevel);
                } else {
                  onRetryLevel();
                }
              })
            }
            className="flex-1 min-h-[46px] flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-bold text-white bg-[#D94668] hover:bg-[#C23658] active:scale-[0.98] rounded-xl transition-all shadow-sm whitespace-nowrap cursor-pointer"
          >
            <span>{nextLevelLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
