import {
  CustomerOrder,
  CustomerProfile,
  DietaryRequirement,
  FrostingDef,
  FrostingId,
  IngredientDef,
  IngredientId,
  InscriptionInkId,
  LevelDef,
  RecipeDef,
  RecipeId,
  RequiredTopping,
  ToppingDef,
  ToppingId,
  VenueId,
} from './types';
import { getVenueForLevel } from './worlds';
import { assignUniqueCustomerIdentity, dedupeLabels, isReservedStaffName } from './nameManager';

export interface InscriptionInkDef {
  id: InscriptionInkId;
  name: string;
  color: string;
  highlight: string;
  shadow: string;
}

export const INSCRIPTION_INKS: Record<InscriptionInkId, InscriptionInkDef> = {
  chocolate: {
    id: 'chocolate',
    name: 'Dark Chocolate',
    color: '#3D1E12',
    highlight: '#73422D',
    shadow: '#1D0D07',
  },
  white_icing: {
    id: 'white_icing',
    name: 'Royal White',
    color: '#FFFDF8',
    highlight: '#FFFFFF',
    shadow: '#C7B8A2',
  },
  berry_pink: {
    id: 'berry_pink',
    name: 'Berry Rose',
    color: '#C2255C',
    highlight: '#F783AC',
    shadow: '#7E1238',
  },
  gold: {
    id: 'gold',
    name: 'Gold Shimmer',
    color: '#C98A24',
    highlight: '#FCE38A',
    shadow: '#7C4F0D',
  },
  matcha: {
    id: 'matcha',
    name: 'Pistachio',
    color: '#3B7A4A',
    highlight: '#8CE09C',
    shadow: '#1F4729',
  },
};

export const INSCRIPTION_INK_ORDER: InscriptionInkId[] = [
  'chocolate',
  'white_icing',
  'berry_pink',
  'gold',
  'matcha',
];

export const PRESET_INSCRIPTIONS: string[] = [
  'Happy Birthday',
  'Happy Anniversary',
  'Best Wishes',
  'Love You',
  'Congrats!',
  'Happy Eid',
  'Thank You',
];

export const INGREDIENTS: Record<IngredientId, IngredientDef> = {
  flour: {
    id: 'flour',
    name: 'Cake Flour',
    shortLabel: 'Flour',
    color: '#F7EFE3',
    accentColor: '#C97B53',
    actionHint: 'Drag over bowl to sift flour',
  },
  eggs: {
    id: 'eggs',
    name: 'Farm Eggs',
    shortLabel: 'Eggs',
    color: '#F2CFA6',
    accentColor: '#F59E0B',
    actionHint: 'Drag over bowl rim to crack eggs',
  },
  sugar: {
    id: 'sugar',
    name: 'Fine Sugar',
    shortLabel: 'Sugar',
    color: '#FFFFFF',
    accentColor: '#E17A94',
    actionHint: 'Drag over bowl to pour sugar',
  },
  milk: {
    id: 'milk',
    name: 'Whole Milk',
    shortLabel: 'Milk',
    color: '#F6FAFF',
    accentColor: '#4A8BC2',
    actionHint: 'Tilt carton over bowl to pour milk',
  },
  butter: {
    id: 'butter',
    name: 'Sweet Butter',
    shortLabel: 'Butter',
    color: '#FCE38A',
    accentColor: '#D99B26',
    actionHint: 'Drop butter into the bowl',
  },
  cocoa: {
    id: 'cocoa',
    name: 'Dutch Cocoa',
    shortLabel: 'Cocoa',
    color: '#5C3828',
    accentColor: '#8B5A3C',
    actionHint: 'Drag over bowl to dust cocoa',
  },
  vanilla: {
    id: 'vanilla',
    name: 'Vanilla Extract',
    shortLabel: 'Vanilla',
    color: '#7A3E18',
    accentColor: '#D97706',
    actionHint: 'Drop aromatic vanilla extract into bowl',
  },
  baking_powder: {
    id: 'baking_powder',
    name: 'Baking Powder',
    shortLabel: 'Baking Pwd',
    color: '#F8F5EE',
    accentColor: '#C93D3B',
    actionHint: 'Scoop baking powder for airy rise',
  },
  cream: {
    id: 'cream',
    name: 'Heavy Cream',
    shortLabel: 'Cream',
    color: '#FFF9EC',
    accentColor: '#2B6CB0',
    actionHint: 'Pour rich whipping cream into bowl',
  },
  berries: {
    id: 'berries',
    name: 'Fresh Berries',
    shortLabel: 'Berries',
    color: '#D62849',
    accentColor: '#4338CA',
    actionHint: 'Fold fresh crushed berries into batter',
  },
};

