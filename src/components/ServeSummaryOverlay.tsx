import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Camera,
  Check,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Coins,
  Crown,
  Flame,
  Gift,
  Heart,
  Home,
  MapPin,
  MessageCircle,
  PenLine,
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
  const [notesOpen, setNotesOpen] = useState(false);
  const navSubmittedRef = useRef(false);
  const runOnce = (fn: () => void) => {
    if (navSubmittedRef.current) return;
    navSubmittedRef.current = true;
    fn();
  };
  const recipe = RECIPES[order.recipeId];
  const isEndless = Boolean(order.isEndless);
  const isEndlessOver = Boolean(score.endlessGameOver);
  const isSealedGf = Boolean((score.dietaryBonusCoins ?? 0) > 0 && score.dietarySummaryLabel);

  const rows = [
    { label: 'Mix', value: `${score.mixingPct}%`, pct: score.mixingPct },
    { label: `Bake · ${score.bakingStatus}`, value: `${score.bakingPct}%`, pct: score.bakingPct },
    {
      label: score.frostingColorMatch ? 'Frost' : 'Frost · Wrong',
      value: `${score.frostingPct}%`,
      pct: score.frostingPct,
    },
    {
      label: score.wrongToppingsPenalty > 0 ? `Tops (-${score.wrongToppingsPenalty}%)` : 'Tops',
      value: `${score.toppingsPct}%`,
      pct: score.toppingsPct,
    },
  ];

  const tierStyle = isEndlessOver
    ? {
        verdict: 'Rush Complete',
        verdictColor: 'text-[#C23658]',
        quoteClass: 'bg-[#FFF5F7] border-[#FBCFE8] text-[#701A3C]',
      }
    : score.qualityTier === 'great'
    ? {
        verdict: isEndless ? 'Cleared!' : score.stars === 5 ? 'Masterpiece' : 'Great Bake',
        verdictColor: 'text-[#1F8A5B]',
        quoteClass: 'bg-[#F1FAF5] border-[#B6E2CA] text-[#234736]',
      }
    : score.qualityTier === 'mid'
    ? {
        verdict: isEndless ? 'Cleared!' : 'Solid Bake',
        verdictColor: 'text-[#B45309]',
        quoteClass: 'bg-[#FFF9EB] border-[#EED39C] text-[#5C4426]',
      }
    : {
        verdict: isEndless ? '-1 Heart' : 'Try Again',
        verdictColor: 'text-[#DC2626]',
        quoteClass: 'bg-[#FEF4F4] border-[#F6B8B8] text-[#6B2626]',
      };

  const nextLevelLabel = isEndless
    ? isEndlessOver
      ? 'Play Again'
      : 'Next Rush'
    : score.unlockedNextStage
    ? `Level ${score.unlockedNextStage}`
    : score.passedLevel
    ? 'Next Order'
    : `Retry Lv.${order.stageLevel}`;

  const mismatches: string[] = [];
  if (!isEndlessOver) {
    if (!score.frostingColorMatch) {
      const reqFrosting = FROSTINGS[order.frostingId]?.name.split(' ')[0] ?? 'Frosting';
      mismatches.push(`Need ${reqFrosting}`);
    }
    if (score.wrongToppingsPenalty > 0 || score.toppingsPct < 60) {
      mismatches.push(score.wrongToppingsPenalty > 0 ? 'Extra tops' : 'Missing tops');
    }
    if (
      score.bakingStatus === 'Burnt' ||
      score.bakingStatus === 'Raw' ||
      score.bakingStatus === 'Underbaked'
    ) {
      mismatches.push(score.bakingStatus);
    }
    if (score.inscriptionRequested && !score.inscriptionMatched) {
      mismatches.push(`Write "${score.inscriptionRequested}"`);
    }
  }

  const handleShareScore = async () => {
    const starText = '★'.repeat(score.stars) + '☆'.repeat(Math.max(0, 5 - score.stars));
    const shareText = isEndless
      ? `I scored ${score.endlessRunScore ?? 0} pts (${score.endlessOrdersTotal ?? 0} orders served) in Endless Rush on Fafa Bakery! 🧁🔥 ${GAME_SHARE_URL}`
      : `I baked a ${score.totalPct}% (${starText}) ${recipe.name} on Level ${order.stageLevel} in Fafa Bakery! ${GAME_SHARE_URL}`;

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
      // Fallback to clipboard copy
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
      <div className="w-full max-w-md max-h-[min(88dvh,calc(100dvh-1.5rem))] overflow-y-auto bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl p-4 sm:p-5 shadow-2xl">
        {/* Top Visual Score Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`text-xs font-extrabold ${tierStyle.verdictColor}`}>
                {tierStyle.verdict}
              </span>
              {isSealedGf && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#254B41] border border-[#C9B08A] text-[10px] font-extrabold text-[#FFFBF5] shadow-xs">
                  <ShieldCheck className="w-3 h-3 text-[#A7F3D0] shrink-0" />
                  <span>Sealed · {order.dietaryRequirement === 'gf_df' ? 'GF+DF' : 'GF'}</span>
                </span>
              )}
              {score.isNewHighScore && (
                <span className="text-[11px] font-extrabold text-[#1F8A5B]">· New Best!</span>
              )}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16] mt-0.5 truncate">
              {isEndlessOver ? 'Endless Rush' : recipe.name}
            </h2>
            <p className="text-xs text-[#7D6352] font-mono-num">
              {isEndless
                ? `${score.endlessOrdersTotal ?? 0} served · Best ${Math.max(endlessHighScore, score.endlessRunScore ?? 0)}`
                : `Lv.${order.stageLevel} · ${order.difficulty}`}
            </p>
          </div>
          <span className="font-mono-num text-2xl sm:text-3xl font-extrabold text-[#2B1D16] shrink-0">
            {isEndlessOver ? `${score.endlessRunScore ?? 0}` : `${score.totalPct}%`}
          </span>
        </div>

        {/* 1-5 Star Visual Rating */}
        {!isEndlessOver && (
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`w-6 h-6 sm:w-7 sm:h-7 transition-transform ${
                    n <= score.stars
                      ? 'text-[#E5A024] fill-[#E5A024] scale-105'
                      : 'text-[#DECBB5]'
                  }`}
                />
              ))}
            </div>
            <span className="font-mono-num text-xs font-bold text-[#6E5646]">
              {score.stars}/5 ★
            </span>
          </div>
        )}

        {/* Endless Rush Hearts */}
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
            </div>
            <div className="font-mono-num text-xs font-extrabold text-[#9F1239]">
              {score.endlessRunScore ?? 0} pts
              {score.endlessPointsEarned ? ` (+${score.endlessPointsEarned})` : ''}
            </div>
          </div>
        )}

        {/* Compact 1-2 Word Bonus Tags */}
        {(score.vipDoubleCoins ||
          (score.comboMultiplier ?? 1) > 1 ||
          score.goldenCrustBonus ||
          (score.inscriptionBonusCoins ?? 0) > 0 ||
          (score.photoMatchBonusCoins ?? 0) > 0 ||
          (score.dietaryBonusCoins ?? 0) > 0 ||
          Boolean(score.secretRecipeDiscovered)) && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {score.vipDoubleCoins && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FEF3C7] border border-[#F59E0B] text-[11px] font-extrabold text-[#92400E]">
                <Crown className="w-3 h-3 text-[#D97706]" />
                VIP 2×
              </span>
            )}
            {(score.comboMultiplier ?? 1) > 1 && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-extrabold ${
                  score.feverActive
                    ? 'bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white'
                    : 'bg-[#FFF3DF] border border-[#F59E0B] text-[#B45309]'
                }`}
              >
                <Flame className="w-3 h-3" />
                {score.feverActive ? 'Fever ×3' : 'Combo ×2'}
              </span>
            )}
            {score.goldenCrustBonus && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 border border-amber-400 text-[11px] font-extrabold text-amber-900">
                <Sparkles className="w-3 h-3 text-amber-600" />
                Golden +{score.goldenCrustCoins ?? 12}c
              </span>
            )}
            {(score.inscriptionBonusCoins ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-100 border border-rose-300 text-[11px] font-extrabold text-rose-900">
                <PenLine className="w-3 h-3 text-rose-600" />
                Write +{score.inscriptionBonusCoins}c
              </span>
            )}
            {(score.photoMatchBonusCoins ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F3ECE0] border border-[#C9B08A] text-[11px] font-extrabold text-[#254B41]">
                <Camera className="w-3 h-3 text-[#3B6D5F]" />
                Photo +{score.photoMatchBonusCoins}c
              </span>
            )}
            {(score.dietaryBonusCoins ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#E8F2EC] border border-[#9FC1B0] text-[11px] font-extrabold text-[#1E4738]">
                <ShieldCheck className="w-3 h-3 text-[#1F7A54]" />
                +{score.dietaryBonusCoins}c Safe
              </span>
            )}
            {score.secretRecipeDiscovered && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-purple-600 text-white text-[11px] font-extrabold">
                <Award className="w-3 h-3" />
                {score.secretRecipeDiscovered.title}
              </span>
            )}
          </div>
        )}

        {/* Short Mismatch Tags (only if something missed) */}
        {mismatches.length > 0 && (
          <div className="mt-2.5 flex items-center gap-1.5 flex-wrap rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-2 text-[11px] font-bold text-[#991B1B]">
            <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
            <span>{mismatches.join(' · ')}</span>
          </div>
        )}

        {/* Visual Accuracy Bars (2×2 compact grid) */}
        {!isEndlessOver && (
          <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 bg-[#FAF2E6] border border-[#E5D3BC] rounded-xl p-3">
            {rows.map((r) => (
              <div key={r.label} className="space-y-1 min-w-0">
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="font-semibold text-[#5C4436] truncate">{r.label}</span>
                  <span className="font-mono-num font-bold text-[#2B1D16] shrink-0">{r.value}</span>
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
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 py-2.5 px-3.5 bg-[#F5E9D8] rounded-xl text-sm">
          <div className="flex items-center gap-1.5 font-extrabold text-[#2B1D16] font-mono-num">
            <Coins className="w-4 h-4 text-[#C98A2E]" />
            <span>+{score.coinsEarned}c</span>
          </div>
          {score.beatRushTimer && score.speedBonusCoins > 0 && (
            <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1F8A5B] font-mono-num">
              <Zap className="w-3 h-3" />+{score.speedBonusCoins}c
            </span>
          )}
          {score.festivalBonusCoins > 0 && (
            <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#C81E3A] font-mono-num">
              <Gift className="w-3 h-3" />+{score.festivalBonusCoins}c
            </span>
          )}
          {score.expressBonusCoins > 0 && (
            <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#B45309] font-mono-num">
              <Truck className="w-3 h-3" />+{score.expressBonusCoins}c
            </span>
          )}
          <div className="flex items-center gap-1 font-bold text-[#9A5A3A] font-mono-num">
            <Sparkles className="w-3.5 h-3.5 text-[#D94668]" />
            <span>+{score.xpEarned} XP</span>
          </div>
        </div>

        {/* Compact Unlock Chips */}
        {(score.unlockedVenue || score.unlockedRecipeName || score.unlockedNextStage || score.leveledUp) && (
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-extrabold">
            {score.unlockedVenue && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEF3C7] border border-[#EAB308] text-[#6B21A8]">
                <MapPin className="w-3.5 h-3.5 text-[#D94668]" />
                {VENUES[score.unlockedVenue].shortName} Unlocked
              </span>
            )}
            {score.unlockedRecipeName && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#ECFDF5] border border-[#86EFAC] text-[#166534]">
                <Sparkles className="w-3.5 h-3.5 text-[#15803D]" />
                {score.unlockedRecipeName}
              </span>
            )}
            {score.unlockedNextStage && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8F5EE] border border-[#B7DFC8] text-[#1F8A5B]">
                <Award className="w-3.5 h-3.5" />
                Lv.{score.unlockedNextStage} Open
              </span>
            )}
            {score.leveledUp && (
              <span className="px-2.5 py-1 rounded-lg bg-[#FAF2E6] border border-[#DFCBB0] text-[#9A5A3A]">
                Rank Lv.{bakerLevel}
              </span>
            )}
          </div>
        )}

        {/* Optional 1-Tap Customer Thank-You Note, Chef Comment & Dietary Tip Popover */}
        <div className="mt-2.5">
          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            aria-expanded={notesOpen}
            className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF2E6] hover:bg-[#F3E5D3] border border-[#DFCBB0] text-xs font-bold text-[#4A3224] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
              <MessageCircle className="w-3.5 h-3.5 text-[#D94668] shrink-0" />
              <span className="truncate">
                {isSealedGf
                  ? `${order.customer.name}’s GF Note`
                  : `${order.customer.name}’s Note`}
              </span>
              {score.dietaryFeedback && (
                <span className="px-1.5 py-0.5 rounded bg-[#E8F2EC] text-[#1E4738] text-[10px] font-extrabold shrink-0">
                  Tip
                </span>
              )}
            </span>
            {notesOpen ? (
              <ChevronUp className="w-4 h-4 text-[#7D6352] shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#7D6352] shrink-0" />
            )}
          </button>

          {notesOpen && (
            <div className="mt-2 space-y-2">
              <div className={`rounded-xl border p-2.5 ${tierStyle.quoteClass}`}>
                <p className="text-xs italic leading-snug">“{score.customerReaction}”</p>
              </div>
              {score.dietaryFeedback && (
                <div className="flex items-start gap-2 rounded-xl bg-[#F6EFE3] border border-[#D8C2A4] px-2.5 py-2 text-xs text-[#254B41]">
                  <ShieldCheck className="w-4 h-4 text-[#3B6D5F] shrink-0 mt-0.5" />
                  <p className="leading-snug font-medium">{score.dietaryFeedback}</p>
                </div>
              )}
              {score.betterLuckMessage && (
                <div className="rounded-xl bg-[#FFF3E6] border border-[#EAB885] px-2.5 py-2 text-xs text-[#7C3A12] font-semibold">
                  {score.betterLuckMessage}
                </div>
              )}
              <div className="flex items-start gap-2 rounded-xl bg-[#F6EFE6] border border-[#DECBB3] p-2.5 text-xs text-[#4A3529]">
                <ChefHat className="w-3.5 h-3.5 text-[#C97B4B] shrink-0 mt-0.5" />
                <p className="leading-snug">{score.chefComment}</p>
              </div>
            </div>
          )}
        </div>

        {/* Share & Gift Row */}
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleShareScore}
            className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[#4A2E20] bg-[#FFF4DC] hover:bg-[#FDE8BD] border border-[#E5BE74] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            {shareCopied ? (
              <>
                <Check className="w-4 h-4 text-[#15803D] shrink-0" />
                <span className="text-[#15803D] truncate">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-[#C85A32] shrink-0" />
                <span className="truncate">Share</span>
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
              <span className="truncate">Gift Card</span>
            </button>
          )}
        </div>

        {/* Primary Next Actions */}
        <div className="mt-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => runOnce(onReturnToHub)}
            aria-label="Home"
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
