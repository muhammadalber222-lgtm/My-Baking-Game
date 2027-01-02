import { INGREDIENTS } from './recipes';
import {
  ChocolateOptionId,
  DairyFreeBaseId,
  DietaryPreferences,
  DietaryRequirement,
  FrostingId,
  IngredientDef,
  IngredientId,
  RecipeDef,
  RecipeId,
  SafeFlourId,
  ToppingId,
} from './types';

export const GF_SPECIALTY_RECIPE_IDS: RecipeId[] = [
  'gf_almond_sponge',
  'gf_chocolate_torte',
  'gf_dark_cocoa_brownie',
  'gf_berry_galette',
  'gf_coconut_cupcake',
];

export const DEFAULT_UNLOCKED_GF_RECIPES: RecipeId[] = [
  'gf_almond_sponge',
  'gf_chocolate_torte',
];

export interface SafeFlourMeta {
  id: SafeFlourId;
  name: string;
  shortLabel: string;
  canvasBadge: string;
  note: string;
}

export const SAFE_FLOURS: Record<SafeFlourId, SafeFlourMeta> = {
  almond: {
    id: 'almond',
    name: 'Almond Flour',
    shortLabel: 'Almond',
    canvasBadge: 'ALMOND FLR',
    note: 'Celiac-safe · tender & nutty crumb',
  },
  rice: {
    id: 'rice',
    name: 'Sweet Rice Flour',
    shortLabel: 'Rice',
    canvasBadge: 'RICE FLOUR',
    note: 'Celiac-safe · light & silky sponge',
  },
  coconut: {
    id: 'coconut',
    name: 'Coconut Flour',
    shortLabel: 'Coconut',
    canvasBadge: 'COCO FLR',
    note: 'Celiac-safe · fragrant & naturally sweet',
  },
  chickpea: {
    id: 'chickpea',
    name: 'Chickpea Flour',
    shortLabel: 'Chickpea',
    canvasBadge: 'CHICKPEA',
    note: 'Celiac-safe · rich golden structure',
  },
  gf_oat: {
    id: 'gf_oat',
    name: 'Certified GF Oat Flour',
    shortLabel: 'GF Oat',
    canvasBadge: 'GF OAT FLR',
    note: 'Purity-protocol oats · soft bake',
  },
};

export const SAFE_FLOUR_ORDER: SafeFlourId[] = [
  'almond',
  'rice',
  'coconut',
  'chickpea',
  'gf_oat',
];

export interface DairyFreeBaseMeta {
  id: DairyFreeBaseId;
  name: string;
  shortLabel: string;
  canvasBadge: string;
  note: string;
}

export const DAIRY_FREE_BASES: Record<DairyFreeBaseId, DairyFreeBaseMeta> = {
  oat_milk: {
    id: 'oat_milk',
    name: 'Oat Milk',
    shortLabel: 'Oat Milk',
    canvasBadge: 'OAT MILK',
    note: 'Lactose-free · creamy pour',
  },
  coconut_cream: {
    id: 'coconut_cream',
    name: 'Coconut Cream',
    shortLabel: 'Coco Cream',
    canvasBadge: 'COCO CRM',
    note: 'Lactose-free · rich whip & ganache',
  },
  almond_milk: {
    id: 'almond_milk',
    name: 'Almond Milk',
    shortLabel: 'Almond Milk',
    canvasBadge: 'ALMD MILK',
    note: 'Lactose-free · light & smooth',
  },
  plant_butter: {
    id: 'plant_butter',
    name: 'Plant Butter',
    shortLabel: 'Plant Butter',
    canvasBadge: 'PLANT BTR',
    note: 'Lactose-free · golden pastry finish',
  },
};

export const DAIRY_FREE_BASE_ORDER: DairyFreeBaseId[] = [
  'oat_milk',
  'coconut_cream',
  'almond_milk',
  'plant_butter',
];

export type ChocolateSafetyTier = 'safe_cocoa' | 'dairy_lactose' | 'cross_contact_risk';

export interface ChocolateOptionMeta {
  id: ChocolateOptionId;
  name: string;
  shortLabel: string;
  canvasBadge: string;
  tier: ChocolateSafetyTier;
  tagLabel: string;
  isGlutenFreeSafe: boolean;
  isDairyFreeSafe: boolean;
  gentleHint: string;
}