export const RECIPES: Record<RecipeId, RecipeDef> = {
  vanilla_cupcake: {
    id: 'vanilla_cupcake',
    name: 'Vanilla Cupcake',
    tagline: 'Fluffy Madagascar vanilla sponge baked in fluted cups',
    mold: 'cupcake_tin',
    moldLabel: 'Cupcake Tin',
    ingredients: ['flour', 'eggs', 'sugar', 'milk', 'butter', 'vanilla'],
    batterColorRaw: '#F8EED8',
    batterColorMixed: '#F9E4B0',
    bakedColorLight: '#F3D695',
    bakedColorPerfect: '#E4AC59',
    bakedColorDark: '#6B4226',
    targetTemp: 180,
    bakeDurationSec: 11,
    baseCoins: 36,
    baseXp: 25,
    unlockCost: 0,
    defaultFrosting: 'strawberry',
  },
  chocolate_fudge: {
    id: 'chocolate_fudge',
    name: 'Chocolate Fudge Cake',
    tagline: 'Velvety Dutch-process cocoa sponge with rich crumb',
    mold: 'round_pan',
    moldLabel: 'Round Cake Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'milk', 'butter', 'cocoa', 'baking_powder'],
    batterColorRaw: '#9A725B',
    batterColorMixed: '#5E3827',
    bakedColorLight: '#6F422D',
    bakedColorPerfect: '#4B281B',
    bakedColorDark: '#1F120D',
    targetTemp: 180,
    bakeDurationSec: 12,
    baseCoins: 46,
    baseXp: 32,
    unlockCost: 0,
    defaultFrosting: 'chocolate',
  },
  strawberry_tart: {
    id: 'strawberry_tart',
    name: 'Strawberry Tart',
    tagline: 'Crisp fluted butter pastry shell filled with berry custard',
    mold: 'tart_tin',
    moldLabel: 'Fluted Tart Tin',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'cream', 'berries'],
    batterColorRaw: '#F9E8DA',
    batterColorMixed: '#F2B8B0',
    bakedColorLight: '#F0CE9B',
    bakedColorPerfect: '#D9944B',
    bakedColorDark: '#5E351A',
    targetTemp: 200,
    bakeDurationSec: 10,
    baseCoins: 50,
    baseXp: 35,
    unlockCost: 0,
    defaultFrosting: 'vanilla',
  },
  sugar_cookies: {
    id: 'sugar_cookies',
    name: 'Sugar Cookies',
    tagline: 'Golden scalloped butter shortbread with vanilla bean',
    mold: 'cookie_sheet',
    moldLabel: 'Baking Sheet',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'vanilla'],
    batterColorRaw: '#FBF1DA',
    batterColorMixed: '#F5DFAC',
    bakedColorLight: '#F3D99C',
    bakedColorPerfect: '#DDA558',
    bakedColorDark: '#673D1E',
    targetTemp: 160,
    bakeDurationSec: 9,
    baseCoins: 42,
    baseXp: 28,
    unlockCost: 0,
    defaultFrosting: 'mint',
  },
  red_velvet: {
    id: 'red_velvet',
    name: 'Red Velvet Cake',
    tagline: 'Crimson cocoa buttermilk sponge with tangy cream cheese swirl',
    mold: 'round_pan',
    moldLabel: 'Round Cake Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'cocoa', 'cream', 'baking_powder'],
    batterColorRaw: '#B84A52',
    batterColorMixed: '#9E2A35',
    bakedColorLight: '#B13842',
    bakedColorPerfect: '#8E1D28',
    bakedColorDark: '#3E0D14',
    targetTemp: 180,
    bakeDurationSec: 12,
    baseCoins: 58,
    baseXp: 40,
    unlockCost: 0,
    defaultFrosting: 'vanilla',
  },
  lemon_meringue: {
    id: 'lemon_meringue',
    name: 'Lemon Meringue Tart',
    tagline: 'Zesty golden lemon curd baked inside a flaky tart crust',
    mold: 'tart_tin',
    moldLabel: 'Fluted Tart Tin',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'cream', 'vanilla'],
    batterColorRaw: '#FAF0B8',
    batterColorMixed: '#F7DF6E',
    bakedColorLight: '#F5DE7C',
    bakedColorPerfect: '#E5B942',
    bakedColorDark: '#735318',
    targetTemp: 160,
    bakeDurationSec: 10,
    baseCoins: 55,
    baseXp: 38,
    unlockCost: 0,
    defaultFrosting: 'lemon',
  },
  blueberry_velvet: {
    id: 'blueberry_velvet',
    name: 'Blueberry Velvet Cake',
    tagline: 'Tender buttermilk cake folded with wild mountain berries',
    mold: 'round_pan',
    moldLabel: 'Round Cake Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'milk', 'butter', 'berries', 'baking_powder'],
    batterColorRaw: '#E8E0F0',
    batterColorMixed: '#B098CE',
    bakedColorLight: '#C5B0D8',
    bakedColorPerfect: '#8F70B0',
    bakedColorDark: '#3A2B45',
    targetTemp: 180,
    bakeDurationSec: 12,
    baseCoins: 72,
    baseXp: 48,
    unlockCost: 65,
    defaultFrosting: 'vanilla',
  },
  caramel_tart: {
    id: 'caramel_tart',
    name: 'Salted Caramel Tart',
    tagline: 'Toasted cocoa-butter shell filled with silky caramel ganache',
    mold: 'tart_tin',
    moldLabel: 'Fluted Tart Tin',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'cocoa', 'cream'],
    batterColorRaw: '#D8B18B',
    batterColorMixed: '#B57B48',
    bakedColorLight: '#C78E54',
    bakedColorPerfect: '#9E612D',
    bakedColorDark: '#3F230F',
    targetTemp: 200,
    bakeDurationSec: 11,
    baseCoins: 86,
    baseXp: 55,
    unlockCost: 105,
    defaultFrosting: 'caramel',
  },
  matcha_cake: {
    id: 'matcha_cake',
    name: 'Matcha Green Tea Cake',
    tagline: 'Uji ceremonial green tea chiffon sponge with whipped cream',
    mold: 'round_pan',
    moldLabel: 'Round Cake Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'milk', 'cream', 'baking_powder', 'vanilla'],
    batterColorRaw: '#CBE0A8',
    batterColorMixed: '#84B064',
    bakedColorLight: '#9AC278',
    bakedColorPerfect: '#6D994F',
    bakedColorDark: '#2E4521',
    targetTemp: 160,
    bakeDurationSec: 11,
    baseCoins: 94,
    baseXp: 62,
    unlockCost: 145,
    defaultFrosting: 'matcha',
  },
  mango_cheesecake: {
    id: 'mango_cheesecake',
    name: 'Mango Cream Cupcake',
    tagline: 'Silky tropical mango cream cupcakes with airy vanilla crumb',
    mold: 'cupcake_tin',
    moldLabel: 'Cupcake Tin',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'cream', 'vanilla', 'baking_powder'],
    batterColorRaw: '#FDE5A8',
    batterColorMixed: '#F9BE52',
    bakedColorLight: '#FACB6C',
    bakedColorPerfect: '#E69A28',
    bakedColorDark: '#6E4212',
    targetTemp: 180,
    bakeDurationSec: 11,
    baseCoins: 108,
    baseXp: 70,
    unlockCost: 195,
    defaultFrosting: 'lemon',
  },
  caramel_pudding: {
    id: 'caramel_pudding',
    name: 'Caramel Crème Pudding',
    tagline: 'Silky baked vanilla custard pudding glazed with amber caramel',
    mold: 'tart_tin',
    moldLabel: 'Pudding Ramekin',
    ingredients: ['eggs', 'sugar', 'milk', 'cream', 'vanilla'],
    batterColorRaw: '#FDF3CF',
    batterColorMixed: '#FBE090',
    bakedColorLight: '#F9DB82',
    bakedColorPerfect: '#D99432',
    bakedColorDark: '#593010',
    targetTemp: 160,
    bakeDurationSec: 10,
    baseCoins: 48,
    baseXp: 34,
    unlockCost: 0,
    defaultFrosting: 'caramel',
  },
  dry_pound_cake: {
    id: 'dry_pound_cake',
    name: 'Classic Dry Tea Cake',
    tagline: 'Rich golden butter pound cake with crisp crust & tender tea crumb',
    mold: 'round_pan',
    moldLabel: 'Rectangular Loaf Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'baking_powder', 'vanilla'],
    batterColorRaw: '#F7E7C2',
    batterColorMixed: '#F0CE84',
    bakedColorLight: '#E8BC68',
    bakedColorPerfect: '#C98A3A',
    bakedColorDark: '#5C3414',
    targetTemp: 180,
    bakeDurationSec: 12,
    baseCoins: 44,
    baseXp: 30,
    unlockCost: 0,
    defaultFrosting: 'vanilla',
  },
  soft_sponge_cake: {
    id: 'soft_sponge_cake',
    name: 'Cloud Soft Sponge Cake',
    tagline: 'Pillow-soft, ultra-fluffy Japanese cotton sponge cake',
    mold: 'round_pan',
    moldLabel: 'Round Cake Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'milk', 'butter', 'baking_powder'],
    batterColorRaw: '#FFF7E2',
    batterColorMixed: '#FCE9B8',
    bakedColorLight: '#F7DC98',
    bakedColorPerfect: '#E6B25E',
    bakedColorDark: '#6B441C',
    targetTemp: 160,
    bakeDurationSec: 11,
    baseCoins: 50,
    baseXp: 35,
    unlockCost: 0,
    defaultFrosting: 'strawberry',
  },
  tres_leches_milk_cake: {
    id: 'tres_leches_milk_cake',
    name: 'Royal Milk Cake',
    tagline: 'Melt-in-your-mouth Tres Leches sponge soaked in sweet vanilla milk & cream',
    mold: 'round_pan',
    moldLabel: 'Round Cake Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'milk', 'cream', 'vanilla', 'baking_powder'],
    batterColorRaw: '#FFF8EA',
    batterColorMixed: '#FAEDC8',
    bakedColorLight: '#F7E1AB',
    bakedColorPerfect: '#E2B66A',
    bakedColorDark: '#694620',
    targetTemp: 180,
    bakeDurationSec: 11,
    baseCoins: 56,
    baseXp: 38,
    unlockCost: 0,
    unlockLevel: 1,
    venue: 'bakery_shop',
    defaultFrosting: 'vanilla',
  },
  butter_croissant: {
    id: 'butter_croissant',
    name: 'Golden Butter Croissant',
    tagline: 'Flaky French laminated pastry brushed with honeyed butter',
    mold: 'cookie_sheet',
    moldLabel: 'Pastry Sheet',
    ingredients: ['flour', 'butter', 'sugar', 'milk', 'eggs'],
    batterColorRaw: '#FBF0D6',
    batterColorMixed: '#F4DA9C',
    bakedColorLight: '#EFC97A',
    bakedColorPerfect: '#D58F3A',
    bakedColorDark: '#5A3114',
    targetTemp: 200,
    bakeDurationSec: 10,
    baseCoins: 54,
    baseXp: 38,
    unlockCost: 55,
    unlockLevel: 3,
    venue: 'bakery_shop',
    defaultFrosting: 'caramel',
  },
  chocolate_muffin: {
    id: 'chocolate_muffin',
    name: 'Double Choco Muffin',
    tagline: 'Tall bakery-domed dark cocoa muffins packed with melted chips',
    mold: 'cupcake_tin',
    moldLabel: 'Muffin Tin',
    ingredients: ['flour', 'eggs', 'sugar', 'cocoa', 'butter', 'milk', 'baking_powder'],
    batterColorRaw: '#7E543E',
    batterColorMixed: '#4A2B1D',
    bakedColorLight: '#5C3422',
    bakedColorPerfect: '#3D2014',
    bakedColorDark: '#1A0D08',
    targetTemp: 180,
    bakeDurationSec: 11,
    baseCoins: 62,
    baseXp: 42,
    unlockCost: 75,
    unlockLevel: 6,
    venue: 'bakery_shop',
    defaultFrosting: 'chocolate',
  },
  pistachio_rose_cake: {
    id: 'pistachio_rose_cake',
    name: 'Pistachio Rose Gateau',
    tagline: 'Fragrant Persian rosewater & roasted pistachio restaurant signature',
    mold: 'round_pan',
    moldLabel: 'Round Cake Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'cream', 'vanilla', 'baking_powder'],
    batterColorRaw: '#DCE8C4',
    batterColorMixed: '#A6C77E',
    bakedColorLight: '#B5CE8E',
    bakedColorPerfect: '#83A85A',
    bakedColorDark: '#3A4E24',
    targetTemp: 160,
    bakeDurationSec: 12,
    baseCoins: 116,
    baseXp: 76,
    unlockCost: 160,
    unlockLevel: 16,
    venue: 'grand_restaurant',
    defaultFrosting: 'strawberry',
  },
  tiramisu_gateau: {
    id: 'tiramisu_gateau',
    name: 'Espresso Tiramisu Cake',
    tagline: 'Italian mascarpone & espresso-soaked sponge dusted in fine cocoa',
    mold: 'round_pan',
    moldLabel: 'Round Cake Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'cocoa', 'cream', 'milk', 'vanilla'],
    batterColorRaw: '#E8D5BC',
    batterColorMixed: '#B98C62',
    bakedColorLight: '#C59A72',
    bakedColorPerfect: '#8E5E3B',
    bakedColorDark: '#3A2112',
    targetTemp: 180,
    bakeDurationSec: 12,
    baseCoins: 128,
    baseXp: 82,
    unlockCost: 210,
    unlockLevel: 20,
    venue: 'grand_restaurant',
    defaultFrosting: 'vanilla',
  },
  lotus_biscoff_cake: {
    id: 'lotus_biscoff_cake',
    name: 'Lotus Biscoff Crunch Cake',
    tagline: 'Spiced caramelized biscuit sponge swirled with golden cookie butter',
    mold: 'round_pan',
    moldLabel: 'Round Cake Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'cream', 'milk', 'baking_powder'],
    batterColorRaw: '#E5C398',
    batterColorMixed: '#C48A4E',
    bakedColorLight: '#D0995C',
    bakedColorPerfect: '#A8672B',
    bakedColorDark: '#47250D',
    targetTemp: 180,
    bakeDurationSec: 11,
    baseCoins: 138,
    baseXp: 88,
    unlockCost: 245,
    unlockLevel: 25,
    venue: 'grand_restaurant',
    defaultFrosting: 'caramel',
  },
  black_forest_cake: {
    id: 'black_forest_cake',
    name: 'Black Forest Cherry Cake',
    tagline: 'Rich dark chocolate layers crowned with whipped cream & cherries',
    mold: 'round_pan',
    moldLabel: 'Round Cake Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'cocoa', 'cream', 'berries', 'baking_powder'],
    batterColorRaw: '#6F4238',
    batterColorMixed: '#3E1F1A',
    bakedColorLight: '#522922',
    bakedColorPerfect: '#2E1410',
    bakedColorDark: '#120705',
    targetTemp: 180,
    bakeDurationSec: 12,
    baseCoins: 152,
    baseXp: 96,
    unlockCost: 280,
    unlockLevel: 31,
    venue: 'luxury_mall',
    defaultFrosting: 'vanilla',
  },
  gingerbread_spice: {
    id: 'gingerbread_spice',
    name: 'Festive Gingerbread Cake',
    tagline: 'Warm cinnamon-ginger holiday spice cake loved at every festival',
    mold: 'cookie_sheet',
    moldLabel: 'Festive Sheet',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'cocoa', 'vanilla'],
    batterColorRaw: '#C99668',
    batterColorMixed: '#9E6134',
    bakedColorLight: '#B0703E',
    bakedColorPerfect: '#82461D',
    bakedColorDark: '#361A0A',
    targetTemp: 180,
    bakeDurationSec: 10,
    baseCoins: 164,
    baseXp: 104,
    unlockCost: 310,
    unlockLevel: 36,
    venue: 'luxury_mall',
    defaultFrosting: 'vanilla',
  },
  royal_wedding_tier: {
    id: 'royal_wedding_tier',
    name: 'Royal Mall Celebration Cake',
    tagline: 'Showstopping flagship cream & berry tiered masterpiece for grand galas',
    mold: 'round_pan',
    moldLabel: 'Royal Tier Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'cream', 'vanilla', 'berries', 'baking_powder'],
    batterColorRaw: '#FFF5E8',
    batterColorMixed: '#FCE6C2',
    bakedColorLight: '#F7DAA6',
    bakedColorPerfect: '#E4B15C',
    bakedColorDark: '#6E4518',
    targetTemp: 160,
    bakeDurationSec: 13,
    baseCoins: 195,
    baseXp: 125,
    unlockCost: 380,
    unlockLevel: 41,
    venue: 'luxury_mall',
    defaultFrosting: 'strawberry',
  },
  gf_almond_sponge: {
    id: 'gf_almond_sponge',
    name: 'Almond-Rice Vanilla Sponge',
    tagline: 'Naturally gluten-free almond & sweet rice sponge — celiac-safe and cloud-soft',
    mold: 'round_pan',
    moldLabel: 'Clean GF Round Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'milk', 'butter', 'vanilla'],
    batterColorRaw: '#F6EBD4',
    batterColorMixed: '#F3DCAC',
    bakedColorLight: '#EED091',
    bakedColorPerfect: '#D99E4E',
    bakedColorDark: '#6A4121',
    targetTemp: 180,
    bakeDurationSec: 11,
    baseCoins: 52,
    baseXp: 36,
    unlockCost: 0,
    defaultFrosting: 'vanilla',
    isGlutenFreeSpecialty: true,
    naturallyDairyFriendly: true,
  },
  gf_chocolate_torte: {
    id: 'gf_chocolate_torte',
    name: 'Flourless Cocoa Torte',
    tagline: 'Velvety celiac-safe dark cocoa torte with silky plant-friendly finish',
    mold: 'round_pan',
    moldLabel: 'Clean GF Torte Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'cocoa', 'vanilla'],
    batterColorRaw: '#8D6652',
    batterColorMixed: '#512E1F',
    bakedColorLight: '#663B28',
    bakedColorPerfect: '#432216',
    bakedColorDark: '#1E110C',
    targetTemp: 160,
    bakeDurationSec: 12,
    baseCoins: 58,
    baseXp: 40,
    unlockCost: 0,
    defaultFrosting: 'chocolate',
    isGlutenFreeSpecialty: true,
    naturallyDairyFriendly: true,
    usesSafeCocoa: true,
  },
  gf_dark_cocoa_brownie: {
    id: 'gf_dark_cocoa_brownie',
    name: 'Cert. GF Dark Choc Brownie',
    tagline: 'Fudgy pure cocoa & certified GF dark chocolate bake — zero milk solids or wheat',
    mold: 'round_pan',
    moldLabel: 'Clean GF Brownie Pan',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'cocoa', 'vanilla'],
    batterColorRaw: '#7B513E',
    batterColorMixed: '#3E2015',
    bakedColorLight: '#583020',
    bakedColorPerfect: '#361A10',
    bakedColorDark: '#190C08',
    targetTemp: 180,
    bakeDurationSec: 11,
    baseCoins: 88,
    baseXp: 58,
    unlockCost: 110,
    defaultFrosting: 'chocolate',
    isGlutenFreeSpecialty: true,
    naturallyDairyFriendly: true,
    usesSafeCocoa: true,
  },
  gf_berry_galette: {
    id: 'gf_berry_galette',
    name: 'Buckwheat Berry Tart',
    tagline: 'Toasted gluten-free buckwheat & rice crust filled with ripe berries',
    mold: 'tart_tin',
    moldLabel: 'Clean GF Tart Tin',
    ingredients: ['flour', 'eggs', 'sugar', 'butter', 'cream', 'berries'],
    batterColorRaw: '#EEDAC6',
    batterColorMixed: '#E9B1A8',
    bakedColorLight: '#E2BE8E',
    bakedColorPerfect: '#C88443',
    bakedColorDark: '#593319',
    targetTemp: 180,
    bakeDurationSec: 11,
    baseCoins: 76,
    baseXp: 50,
    unlockCost: 95,
    defaultFrosting: 'strawberry',
    isGlutenFreeSpecialty: true,
    naturallyDairyFriendly: true,
  },
  gf_coconut_cupcake: {
    id: 'gf_coconut_cupcake',
    name: 'Coconut-Rice Cupcake',
    tagline: 'Fluffy gluten-free & dairy-free friendly coconut-rice cupcakes with citrus zest',
    mold: 'cupcake_tin',
    moldLabel: 'Clean GF Cupcake Tin',
    ingredients: ['flour', 'eggs', 'sugar', 'milk', 'butter', 'baking_powder'],
    batterColorRaw: '#FAF3E4',
    batterColorMixed: '#F6E7BE',
    bakedColorLight: '#F3D89A',
    bakedColorPerfect: '#DFAA58',
    bakedColorDark: '#6B4423',
    targetTemp: 180,
    bakeDurationSec: 10,
    baseCoins: 84,
    baseXp: 56,
    unlockCost: 120,
    defaultFrosting: 'lemon',
    isGlutenFreeSpecialty: true,
    naturallyDairyFriendly: true,
  },
};

