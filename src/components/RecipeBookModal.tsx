import React, { useState } from 'react';
import { BookOpen, ChefHat, Flame, Gift, Lock, Play, Sparkles, Star, Trophy, X } from 'lucide-react';
import { SECRET_RECIPES } from '../game/extras';
import {
  CAREER_LEVELS,
  FROSTINGS,
  INGREDIENTS,
  RECIPE_ORDER,
  RECIPES,
  TOPPINGS,
} from '../game/recipes';
import { RecipeId, SaveData } from '../game/types';

interface RecipeBookModalProps {
  save: SaveData;
  onBakeRecipe: (recipeId: RecipeId) => void;
  onPlayLevel: (stageLevel: number) => void;
  onOpenGiftCard?: () => void;
  onClose: () => void;
}

export const RecipeBookModal: React.FC<RecipeBookModalProps> = ({
  save,
  onBakeRecipe,
  onPlayLevel,
  onOpenGiftCard,
  onClose,
}) => {
  const [tab, setTab] = useState<'recipes' | 'levels' | 'secrets'>('recipes');
  const unlockedCount = save.unlockedRecipes.length;
  const totalRecipes = RECIPE_ORDER.length;
  const discoveredSecrets = save.discoveredSecretRecipes ?? [];

  const getQuickTip = (recipeId: RecipeId): string => {
    const r = RECIPES[recipeId];
    const frostName = FROSTINGS[r.defaultFrosting]?.name ?? 'Vanilla Cream';
    if (r.targetTemp >= 200) {
      return `High-heat ${r.targetTemp}°C bake! Pull fast when the gauge enters green, then finish with ${frostName}.`;
    }
    if (r.targetTemp <= 160) {
      return `Gentle ${r.targetTemp}°C slow bake keeps the crumb super tender. Whisk to 100% before pouring!`;
    }
    return `Bake steady at ${r.targetTemp}°C (~${r.bakeDurationSec}s). Classic pairing: ${frostName}.`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] safe-area-pad pointer-events-auto">
      <div className="w-full max-w-2xl max-h-[min(88dvh,calc(100dvh-2rem))] bg-[#FFFDF9] border-2 border-[#E5D2BC] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-gradient-to-r from-[#FFF7E2] via-[#FFF4E6] to-[#FEF3C7] border-b border-[#E5D2BC]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#D97706] to-[#B45309] text-white flex items-center justify-center shadow shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#4A2E20] truncate">
                Golden Recipe Book
              </h2>
              <p className="text-[11px] sm:text-xs font-semibold text-[#7A5440] truncate">
                {unlockedCount}/{totalRecipes} Recipes Collected · Best Scores & Baker Tips
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close recipe book"
            className="w-11 h-11 rounded-full bg-white border border-[#E5D2BC] text-[#5C3A28] hover:bg-[#F7EFE4] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 sm:gap-2 px-3.5 sm:px-6 pt-3 pb-2 bg-[#FFFDF9] border-b border-[#F2E6D8]">
          <button
            onClick={() => setTab('recipes')}
            className={`flex-1 min-h-[44px] rounded-xl text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 cursor-pointer transition ${
              tab === 'recipes'
                ? 'bg-[#C85A32] text-white shadow'
                : 'bg-[#F8EFE5] text-[#6B4A37] hover:bg-[#F1E2D1]'
            }`}
          >
            <ChefHat className="w-4 h-4 shrink-0" />
            <span>Recipes ({unlockedCount})</span>
          </button>
          <button
            onClick={() => setTab('levels')}
            className={`flex-1 min-h-[44px] rounded-xl text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 cursor-pointer transition ${
              tab === 'levels'
                ? 'bg-[#C85A32] text-white shadow'
                : 'bg-[#F8EFE5] text-[#6B4A37] hover:bg-[#F1E2D1]'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>Levels ({save.highestStageUnlocked})</span>
          </button>
          <button
            onClick={() => setTab('secrets')}
            className={`flex-1 min-h-[44px] rounded-xl text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 cursor-pointer transition ${
              tab === 'secrets'
                ? 'bg-[#7C3AED] text-white shadow'
                : 'bg-[#F3E8FF] text-[#6D28D9] hover:bg-[#E9D5FF]'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Secrets ({discoveredSecrets.length}/{SECRET_RECIPES.length})</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-2.5">
          {tab === 'recipes' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {RECIPE_ORDER.map((rid) => {
                const recipe = RECIPES[rid];
                const unlocked = save.unlockedRecipes.includes(rid);
                const bestStars = save.recipeStars[rid] ?? 0;
                const bestPct = save.recipeHighScores?.[rid] ?? 0;

                return (
                  <div
                    key={rid}
                    className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-2 transition ${
                      unlocked
                        ? 'bg-white border-[#E5D2BC] shadow-sm'
                        : 'bg-[#F8F3EC] border-[#EAE0D4] opacity-85'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-8 h-8 rounded-xl border border-black/10 shrink-0 shadow-inner flex items-center justify-center"
                            style={{
                              background: unlocked
                                ? `linear-gradient(135deg, ${recipe.bakedColorLight}, ${recipe.bakedColorPerfect})`
                                : '#D6C7B7',
                            }}
                          >
                            {!unlocked && <Lock className="w-3.5 h-3.5 text-[#6B4A37]" />}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-[#4A2E20] leading-tight truncate">
                              {recipe.name}
                            </div>
                            <div className="text-[11px] font-semibold text-[#8A6752] flex items-center gap-1.5">
                              <span className="inline-flex items-center gap-0.5">
                                <Flame className="w-3 h-3 text-[#C85A32]" />
                                {recipe.targetTemp}°C
                              </span>
                              <span>·</span>
                              <span>{recipe.baseCoins}c base</span>
                            </div>
                          </div>
                        </div>

                        {unlocked ? (
                          <div className="text-right shrink-0">
                            <div className="flex items-center justify-end gap-0.5">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3 h-3 ${
                                    s <= bestStars
                                      ? 'fill-[#F59E0B] text-[#F59E0B]'
                                      : 'text-[#E5D2BC]'
                                  }`}
                                />
                              ))}
                            </div>
                            <div className="text-[10px] font-extrabold text-[#B45309] mt-0.5">
                              {bestPct > 0 ? `Best: ${bestPct}%` : 'Not baked yet'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFE4D6] text-[#7A5440] shrink-0">
                            {recipe.unlockCost > 0 ? `${recipe.unlockCost}c Shop` : 'Level Unlock'}
                          </span>
                        )}
                      </div>

                      {/* Ingredients list */}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {recipe.ingredients.map((ingId) => (
                          <span
                            key={ingId}
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#FFF6EB] border border-[#EDDACA] text-[#6B4A37]"
                          >
                            {INGREDIENTS[ingId]?.name ?? ingId}
                          </span>
                        ))}
                      </div>

                      {/* Quick Tip */}
                      <p className="text-[11px] text-[#7A5440] mt-2 leading-snug bg-[#FFFBF5] border border-[#F2E6D8] rounded-xl px-2.5 py-1.5">
                        <span className="font-extrabold text-[#C85A32]">Tip: </span>
                        {getQuickTip(rid)}
                      </p>
                    </div>

                    {unlocked && (
                      <button
                        onClick={() => {
                          onBakeRecipe(rid);
                          onClose();
                        }}
                        className="mt-1 w-full min-h-[44px] rounded-xl bg-[#C85A32] hover:bg-[#B24B26] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Bake This Recipe
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : tab === 'levels' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CAREER_LEVELS.map((lvl) => {
                const unlocked = lvl.level <= save.highestStageUnlocked;
                const stars = save.stageStars[lvl.level] ?? 0;
                const high = save.highScores[lvl.level] ?? 0;
                return (
                  <div
                    key={lvl.level}
                    className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${
                      unlocked
                        ? 'bg-white border-[#E5D2BC]'
                        : 'bg-[#F8F3EC] border-[#EAE0D4] opacity-75'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold px-2 py-0.5 rounded-md bg-[#FFF3DF] text-[#9A3412]">
                          Lv.{lvl.level}
                        </span>
                        <span className="text-sm font-bold text-[#4A2E20] truncate">
                          {lvl.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${
                                s <= stars ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#E5D2BC]'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-bold text-[#7A5440]">
                          {high > 0 ? `Best ${high}%` : unlocked ? 'Ready' : `Unlock Lv.${lvl.level - 1}`}
                        </span>
                      </div>
                    </div>
                    {unlocked ? (
                      <button
                        onClick={() => {
                          onPlayLevel(lvl.level);
                          onClose();
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[#4A2E20] hover:bg-[#3A2217] text-white text-xs font-bold shrink-0 cursor-pointer"
                      >
                        Play
                      </button>
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-[#EFE4D6] text-[#8C664F] flex items-center justify-center shrink-0">
                        <Lock className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl bg-gradient-to-r from-[#F5F3FF] to-[#FEF3C7] border border-[#DDD6FE] p-3.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-[#6D28D9]">
                    Secret Easter Egg Combos
                  </div>
                  <p className="text-xs font-semibold text-[#5B21B6] mt-0.5">
                    Pair the hidden frosting + toppings while decorating to unlock bonus coins &amp; secret badges!
                  </p>
                </div>
                {onOpenGiftCard && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenGiftCard();
                    }}
                    className="min-h-[44px] px-3 rounded-xl bg-[#E11D48] text-white text-xs font-black flex items-center gap-1.5 shrink-0 shadow-sm"
                  >
                    <Gift className="w-4 h-4" /> Gift Cake
                  </button>
                )}
              </div>

              {SECRET_RECIPES.map((sec) => {
                const found = discoveredSecrets.includes(sec.id);

                return (
                  <div
                    key={sec.id}
                    className={`rounded-2xl border-2 p-3.5 transition ${
                      found
                        ? 'bg-gradient-to-r from-[#FFFBEB] to-[#F5F3FF] border-[#A78BFA] shadow-sm'
                        : 'bg-white border-[#E5D2BC]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-black text-sm text-[#4A2E20]">
                            {found ? sec.title : '??? Secret Pastry Combo'}
                          </span>
                          {found && (
                            <span className="px-2 py-0.5 rounded-full bg-[#7C3AED] text-white text-[10px] font-black">
                              Discovered ★
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-[#7A5440] mt-1">
                          {found
                            ? `${sec.subtitle} · ${sec.recipeSummary}`
                            : `Clue: ${sec.crypticHint}`}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-xs font-black px-2.5 py-1 rounded-xl ${
                          found
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        +{sec.bonusCoins}c
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