export const CHOCOLATE_OPTIONS: Record<ChocolateOptionId, ChocolateOptionMeta> = {
  pure_cocoa: {
    id: 'pure_cocoa',
    name: 'Pure Cocoa Powder',
    shortLabel: 'Pure Cocoa',
    canvasBadge: 'PURE COCOA',
    tier: 'safe_cocoa',
    tagLabel: 'GF + DF Safe',
    isGlutenFreeSafe: true,
    isDairyFreeSafe: true,
    gentleHint: '100% pure unsweetened cocoa — naturally celiac-safe & dairy-free.',
  },
  cert_gf_dark: {
    id: 'cert_gf_dark',
    name: 'Certified GF Dark Choc',
    shortLabel: 'Cert. GF Dark',
    canvasBadge: 'GF DARK',
    tier: 'safe_cocoa',
    tagLabel: 'GF + DF Safe',
    isGlutenFreeSafe: true,
    isDairyFreeSafe: true,
    gentleHint: 'Certified gluten-free dark chocolate with zero milk solids or whey.',
  },
  milk_choc: {
    id: 'milk_choc',
    name: 'Milk Chocolate',
    shortLabel: 'Milk Choc',
    canvasBadge: 'MILK CHOC',
    tier: 'dairy_lactose',
    tagLabel: 'Dairy / Lactose',
    isGlutenFreeSafe: true,
    isDairyFreeSafe: false,
    gentleHint:
      'Contains milk solids & lactose — swap to Pure Cocoa Powder or Certified GF Dark Chocolate for GF + DF orders.',
  },
  white_choc: {
    id: 'white_choc',
    name: 'White Chocolate',
    shortLabel: 'White Choc',
    canvasBadge: 'WHITE CHOC',
    tier: 'dairy_lactose',
    tagLabel: 'Dairy / Lactose',
    isGlutenFreeSafe: true,
    isDairyFreeSafe: false,
    gentleHint:
      'Made with milk powder & dairy solids — swap to Pure Cocoa or Certified GF Dark Chocolate for lactose-free bakes.',
  },
  malt_unlabeled: {
    id: 'malt_unlabeled',
    name: 'Malt / Unlabeled Choc',
    shortLabel: 'Malt / Unlab.',
    canvasBadge: 'MALT RISK',
    tier: 'cross_contact_risk',
    tagLabel: 'Cross-Contact Risk',
    isGlutenFreeSafe: false,
    isDairyFreeSafe: false,
    gentleHint:
      'May contain barley malt or shared wheat lines — swap to Pure Cocoa Powder or Certified GF Dark Chocolate for celiac safety.',
  },
};

export const CHOCOLATE_OPTION_ORDER: ChocolateOptionId[] = [
  'pure_cocoa',
  'cert_gf_dark',
  'milk_choc',
  'white_choc',
  'malt_unlabeled',
];

export function isSafeCocoaOption(id?: ChocolateOptionId): boolean {
  return id === 'pure_cocoa' || id === 'cert_gf_dark';
}

export function isGlutenFreeSpecialtyRecipe(recipeId: RecipeId): boolean {
  return GF_SPECIALTY_RECIPE_IDS.includes(recipeId);
}

export function isSafeCocoaRecipe(recipe: RecipeDef): boolean {
  return Boolean(
    recipe.usesSafeCocoa ||
      (recipe.isGlutenFreeSpecialty &&
        (recipe.ingredients.includes('cocoa') || recipe.defaultFrosting === 'chocolate'))
  );
}

export function orderInvolvesChocolate(
  recipe: RecipeDef,
  frostingId: FrostingId,
  toppings: { id: ToppingId }[]
): boolean {
  return (
    recipe.ingredients.includes('cocoa') ||
    frostingId === 'chocolate' ||
    toppings.some((t) => t.id === 'choco_chips')
  );
}

export function getDietaryRequirementLabel(req?: DietaryRequirement): string {
  if (req === 'gf_df') return 'GF + Dairy-Free';
  if (req === 'gluten_free') return 'Gluten-Free';
  return 'Classic';
}

export function getDietaryShortCode(req?: DietaryRequirement): string | null {
  if (req === 'gf_df') return 'GF + DF';
  if (req === 'gluten_free') return 'GF';
  return null;
}