export const RECIPE_ORDER: RecipeId[] = [
  'vanilla_cupcake',
  'chocolate_fudge',
  'caramel_pudding',
  'dry_pound_cake',
  'soft_sponge_cake',
  'tres_leches_milk_cake',
  'strawberry_tart',
  'sugar_cookies',
  'red_velvet',
  'lemon_meringue',
  'butter_croissant',
  'chocolate_muffin',
  'blueberry_velvet',
  'caramel_tart',
  'matcha_cake',
  'mango_cheesecake',
  'pistachio_rose_cake',
  'tiramisu_gateau',
  'lotus_biscoff_cake',
  'black_forest_cake',
  'gingerbread_spice',
  'royal_wedding_tier',
  'gf_almond_sponge',
  'gf_chocolate_torte',
  'gf_dark_cocoa_brownie',
  'gf_berry_galette',
  'gf_coconut_cupcake',
];

export const FROSTINGS: Record<FrostingId, FrostingDef> = {
  strawberry: {
    id: 'strawberry',
    name: 'Pink Strawberry',
    color: '#F48FB1',
    highlight: '#FFD1E1',
    shadow: '#C2597E',
  },
  chocolate: {
    id: 'chocolate',
    name: 'Chocolate Ganache',
    color: '#5D3525',
    highlight: '#84503B',
    shadow: '#381D13',
  },
  vanilla: {
    id: 'vanilla',
    name: 'Vanilla Cream',
    color: '#FFF6E6',
    highlight: '#FFFFFF',
    shadow: '#DECBA9',
  },
  mint: {
    id: 'mint',
    name: 'Cool Mint',
    color: '#7DD3B0',
    highlight: '#C2F2DF',
    shadow: '#4A9C7B',
  },
  lemon: {
    id: 'lemon',
    name: 'Lemon Zest',
    color: '#FBE073',
    highlight: '#FFF4B8',
    shadow: '#D1A62C',
  },
  matcha: {
    id: 'matcha',
    name: 'Matcha Cream',
    color: '#88B968',
    highlight: '#C5E4AE',
    shadow: '#537D3B',
  },
  caramel: {
    id: 'caramel',
    name: 'Salted Caramel',
    color: '#D28A42',
    highlight: '#F4BE7C',
    shadow: '#94551B',
  },
};

