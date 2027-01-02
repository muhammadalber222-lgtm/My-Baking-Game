import React, { useState } from 'react';
import { BookOpen, ChefHat, Flame, Gift, Lock, Play, ShieldCheck, Sparkles, Star, Trophy, X } from 'lucide-react';
import {
  CHOCOLATE_OPTIONS,
  CHOCOLATE_OPTION_ORDER,
  DAIRY_FREE_BASES,
  DAIRY_FREE_BASE_ORDER,
  GF_SPECIALTY_RECIPE_IDS,
  SAFE_FLOURS,
  SAFE_FLOUR_ORDER,
  getChocolateSwapHint,
  getDisplayIngredient,
  isGlutenFreeSpecialtyRecipe,
  isSafeCocoaRecipe,
} from '../game/dietary';
import { SECRET_RECIPES } from '../game/extras';
import {
  CAREER_LEVELS,
  FROSTINGS,
  INGREDIENTS,
  RECIPE_ORDER,
  RECIPES,
  TOPPINGS,
} from '../game/recipes';
import { DietaryPreferences, RecipeId, SaveData } from '../game/types';
import { getDiscountedCost } from '../game/worlds';

interface RecipeBookModalProps {
  save: SaveData;
  onBakeRecipe: (recipeId: RecipeId) => void;
  onPlayLevel: (stageLevel: number) => void;
  onUnlockRecipe?: (recipeId: RecipeId, cost: number) => void;
  onUpdateDietaryPrefs?: (patch: Partial<DietaryPreferences>) => void;
  onOpenGiftCard?: () => void;
  onClose: () => void;
}

