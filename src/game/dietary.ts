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

export interface IngredientLabelCard {
  id: IngredientId;
  title: string;
  subtitle: string;
  statusBadge: string;
  statusTone: 'safe' | 'dairy' | 'risk' | 'neutral';
  ingredientsLine: string;
  safetyNote: string;
  quickSwapAction?: 'use_gf_flour' | 'use_df_base' | 'use_safe_cocoa';
  quickSwapLabel?: string;
}

/**
 * Returns a realistic, compact pantry package label card for tapping or
 * long-pressing ingredients during Prep & Mix without cluttering the canvas.
 */
export function getIngredientLabelCard(
  id: IngredientId,
  prefs: {
    glutenFree: boolean;
    dairyFree: boolean;
    safeFlour?: SafeFlourId;
    dairyFreeBase?: DairyFreeBaseId;
    chocolateOption?: ChocolateOptionId;
  }
): IngredientLabelCard {
  const safeFlour = SAFE_FLOURS[prefs.safeFlour ?? 'almond'] ?? SAFE_FLOURS.almond;
  const chocOpt =
    CHOCOLATE_OPTIONS[prefs.chocolateOption ?? 'pure_cocoa'] ?? CHOCOLATE_OPTIONS.pure_cocoa;
  const dfBase = prefs.dairyFreeBase ?? 'oat_milk';

  if (id === 'flour') {
    if (prefs.glutenFree) {
      return {
        id,
        title: safeFlour.name,
        subtitle: 'Dedicated Celiac-Safe Mill',
        statusBadge: 'Certified GF',
        statusTone: 'safe',
        ingredientsLine: `Ingredients: 100% ${safeFlour.name}, processed in a dedicated gluten-free facility (<10 ppm).`,
        safetyNote: safeFlour.note + ' · Pair with Clean Pan check for full cross-contact safety.',
      };
    }
    return {
      id,
      title: 'Classic Wheat Cake Flour',
      subtitle: 'Contains Wheat Gluten',
      statusBadge: 'Contains Gluten',
      statusTone: 'risk',
      ingredientsLine: 'Ingredients: Enriched bleached wheat flour (gluten).',
      safetyNote: 'Not safe for celiac or GF guests. Swap to Almond, Rice, Coconut, Chickpea, or Certified GF Oat flour.',
      quickSwapAction: 'use_gf_flour',
      quickSwapLabel: 'Swap to Safe GF Flour',
    };
  }

  if (id === 'cocoa') {
    if (!prefs.glutenFree && !prefs.dairyFree) {
      return {
        id,
        title: 'Classic Dutch Cocoa',
        subtitle: 'Standard Bakery Cocoa Tin',
        statusBadge: 'Pure Cocoa · GF/DF',
        statusTone: 'safe',
        ingredientsLine: 'Ingredients: Unsweetened Dutch-process cocoa powder (no milk solids, no barley malt).',
        safetyNote: 'Always verify certified gluten-free labeling for celiac bakes and avoid malt-flavored chocolate.',
      };
    }
    if (chocOpt.tier === 'safe_cocoa') {
      return {
        id,
        title: chocOpt.name,
        subtitle: 'Celiac & Lactose-Free Approved',
        statusBadge: 'Certified GF · Safe-Cocoa',
        statusTone: 'safe',
        ingredientsLine:
          chocOpt.id === 'pure_cocoa'
            ? 'Ingredients: 100% pure unsweetened cocoa powder. Zero dairy, zero wheat, zero barley malt.'
            : 'Ingredients: Cocoa mass, cocoa butter, cane sugar. Certified GF · Zero milk solids or whey.',
        safetyNote: chocOpt.gentleHint,
      };
    }
    if (chocOpt.tier === 'cross_contact_risk') {
      return {
        id,
        title: 'Malt / Unlabeled Chocolate',
        subtitle: 'Shared Equipment & Barley Malt Warning',
        statusBadge: 'Barley Malt / Cross-Contact Risk',
        statusTone: 'risk',
        ingredientsLine: 'Ingredients: Cocoa, sugar, barley malt extract. Made on shared wheat & dairy lines.',
        safetyNote: chocOpt.gentleHint,
        quickSwapAction: 'use_safe_cocoa',
        quickSwapLabel: 'Swap to Pure Cocoa',
      };
    }
    return {
      id,
      title: chocOpt.name,
      subtitle: 'Dairy Solids / Whey Warning',
      statusBadge: 'Contains Milk / Lactose',
      statusTone: 'dairy',
      ingredientsLine:
        chocOpt.id === 'white_choc'
          ? 'Ingredients: Cocoa butter, whole milk powder (lactose), sugar, soy lecithin.'
          : 'Ingredients: Sugar, cocoa butter, milk solids, whey powder (dairy/lactose).',
      safetyNote: chocOpt.gentleHint,
      quickSwapAction: 'use_safe_cocoa',
      quickSwapLabel: 'Swap to Cert. GF Dark',
    };
  }

  if (id === 'milk') {
    if (prefs.dairyFree) {
      const isAlmond = dfBase === 'almond_milk';
      return {
        id,
        title: isAlmond ? 'Unsweetened Almond Milk' : 'Certified GF Oat Milk',
        subtitle: 'Plant-Based · Lactose-Free',
        statusBadge: 'Dairy-Free · Certified GF',
        statusTone: 'safe',
        ingredientsLine: isAlmond
          ? 'Ingredients: Filtered water, roasted almonds, sea salt. 100% lactose-free.'
          : 'Ingredients: Filtered water, purity-protocol GF oats, sunflower oil. 100% lactose-free.',
        safetyNote: 'Silky plant milk swap safe for lactose-intolerant & GF+DF orders.',
      };
    }
    return {
      id,
      title: 'Farm Whole Milk',
      subtitle: 'Traditional Dairy Carton',
      statusBadge: 'Contains Milk / Lactose',
      statusTone: 'dairy',
      ingredientsLine: 'Ingredients: Grade A pasteurized cow’s milk (contains lactose & casein).',
      safetyNote: 'Naturally gluten-free, but swap to Oat Milk or Almond Milk for GF + Dairy-Free guests.',
      quickSwapAction: 'use_df_base',
      quickSwapLabel: 'Swap to Oat Milk',
    };
  }

  if (id === 'butter') {
    if (prefs.dairyFree) {
      return {
        id,
        title: 'Plant-Based Bakery Butter',
        subtitle: 'Cultured Coconut & Olive Oil Blend',
        statusBadge: 'Dairy-Free · Certified GF',
        statusTone: 'safe',
        ingredientsLine: 'Ingredients: Coconut oil, olive oil, sea salt, natural plant cultures. Zero lactose.',
        safetyNote: 'Bakes rich and golden without dairy solids or whey.',
      };
    }
    return {
      id,
      title: 'Sweet Creamery Butter',
      subtitle: 'Traditional Dairy Block',
      statusBadge: 'Contains Milk / Lactose',
      statusTone: 'dairy',
      ingredientsLine: 'Ingredients: Pasteurized sweet cream (milk), pinch of sea salt.',
      safetyNote: 'Swap to Plant Butter when preparing Dairy-Free / GF + DF orders.',
      quickSwapAction: 'use_df_base',
      quickSwapLabel: 'Swap to Plant Butter',
    };
  }

  if (id === 'cream') {
    if (prefs.dairyFree) {
      return {
        id,
        title: 'Whipped Coconut Cream',
        subtitle: 'Rich Plant Whipping Base',
        statusBadge: 'Dairy-Free · Certified GF',
        statusTone: 'safe',
        ingredientsLine: 'Ingredients: Organic pressed coconut cream, filtered water. Zero dairy or gluten.',
        safetyNote: 'Whips light and velvety for lactose-free tarts, cakes, and ganache.',
      };
    }
    return {
      id,
      title: 'Heavy Whipping Cream',
      subtitle: 'Traditional Dairy Cream',
      statusBadge: 'Contains Milk / Lactose',
      statusTone: 'dairy',
      ingredientsLine: 'Ingredients: Heavy dairy cream (contains lactose).',
      safetyNote: 'Swap to Coconut Cream for lactose-free / GF + DF guests.',
      quickSwapAction: 'use_df_base',
      quickSwapLabel: 'Swap to Coconut Cream',
    };
  }

  if (id === 'baking_powder') {
    if (prefs.glutenFree) {
      return {
        id,
        title: 'Certified GF Baking Powder',
        subtitle: 'Cornstarch-Based Leavener',
        statusBadge: 'Certified GF',
        statusTone: 'safe',
        ingredientsLine: 'Ingredients: Baking soda, non-GMO cornstarch, cream of tartar (no wheat starch).',
        safetyNote: 'Tested gluten-free for an airy, reliable rise.',
      };
    }
    return {
      id,
      title: 'Standard Baking Powder',
      subtitle: 'Check Starch Source for GF',
      statusBadge: 'Check Label for GF',
      statusTone: 'neutral',
      ingredientsLine: 'Ingredients: Sodium bicarbonate, acid salts, starch.',
      safetyNote: 'Turn on GF Flour mode to switch automatically to Certified GF Baking Powder.',
      quickSwapAction: 'use_gf_flour',
      quickSwapLabel: 'Switch to GF Mode',
    };
  }

  const base = INGREDIENTS[id];
  return {
    id,
    title: base.name,
    subtitle: 'Naturally Allergen-Friendly Pantry Staple',
    statusBadge: 'Naturally GF & DF',
    statusTone: 'safe',
    ingredientsLine: `Ingredients: 100% pure ${base.name.toLowerCase()} — no wheat gluten or dairy lactose.`,
    safetyNote: base.actionHint,
  };
}