export const FROSTING_ORDER: FrostingId[] = [
  'strawberry',
  'chocolate',
  'vanilla',
  'mint',
  'lemon',
  'matcha',
  'caramel',
];

export const TOPPINGS: Record<ToppingId, ToppingDef> = {
  strawberry: {
    id: 'strawberry',
    name: 'Fresh Strawberries',
    shortName: 'Strawberry',
    color: '#E13B56',
    radius: 17,
  },
  cherry: {
    id: 'cherry',
    name: 'Maraschino Cherries',
    shortName: 'Cherry',
    color: '#C81D37',
    radius: 13,
  },
  blueberry: {
    id: 'blueberry',
    name: 'Wild Blueberries',
    shortName: 'Blueberry',
    color: '#3B4F9E',
    radius: 13,
  },
  sprinkles: {
    id: 'sprinkles',
    name: 'Rainbow Sprinkles',
    shortName: 'Sprinkles',
    color: '#F59E0B',
    radius: 22,
  },
  choco_chips: {
    id: 'choco_chips',
    name: 'Chocolate Chips',
    shortName: 'Choco Chips',
    color: '#4B2B1C',
    radius: 15,
  },
  macaron: {
    id: 'macaron',
    name: 'French Macarons',
    shortName: 'Macaron',
    color: '#EC8FB2',
    radius: 17,
  },
  mint_leaf: {
    id: 'mint_leaf',
    name: 'Fresh Mint Leaves',
    shortName: 'Mint Leaf',
    color: '#2F8F5B',
    radius: 15,
  },
  candle: {
    id: 'candle',
    name: 'Birthday Candles',
    shortName: 'Candle',
    color: '#F26B8A',
    radius: 16,
  },
};

export const TOPPING_ORDER: ToppingId[] = [
  'strawberry',
  'cherry',
  'blueberry',
  'sprinkles',
  'choco_chips',
  'macaron',
  'mint_leaf',
  'candle',
];