export function getChocolateSwapHint(
  chocolateOption: ChocolateOptionId,
  context: { glutenFree: boolean; dairyFree: boolean }
): { severity: 'safe' | 'dairy' | 'risk'; message: string } {
  const meta = CHOCOLATE_OPTIONS[chocolateOption] ?? CHOCOLATE_OPTIONS.pure_cocoa;
  if (meta.tier === 'cross_contact_risk') {
    return {
      severity: 'risk',
      message: context.glutenFree
        ? 'Cross-Contact Risk: Malt/unlabeled chocolate can carry gluten. Swap to Pure Cocoa or Cert. GF Dark.'
        : 'Unlabeled or malt chocolate may carry wheat cross-contact.',
    };
  }
  if (meta.tier === 'dairy_lactose') {
    return {
      severity: 'dairy',
      message: context.dairyFree
        ? `${meta.name} has dairy/lactose — gently swap to Pure Cocoa Powder or Cert. GF Dark Chocolate.`
        : `${meta.name} contains dairy/lactose (okay for GF Only, swap for GF + DF).`,
    };
  }
  return {
    severity: 'safe',
    message: `${meta.name} — certified celiac-safe & dairy-free (no milk solids/whey).`,
  };
}

export interface DecorDietaryBadge {
  label: string;
  tone: 'safe' | 'dairy' | 'risk';
}

export function getFrostingDietaryBadge(
  frostingId: FrostingId,
  prefs: { glutenFree: boolean; dairyFree: boolean; chocolateOption: ChocolateOptionId }
): DecorDietaryBadge | null {
  if (!prefs.glutenFree && !prefs.dairyFree) return null;
  if (frostingId === 'chocolate') {
    const choc = CHOCOLATE_OPTIONS[prefs.chocolateOption] ?? CHOCOLATE_OPTIONS.pure_cocoa;
    if (choc.tier === 'safe_cocoa') {
      return { label: 'Safe-Cocoa', tone: 'safe' };
    }
    if (choc.tier === 'cross_contact_risk') {
      return { label: 'Risk', tone: 'risk' };
    }
    return prefs.dairyFree
      ? { label: 'Dairy', tone: 'dairy' }
      : { label: 'GF · Dairy', tone: 'dairy' };
  }
  if (prefs.dairyFree && (frostingId === 'vanilla' || frostingId === 'caramel')) {
    return { label: 'Plant', tone: 'safe' };
  }
  return null;
}

export function getToppingDietaryBadge(
  toppingId: ToppingId,
  prefs: { glutenFree: boolean; dairyFree: boolean; chocolateOption: ChocolateOptionId }
): DecorDietaryBadge | null {
  if (!prefs.glutenFree && !prefs.dairyFree) return null;
  if (toppingId === 'choco_chips') {
    const choc = CHOCOLATE_OPTIONS[prefs.chocolateOption] ?? CHOCOLATE_OPTIONS.pure_cocoa;
    if (choc.tier === 'safe_cocoa') return { label: 'Safe-Cocoa', tone: 'safe' };
    if (choc.tier === 'cross_contact_risk') return { label: 'Risk', tone: 'risk' };
    return { label: 'Dairy', tone: 'dairy' };
  }
  return null;
}

export interface DisplayIngredientMeta {
  id: IngredientId;
  name: string;
  shortLabel: string;
  canvasBadge: string;
  swappedFor: 'none' | 'gf' | 'df' | 'safe_cocoa' | 'dairy_warn' | 'risk_warn';
  color: string;
  accentColor: string;
  actionHint: string;
}

/**
 * Returns the allergen-swapped display metadata for an ingredient while keeping
 * its underlying IngredientId intact for drag physics and recipe checks.
 */