/**
 * Generates warm, authentic celiac & lactose-intolerant customer thank-you quotes
 * when a special dietary order is served safely.
 */
export function getGenuineDietaryThankYouNote(
  customerName: string,
  recipeName: string,
  requested: DietaryRequirement,
  usedSafeCocoa: boolean
): string {
  const first = customerName.split(' ')[0] || customerName;
  const seed = Math.abs(
    (customerName.length * 13 + recipeName.length * 7 + (usedSafeCocoa ? 5 : 1)) % 4
  );

  if (usedSafeCocoa && requested === 'gf_df') {
    const notes = [
      `Pure cocoa, zero dairy, and a sealed GF box—${first} can finally enjoy real chocolate cake without a single worry!`,
      `No milk solids, no barley malt, and spotless utensils! This ${recipeName} tastes like pure joy.`,
      `Seeing "Sealed · GF + DF" with safe dark cocoa made my whole week—thank you for truly caring!`,
      `Rich, fudgy, and 100% celiac & lactose-safe! Best bakery in town for real allergy care.`,
    ];
    return notes[seed];
  }

  if (requested === 'gf_df') {
    const notes = [
      `I haven't had a ${recipeName} this soft since going gluten- and dairy-free—thank you for keeping the pan spotless!`,
      `Seeing that Sealed · GF + DF sticker gave me instant peace of mind. Every bite was cloud-soft!`,
      `Zero wheat, zero lactose, and zero compromise on flavor—you really understand allergy-safe baking!`,
      `My stomach and my sweet tooth are both smiling! Thank you for the plant-milk swap and clean station.`,
    ];
    return notes[seed];
  }

  const gfNotes = [
    `I haven't tasted a ${recipeName} this tender since my celiac diagnosis—thank you for checking the clean pan!`,
    `That Sealed · Gluten-Free sticker means everything to someone with celiac. Safe, warm, and delicious!`,
    `Zero cross-contact and melt-in-your-mouth crumb—I’m telling my whole gluten-free community about Fafa Bakery!`,
    `Finally a bakery that treats gluten-free with real craft and care. Worth every single crumb!`,
  ];
  return gfNotes[seed];
}

export const COMFORT_MOOD_RECIPE_IDS: RecipeId[] = [
  'chocolate_fudge',
  'gf_chocolate_torte',
  'gf_dark_cocoa_brownie',
  'caramel_pudding',
  'dry_pound_cake',
  'chocolate_muffin',
  'tiramisu_gateau',
  'gingerbread_spice',
  'caramel_tart',
  'gf_almond_sponge',
];

export function pickMoodNudgedRecipe(
  unlockedRecipes: RecipeId[],
  moodTime: 'sunny_morning' | 'golden_evening' | 'cozy_rainy'
): RecipeId {
  const pool = unlockedRecipes.length > 0 ? unlockedRecipes : (['vanilla_cupcake'] as RecipeId[]);
  if (moodTime === 'cozy_rainy' || moodTime === 'golden_evening') {
    const comfortUnlocked = pool.filter((id) => COMFORT_MOOD_RECIPE_IDS.includes(id));
    // Gentle 55% preference nudge toward warm comfort bakes during Rainy / Golden Evening moods
    if (comfortUnlocked.length > 0 && Math.random() < 0.55) {
      return comfortUnlocked[Math.floor(Math.random() * comfortUnlocked.length)];
    }
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