export const CUSTOMERS: CustomerProfile[] = [
  {
    name: 'Clara',
    title: 'Florist Next Door',
    gender: 'female',
    ageGroup: 'young',
    faceShape: 'oval',
    skinColor: '#F3C9AA',
    hairColor: '#5B3420',
    eyeColor: '#4E6E4E',
    lipColor: '#C56B6C',
    hairStyle: 'bun',
    accessory: 'earrings',
    outfitColor: '#4E7C68',
    accentColor: '#F3D8A8',
    greeting: 'Good morning! Could you bake something fresh for my shop tea?',
  },
  {
    name: 'Mateo',
    title: 'Violin Student',
    gender: 'male',
    ageGroup: 'young',
    faceShape: 'angular',
    skinColor: '#D69E76',
    hairColor: '#241B18',
    eyeColor: '#4A3122',
    lipColor: '#AD6B5B',
    hairStyle: 'curly',
    accessory: 'scarf',
    outfitColor: '#3A5A78',
    accentColor: '#D96B52',
    greeting: 'I just finished rehearsal and I am craving a warm, fresh bake!',
  },
  {
    name: 'Grandpa Arthur',
    title: 'Retired Clockmaker',
    gender: 'male',
    ageGroup: 'senior',
    faceShape: 'angular',
    beard: 'full',
    skinColor: '#EDCCB4',
    hairColor: '#CFCAC4',
    eyeColor: '#536D7E',
    lipColor: '#B57B72',
    hairStyle: 'silver_wave',
    accessory: 'glasses',
    outfitColor: '#5D4B3C',
    accentColor: '#E5D3B3',
    greeting: 'Ah, nothing beats a warm dry tea cake or soft sponge with afternoon tea!',
  },
  {
    name: 'Grandma Mei',
    title: 'Neighborhood Grandmother',
    gender: 'female',
    ageGroup: 'senior',
    faceShape: 'round',
    skinColor: '#EAC6AA',
    hairColor: '#D8D4CE',
    eyeColor: '#3A2B22',
    lipColor: '#B66F72',
    hairStyle: 'bun',
    accessory: 'earrings',
    outfitColor: '#6D5475',
    accentColor: '#F6E3CE',
    greeting: 'Hello dear! Bake it nice and gentle—my grandkids love your sweets!',
  },
  {
    name: 'Little Leo',
    title: 'Curious 7-Year-Old',
    gender: 'male',
    ageGroup: 'child',
    faceShape: 'round',
    freckles: true,
    skinColor: '#F6CFAF',
    hairColor: '#7B4A27',
    eyeColor: '#4A728A',
    lipColor: '#C87B75',
    hairStyle: 'short_messy',
    accessory: 'none',
    outfitColor: '#3B78A6',
    accentColor: '#FACC15',
    greeting: 'Whoa, it smells SO good in here! Can I have extra yummy frosting please?!',
  },
  {
    name: 'Little Maya',
    title: 'Cupcake Fan (Age 8)',
    gender: 'female',
    ageGroup: 'child',
    faceShape: 'round',
    freckles: true,
    skinColor: '#C98E66',
    hairColor: '#231714',
    eyeColor: '#3C2418',
    lipColor: '#BC646B',
    hairStyle: 'pigtails',
    accessory: 'none',
    outfitColor: '#C95674',
    accentColor: '#FCE7F3',
    greeting: 'Hi baker! Make it super pretty and sweet like a fairytale cake!',
  },
  {
    name: 'Sam & Zara',
    title: 'Young Café Date Couple',
    gender: 'male',
    ageGroup: 'young',
    faceShape: 'angular',
    skinColor: '#DFB08C',
    hairColor: '#2A1D17',
    eyeColor: '#3F2A1D',
    lipColor: '#AF6F62',
    hairStyle: 'short_messy',
    accessory: 'none',
    outfitColor: '#3F5C4E',
    accentColor: '#EDE0CC',
    greeting: 'We are celebrating our anniversary! One special cake to share for two, please!',
    partner: {
      name: 'Zara',
      title: 'Young Café Date Couple',
      gender: 'female',
      ageGroup: 'young',
      faceShape: 'oval',
      skinColor: '#C88D63',
      hairColor: '#1E1412',
      eyeColor: '#3B2519',
      lipColor: '#BD5565',
      hairStyle: 'bob',
      accessory: 'earrings',
      outfitColor: '#8B3A52',
      accentColor: '#FCE7D6',
      greeting: '',
    },
  },
  {
    name: 'Daniel & Hannah',
    title: 'Newlywed Couple',
    gender: 'male',
    ageGroup: 'young',
    faceShape: 'oval',
    skinColor: '#F0C7A8',
    hairColor: '#664128',
    eyeColor: '#486855',
    lipColor: '#B57266',
    hairStyle: 'bob',
    accessory: 'scarf',
    outfitColor: '#46586B',
    accentColor: '#E5B267',
    greeting: 'We walked past your window and had to stop in together for dessert!',
    partner: {
      name: 'Hannah',
      title: 'Newlywed Couple',
      gender: 'female',
      ageGroup: 'young',
      faceShape: 'round',
      skinColor: '#F8D8C2',
      hairColor: '#9A542E',
      eyeColor: '#4E6B84',
      lipColor: '#C7616D',
      hairStyle: 'beret',
      accessory: 'earrings',
      outfitColor: '#9C4D40',
      accentColor: '#FFF0DC',
      greeting: '',
    },
  },
  {
    name: 'Amélie',
    title: 'Bookshop Owner',
    gender: 'female',
    ageGroup: 'young',
    faceShape: 'oval',
    skinColor: '#F8D6BF',
    hairColor: '#8B3E26',
    eyeColor: '#4D6B82',
    lipColor: '#C45B6A',
    hairStyle: 'beret',
    accessory: 'glasses',
    outfitColor: '#8B3E52',
    accentColor: '#F7E7CE',
    greeting: 'Bonjour! Do you have time to craft this order just right?',
  },
  {
    name: 'Kenji',
    title: 'Tea Sommelier',
    gender: 'male',
    ageGroup: 'young',
    faceShape: 'angular',
    skinColor: '#EBC2A1',
    hairColor: '#1E1E24',
    eyeColor: '#2E231D',
    lipColor: '#B57468',
    hairStyle: 'bob',
    accessory: 'glasses',
    outfitColor: '#59634A',
    accentColor: '#E8D5B7',
    greeting: 'Something lightly frosted would pair wonderfully with freshly steeped tea.',
  },
  {
    name: 'Nora',
    title: 'Birthday Host',
    gender: 'female',
    ageGroup: 'young',
    faceShape: 'round',
    skinColor: '#A96E4B',
    hairColor: '#1F1614',
    eyeColor: '#3A2318',
    lipColor: '#9E4B52',
    hairStyle: 'curly',
    accessory: 'earrings',
    outfitColor: '#B55B3D',
    accentColor: '#FCE38A',
    greeting: 'We are celebrating tonight! Please make it extra pretty!',
  },
  {
    name: 'Aisha',
    title: 'Interior Architect',
    gender: 'female',
    ageGroup: 'young',
    faceShape: 'oval',
    skinColor: '#C88D63',
    hairColor: '#1C1412',
    eyeColor: '#3D271B',
    lipColor: '#AD5A5C',
    hairStyle: 'bun',
    accessory: 'scarf',
    outfitColor: '#3C596E',
    accentColor: '#F4B6C2',
    greeting: 'I love watching you bake from the café seats — one specialty order please!',
  },
  {
    name: 'Lucas',
    title: 'Café Photographer',
    gender: 'male',
    ageGroup: 'young',
    faceShape: 'angular',
    skinColor: '#EFC6A7',
    hairColor: '#6D452B',
    eyeColor: '#4B6958',
    lipColor: '#B87467',
    hairStyle: 'bob',
    accessory: 'none',
    outfitColor: '#5C463A',
    accentColor: '#E5B267',
    greeting: 'Your pastries always look magazine-ready! Bake me your finest.',
  },
  {
    name: 'Fatima',
    title: 'Boutique Fashion Designer',
    gender: 'female',
    ageGroup: 'young',
    faceShape: 'oval',
    skinColor: '#DDA982',
    hairColor: '#1F1512',
    eyeColor: '#3B2316',
    lipColor: '#C25B68',
    hairStyle: 'hijab',
    accessory: 'earrings',
    outfitColor: '#1E6E5C',
    accentColor: '#F3D49B',
    greeting: 'Salam Chef! I waited happily in the lounge—could you craft this beauty for my family?',
  },
  {
    name: 'Rohan',
    title: 'City Architect',
    gender: 'male',
    ageGroup: 'young',
    faceShape: 'angular',
    beard: 'full',
    skinColor: '#BC8158',
    hairColor: '#1B1513',
    eyeColor: '#2E1E16',
    lipColor: '#99594D',
    hairStyle: 'turban',
    accessory: 'none',
    outfitColor: '#3B4D7A',
    accentColor: '#E69F38',
    greeting: 'Hello Chef! This place smells incredible—please bake me a golden masterpiece!',
  },
  {
    name: 'Priya',
    title: 'Classical Violinist',
    gender: 'female',
    ageGroup: 'young',
    faceShape: 'oval',
    skinColor: '#B87B54',
    hairColor: '#1A1311',
    eyeColor: '#2C1B14',
    lipColor: '#B84A5E',
    hairStyle: 'braids',
    accessory: 'earrings',
    outfitColor: '#9E2A4B',
    accentColor: '#F6C85F',
    greeting: 'Namaste! I love celebrating festivals with a freshly frosted cake from your counter!',
  },
  {
    name: 'Omar',
    title: 'Artisan Coffee Roaster',
    gender: 'male',
    ageGroup: 'young',
    faceShape: 'angular',
    beard: 'full',
    skinColor: '#CF9770',
    hairColor: '#211815',
    eyeColor: '#3C281E',
    lipColor: '#A66355',
    hairStyle: 'pompadour',
    accessory: 'glasses',
    outfitColor: '#4A382E',
    accentColor: '#D99B52',
    greeting: 'Hey Chef! Something rich and golden would pair wonderfully with my fresh roast!',
  },
  {
    name: 'Sofia',
    title: 'Dessert Vlogger',
    gender: 'female',
    ageGroup: 'young',
    faceShape: 'round',
    freckles: true,
    skinColor: '#F3CCB0',
    hairColor: '#9A542A',
    eyeColor: '#4F7A65',
    lipColor: '#D46474',
    hairStyle: 'bob',
    accessory: 'headband',
    outfitColor: '#C4536E',
    accentColor: '#FFE5B4',
    greeting: 'Hi Chef! My followers rave about your frosting swirls—make it camera ready!',
  },
  {
    name: 'Marcus',
    title: 'Jazz Saxophonist',
    gender: 'male',
    ageGroup: 'young',
    faceShape: 'angular',
    beard: 'mustache',
    skinColor: '#7C4B32',
    hairColor: '#161211',
    eyeColor: '#291912',
    lipColor: '#7A423B',
    hairStyle: 'afro',
    accessory: 'bowtie',
    outfitColor: '#2D3A54',
    accentColor: '#E5B04B',
    greeting: 'Evening Chef! After my late set, nothing hits better than your warm sweet bake!',
  },
  {
    name: 'Yuki',
    title: 'Illustration Artist',
    gender: 'female',
    ageGroup: 'young',
    faceShape: 'oval',
    skinColor: '#F5D6BE',
    hairColor: '#23202A',
    eyeColor: '#362B38',
    lipColor: '#CE6B7A',
    hairStyle: 'braids',
    accessory: 'glasses',
    outfitColor: '#5B6A94',
    accentColor: '#F9C6D4',
    greeting: 'Konnichiwa Chef! Your café decor inspires my sketchbook—one sweet cake please!',
  },
  {
    name: 'Elena',
    title: 'Ballet Instructor',
    gender: 'female',
    ageGroup: 'young',
    faceShape: 'oval',
    skinColor: '#F6D3BA',
    hairColor: '#C69553',
    eyeColor: '#537D96',
    lipColor: '#CC6A72',
    hairStyle: 'bun',
    accessory: 'headband',
    outfitColor: '#7A4E6E',
    accentColor: '#F8DFEA',
    greeting: 'Hello Chef! A light, delicate frosting swirl would be just graceful today!',
  },
  {
    name: 'Grandpa Haruto',
    title: 'Master Tea Gardener',
    gender: 'male',
    ageGroup: 'senior',
    faceShape: 'round',
    beard: 'mustache',
    skinColor: '#E8C2A2',
    hairColor: '#DAD6D0',
    eyeColor: '#382B23',
    lipColor: '#AF756B',
    hairStyle: 'silver_wave',
    accessory: 'glasses',
    outfitColor: '#3E5E4E',
    accentColor: '#E8D8B8',
    greeting: 'Ah, what a peaceful waiting lounge! Bake it gently for my afternoon tea, young chef.',
  },
  {
    name: 'Tariq & Layla',
    title: 'Festive Celebration Couple',
    gender: 'male',
    ageGroup: 'young',
    faceShape: 'angular',
    beard: 'full',
    skinColor: '#C99068',
    hairColor: '#1E1512',
    eyeColor: '#352218',
    lipColor: '#9E5E52',
    hairStyle: 'pompadour',
    accessory: 'none',
    outfitColor: '#2A4E5E',
    accentColor: '#F2C97D',
    greeting: 'We are hosting a big family dinner tonight—bake us your proudest festive centerpiece!',
    partner: {
      name: 'Layla',
      title: 'Festive Celebration Couple',
      gender: 'female',
      ageGroup: 'young',
      faceShape: 'oval',
      skinColor: '#D6A07A',
      hairColor: '#1B1311',
      eyeColor: '#382419',
      lipColor: '#C4586A',
      hairStyle: 'hijab',
      accessory: 'earrings',
      outfitColor: '#8B2E4E',
      accentColor: '#FCE3B2',
      greeting: '',
    },
  },
];

export const VIP_CUSTOMERS: CustomerProfile[] = [
  {
    name: 'Chef Laurent',
    title: 'VIP Michelin Food Critic',
    gender: 'male',
    ageGroup: 'senior',
    faceShape: 'angular',
    beard: 'mustache',
    skinColor: '#F0CCAF',
    hairColor: '#5A524C',
    eyeColor: '#4C5E6B',
    lipColor: '#B37369',
    hairStyle: 'chef',
    accessory: 'mustache',
    outfitColor: '#2B1D16',
    accentColor: '#E5A024',
    greeting: 'My review goes to print tonight. Show me flawless crumb, heat, and garnish!',
  },
  {
    name: 'Lady Vivienne',
    title: 'VIP Gala Patissiere',
    gender: 'female',
    ageGroup: 'young',
    faceShape: 'oval',
    skinColor: '#EAC0A2',
    hairColor: '#3A2319',
    eyeColor: '#465F4D',
    lipColor: '#B6465C',
    hairStyle: 'bun',
    accessory: 'earrings',
    outfitColor: '#6D2847',
    accentColor: '#FCD34D',
    greeting: 'Only perfection will grace our salon table. Count every garnish with care!',
  },
];

