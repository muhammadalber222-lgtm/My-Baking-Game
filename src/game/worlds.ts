import { FestivalId, VenueId, WallpaperId } from './types';

export interface VenueDef {
  id: VenueId;
  mapNumber: 1 | 2 | 3;
  name: string;
  shortName: string;
  subtitle: string;
  minLevel: number;
  maxLevel: number;
  unlockRequirement: string;
  seatCapacity: number;
  coinBonusPct: number;
  accentColor: string;
  badgeBg: string;
}

export const VENUES: Record<VenueId, VenueDef> = {
  bakery_shop: {
    id: 'bakery_shop',
    mapNumber: 1,
    name: 'Map 1 · Cozy Bakery Shop',
    shortName: 'Bakery Shop',
    subtitle: 'Your warm neighborhood corner patisserie with sunlit arched windows and comfy lounge booths.',
    minLevel: 1,
    maxLevel: 15,
    unlockRequirement: 'Unlocked from the start',
    seatCapacity: 6,
    coinBonusPct: 0,
    accentColor: '#D94668',
    badgeBg: '#FDF1F4',
  },
  grand_restaurant: {
    id: 'grand_restaurant',
    mapNumber: 2,
    name: 'Map 2 · Grand Artisan Restaurant',
    shortName: 'Grand Restaurant',
    subtitle: 'Crystal chandeliers, mahogany bistro dining, fine patisserie desserts & VIP table service!',
    minLevel: 16,
    maxLevel: 30,
    unlockRequirement: 'Complete Level 15 in Bakery Shop to transform into Grand Restaurant',
    seatCapacity: 6,
    coinBonusPct: 20,
    accentColor: '#B45309',
    badgeBg: '#FFF6E5',
  },
  luxury_mall: {
    id: 'luxury_mall',
    mapNumber: 3,
    name: 'Map 3 · Royal Shopping Mall Flagship',
    shortName: 'Luxury Mall',
    subtitle: 'Glass-domed grand mall atrium, marble columns, flagship dessert lounge & celebration tiers!',
    minLevel: 31,
    maxLevel: 45,
    unlockRequirement: 'Complete Level 30 in Grand Restaurant to expand into the Luxury Mall',
    seatCapacity: 6,
    coinBonusPct: 40,
    accentColor: '#6D28D9',
    badgeBg: '#F4EEFF',
  },
};

export const VENUE_ORDER: VenueId[] = ['bakery_shop', 'grand_restaurant', 'luxury_mall'];

export function getVenueForLevel(level: number): VenueId {
  if (level >= 31) return 'luxury_mall';
  if (level >= 16) return 'grand_restaurant';
  return 'bakery_shop';
}

export function isVenueUnlocked(venueId: VenueId, highestStageUnlocked: number): boolean {
  return highestStageUnlocked >= VENUES[venueId].minLevel;
}

export interface FestivalDef {
  id: FestivalId;
  name: string;
  region: string;
  tagline: string;
  offerTitle: string;
  coinBonusPct: number;
  shopDiscountPct: number;
  accentColor: string;
  secondaryColor: string;
  greetingTag: string;
}

