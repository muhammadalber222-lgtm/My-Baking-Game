import {
  DailyProgressReport,
  HiredStaffState,
  PetOrder,
  PetRecipeId,
  PetSpecies,
  SaveData,
  StaffRoleId,
} from './types';
import { drawUniquePetName } from './nameManager';

// =============================================================================
// PET TREATS COUNTER — 5 SEPARATE PET-SAFE RECIPES
// =============================================================================
export interface PetRecipeDef {
  id: PetRecipeId;
  name: string;
  shortName: string;
  species: PetSpecies;
  speciesLabel: string;
  description: string;
  prepTapsNeeded: number;
  baseCoins: number;
  affectionBonus: number;
  unlockCost: number;
  colorPrimary: string;
  colorAccent: string;
}

export const PET_RECIPES: Record<PetRecipeId, PetRecipeDef> = {
  puppy_peanut_biscuits: {
    id: 'puppy_peanut_biscuits',
    name: 'Puppy Peanut Biscuits',
    shortName: 'Peanut Bone',
    species: 'puppy',
    speciesLabel: 'Puppies',
    description: 'Crunchy oat & xylitol-free peanut butter bone biscuits.',
    prepTapsNeeded: 3,
    baseCoins: 24,
    affectionBonus: 12,
    unlockCost: 0,
    colorPrimary: '#D99B5E',
    colorAccent: '#FDE68A',
  },
  kitty_tuna_bites: {
    id: 'kitty_tuna_bites',
    name: 'Kitty Tuna Bites',
    shortName: 'Tuna Bites',
    species: 'kitten',
    speciesLabel: 'Kittens',
    description: 'Savory fish-shaped baked salmon & tuna nibbles.',
    prepTapsNeeded: 3,
    baseCoins: 28,
    affectionBonus: 14,
    unlockCost: 0,
    colorPrimary: '#F59E8B',
    colorAccent: '#FECDD3',
  },
  bunny_carrot_muffins: {
    id: 'bunny_carrot_muffins',
    name: 'Bunny Carrot Muffins',
    shortName: 'Carrot Muffin',
    species: 'bunny',
    speciesLabel: 'Bunnies',
    description: 'Wholesome grated-carrot & timothy-oat mini muffins.',
    prepTapsNeeded: 4,
    baseCoins: 36,
    affectionBonus: 18,
    unlockCost: 75,
    colorPrimary: '#F97316',
    colorAccent: '#86EFAC',
  },
  bird_seed_bars: {
    id: 'bird_seed_bars',
    name: 'Bird Seed Bars',
    shortName: 'Seed Bar',
    species: 'bird',
    speciesLabel: 'Songbirds',
    description: 'Crunchy millet, sunflower & flax seed perch bars.',
    prepTapsNeeded: 4,
    baseCoins: 42,
    affectionBonus: 22,
    unlockCost: 110,
    colorPrimary: '#EAB308',
    colorAccent: '#FEF08A',
  },
  hamster_berry_puffs: {
    id: 'hamster_berry_puffs',
    name: 'Hamster Berry Puffs',
    shortName: 'Berry Puffs',
    species: 'hamster',
    speciesLabel: 'Hamsters',
    description: 'Bite-sized baked oat & wild berry cheek-pouch puffs.',
    prepTapsNeeded: 4,
    baseCoins: 48,
    affectionBonus: 26,
    unlockCost: 145,
    colorPrimary: '#EC4899',
    colorAccent: '#FBCFE8',
  },
};

export const PET_RECIPE_ORDER: PetRecipeId[] = [
  'puppy_peanut_biscuits',
  'kitty_tuna_bites',
  'bunny_carrot_muffins',
  'bird_seed_bars',
  'hamster_berry_puffs',
];

export const DEFAULT_UNLOCKED_PET_RECIPES: PetRecipeId[] = [
  'puppy_peanut_biscuits',
  'kitty_tuna_bites',
];

const PET_CUSTOMER_ROSTER: Record<
  PetSpecies,
  Array<{ name: string; furColor: string; accentColor: string }>