const STAGE_BLUEPRINTS: Array<{
  title: string;
  subtitle: string;
  unlockRecipeId?: RecipeId;
}> = [
  // MAP 1: COZY BAKERY SHOP (Levels 1 - 15)
  { title: 'Apprentice Baker', subtitle: 'Relaxed warm-up with a wide golden baking window and a single topping.' },
  { title: 'Morning Helper', subtitle: 'Two-topping combos arrive as the waiting lounge seats fill up.' },
  { title: 'Croissant Morning', subtitle: 'Flaky Golden Butter Croissants unlock for the morning coffee line!', unlockRecipeId: 'butter_croissant' },
  { title: 'Café Regular', subtitle: 'Customers start asking for Light Golden or Deep Golden bakes!' },
  { title: 'Brunch Rush', subtitle: 'Customer patience timer activates! Finish promptly for Speed Bonus coins.' },
  { title: 'Muffin Counter', subtitle: 'Double Choco Muffins unlock alongside three-garnish combos!', unlockRecipeId: 'chocolate_muffin' },
  { title: 'Precision Decorator', subtitle: 'Exact Toppings rule! Match the exact garnish count on the ticket.' },
  { title: 'Artisan Baker', subtitle: 'Custom Oven Temperatures arrive — check the dial carefully!' },
  { title: 'Berry Velvet Morning', subtitle: 'Blueberry Velvet Cake joins the bakery display!', unlockRecipeId: 'blueberry_velvet' },
  { title: 'Boutique Patissier', subtitle: 'VIP Food Critics visit the shop with strict frosting standards.' },
  { title: 'Salted Caramel Rush', subtitle: 'Salted Caramel Tart unlocks with brisk high-heat deck baking!', unlockRecipeId: 'caramel_tart' },
  { title: 'Matcha Tea Hour', subtitle: 'Ceremonial Matcha Green Tea Cake joins your bakery menu!', unlockRecipeId: 'matcha_cake' },
  { title: 'Gala Cake Artist', subtitle: 'Four distinct garnishes enter the neighborhood showcase!' },
  { title: 'Mango Cream Finale', subtitle: 'Tropical Mango Cream Cupcakes unlock before the big expansion!', unlockRecipeId: 'mango_cheesecake' },
  { title: 'Bakery Shop Grand Finale', subtitle: 'Pass Level 15 to expand your Bakery into the Grand Artisan Restaurant!' },

  // MAP 2: GRAND ARTISAN RESTAURANT (Levels 16 - 30)
  { title: 'Restaurant Grand Opening', subtitle: 'Welcome to Map 2! Pistachio Rose Gateau debuts under crystal chandeliers!', unlockRecipeId: 'pistachio_rose_cake' },
  { title: 'Bistro Dessert Service', subtitle: 'Refined restaurant dining guests expect silky batter and crisp swirls.' },
  { title: 'Candlelight Patisserie', subtitle: 'Warm evening restaurant rush with generous +20% restaurant coin tips.' },
  { title: 'Sommelier Pairing', subtitle: 'Custom oven heat and delicate Light/Deep golden crusts for foodies.' },
  { title: 'Italian Tiramisu Night', subtitle: 'Espresso Tiramisu Cake unlocks for the Restaurant dessert trolley!', unlockRecipeId: 'tiramisu_gateau' },
  { title: 'Chef’s Tasting Table', subtitle: 'Three-garnish fine-dining plating with strict frosting flavor checks.' },
  { title: 'Chandelier Banquet', subtitle: 'Busy restaurant dining room — keep seated guests smiling in queue order!' },
  { title: 'Michelin Preview', subtitle: 'VIP Critics dine regularly with huge coin tips for 4-5 star plates.' },
  { title: 'Pastry Sous Chef', subtitle: 'Faster convection heat rewards sharp oven eyes and quick piping.' },
  { title: 'Biscoff Signature', subtitle: 'Lotus Biscoff Crunch Cake joins your restaurant signature list!', unlockRecipeId: 'lotus_biscoff_cake' },
  { title: 'Gala Tasting Menu', subtitle: 'Four-garnish artful plating for celebrating restaurant couples.' },
  { title: 'Executive Patissier', subtitle: 'Tighter golden window and high-energy dinner rush service.' },
  { title: 'Starred Dining Room', subtitle: 'VIP judges sample every crumb for restaurant award season.' },
  { title: 'Grand Bistro Finals', subtitle: 'Only one step away from opening your Luxury Shopping Mall Flagship!' },
  { title: 'Restaurant Masterpiece', subtitle: 'Pass Level 30 to transform into the Royal Shopping Mall Flagship!' },

  // MAP 3: ROYAL SHOPPING MALL FLAGSHIP (Levels 31 - 45)
  { title: 'Luxury Mall Opening', subtitle: 'Welcome to Map 3! Black Forest Cherry Cake headlines your Mall Flagship!', unlockRecipeId: 'black_forest_cake' },
  { title: 'Atrium Lounge Rush', subtitle: 'Shoppers pack the grand marble lounge with +40% flagship coin rewards!' },
  { title: 'Boutique Window Display', subtitle: 'Showcase perfection under sunlit glass mall skylights.' },
  { title: 'Weekend Mall Crowd', subtitle: 'Brisk express pace — watch the queue and keep every guest delighted!' },
  { title: 'Flagship Chocolatier', subtitle: 'High-heat deck baking with exact 4-garnish precision.' },
  { title: 'Festival Spice Showcase', subtitle: 'Festive Gingerbread Cake unlocks for global mall celebrations!', unlockRecipeId: 'gingerbread_spice' },
  { title: 'VIP Mall Promenade', subtitle: 'Celebrity critics and festival hosts expect museum-grade frosting.' },
  { title: 'Express Courier Hour', subtitle: 'Fast-paced mall service paired with ringing urgent delivery calls!' },
  { title: 'Golden Dome Patisserie', subtitle: 'Expert oven timing with rich multi-ingredient artisanal batters.' },
  { title: 'Diamond Ribbon Chef', subtitle: 'Guaranteed VIP tasting rounds with massive coin multipliers.' },
  { title: 'Royal Celebration Tier', subtitle: 'Royal Mall Celebration Cake unlocks for gala showcase orders!', unlockRecipeId: 'royal_wedding_tier' },
  { title: 'Grand Atrium Finals', subtitle: 'Precision mixing, exact toppings, and spotless golden baking.' },
  { title: 'Crown Mall Patissier', subtitle: 'Elite flagship tempo with legendary coin & XP payouts.' },
  { title: 'World Festival Gala', subtitle: 'Celebrate global customers with 4-garnish grandmaster perfection!' },
  { title: 'Grandmaster Mall Legend', subtitle: 'The ultimate culinary crown across Bakery, Restaurant & Luxury Mall!' },
];

export const CAREER_LEVELS: LevelDef[] = STAGE_BLUEPRINTS.map((bp, index) => {
  const level = index + 1;
  const venue: VenueId = getVenueForLevel(level);
  const difficulty: LevelDef['difficulty'] =
    level <= 4
      ? 'Easy'
      : level <= 10
      ? 'Medium'
      : level <= 18
      ? 'Hard'
      : level <= 28
      ? 'Expert'
      : level <= 38
      ? 'Master'
      : 'Grandmaster';

  const perfectHalfWidth = Number(Math.max(0.048, 0.148 - index * 0.0024).toFixed(3));
  const bakeSpeedMult = Number(Math.min(1.75, 0.88 + index * 0.022).toFixed(2));
  const mixEffortMult = Number(Math.max(0.58, 1.15 - index * 0.014).toFixed(2));
  const toppingTypes = level === 1 ? 1 : level <= 5 ? 2 : level <= 12 ? 3 : 4;
  const minToppingCount = level <= 10 ? 2 : 3;
  const maxToppingCount = level <= 3 ? 3 : 4;
  const allowCustomDoneness = level >= 4;
  const allowCustomTemp = level >= 8;
  const exactToppingsRule = level >= 7;
  const rushTimerSec = level < 5 ? null : Math.max(58, Math.round(104 - (level - 5) * 1.15));
  const vipChance =
    level < 3 ? 0 : level >= 38 ? 1.0 : Number(Math.min(0.95, 0.08 + (level - 3) * 0.026).toFixed(2));
  const frostingMatchThreshold = Number(Math.min(0.86, 0.5 + index * 0.009).toFixed(2));
  const coinMultiplier = Number((1.0 + index * 0.14).toFixed(2));
  const xpMultiplier = Number((1.0 + index * 0.1).toFixed(2));

  const modifiers: string[] = [];
  if (venue === 'grand_restaurant') modifiers.push('Restaurant +20%');
  if (venue === 'luxury_mall') modifiers.push('Luxury Mall +40%');
  if (bp.unlockRecipeId) modifiers.push('New Recipe');
  if (rushTimerSec !== null) modifiers.push(`Patience ${rushTimerSec}s`);
  if (exactToppingsRule) modifiers.push('Exact Toppings');
  else if (toppingTypes === 1) modifiers.push('Relaxed Pace');
  if (allowCustomTemp && modifiers.length < 3) modifiers.push('Custom Temp');

  return {
    level,
    venue,
    title: bp.title,
    subtitle: bp.subtitle,
    difficulty,
    perfectHalfWidth,
    bakeSpeedMult,
    mixEffortMult,
    toppingTypes,
    minToppingCount,
    maxToppingCount,
    allowCustomDoneness,
    allowCustomTemp,
    exactToppingsRule,
    rushTimerSec,
    vipChance,
    frostingMatchThreshold,
    coinMultiplier,
    xpMultiplier,
    modifiers: modifiers.slice(0, 3),
    unlockRecipeId: bp.unlockRecipeId,
  };
});

