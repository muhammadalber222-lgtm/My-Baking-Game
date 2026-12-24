import { ArrowRight, Award, ChefHat, Coins, Home, MessageCircle, RefreshCw, Sparkles, Star, Zap } from 'lucide-react';
import { RECIPES } from '../game/recipes';
import { CustomerOrder, ScoreBreakdown } from '../game/types';

interface ServeSummaryOverlayProps {
  order: CustomerOrder;
  score: ScoreBreakdown;
  bakerLevel: number;
  onNextCustomer: (overrideStageLevel?: number) => void;
  onReturnToHub: () => void;
}

export function ServeSummaryOverlay({
  order,
  score,
  bakerLevel,
  onNextCustomer,
  onReturnToHub,
}: ServeSummaryOverlayProps) {
  const recipe = RECIPES[order.recipeId];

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

  const tierStyle =
    score.qualityTier === 'great'
      ? {
          badge: score.stars === 5 ? 'Masterpiece' : 'Great Bake',
          badgeClass: 'bg-[#ECFDF5] text-[#1F8A5B] border-[#9AD5B5]',
          quoteClass: 'bg-[#F1FAF5] border-[#B6E2CA] text-[#234736]',
        }
      : score.qualityTier === 'mid'
      ? {
          badge: 'Mid · Decent',
          badgeClass: 'bg-[#FFFBEB] text-[#B45309] border-[#F3D18E]',
          quoteClass: 'bg-[#FFF9EB] border-[#EED39C] text-[#5C4426]',
        }
      : {
          badge: 'Rough Bake',
          badgeClass: 'bg-[#FEF2F2] text-[#DC2626] border-[#FCA5A5]',
          quoteClass: 'bg-[#FEF4F4] border-[#F6B8B8] text-[#6B2626]',
        };

  const nextLevelLabel = score.unlockedNextStage
    ? `Play Level ${score.unlockedNextStage}`
    : score.stars < 3
    ? `Retry Level ${order.stageLevel}`
    : `Next Level ${order.stageLevel} Order`;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-center sm:items-center sm:justify-end p-3 sm:p-8">
      <div className="pointer-events-auto w-full max-w-md max-h-[58vh] sm:max-h-[90vh] overflow-y-auto bg-[#FFFBF5]/96 backdrop-blur-md border border-[#DFCBB0] rounded-2xl p-4 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#9A5A3A]">
              Level {order.stageLevel} · {order.difficulty}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16] mt-0.5 truncate">
              {recipe.name}
            </h2>
          </div>
          <span className="font-mono-num text-2xl font-bold text-[#2B1D16] shrink-0">
            {score.totalPct}%
          </span>
        </div>

        {/* 1-5 Star Rating Row + Quality Verdict */}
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
          <span
            className={`px-2.5 py-0.5 text-xs font-bold border rounded-full ${tierStyle.badgeClass}`}
          >
            {tierStyle.badge} · {score.stars}/5
          </span>
        </div>

        {/* Customer Comment Box */}
        <div className={`mt-3 rounded-xl border p-3 ${tierStyle.quoteClass}`}>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide opacity-80">
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{order.customer.name} ({order.customer.title})</span>
          </div>
          <p className="mt-1 text-xs sm:text-sm italic leading-relaxed">
            “{score.customerReaction}”
          </p>
        </div>

        {/* Better Luck Next Time Banner (shown on rough/burnt/raw cakes) */}
        {score.betterLuckMessage && (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-[#FFF3E6] border border-[#EAB885] px-3 py-2.5 text-xs text-[#7C3A12]">
            <RefreshCw className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
            <p className="leading-snug font-semibold">{score.betterLuckMessage}</p>
          </div>
        )}

        {/* Head Chef's Comment Box */}
        <div className="mt-2.5 rounded-xl bg-[#F6EFE6] border border-[#DECBB3] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#7A4B2E]">
            <ChefHat className="w-3.5 h-3.5 text-[#C97B4B] shrink-0" />
            <span>Head Chef’s Comment</span>
          </div>
          <p className="mt-1 text-xs text-[#4A3529] leading-relaxed">
            {score.chefComment}
          </p>
        </div>

        {/* Transparent Accuracy Breakdown */}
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

        {/* Rewards Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 py-3 px-4 bg-[#F5E9D8] rounded-xl text-sm">
          <div className="flex items-center gap-2 font-semibold text-[#2B1D16] font-mono-num">
            <Coins className="w-4 h-4 text-[#C98A2E]" />
            <span>+{score.coinsEarned} Coins</span>
          </div>
          {score.beatRushTimer && score.speedBonusCoins > 0 && (
            <div className="flex items-center gap-1 text-xs font-semibold text-[#1F8A5B] font-mono-num">
              <Zap className="w-3.5 h-3.5" />
              <span>+{score.speedBonusCoins} Rush</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 font-semibold text-[#9A5A3A] font-mono-num">
            <Sparkles className="w-4 h-4 text-[#D94668]" />
            <span>+{score.xpEarned} XP</span>
          </div>
        </div>

        {score.unlockedNextStage && (
          <div className="mt-2.5 flex items-center justify-center gap-1.5 text-xs font-bold text-[#1F8A5B]">
            <Award className="w-4 h-4" />
            <span>Level {score.unlockedNextStage} Unlocked! Harder challenges &amp; bigger rewards await.</span>
          </div>
        )}

        {score.leveledUp && (
          <div className="mt-1.5 text-center text-xs font-semibold text-[#9A5A3A]">
            Baker Rank Up! You are now a Level {bakerLevel} Patissier.
          </div>
        )}

        {/* Next Loop Actions */}
        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={onReturnToHub}
            className="flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-[#2B1D16] bg-[#F3E5D3] hover:bg-[#E8D5BC] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#9A5A3A]" />
            <span>Hub</span>
          </button>
          <button
            type="button"
            onClick={() => onNextCustomer(score.unlockedNextStage ?? order.stageLevel)}
            className="flex-1 flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#D94668] hover:bg-[#C23658] active:scale-[0.98] rounded-xl transition-all shadow-sm whitespace-nowrap cursor-pointer"
          >
            <span>{nextLevelLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