export const FESTIVALS: Record<FestivalId, FestivalDef> = {
  christmas: {
    id: 'christmas',
    name: 'Christmas Wonderland',
    region: 'Global Holiday Season',
    tagline: 'Twinkling fairy lights, decorated Christmas tree, snow & festive holly garlands',
    offerTitle: 'Holiday Offer: +25% Coins & 20% Off Shop!',
    coinBonusPct: 25,
    shopDiscountPct: 20,
    accentColor: '#C81E3A',
    secondaryColor: '#1E7A4C',
    greetingTag: 'Merry Christmas!',
  },
  eid: {
    id: 'eid',
    name: 'Eid Mubarak Gala',
    region: 'Middle East & South Asia',
    tagline: 'Golden crescent moons, glowing fanoos lanterns & emerald starry elegance',
    offerTitle: 'Eidi Special: +25% Coins & 15% Off Shop!',
    coinBonusPct: 25,
    shopDiscountPct: 15,
    accentColor: '#157A58',
    secondaryColor: '#D9A02E',
    greetingTag: 'Eid Mubarak!',
  },
  diwali: {
    id: 'diwali',
    name: 'Diwali Festival of Lights',
    region: 'India & South Asia',
    tagline: 'Glowing clay diyas, marigold flower garlands & warm golden sparkle',
    offerTitle: 'Festive Lights Offer: +25% Coins & 15% Off Shop!',
    coinBonusPct: 25,
    shopDiscountPct: 15,
    accentColor: '#D97706',
    secondaryColor: '#B91C1C',
    greetingTag: 'Happy Diwali!',
  },
  lunar_new_year: {
    id: 'lunar_new_year',
    name: 'Lunar New Year',
    region: 'East & Southeast Asia',
    tagline: 'Crimson silk lanterns, golden plum blossoms & lucky festive banners',
    offerTitle: 'Lucky Red Envelope: +25% Coins & 15% Off Shop!',
    coinBonusPct: 25,
    shopDiscountPct: 15,
    accentColor: '#C81D25',
    secondaryColor: '#EAB308',
    greetingTag: 'Happy New Year!',
  },
  sakura_festival: {
    id: 'sakura_festival',
    name: 'Hanami Sakura Festival',
    region: 'Japan',
    tagline: 'Soft pink paper lanterns, full cherry blossoms & drifting petals',
    offerTitle: 'Spring Blossom Deal: +20% Coins & 10% Off Shop!',
    coinBonusPct: 20,
    shopDiscountPct: 10,
    accentColor: '#E25B84',
    secondaryColor: '#F9A8D4',
    greetingTag: 'Happy Hanami!',
  },
  halloween: {
    id: 'halloween',
    name: 'Halloween Harvest Night',
    region: 'North America & Europe',
    tagline: 'Glowing carved pumpkins, warm amber & violet fairy string lights',
    offerTitle: 'Sweet Treat Offer: +25% Coins & 15% Off Shop!',
    coinBonusPct: 25,
    shopDiscountPct: 15,
    accentColor: '#C25816',
    secondaryColor: '#6D28D9',
    greetingTag: 'Happy Halloween!',
  },
  thanksgiving: {
    id: 'thanksgiving',
    name: 'Autumn Harvest Feast',
    region: 'North America',
    tagline: 'Golden maple leaves, cinnamon wreaths & cozy harvest warmth',
    offerTitle: 'Harvest Feast Deal: +20% Coins & 10% Off Shop!',
    coinBonusPct: 20,
    shopDiscountPct: 10,
    accentColor: '#B45309',
    secondaryColor: '#92400E',
    greetingTag: 'Happy Harvest!',
  },
  everyday: {
    id: 'everyday',
    name: 'Classic Patisserie',
    region: 'Everyday Season',
    tagline: 'Timeless cozy patisserie ambiance all year round',
    offerTitle: 'Standard Bakery Prices',
    coinBonusPct: 0,
    shopDiscountPct: 0,
    accentColor: '#9A5A3A',
    secondaryColor: '#DFCBB0',
    greetingTag: 'Welcome!',
  },
};

export const FESTIVAL_ORDER: FestivalId[] = [
  'christmas',
  'eid',
  'diwali',
  'lunar_new_year',
  'sakura_festival',
  'halloween',
  'thanksgiving',
  'everyday',
];

export function getDefaultSeasonalFestival(): FestivalId {
  const month = new Date().getMonth() + 1; // 1..12
  if (month === 12 || month === 1) return 'christmas';
  if (month === 2) return 'lunar_new_year';
  if (month === 3 || month === 4) return 'sakura_festival';
  if (month === 10) return 'halloween';
  if (month === 11) return 'thanksgiving';
  return 'christmas';
}

export function getDiscountedCost(baseCost: number, festivalId: FestivalId): number {
  const disc = FESTIVALS[festivalId]?.shopDiscountPct ?? 0;
  if (disc <= 0) return baseCost;
  return Math.max(10, Math.round(baseCost * (1 - disc / 100)));
}

export interface WallpaperDef {
  id: WallpaperId;
  name: string;
  tagline: string;
  baseColor: string;
  patternColor: string;
  accentColor: string;
}