export const RecipeBookModal: React.FC<RecipeBookModalProps> = ({
  save,
  onBakeRecipe,
  onPlayLevel,
  onUnlockRecipe,
  onUpdateDietaryPrefs,
  onOpenGiftCard,
  onClose,
}) => {
  const [tab, setTab] = useState<'recipes' | 'gluten_free' | 'levels' | 'secrets'>('recipes');
  const unlockedCount = save.unlockedRecipes.length;
  const totalRecipes = RECIPE_ORDER.length;
  const discoveredSecrets = save.discoveredSecretRecipes ?? [];
  const dietaryPrefs = save.dietaryPrefs ?? { glutenFree: false, dairyFree: false };
  const classicRecipes = RECIPE_ORDER.filter((id) => !isGlutenFreeSpecialtyRecipe(id));
  const gfUnlockedCount = GF_SPECIALTY_RECIPE_IDS.filter((id) =>
    save.unlockedRecipes.includes(id)
  ).length;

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
        <div className="grid grid-cols-4 gap-1.5 px-3.5 sm:px-6 pt-3 pb-2 bg-[#FFFDF9] border-b border-[#F2E6D8]">
          <button
            onClick={() => setTab('recipes')}
            className={`min-h-[44px] px-1.5 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition whitespace-nowrap ${
              tab === 'recipes'
                ? 'bg-[#C85A32] text-white shadow'
                : 'bg-[#F8EFE5] text-[#6B4A37] hover:bg-[#F1E2D1]'
            }`}
          >
            <ChefHat className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Classic ({classicRecipes.filter((r) => save.unlockedRecipes.includes(r)).length})</span>
          </button>
          <button
            onClick={() => setTab('gluten_free')}
            className={`min-h-[44px] px-1.5 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition whitespace-nowrap ${
              tab === 'gluten_free'
                ? 'bg-[#254B41] text-[#FFFBF5] shadow'
                : 'bg-[#F3ECE0] text-[#254B41] hover:bg-[#E9DFCE]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">GF ({gfUnlockedCount}/{GF_SPECIALTY_RECIPE_IDS.length})</span>
          </button>
          <button
            onClick={() => setTab('levels')}
            className={`min-h-[44px] px-1.5 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition whitespace-nowrap ${
              tab === 'levels'
                ? 'bg-[#C85A32] text-white shadow'
                : 'bg-[#F8EFE5] text-[#6B4A37] hover:bg-[#F1E2D1]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Levels ({save.highestStageUnlocked})</span>
          </button>
          <button
            onClick={() => setTab('secrets')}
            className={`min-h-[44px] px-1.5 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition whitespace-nowrap ${
              tab === 'secrets'
                ? 'bg-[#7C3AED] text-white shadow'
                : 'bg-[#F3E8FF] text-[#6D28D9] hover:bg-[#E9D5FF]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Secrets ({discoveredSecrets.length})</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-2.5">
          {tab === 'gluten_free' ? (
            <div className="space-y-3.5">
              {(() => {
                const activeFlour = dietaryPrefs.safeFlour ?? 'almond';
                const activeDfBase = dietaryPrefs.dairyFreeBase ?? 'oat_milk';
                const activeChoc = dietaryPrefs.chocolateOption ?? 'pure_cocoa';
                const chocHint = getChocolateSwapHint(activeChoc, {
                  glutenFree: true,
                  dairyFree: dietaryPrefs.dairyFree,
                });
                return (
                  <div className="rounded-2xl bg-[#F6EFE3] border border-[#D8C2A4] p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#254B41]">
                          Gluten-Free &amp; Dairy-Free Counter
                        </div>
                        <p className="text-xs text-[#6B4A37]">
                          5 safe flours · 4 dairy-free bases · Pure Cocoa &amp; Cert. GF Dark Chocolate
                        </p>
                      </div>
                      <div className="text-[11px] font-mono-num font-semibold text-[#6B4A37]">
                        GF: {save.gfOrdersServed ?? 0} · GF+DF: {save.gfDfOrdersServed ?? 0} · Cocoa: {save.safeCocoaOrdersServed ?? 0}
                      </div>
                    </div>
                    {onUpdateDietaryPrefs && (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E4D4BE]">
                          <span className="text-xs font-semibold text-[#4A2E20]">
                            Dairy-Free / GF + DF Swap
                          </span>
                          <div className="flex items-center gap-1 p-0.5 bg-[#EADDC9] rounded-lg">
                            <button
                              type="button"
                              onClick={() => onUpdateDietaryPrefs({ glutenFree: true, dairyFree: false })}
                              className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${
                                !dietaryPrefs.dairyFree
                                  ? 'bg-[#254B41] text-[#FFFBF5]'
                                  : 'text-[#4A2E20]'
                              }`}
                            >
                              GF Only
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateDietaryPrefs({ glutenFree: true, dairyFree: true })}
                              className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${
                                dietaryPrefs.dairyFree
                                  ? 'bg-[#254B41] text-[#FFFBF5]'
                                  : 'text-[#4A2E20]'
                              }`}
                            >
                              GF + DF
                            </button>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#E4D4BE] flex flex-wrap gap-1.5 items-center">
                          <span className="text-[10px] font-extrabold text-[#254B41] uppercase tracking-wide mr-1">
                            Flour:
                          </span>
                          {SAFE_FLOUR_ORDER.map((fid) => (
                            <button
                              key={fid}
                              type="button"
                              onClick={() => onUpdateDietaryPrefs({ glutenFree: true, safeFlour: fid })}
                              className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                activeFlour === fid
                                  ? 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                  : 'bg-[#FFFBF5] text-[#4A2E20] border-[#DFCBB0]'
                              }`}
                            >
                              {SAFE_FLOURS[fid].shortLabel}
                            </button>
                          ))}
                        </div>

                        <div className="pt-2 border-t border-[#E4D4BE] flex flex-wrap gap-1.5 items-center">
                          <span className="text-[10px] font-extrabold text-[#254B41] uppercase tracking-wide mr-1">
                            DF Base:
                          </span>
                          {DAIRY_FREE_BASE_ORDER.map((bid) => (
                            <button
                              key={bid}
                              type="button"
                              onClick={() =>
                                onUpdateDietaryPrefs({
                                  glutenFree: true,
                                  dairyFree: true,
                                  dairyFreeBase: bid,
                                })
                              }
                              className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                activeDfBase === bid && dietaryPrefs.dairyFree
                                  ? 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                  : 'bg-[#FFFBF5] text-[#4A2E20] border-[#DFCBB0]'
                              }`}
                            >
                              {DAIRY_FREE_BASES[bid].shortLabel}
                            </button>
                          ))}
                        </div>

                        <div className="pt-2 border-t border-[#E4D4BE] space-y-1.5">
                          <div className="flex flex-wrap gap-1.5 items-center">
                            <span className="text-[10px] font-extrabold text-[#254B41] uppercase tracking-wide mr-1">
                              Cocoa:
                            </span>
                            {CHOCOLATE_OPTION_ORDER.map((cid) => {
                              const meta = CHOCOLATE_OPTIONS[cid];
                              const active = activeChoc === cid;
                              const isRisk = meta.tier === 'cross_contact_risk';
                              const isDairy = meta.tier === 'dairy_lactose';
                              return (
                                <button
                                  key={cid}
                                  type="button"
                                  onClick={() => onUpdateDietaryPrefs({ chocolateOption: cid })}
                                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                    active
                                      ? isRisk
                                        ? 'bg-[#9A3412] text-white border-[#7C2D12]'
                                        : isDairy
                                        ? 'bg-[#B45309] text-white border-[#92400E]'
                                        : 'bg-[#254B41] text-[#FFFBF5] border-[#1B3A32]'
                                      : 'bg-[#FFFBF5] text-[#4A2E20] border-[#DFCBB0]'
                                  }`}
                                >
                                  {meta.shortLabel}
                                  {isRisk ? ' · Risk' : isDairy ? ' · Dairy' : ''}
                                </button>
                              );
                            })}
                          </div>
                          <div
                            className={`text-[11px] rounded-lg px-2.5 py-1.5 border ${
                              chocHint.severity === 'risk'
                                ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#9F1239]'
                                : chocHint.severity === 'dairy'
                                ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                                : 'bg-[#EEF5EC] border-[#C5DEC9] text-[#1E4738]'
                            }`}
                          >
                            {chocHint.message}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {GF_SPECIALTY_RECIPE_IDS.map((rid) => {
                  const recipe = RECIPES[rid];
                  const unlocked = save.unlockedRecipes.includes(rid);
                  const bestStars = save.recipeStars[rid] ?? 0;
                  const bestPct = save.recipeHighScores?.[rid] ?? 0;
                  const unlockPrice = getDiscountedCost(recipe.unlockCost, save.festivalId);
                  const canAfford = save.coins >= unlockPrice;
                  const safeCocoa = isSafeCocoaRecipe(recipe);

                  return (
                    <div
                      key={rid}
                      className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-2 transition ${
                        unlocked
                          ? 'bg-white border-[#D8C2A4] shadow-sm'
                          : 'bg-[#F8F3EC] border-[#EAE0D4] opacity-90'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-[#2B1D16] leading-tight truncate">
                              {recipe.name}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1">
                              <span className="px-1.5 py-0.5 rounded bg-[#E8F2EC] border border-[#B2CEBE] text-[10px] font-extrabold text-[#1E4738]">
                                {dietaryPrefs.dairyFree ? 'GF + DF' : 'GF'}
                              </span>
                              {safeCocoa && (
                                <span className="px-1.5 py-0.5 rounded bg-[#F5E8DA] border border-[#D4B494] text-[10px] font-extrabold text-[#4E2A1A]">
                                  Safe-Cocoa
                                </span>
                              )}
                              <span className="text-[11px] font-semibold text-[#6B4A37]">
                                {recipe.targetTemp}°C · {recipe.baseCoins}c
                              </span>
                            </div>
                          </div>
                          {unlocked && bestStars > 0 && (
                            <span className="font-mono-num text-[11px] font-bold text-[#9A6820] shrink-0">
                              {bestStars}★ · {bestPct}%
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs text-[#6B4A37] leading-snug">
                          {recipe.tagline}
                        </p>
                        <div className="mt-1.5 text-[11px] text-[#7A5440]">
                          {recipe.ingredients
                            .map(
                              (ing) =>
                                getDisplayIngredient(ing, {
                                  glutenFree: true,
                                  dairyFree: dietaryPrefs.dairyFree,
                                  safeFlour: dietaryPrefs.safeFlour,
                                  dairyFreeBase: dietaryPrefs.dairyFreeBase,
                                  chocolateOption: dietaryPrefs.chocolateOption,
                                }).shortLabel
                            )
                            .join(' · ')}
                        </div>
                      </div>

                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateDietaryPrefs?.({ glutenFree: true });
                            onBakeRecipe(rid);
                            onClose();
                          }}
                          className="w-full min-h-[42px] rounded-xl bg-[#254B41] hover:bg-[#1E3D35] text-[#FFFBF5] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Bake {dietaryPrefs.dairyFree ? 'GF + DF' : 'Gluten-Free'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford || !onUnlockRecipe}
                          onClick={() => onUnlockRecipe?.(rid, recipe.unlockCost)}
                          className={`w-full min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                            canAfford && onUnlockRecipe
                              ? 'bg-[#C85A32] hover:bg-[#B44D27] text-white cursor-pointer'
                              : 'bg-[#EADFD1] text-[#8A6D5B] cursor-not-allowed'
                          }`}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Unlock for {unlockPrice}c</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : tab === 'recipes' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {classicRecipes.map((rid) => {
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