export function getLevelDef(level: number): LevelDef {
  const clamped = Math.max(1, Math.floor(level));
  if (clamped <= CAREER_LEVELS.length) {
    return CAREER_LEVELS[clamped - 1];
  }
  const extra = clamped - CAREER_LEVELS.length;
  const base = CAREER_LEVELS[CAREER_LEVELS.length - 1];
  return {
    ...base,
    level: clamped,
    title: `Grandmaster Tier ${extra + 1}`,
    perfectHalfWidth: Math.max(0.044, base.perfectHalfWidth - extra * 0.0015),
    bakeSpeedMult: Math.min(1.88, base.bakeSpeedMult + extra * 0.03),
    rushTimerSec: Math.max(50, (base.rushTimerSec ?? 58) - extra * 2),
    coinMultiplier: Number((base.coinMultiplier + extra * 0.25).toFixed(2)),
    xpMultiplier: Number((base.xpMultiplier + extra * 0.2).toFixed(2)),
  };
}

export interface UpgradeInfo {
  key:
    | 'mixerLevel'
    | 'ovenLevel'
    | 'patienceLevel'
    | 'gfKitLevel'
    | 'petCounterLevel'
    | 'turntableLevel';
  name: string;
  description: string;
  category: 'kitchen' | 'dietary' | 'service';
  maxLevel: number;
  costs: number[];
  effectLabels: string[];
  nextDeltas: string[];
}

export const UPGRADES: UpgradeInfo[] = [
  {
    key: 'mixerLevel',
    name: 'Electric Egg Beater',
    description:
      'Upgrades your dual-beater hand mixer motor and beaters for faster batter mixing and a silkier swirl.',
    category: 'kitchen',
    maxLevel: 5,
    costs: [55, 110, 185, 290],
    effectLabels: [
      'Home Hand Mixer (1.0× speed)',
      'Rose-Steel Beater (+25% mix speed)',
      'Copper Twin-Drive (+55% mix speed)',
      'Brass Patisserie Mixer (+90% mix speed)',
      'Master Pro Turbo (+130% speed · velvety swirl)',
    ],
    nextDeltas: [
      '+25% mix speed · smoother swirl',
      '+30% mix speed · dual-beater boost',
      '+35% mix speed · rapid batter aerator',
      '+40% mix speed · master brass motor',
    ],
  },
  {
    key: 'ovenLevel',
    name: 'Convection Oven',
    description:
      'Speeds up bake timing, widens the golden PERFECT sweet spot, and chimes right when perfection begins.',
    category: 'kitchen',
    maxLevel: 5,
    costs: [65, 130, 215, 330],
    effectLabels: [
      'Classic Deck Oven (Base speed)',
      'Brass Thermostat (+12% bake speed · +22% PERFECT zone · chime)',
      'Dual-Fan Convection (+24% bake speed · +42% PERFECT zone)',
      'Artisan Copper Hearth (+36% bake speed · +62% PERFECT zone)',
      'Grand Patisserie Core (+48% bake speed · +80% PERFECT zone)',
    ],
    nextDeltas: [
      '+12% bake speed · +22% PERFECT zone + chime',
      '+12% bake speed · +20% wider PERFECT zone',
      '+12% bake speed · +20% wider PERFECT zone',
      '+12% bake speed · +18% wider PERFECT zone',
    ],
  },
  {
    key: 'patienceLevel',
    name: 'Warm Lamp & Lounge',
    description:
      'Overhead halogen warming lamps and plush seating slow customer patience drain and increase guest tips.',
    category: 'service',
    maxLevel: 4,
    costs: [60, 125, 210],
    effectLabels: [
      'Standard Café Seating',
      'Amber Warm Lamp (-12% patience drain · +12s · +8% tips)',
      'Tea & Pastry Lounge (-22% patience drain · +24s · +16% tips)',
      'Grand Velvet Salon (-32% patience drain · +36s · +24% tips)',
    ],
    nextDeltas: [
      '-12% patience drain · +12s timer · +8% tips',
      '-10% patience drain · +12s timer · +8% tips',
      '-10% patience drain · +12s timer · +8% tips',
    ],
  },
  {
    key: 'gfKitLevel',
    name: 'Gluten-Free Safe Kit',
    description:
      'Dedicated celiac-safe ceramic bowls, sealed GF pans, faster clean-station resets, and bigger GF/GF+DF bonuses.',
    category: 'dietary',
    maxLevel: 4,
    costs: [70, 145, 240],
    effectLabels: [
      'Manual Wash & Verify',
      'Dedicated Sage GF Bowl (1-tap quick reset · +6c GF bonus)',
      'Auto-Sanitized GF Station (auto-clean on GF orders · +14c bonus)',
      'Certified Celiac Suite (auto-clean · +24c GF/GF+DF bonus)',
    ],
    nextDeltas: [
      'Dedicated GF bowl · +6c safe GF bonus',
      'Auto-verified clean GF pan · +8c bonus',
      '+10c certified celiac-safe bonus coins',
    ],
  },
  {
    key: 'petCounterLevel',
    name: 'Pet Counter & Treat Bar',
    description:
      'Upgrades Paw & Pet Patisserie jars and prep tools for faster pet treats, bigger pet tips, and bonus affection.',
    category: 'service',
    maxLevel: 4,
    costs: [65, 135, 225],
    effectLabels: [
      'Standard Treat Jars (1.0× speed)',
      'Brass Apothecary Bar (+25% pet speed · +18% pet tips)',
      'Artisan Bone & Catnip Bar (+55% pet speed · +38% pet tips · +1 ♥)',
      'Royal Paw Patisserie (+90% pet speed · +65% pet tips · +2 ♥)',
    ],
    nextDeltas: [
      '+25% pet prep speed · +18% pet tips',
      '+30% pet prep speed · +20% pet tips · +1 ♥',
      '+35% pet prep speed · +27% pet tips · +1 ♥',
    ],
  },
  {
    key: 'turntableLevel',
    name: 'Pro Cake Turntable',
    description:
      'Adds variable spin control and wider piping nozzle glide for effortless, even frosting coats.',
    category: 'kitchen',
    maxLevel: 3,
    costs: [50, 120],
    effectLabels: [
      'Manual & Steady Spin',
      'Silky Variable Speed Stand',
      'Master Bearing Stand (+18% frosting coverage glide)',
    ],
    nextDeltas: [
      'Unlock smooth variable spin speeds',
      '+18% faster frosting coat coverage',
    ],
  },
];

let orderCounter = 1;

const DELIVERY_ADDRESSES = [
  '14 Maple Blossom Lane (Birthday Surprise)',
  'Grand Plaza Penthouse #8B (VIP Tea)',
  'Rosewood Community Hall (Festival Party)',
  '22 Sunset Avenue (Anniversary Dinner)',
  'City Conservatory Studio (Express Courier)',
];