export function getDisplayIngredient(
  id: IngredientId,
  prefs: {
    glutenFree: boolean;
    dairyFree: boolean;
    safeFlour?: SafeFlourId;
    dairyFreeBase?: DairyFreeBaseId;
    chocolateOption?: ChocolateOptionId;
  }
): DisplayIngredientMeta {
  const base: IngredientDef = INGREDIENTS[id];
  const flourMeta = SAFE_FLOURS[prefs.safeFlour ?? 'almond'] ?? SAFE_FLOURS.almond;
  const dfBase = prefs.dairyFreeBase ?? 'oat_milk';
  const chocMeta =
    CHOCOLATE_OPTIONS[prefs.chocolateOption ?? 'pure_cocoa'] ?? CHOCOLATE_OPTIONS.pure_cocoa;

  if (prefs.glutenFree && id === 'flour') {
    return {
      id,
      name: flourMeta.name,
      shortLabel: flourMeta.shortLabel,
      canvasBadge: flourMeta.canvasBadge,
      swappedFor: 'gf',
      color: '#EFE4CC',
      accentColor: '#2F6B57',
      actionHint: `Sift celiac-safe ${flourMeta.name.toLowerCase()} into bowl`,
    };
  }
  if (prefs.glutenFree && id === 'baking_powder') {
    return {
      id,
      name: 'GF Baking Powder',
      shortLabel: 'GF B.Pwd',
      canvasBadge: 'GF B.PWD',
      swappedFor: 'gf',
      color: '#F8F5EE',
      accentColor: '#2F6B57',
      actionHint: 'Scoop certified gluten-free baking powder',
    };
  }
  if (id === 'cocoa' && (prefs.glutenFree || prefs.dairyFree)) {
    if (chocMeta.tier === 'safe_cocoa') {
      return {
        id,
        name: chocMeta.name,
        shortLabel: chocMeta.shortLabel,
        canvasBadge: chocMeta.canvasBadge,
        swappedFor: 'safe_cocoa',
        color: '#4F2D1F',
        accentColor: '#2F6B57',
        actionHint: `Add ${chocMeta.name} (GF + Dairy-Free safe, zero milk solids)`,
      };
    }
    if (chocMeta.tier === 'cross_contact_risk') {
      return {
        id,
        name: `${chocMeta.name} (Risk)`,
        shortLabel: 'Malt Risk',
        canvasBadge: 'MALT RISK',
        swappedFor: 'risk_warn',
        color: '#6E4A39',
        accentColor: '#B45309',
        actionHint: 'Cross-contact risk — swap to Pure Cocoa or Cert. GF Dark',
      };
    }
    return {
      id,
      name: `${chocMeta.name} (Dairy)`,
      shortLabel: chocMeta.shortLabel,
      canvasBadge: chocMeta.canvasBadge,
      swappedFor: 'dairy_warn',
      color: chocMeta.id === 'white_choc' ? '#F6ECD8' : '#7A4E38',
      accentColor: '#B45309',
      actionHint: 'Contains dairy/lactose — swap to Pure Cocoa or Cert. GF Dark for GF+DF',
    };
  }
  if (prefs.dairyFree && id === 'milk') {
    const isAlmond = dfBase === 'almond_milk';
    return {
      id,
      name: isAlmond ? 'Almond Milk' : 'Oat Milk',
      shortLabel: isAlmond ? 'Almond Milk' : 'Oat Milk',
      canvasBadge: isAlmond ? 'ALMD MILK' : 'OAT MILK',
      swappedFor: 'df',
      color: '#F5EFE2',
      accentColor: '#4E7A5D',
      actionHint: `Pour lactose-free ${isAlmond ? 'almond milk' : 'oat milk'} into bowl`,
    };
  }
  if (prefs.dairyFree && id === 'butter') {
    return {
      id,
      name: 'Plant Butter',
      shortLabel: 'Plant Btr',
      canvasBadge: 'PLANT BTR',
      swappedFor: 'df',
      color: '#F5DF96',
      accentColor: '#7A8B3C',
      actionHint: 'Drop dairy-free plant butter into the bowl',
    };
  }
  if (prefs.dairyFree && id === 'cream') {
    return {
      id,
      name: 'Coconut Cream',
      shortLabel: 'Coco Cream',
      canvasBadge: 'COCO CRM',
      swappedFor: 'df',
      color: '#FAF6EE',
      accentColor: '#3B6D5F',
      actionHint: 'Pour rich lactose-free coconut cream into bowl',
    };
  }
  return {
    id,
    name: base.name,
    shortLabel: base.shortLabel,
    canvasBadge: base.shortLabel.toUpperCase(),
    swappedFor: 'none',
    color: base.color,
    accentColor: base.accentColor,
    actionHint: base.actionHint,
  };
}

export interface DietaryEvaluationResult {
  requested: DietaryRequirement;
  usedGlutenFree: boolean;
  usedDairyFree: boolean;
  cleanPanVerified: boolean;
  usedSafeCocoa: boolean;
  matched: boolean;
  bonusCoins: number;
  scoreDelta: number;
  summaryLabel: string | null;
  gentleFeedback: string | null;
}

/**
 * Evaluates allergen-safe prep (including chocolate safety & clean pan check)
 * with encouraging, gentle swap guidance on mismatches.
 */