export const WALLPAPERS: Record<WallpaperId, WallpaperDef> = {
  classic_stripe: {
    id: 'classic_stripe',
    name: 'Parisian Cream Stripes',
    tagline: 'Classic sunlit French patisserie vertical stripes',
    baseColor: '#FDF4E6',
    patternColor: 'rgba(215, 170, 122, 0.22)',
    accentColor: '#D99B66',
  },
  classic_cream: {
    id: 'classic_cream',
    name: 'Classic Cream',
    tagline: 'Warm whipped-vanilla plaster with subtle golden trim',
    baseColor: '#FFF9ED',
    patternColor: 'rgba(222, 186, 134, 0.18)',
    accentColor: '#D4A14E',
  },
  pastel_pink: {
    id: 'pastel_pink',
    name: 'Pastel Pink',
    tagline: 'Soft strawberry-macaron blush with delicate cream dots',
    baseColor: '#FFEBF2',
    patternColor: 'rgba(232, 114, 152, 0.2)',
    accentColor: '#E87298',
  },
  cozy_cocoa: {
    id: 'cozy_cocoa',
    name: 'Cozy Cocoa',
    tagline: 'Rich hot-chocolate café panels with caramel warmth',
    baseColor: '#6E4736',
    patternColor: 'rgba(245, 210, 168, 0.16)',
    accentColor: '#D99B5E',
  },
  mint_fresh: {
    id: 'mint_fresh',
    name: 'Mint Fresh',
    tagline: 'Breezy pistachio-mint patisserie tiles & cream lattice',
    baseColor: '#E5F8F0',
    patternColor: 'rgba(58, 168, 126, 0.2)',
    accentColor: '#3AA87E',
  },
  floral_rose: {
    id: 'floral_rose',
    name: 'Rose Petal Floral',
    tagline: 'Romantic blush petals & delicate diamond vines',
    baseColor: '#FFF0F5',
    patternColor: 'rgba(226, 91, 132, 0.18)',
    accentColor: '#E25B84',
  },
  royal_damask: {
    id: 'royal_damask',
    name: 'Royal Champagne Damask',
    tagline: 'Fine dining ivory & gold geometric medallions',
    baseColor: '#FBF5E6',
    patternColor: 'rgba(196, 152, 72, 0.24)',
    accentColor: '#C49848',
  },
  terracotta_tile: {
    id: 'terracotta_tile',
    name: 'Mediterranean Terracotta',
    tagline: 'Sun-baked clay arches and warm artisan mosaics',
    baseColor: '#F7E2D2',
    patternColor: 'rgba(186, 94, 58, 0.2)',
    accentColor: '#BA5E3A',
  },
  sage_botanical: {
    id: 'sage_botanical',
    name: 'Sage Leaf Botanical',
    tagline: 'Calm eucalyptus leaves on soft cream plaster',
    baseColor: '#ECF7F0',
    patternColor: 'rgba(72, 146, 110, 0.18)',
    accentColor: '#48926E',
  },
  starry_velvet: {
    id: 'starry_velvet',
    name: 'Midnight Starlight Velvet',
    tagline: 'Deep twilight indigo with shimmering gold stars',
    baseColor: '#252A48',
    patternColor: 'rgba(245, 200, 96, 0.26)',
    accentColor: '#F5C860',
  },
  marble_gold: {
    id: 'marble_gold',
    name: 'Luxury Mall Marble',
    tagline: 'Polished white Calacatta marble with brushed gold veins',
    baseColor: '#F8F7F4',
    patternColor: 'rgba(196, 162, 92, 0.26)',
    accentColor: '#C4A25C',
  },
  warm_brick: {
    id: 'warm_brick',
    name: 'Artisan Hearth Brick',
    tagline: 'Cozy whitewashed café brick with rustic warmth',
    baseColor: '#F3DFCF',
    patternColor: 'rgba(154, 92, 62, 0.2)',
    accentColor: '#9A5C3E',
  },
};

export const WALLPAPER_ORDER: WallpaperId[] = [
  'classic_stripe',
  'classic_cream',
  'pastel_pink',
  'cozy_cocoa',
  'mint_fresh',
  'floral_rose',
  'royal_damask',
  'terracotta_tile',
  'sage_botanical',
  'starry_velvet',
  'marble_gold',
  'warm_brick',
];