> = {
  puppy: [
    { name: 'Barnaby', furColor: '#D9A05B', accentColor: '#DC2626' },
    { name: 'Waffles', furColor: '#C58547', accentColor: '#2563EB' },
    { name: 'Biscuit', furColor: '#E8C594', accentColor: '#16A34A' },
  ],
  kitten: [
    { name: 'Mochi', furColor: '#F6E7D8', accentColor: '#EC4899' },
    { name: 'Cleo', furColor: '#9CA3AF', accentColor: '#7C3AED' },
    { name: 'Ginger', furColor: '#EA8C44', accentColor: '#0D9488' },
  ],
  bunny: [
    { name: 'Clover', furColor: '#F5EFE6', accentColor: '#16A34A' },
    { name: 'Cinnamon', furColor: '#C89B7B', accentColor: '#D94668' },
  ],
  bird: [
    { name: 'Sunny', furColor: '#FACC15', accentColor: '#0284C7' },
    { name: 'Kiwi', furColor: '#4ADE80', accentColor: '#F97316' },
  ],
  hamster: [
    { name: 'Pip', furColor: '#E4A86B', accentColor: '#F43F5E' },
    { name: 'Nugget', furColor: '#D49A6A', accentColor: '#EAB308' },
  ],
};

let petOrderSeq = 1;

export function generatePetOrder(
  unlockedPetRecipes: PetRecipeId[],
  excludePetNames?: Iterable<string>
): PetOrder {
  const pool =
    unlockedPetRecipes.length > 0 ? unlockedPetRecipes : DEFAULT_UNLOCKED_PET_RECIPES;
  const recipeId = pool[Math.floor(Math.random() * pool.length)];
  const recipe = PET_RECIPES[recipeId];
  const roster = PET_CUSTOMER_ROSTER[recipe.species];
  const pet = roster[Math.floor(Math.random() * roster.length)];
  const uniquePetName = drawUniquePetName(recipe.species, excludePetNames);
  const maxPatienceSec = 42 + Math.floor(Math.random() * 14);

  return {
    id: `pet-${Date.now()}-${petOrderSeq++}`,
    petName: uniquePetName,
    species: recipe.species,
    recipeId,
    patienceSec: maxPatienceSec,
    maxPatienceSec,
    prepProgress: 0,
    rewardCoins: recipe.baseCoins,
    affectionBonus: recipe.affectionBonus,
    furColor: pet.furColor,
    accentColor: pet.accentColor,
  };
}

// =============================================================================
// PROGRESSIVE STAFF HIRING & MANAGEMENT
// =============================================================================
export interface StaffMemberDef {
  id: StaffRoleId;
  name: string;
  roleTitle: string;
  gender: 'male' | 'female';
  voicePitchOffset: number;
  description: string;
  allRounderNote: string;
  hireCostCoins: number;
  minStarsRequired: number;
  upgradeCosts: [number, number, number]; // Lv1->2, Lv2->3, Lv3->4
  levelBenefits: [string, string, string, string];
  nextDeltas: [string, string, string];
  shirtColor: string;
  apronColor: string;
  hatColor: string;
}