export function evaluateDietaryPrep(
  requested: DietaryRequirement,
  usedGlutenFree: boolean,
  usedDairyFree: boolean,
  cleanPanVerified: boolean,
  customerName: string,
  chocolateContext?: {
    hasChocolate: boolean;
    chocolateOption: ChocolateOptionId;
  }
): DietaryEvaluationResult {
  const hasChoc = Boolean(chocolateContext?.hasChocolate);
  const chocOpt: ChocolateOptionId = chocolateContext?.chocolateOption ?? 'pure_cocoa';
  const chocMeta = CHOCOLATE_OPTIONS[chocOpt] ?? CHOCOLATE_OPTIONS.pure_cocoa;
  const usedSafeCocoa = hasChoc && chocMeta.tier === 'safe_cocoa';

  if (requested === 'standard') {
    if (usedGlutenFree && cleanPanVerified) {
      const cocoaExtra = usedSafeCocoa ? 4 : 0;
      const bonus = (usedDairyFree ? 8 : 5) + cocoaExtra;
      return {
        requested,
        usedGlutenFree,
        usedDairyFree,
        cleanPanVerified,
        usedSafeCocoa,
        matched: true,
        bonusCoins: bonus,
        scoreDelta: 2,
        summaryLabel: usedSafeCocoa
          ? `Safe-Cocoa GF Craft (+${bonus}c)`
          : usedDairyFree
          ? `GF + Dairy-Free Craft (+${bonus}c)`
          : `Gluten-Free Craft (+${bonus}c)`,
        gentleFeedback: null,
      };
    }
    return {
      requested,
      usedGlutenFree,
      usedDairyFree,
      cleanPanVerified,
      usedSafeCocoa: false,
      matched: true,
      bonusCoins: 0,
      scoreDelta: 0,
      summaryLabel: null,
      gentleFeedback: null,
    };
  }

  const needsDf = requested === 'gf_df';
  const gfOk = usedGlutenFree;
  const dfOk = !needsDf || usedDairyFree;
  const panOk = cleanPanVerified;
  const chocGlutenRisk = hasChoc && !chocMeta.isGlutenFreeSafe;
  const chocDairyMismatch = hasChoc && needsDf && !chocMeta.isDairyFreeSafe;
  const chocOk = !chocGlutenRisk && !chocDairyMismatch;

  if (gfOk && dfOk && panOk && chocOk) {
    const baseBonus = needsDf ? 24 : 18;
    const safeCocoaExtra = usedSafeCocoa ? 6 : 0;
    const bonusCoins = baseBonus + safeCocoaExtra;
    return {
      requested,
      usedGlutenFree,
      usedDairyFree,
      cleanPanVerified,
      usedSafeCocoa,
      matched: true,
      bonusCoins,
      scoreDelta: usedSafeCocoa ? 5 : 4,
      summaryLabel: usedSafeCocoa
        ? `Safe-Cocoa ${needsDf ? 'GF + DF' : 'GF'} (+${bonusCoins}c)`
        : needsDf
        ? `Celiac + Dairy-Free Safe (+${bonusCoins}c)`
        : `Celiac-Safe Gluten-Free (+${bonusCoins}c)`,
      gentleFeedback: null,
    };
  }

  // Gentle, specific swap guidance without harsh failure
  const missingParts: string[] = [];
  if (!gfOk) missingParts.push('swap flour to a safe GF flour (Almond, Rice, Coconut, Chickpea, or GF Oat)');
  if (!dfOk) missingParts.push('toggle Dairy-Free (Oat/Almond Milk, Coconut Cream, Plant Butter)');
  if (chocGlutenRisk) {
    missingParts.push(
      'swap Malt/Unlabeled Chocolate (cross-contact risk) to Pure Cocoa Powder or Certified GF Dark Chocolate'
    );
  } else if (chocDairyMismatch) {
    missingParts.push(
      `swap ${chocMeta.name} (dairy/lactose) to Pure Cocoa Powder or Certified GF Dark Chocolate`
    );
  }
  if (!panOk) missingParts.push('tap Clean Pan to prevent cross-contact');

  const labelNeeded = needsDf ? 'Gluten-Free + Dairy-Free' : 'Gluten-Free';
  const gentlePenalty = !gfOk || chocGlutenRisk ? -5 : !dfOk || chocDairyMismatch ? -4 : -3;

  return {
    requested,
    usedGlutenFree,
    usedDairyFree,
    cleanPanVerified,
    usedSafeCocoa: false,
    matched: false,
    bonusCoins: 0,
    scoreDelta: gentlePenalty,
    summaryLabel: chocGlutenRisk
      ? 'Chocolate Cross-Contact Hint'
      : chocDairyMismatch
      ? 'Dairy Chocolate Swap Hint'
      : !panOk && gfOk && dfOk
      ? 'Missed Clean Pan Check'
      : `${labelNeeded} Swap Hint`,
    gentleFeedback: `Gentle swap tip: ${customerName} asked for ${labelNeeded}. Next time, ${missingParts.join(' and ')} to earn the Allergen-Safe Bonus!`,
  };
}

export function createDefaultDietaryPrefs(): DietaryPreferences {
  return {
    glutenFree: false,
    dairyFree: false,
    safeFlour: 'almond',
    dairyFreeBase: 'oat_milk',
    chocolateOption: 'pure_cocoa',
  };
}