export function generateCustomerOrder(
  unlockedRecipes: RecipeId[],
  preferredRecipeId: RecipeId | null,
  ovenLevel: number,
  stageLevel = 1,
  customerOverride?: CustomerProfile,
  patienceLevel = 1,
  options?: {
    isPhoneDelivery?: boolean;
    frostingOverride?: FrostingId;
    toppingsOverride?: RequiredTopping[];
    hasReferencePhotoOverride?: boolean;
    requestedInscriptionOverride?: string;
    isEndless?: boolean;
    endlessOrderNum?: number;
    forceMysteryVip?: boolean;
    excludeNames?: Iterable<string>;
    dietaryOverride?: DietaryRequirement;
    preferDairyFree?: boolean;
  }
): CustomerOrder {
  const isEndless = Boolean(options?.isEndless);
  const endlessOrderNum = Math.max(1, options?.endlessOrderNum ?? 1);
  const effectiveStage = isEndless ? Math.min(45, Math.max(1, Math.floor((endlessOrderNum - 1) * 1.6) + 1)) : stageLevel;
  const lvl = getLevelDef(effectiveStage);
  const recipePool = unlockedRecipes.length > 0 ? unlockedRecipes : (['vanilla_cupcake'] as RecipeId[]);
  const recipeId =
    preferredRecipeId && recipePool.includes(preferredRecipeId)
      ? preferredRecipeId
      : recipePool[Math.floor(Math.random() * recipePool.length)];
  const recipe = RECIPES[recipeId];

  const isPhoneDelivery = Boolean(options?.isPhoneDelivery);
  const mysteryVipChance = isPhoneDelivery ? 0 : isEndless ? 0.24 : stageLevel === 1 ? 0.16 : Math.min(0.32, 0.18 + stageLevel * 0.005);
  const isMysteryVip = Boolean(options?.forceMysteryVip) || (!isPhoneDelivery && Math.random() < mysteryVipChance);
  const isVip = isMysteryVip || (!isPhoneDelivery && Math.random() < lvl.vipChance);
  const safeOverride =
    customerOverride && !isReservedStaffName(customerOverride.name)
      ? customerOverride
      : undefined;
  const customer = isVip
    ? assignUniqueCustomerIdentity(
        VIP_CUSTOMERS[Math.floor(Math.random() * VIP_CUSTOMERS.length)],
        { isVip: true, excludeNames: options?.excludeNames }
      )
    : safeOverride ??
      assignUniqueCustomerIdentity(
        CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)],
        { isVip: false, excludeNames: options?.excludeNames }
      );

  const defaultBias = isMysteryVip ? 0.15 : stageLevel <= 3 ? 0.58 : 0.34;
  const frostingId =
    options?.frostingOverride ??
    (Math.random() < defaultBias
      ? recipe.defaultFrosting
      : FROSTING_ORDER[Math.floor(Math.random() * FROSTING_ORDER.length)]);

  let bakingLabel: CustomerOrder['bakingLabel'] = 'Golden Baked';
  let perfectCenter = 0.68;
  if (lvl.allowCustomDoneness) {
    const roll = Math.random();
    if (roll < 0.3) {
      bakingLabel = 'Light Golden';
      perfectCenter = 0.52;
    } else if (roll > 0.65) {
      bakingLabel = 'Deep Golden';
      perfectCenter = 0.81;
    }
  }

  const temps: Array<160 | 180 | 200> = [160, 180, 200];
  const targetTemp: 160 | 180 | 200 =
    lvl.allowCustomTemp && Math.random() < 0.6
      ? temps[Math.floor(Math.random() * temps.length)]
      : recipe.targetTemp;

  const ovenBonus =
    ovenLevel <= 1
      ? 0
      : ovenLevel === 2
      ? 0.028
      : ovenLevel === 3
      ? 0.054
      : ovenLevel === 4
      ? 0.078
      : 0.1;
  const halfWidth = Math.min(0.24, lvl.perfectHalfWidth + ovenBonus);

  let toppings: RequiredTopping[];
  let mysteryRequestLabel: string | undefined;

  if (options?.toppingsOverride && options.toppingsOverride.length > 0) {
    toppings = options.toppingsOverride;
  } else if (isMysteryVip) {
    // VIP Mystery Custom Request: specific frosting + signature topping + extra Rainbow Sprinkles!
    const nonSprinkleToppings = TOPPING_ORDER.filter((t) => t !== 'sprinkles');
    const primaryTopping = nonSprinkleToppings[Math.floor(Math.random() * nonSprinkleToppings.length)];
    toppings = [
      { id: primaryTopping, count: Math.min(3, Math.max(2, lvl.minToppingCount)) },
      { id: 'sprinkles', count: 3 },
    ];
    mysteryRequestLabel = `${FROSTINGS[frostingId].name} + ${TOPPINGS[primaryTopping].shortName} + Extra Sprinkles`;
  } else {
    const shuffledToppings = [...TOPPING_ORDER].sort(() => Math.random() - 0.5);
    const countRange = Math.max(0, lvl.maxToppingCount - lvl.minToppingCount);
    const desiredTypes = isEndless ? Math.min(3, 1 + Math.floor(endlessOrderNum / 3)) : lvl.toppingTypes;
    toppings = shuffledToppings
      .slice(0, Math.min(TOPPING_ORDER.length, desiredTypes))
      .map((tid) => {
        const rawCount = lvl.minToppingCount + Math.floor(Math.random() * (countRange + 1));
        const count =
          tid === 'candle' || tid === 'sprinkles' || tid === 'macaron'
            ? Math.min(3, rawCount)
            : rawCount;
        return { id: tid, count };
      });
  }

  // Reference photo sent to bakery phone or shown at the shop counter
  const hasReferencePhoto =
    options?.hasReferencePhotoOverride !== undefined
      ? options.hasReferencePhotoOverride
      : isPhoneDelivery
      ? Math.random() < 0.65
      : Math.random() < 0.48;
  const referencePhotoSource: CustomerOrder['referencePhotoSource'] = hasReferencePhoto
    ? isPhoneDelivery
      ? 'phone_message'
      : 'in_shop'
    : undefined;

  // Custom piped message requests ("Happy Birthday", "Happy Anniversary", etc.)
  const isCakeLike = recipe.mold === 'round_pan' || recipe.mold === 'tart_tin';
  const inscriptionChance = isPhoneDelivery ? 0.58 : isCakeLike ? 0.55 : 0.34;
  const requestedInscription =
    options?.requestedInscriptionOverride !== undefined
      ? options.requestedInscriptionOverride
      : Math.random() < inscriptionChance
      ? PRESET_INSCRIPTIONS[Math.floor(Math.random() * PRESET_INSCRIPTIONS.length)]
      : undefined;

  const patienceExtraSec =
    patienceLevel >= 4 ? 36 : patienceLevel === 3 ? 24 : patienceLevel === 2 ? 12 : 0;
  // Endless Rush orders always tick faster as orders climb; VIP Mystery orders always include a patience bar for 2x bonus!
  let baseTimer: number | null;
  if (isEndless) {
    baseTimer = Math.max(36, Math.round(74 - (endlessOrderNum - 1) * 3.5));
  } else if (isPhoneDelivery) {
    baseTimer = Math.min(lvl.rushTimerSec ?? 88, 82);
  } else if (isMysteryVip) {
    baseTimer = Math.min(lvl.rushTimerSec ?? 84, 78);
  } else {
    baseTimer = lvl.rushTimerSec;
  }
  const rushTimerSec = baseTimer !== null ? baseTimer + patienceExtraSec : null;

  // Optional Gluten-Free / GF+DF Customer & VIP Requests
  let dietaryRequirement: DietaryRequirement = options?.dietaryOverride ?? 'standard';
  if (!options?.dietaryOverride) {
    if (recipe.isGlutenFreeSpecialty) {
      dietaryRequirement =
        options?.preferDairyFree || Math.random() < 0.45 ? 'gf_df' : 'gluten_free';
    } else if (!isEndless) {
      const gfChance = isVip ? 0.3 : 0.2;
      if (Math.random() < gfChance) {
        dietaryRequirement =
          options?.preferDairyFree || Math.random() < 0.42 ? 'gf_df' : 'gluten_free';
      }
    }
  }

  const ticketModifiers: string[] = [];
  if (isEndless) ticketModifiers.push(`Endless Rush #${endlessOrderNum}`);
  if (dietaryRequirement === 'gf_df') ticketModifiers.push('Gluten-Free + Dairy-Free (+24c)');
  else if (dietaryRequirement === 'gluten_free') ticketModifiers.push('Gluten-Free Celiac-Safe (+18c)');
  if (isMysteryVip) ticketModifiers.push('Mystery VIP (2× Coins + ★)');
  else if (isVip) ticketModifiers.push('VIP Critic (+35% Coins)');
  if (isPhoneDelivery) ticketModifiers.push('Urgent Phone Delivery (2× Bonus)');
  if (hasReferencePhoto) {
    ticketModifiers.push(
      isPhoneDelivery ? 'Sent Reference Photo (+18c)' : 'Showed Reference Photo (+18c)'
    );
  }
  if (requestedInscription) ticketModifiers.push(`Write "${requestedInscription}" (+15c)`);
  if (bakingLabel !== 'Golden Baked') ticketModifiers.push(bakingLabel);
  if (lvl.exactToppingsRule && !isEndless) ticketModifiers.push('Exact Toppings');
  if (rushTimerSec !== null) ticketModifiers.push(`Patience ${rushTimerSec}s`);
  if (lvl.bakeSpeedMult >= 1.25) ticketModifiers.push('Fast Oven');

  const venueMult = lvl.venue === 'luxury_mall' ? 1.4 : lvl.venue === 'grand_restaurant' ? 1.2 : 1.0;
  const vipMult = isVip && !isMysteryVip ? 1.35 : 1.0;
  const patienceTipMult =
    patienceLevel >= 4 ? 1.24 : patienceLevel === 3 ? 1.16 : patienceLevel === 2 ? 1.08 : 1.0;
  const rewardCoins = Math.round(
    (recipe.baseCoins + 12) * lvl.coinMultiplier * venueMult * vipMult * patienceTipMult
  );
  const expressBonusCoins = isPhoneDelivery ? Math.round(rewardCoins * 0.65) : 0;

  const endlessBakeSpeed = isEndless
    ? Number(Math.min(1.85, 0.94 + (endlessOrderNum - 1) * 0.065).toFixed(2))
    : lvl.bakeSpeedMult;

  return {
    id: `ORD-${String(orderCounter++).padStart(3, '0')}`,
    stageLevel: lvl.level,
    stageTitle: isEndless ? `Endless Rush #${endlessOrderNum}` : lvl.title,
    venue: lvl.venue,
    difficulty: lvl.difficulty,
    isVip,
    isMysteryVip,
    mysteryRequestLabel,
    isEndless,
    endlessOrderNum: isEndless ? endlessOrderNum : undefined,
    isPhoneDelivery,
    deliveryAddress: isPhoneDelivery
      ? DELIVERY_ADDRESSES[Math.floor(Math.random() * DELIVERY_ADDRESSES.length)]
      : undefined,
    expressBonusCoins,
    recipeId,
    customer,
    targetTemp,
    bakingLabel,
    perfectMin: Math.max(0.36, Number((perfectCenter - halfWidth).toFixed(3))),
    perfectMax: Math.min(0.95, Number((perfectCenter + halfWidth).toFixed(3))),
    frostingId,
    toppings,
    exactToppings: !isEndless && lvl.exactToppingsRule,
    rushTimerSec,
    bakeSpeedMult: endlessBakeSpeed,
    mixEffortMult: lvl.mixEffortMult,
    frostingMatchThreshold: isVip ? Math.max(0.75, lvl.frostingMatchThreshold) : lvl.frostingMatchThreshold,
    modifiers: dedupeLabels(ticketModifiers),
    rewardCoins,
    xpMultiplier: lvl.xpMultiplier * (isVip ? 1.25 : isPhoneDelivery ? 1.25 : 1.0),
    hasReferencePhoto,
    referencePhotoSource,
    requestedInscription,
    dietaryRequirement,
  };
}