export const STAFF_ROSTER: Record<StaffRoleId, StaffMemberDef> = {
  salesman: {
    id: 'salesman',
    name: 'Leo',
    roleTitle: 'Salesman / Counter Clerk',
    gender: 'male',
    voicePitchOffset: 0.03,
    description:
      'Greets guests at the front counter, slows customer patience drain, and auto-collects extra tips.',
    allRounderNote: 'Cross-trained in mixing, oven timing, decorating, writing & pet treats.',
    hireCostCoins: 85,
    minStarsRequired: 0,
    upgradeCosts: [110, 170, 260],
    levelBenefits: [
      '-15% patience drain · +8 auto-tip coins · All-Station Assist',
      '-28% patience drain · +15 auto-tip coins · Faster Assist',
      '-40% patience drain · +24 auto-tip coins · Rapid Assist',
      '-50% patience drain · +34 auto-tip coins · Master Host Assist',
    ],
    nextDeltas: [
      '-13% more patience drain · +7c auto-tip',
      '-12% more patience drain · +9c auto-tip',
      '-10% more patience drain · +10c auto-tip',
    ],
    shirtColor: '#2563EB',
    apronColor: '#F8FAFC',
    hatColor: '#1E40AF',
  },
  pet_attendant: {
    id: 'pet_attendant',
    name: 'Maya',
    roleTitle: 'Pet Counter Attendant',
    gender: 'female',
    voicePitchOffset: 0.06,
    description:
      'Staffs the Pet Treats Counter, takes pet orders, and automatically preps & serves pet treats!',
    allRounderNote: 'Also trained to jump into mixing, baking, frosting & cake writing anytime.',
    hireCostCoins: 110,
    minStarsRequired: 3,
    upgradeCosts: [130, 195, 290],
    levelBenefits: [
      'Auto-preps pet treats at 1× speed · +10% pet tips',
      'Auto-preps pet treats at 1.6× speed · +25% pet tips',
      'Auto-preps pet treats at 2.3× speed · +45% pet tips',
      'Auto-preps pet treats at 3.1× speed · +70% pet tips · +1 ♥',
    ],
    nextDeltas: [
      '+0.6× auto-prep speed · +15% pet tips',
      '+0.7× auto-prep speed · +20% pet tips',
      '+0.8× auto-prep speed · +25% pet tips · +1 ♥',
    ],
    shirtColor: '#16A34A',
    apronColor: '#ECFDF5',
    hatColor: '#15803D',
  },
  assistant_baker: {
    id: 'assistant_baker',
    name: 'Nora',
    roleTitle: 'Assistant Baker / Prep Chef',
    gender: 'female',
    voicePitchOffset: -0.02,
    description:
      'Works beside your electric mixer & oven to speed up mixing and widen your oven sweet spot.',
    allRounderNote: 'Handles prep, batter pouring, oven temp/door, decorating & pet orders.',
    hireCostCoins: 140,
    minStarsRequired: 6,
    upgradeCosts: [155, 230, 340],
    levelBenefits: [
      '+25% mix & +14% bake speed · +4% Golden zone',
      '+50% mix & +28% bake speed · +8% Golden zone',
      '+80% mix & +42% bake speed · +12% Golden zone',
      '+115% mix & +56% bake speed · +16% Golden zone',
    ],
    nextDeltas: [
      '+25% mix · +14% bake · +4% Golden zone',
      '+30% mix · +14% bake · +4% Golden zone',
      '+35% mix · +14% bake · +4% Golden zone',
    ],
    shirtColor: '#D94668',
    apronColor: '#FFF5F7',
    hatColor: '#FFFFFF',
  },
  shift_manager: {
    id: 'shift_manager',
    name: 'Henri',
    roleTitle: 'Shift Manager',
    gender: 'male',
    voicePitchOffset: -0.06,
    description:
      'Coordinates the whole bakery team, supercharging Combo/Fever coins and overall shift efficiency.',
    allRounderNote: 'Master all-rounder: tracks daily reports & steps into any kitchen station.',
    hireCostCoins: 200,
    minStarsRequired: 12,
    upgradeCosts: [210, 300, 420],
    levelBenefits: [
      '+15% shift coin efficiency · +20% Fever bonus',
      '+30% shift coin efficiency · +40% Fever bonus',
      '+45% shift coin efficiency · +65% Fever bonus',
      '+60% shift coin efficiency · +90% Fever bonus',
    ],
    nextDeltas: [
      '+15% shift coins · +20% Fever bonus',
      '+15% shift coins · +25% Fever bonus',
      '+15% shift coins · +25% Fever bonus',
    ],
    shirtColor: '#7C3AED',
    apronColor: '#FAF5FF',
    hatColor: '#5B21B6',
  },
};

export const STAFF_ROLE_ORDER: StaffRoleId[] = [
  'salesman',
  'pet_attendant',
  'assistant_baker',
  'shift_manager',
];

export function createDefaultStaff(): Record<StaffRoleId, HiredStaffState> {
  return {
    salesman: { hired: false, level: 1, active: true },
    pet_attendant: { hired: false, level: 1, active: true },
    assistant_baker: { hired: false, level: 1, active: true },
    shift_manager: { hired: false, level: 1, active: true },
  };
}

export function getStaffChatDialogue(
  roleId: StaffRoleId,
  save: SaveData
): { chefLine: string; staffLine: string } {
  const r: DailyProgressReport = save.dailyReport;
  const st = save.staff[roleId];
  const onDutyNote = st.active ? 'ready at every station' : 'currently on break—toggle me on whenever you need a hand';

  switch (roleId) {
    case 'salesman':
      return {
        chefLine: `Hey Leo! How's the front counter and today's rush going?`,
        staffLine: `All smooth, Chef Fafa! We've served ${r.ordersServed} bakery orders and earned ${r.coinsEarned} coins today, with ${r.callsAnswered} phone orders handled. I'm ${onDutyNote}—just tap Team Help anytime for mixing, oven, or piping!`,
      };
    case 'pet_attendant':
      return {
        chefLine: `Hi Maya! How are our furry guests and the Pet Counter doing today?`,
        staffLine: `Tail wags everywhere, Chef! We served ${r.petOrdersServed} pet treats today and ${save.petOrdersServed} overall. I'm ${onDutyNote}—I can also jump into baking, frosting, or cake writing whenever you call me!`,
      };
    case 'assistant_baker':
      return {
        chefLine: `Nora, how's the kitchen prep and oven timing looking today?`,
        staffLine: `Everything's prepped and spotless, Chef Fafa! Today we hit ${r.perfectOrders} perfect Golden bakes and used ${r.staffAssistsUsed} team assists. I'm ${onDutyNote}—just tap Team Help and I'll mix, pour, bake, or decorate for you!`,
      };
    case 'shift_manager':
      return {
        chefLine: `Henri, give me our live shift check-in across Fafa Bakery!`,
        staffLine: `Reporting in, Chef! Today's total: ${r.ordersServed} pastries, ${r.petOrdersServed} pet treats, ${r.vipOrders} VIPs, and ${r.coinsEarned} coins. Daily goal is at ${save.dailyChallenge.progress}/${save.dailyChallenge.target}. I'm ${onDutyNote}!`,
      };
  }
}

export function getDailyTeamBriefing(save: SaveData): {
  chefLine: string;
  spokesperson: StaffMemberDef;
  teamLine: string;
} {
  const r = save.dailyReport;
  const hiredIds = STAFF_ROLE_ORDER.filter((id) => save.staff[id]?.hired);
  const preferredOrder: StaffRoleId[] = ['shift_manager', 'salesman', 'assistant_baker', 'pet_attendant'];
  const leadId = preferredOrder.find((id) => hiredIds.includes(id)) ?? 'salesman';
  const spokesperson = STAFF_ROSTER[leadId];

  const chefLine = `Team huddle! Give me today's full Fafa Bakery progress report.`;

  if (hiredIds.length === 0) {
    return {
      chefLine,
      spokesperson,
      teamLine: `Today's log: ${r.ordersServed} orders served, ${r.perfectOrders} perfect bakes, ${r.petOrdersServed} pet treats, and ${r.coinsEarned} coins earned. Daily goal: ${save.dailyChallenge.progress} of ${save.dailyChallenge.target}. Hire any staff member to help across every kitchen task!`,
    };
  }

  const activeNames = hiredIds
    .filter((id) => save.staff[id].active)
    .map((id) => STAFF_ROSTER[id].name);
  const rosterSummary =
    activeNames.length > 0
      ? `${activeNames.join(', ')} are on duty and cross-trained for every station.`
      : `Your team is currently on break—switch them ON for instant kitchen help.`;

  const teamLine = `Chef Fafa, here is today's report: ${r.ordersServed} bakery orders (${r.perfectOrders} perfect, ${r.vipOrders} VIP), ${r.petOrdersServed} pet treats, and ${r.coinsEarned} coins earned! Daily mission is ${save.dailyChallenge.progress}/${save.dailyChallenge.target}. ${rosterSummary}`;

  return { chefLine, spokesperson, teamLine };
}
