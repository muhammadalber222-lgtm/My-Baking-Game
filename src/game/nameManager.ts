import { CustomerProfile, PetSpecies } from './types';

const STORAGE_KEY = 'fafa_bakery_name_history_v1';

// Strict reserved staff identities — NEVER reused for customers, callers, VIPs, pets, or reviews
export const RESERVED_STAFF_NAMES = new Set<string>([
  'fafa',
  'chef fafa',
  'nora',
  'leo',
  'henri',
  'maya',
]);

export function isReservedStaffName(name: string): boolean {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return false;
  if (RESERVED_STAFF_NAMES.has(normalized)) return true;
  const firstToken = normalized.split(/[\s·(]+/)[0] ?? '';
  return RESERVED_STAFF_NAMES.has(firstToken);
}

// 64 unique diverse customer names (34 female + 30 male), zero overlap with staff roster
const FEMALE_CUSTOMER_NAMES: string[] = [
  'Amara Okafor',
  'Beatrice Vance',
  'Camila Rojas',
  'Dahlia Lin',
  'Elena Rostova',
  'Farah Al-Mansoor',
  'Giulia Moretti',
  'Hana Sato',
  'Ines Navarro',
  'Jaya Patel',
  'Klara Lindqvist',
  'Layla Haddad',
  'Mei-Ling Zhou',
  'Nadia Benali',
  'Ophelia Grant',
  'Priya Nair',
  'Quinn Gallagher',
  'Rosa Delgado',
  'Sora Takahashi',
  'Tessa Brennan',
  'Uma Deshmukh',
  'Valeria Cruz',
  'Wendy Osei',
  'Ximena Morales',
  'Yara Khoury',
  'Zoya Petrov',
  'Amina Diallo',
  'Bianca Rossi',
  'Celine Moreau',
  'Freya Solberg',
  'Greta Hofman',
  'Iris Koval',
  'Keiko Aoki',
  'Sienna Brooks',
];

const MALE_CUSTOMER_NAMES: string[] = [
  'Arthur Pendelton',
  'Bruno Ferreira',
  'Caleb Osei',
  'Dante Conti',
  'Emil Lindholm',
  'Felix Bauer',
  'Gideon Brooks',
  'Hassan Al-Zahrani',
  'Ivan Novak',
  'Julian Mercer',
  'Kenji Watanabe',
  'Lucas Almeida',
  'Mateo Silva',
  'Nikolai Volkov',
  'Omar Farooq',
  'Paolo Bianchi',
  'Rafael Mendoza',
  'Samir Qureshi',
  'Tariq Mansour',
  'Victor Delcourt',
  'Willem De Vries',
  'Yusuf Demir',
  'Zane Holloway',
  'Arjun Kapoor',
  'Devon Sterling',
  'Elias Thorne',
  'Hugo Delacroix',
  'Kofi Mensah',
  'Marco Bellini',
  'Rohan Verma',
];

// 24 unique VIP & Mystery VIP titles/names (12 female + 12 male) so Lady Vivienne never repeats back-to-back
const FEMALE_VIP_NAMES: Array<{ name: string; title: string }> = [
  { name: 'Lady Vivienne Beaumont', title: 'VIP Gala Patissiere' },
  { name: 'Countess Aurelia Vance', title: 'VIP Salon Hostess' },
  { name: 'Duchess Celeste Moreau', title: 'VIP Pastry Collector' },
  { name: 'Dame Margot Delacroix', title: 'VIP Culinary Critic' },
  { name: 'Baroness Astrid Lind', title: 'VIP Opera Patron' },
  { name: 'Madame Evelina Conti', title: 'VIP Dessert Connoisseur' },
  { name: 'Lady Seraphina Sterling', title: 'VIP Grand Gala Guest' },
  { name: 'Countess Mireille Valois', title: 'VIP Boutique Editor' },
  { name: 'Dame Josephine Mercer', title: 'VIP Gourmet Judge' },
  { name: 'Lady Camille Deveraux', title: 'VIP Conservatory Patron' },
  { name: 'Duchess Isadora Rossi', title: 'VIP Royal Tea Host' },
  { name: 'Madame Clarisse Renard', title: 'VIP Patisserie Reviewer' },
];

const MALE_VIP_NAMES: Array<{ name: string; title: string }> = [
  { name: 'Chef Gaston Delacroix', title: 'VIP Michelin Critic' },
  { name: 'Lord Alistair Sterling', title: 'VIP Gourmet Patron' },
  { name: 'Sir Cedric Beaumont', title: 'VIP Grand Gala Host' },
  { name: 'Baron Maximilien Moreau', title: 'VIP Culinary Judge' },
  { name: 'Critic Remy Beauregard', title: 'VIP Gazette Food Critic' },
  { name: 'Duke Sebastian Valois', title: 'VIP Estate Connoisseur' },
  { name: 'Master Olivier Laurent', title: 'VIP Patisserie Mentor' },
  { name: 'Lord Reginald Ashford', title: 'VIP Royal Salon Guest' },
  { name: 'Signor Lorenzo Bellini', title: 'VIP Espresso & Tart Critic' },
  { name: 'Count Armand Deveraux', title: 'VIP Festival Patron' },
  { name: 'Sir Julian Montclair', title: 'VIP Conservatory Collector' },
  { name: 'Chef Marcel Lefevre', title: 'VIP Pastry Laureate' },
];

// 50 unique Pet Treats Counter names (10 per species) — separate shuffled no-repeat bag
const PET_NAME_POOLS: Record<PetSpecies, string[]> = {
  puppy: [
    'Barnaby',
    'Waffles',
    'Biscuit',
    'Truffle',
    'Pretzel',
    'Churro',
    'Pudding',
    'Maple',
    'Brioche',
    'Milo',
  ],
  kitten: [
    'Mochi',
    'Cleo',
    'Ginger',
    'Praline',
    'Macaron',
    'Velvet',
    'Nutmeg',
    'Saffron',
    'Tiramisu',
    'Pebble',
  ],
  bunny: [
    'Clover',
    'Cinnamon',
    'Marshmallow',
    'Cotton',
    'Honeybun',
    'Sorbet',
    'Puff',
    'Hazelnut',
    'Buttercup',
    'Flurry',
  ],
  bird: [
    'Sunny',
    'Kiwi',
    'Mango',
    'Pippin',
    'Lemon',
    'Yuzu',
    'Tangerine',
    'Zest',
    'Peaches',
    'Skye',
  ],
  hamster: [
    'Pip',
    'Nugget',
    'Sesame',
    'Poppy',
    'Acorn',
    'Almond',
    'Crumb',
    'Toffee',
    'Nibbles',
    'Peanut',
  ],
};

interface PersistedNameState {
  recentCustomers: string[];
  recentVips: string[];
  recentPets: string[];
}

interface BagState {
  femaleRegular: string[];
  maleRegular: string[];
  femaleVip: Array<{ name: string; title: string }>;
  maleVip: Array<{ name: string; title: string }>;
  pets: Record<PetSpecies, string[]>;
  recentCustomers: string[];
  recentVips: string[];
  recentPets: string[];
}

const MAX_RECENT_CUSTOMERS = 28;
const MAX_RECENT_VIPS = 12;
const MAX_RECENT_PETS = 18;

function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function loadPersistedHistory(): PersistedNameState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { recentCustomers: [], recentVips: [], recentPets: [] };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { recentCustomers: [], recentVips: [], recentPets: [] };
    const parsed = JSON.parse(raw) as Partial<PersistedNameState>;
    return {
      recentCustomers: Array.isArray(parsed.recentCustomers)
        ? parsed.recentCustomers
            .filter((x): x is string => typeof x === 'string' && !isReservedStaffName(x))
            .slice(-MAX_RECENT_CUSTOMERS)
        : [],
      recentVips: Array.isArray(parsed.recentVips)
        ? parsed.recentVips
            .filter((x): x is string => typeof x === 'string' && !isReservedStaffName(x))
            .slice(-MAX_RECENT_VIPS)
        : [],
      recentPets: Array.isArray(parsed.recentPets)
        ? parsed.recentPets
            .filter((x): x is string => typeof x === 'string' && !isReservedStaffName(x))
            .slice(-MAX_RECENT_PETS)
        : [],
    };
  } catch {
    return { recentCustomers: [], recentVips: [], recentPets: [] };
  }
}

function savePersistedHistory(state: BagState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const payload: PersistedNameState = {
      recentCustomers: state.recentCustomers.slice(-MAX_RECENT_CUSTOMERS),
      recentVips: state.recentVips.slice(-MAX_RECENT_VIPS),
      recentPets: state.recentPets.slice(-MAX_RECENT_PETS),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors safely
  }
}

let bagState: BagState | null = null;

function getBagState(): BagState {
  if (bagState) return bagState;
  const persisted = loadPersistedHistory();
  const buildOrder = <T>(pool: readonly T[], getKey: (item: T) => string, recent: string[]): T[] => {
    const recentSet = new Set(recent.map((r) => r.toLowerCase()));
    const fresh = shuffleArray(pool.filter((item) => !recentSet.has(getKey(item).toLowerCase())));
    const older = shuffleArray(pool.filter((item) => recentSet.has(getKey(item).toLowerCase())));
    // Put fresh items first (popped from end of array, so older at start and fresh at end)
    return [...older, ...fresh];
  };

  bagState = {
    femaleRegular: buildOrder(FEMALE_CUSTOMER_NAMES, (s) => s, persisted.recentCustomers),
    maleRegular: buildOrder(MALE_CUSTOMER_NAMES, (s) => s, persisted.recentCustomers),
    femaleVip: buildOrder(FEMALE_VIP_NAMES, (v) => v.name, persisted.recentVips),
    maleVip: buildOrder(MALE_VIP_NAMES, (v) => v.name, persisted.recentVips),
    pets: {
      puppy: buildOrder(PET_NAME_POOLS.puppy, (s) => s, persisted.recentPets),
      kitten: buildOrder(PET_NAME_POOLS.kitten, (s) => s, persisted.recentPets),
      bunny: buildOrder(PET_NAME_POOLS.bunny, (s) => s, persisted.recentPets),
      bird: buildOrder(PET_NAME_POOLS.bird, (s) => s, persisted.recentPets),
      hamster: buildOrder(PET_NAME_POOLS.hamster, (s) => s, persisted.recentPets),
    },
    recentCustomers: [...persisted.recentCustomers],
    recentVips: [...persisted.recentVips],
    recentPets: [...persisted.recentPets],
  };
  return bagState;
}

function normalizeExcludeSet(excludeNames?: Iterable<string>): Set<string> {
  const out = new Set<string>();
  if (!excludeNames) return out;
  for (const name of excludeNames) {
    if (!name) continue;
    const trimmed = name.trim().toLowerCase();
    if (trimmed) out.add(trimmed);
  }
  return out;
}

function recordRecent(list: string[], value: string, maxLen: number): void {
  const lower = value.toLowerCase();
  const idx = list.findIndex((item) => item.toLowerCase() === lower);
  if (idx >= 0) list.splice(idx, 1);
  list.push(value);
  while (list.length > maxLen) list.shift();
}

export function drawUniqueCustomerName(
  gender: 'male' | 'female',
  excludeNames?: Iterable<string>
): string {
  const state = getBagState();
  const excluded = normalizeExcludeSet(excludeNames);
  const bagKey = gender === 'male' ? 'maleRegular' : 'femaleRegular';
  const sourcePool = gender === 'male' ? MALE_CUSTOMER_NAMES : FEMALE_CUSTOMER_NAMES;

  const tryDrawFromBag = (strictRecent: boolean): string | null => {
    const bag = state[bagKey];
    const recentSet = new Set(
      state.recentCustomers.slice(-14).map((r) => r.toLowerCase())
    );
    for (let i = bag.length - 1; i >= 0; i--) {
      const candidate = bag[i];
      const lower = candidate.toLowerCase();
      if (isReservedStaffName(candidate)) continue;
      if (excluded.has(lower)) continue;
      if (strictRecent && recentSet.has(lower)) continue;
      bag.splice(i, 1);
      return candidate;
    }
    return null;
  };

  let picked = tryDrawFromBag(true);
  if (!picked) {
    // Refill bag with recent names pushed to the bottom so they won't appear back-to-back
    const recentTail = new Set(state.recentCustomers.slice(-8).map((r) => r.toLowerCase()));
    const fresh = shuffleArray(sourcePool.filter((n) => !recentTail.has(n.toLowerCase())));
    const older = shuffleArray(sourcePool.filter((n) => recentTail.has(n.toLowerCase())));
    state[bagKey] = [...older, ...fresh];
    picked = tryDrawFromBag(true) ?? tryDrawFromBag(false);
  }

  const finalName =
    picked ??
    sourcePool.find((n) => !excluded.has(n.toLowerCase()) && !isReservedStaffName(n)) ??
    sourcePool[0];

  recordRecent(state.recentCustomers, finalName, MAX_RECENT_CUSTOMERS);
  savePersistedHistory(state);
  return finalName;
}

export function drawUniqueVipIdentity(
  gender: 'male' | 'female',
  excludeNames?: Iterable<string>
): { name: string; title: string } {
  const state = getBagState();
  const excluded = normalizeExcludeSet(excludeNames);
  const bagKey = gender === 'male' ? 'maleVip' : 'femaleVip';
  const sourcePool = gender === 'male' ? MALE_VIP_NAMES : FEMALE_VIP_NAMES;

  const tryDraw = (strictRecent: boolean): { name: string; title: string } | null => {
    const bag = state[bagKey];
    const recentSet = new Set(state.recentVips.slice(-6).map((r) => r.toLowerCase()));
    for (let i = bag.length - 1; i >= 0; i--) {
      const cand = bag[i];
      const lower = cand.name.toLowerCase();
      if (isReservedStaffName(cand.name)) continue;
      if (excluded.has(lower)) continue;
      if (strictRecent && recentSet.has(lower)) continue;
      bag.splice(i, 1);
      return cand;
    }
    return null;
  };

  let picked = tryDraw(true);
  if (!picked) {
    const recentTail = new Set(state.recentVips.slice(-4).map((r) => r.toLowerCase()));
    const fresh = shuffleArray(sourcePool.filter((v) => !recentTail.has(v.name.toLowerCase())));
    const older = shuffleArray(sourcePool.filter((v) => recentTail.has(v.name.toLowerCase())));
    state[bagKey] = [...older, ...fresh];
    picked = tryDraw(true) ?? tryDraw(false);
  }

  const finalVip =
    picked ??
    sourcePool.find((v) => !excluded.has(v.name.toLowerCase()) && !isReservedStaffName(v.name)) ??
    sourcePool[0];

  recordRecent(state.recentVips, finalVip.name, MAX_RECENT_VIPS);
  savePersistedHistory(state);
  return finalVip;
}

export function drawUniquePetName(
  species: PetSpecies,
  excludeNames?: Iterable<string>
): string {
  const state = getBagState();
  const excluded = normalizeExcludeSet(excludeNames);
  const sourcePool = PET_NAME_POOLS[species] ?? PET_NAME_POOLS.puppy;

  const tryDraw = (strictRecent: boolean): string | null => {
    const bag = state.pets[species];
    const recentSet = new Set(state.recentPets.slice(-8).map((r) => r.toLowerCase()));
    for (let i = bag.length - 1; i >= 0; i--) {
      const cand = bag[i];
      const lower = cand.toLowerCase();
      if (isReservedStaffName(cand)) continue;
      if (excluded.has(lower)) continue;
      if (strictRecent && recentSet.has(lower)) continue;
      bag.splice(i, 1);
      return cand;
    }
    return null;
  };

  let picked = tryDraw(true);
  if (!picked) {
    const recentTail = new Set(state.recentPets.slice(-5).map((r) => r.toLowerCase()));
    const fresh = shuffleArray(sourcePool.filter((n) => !recentTail.has(n.toLowerCase())));
    const older = shuffleArray(sourcePool.filter((n) => recentTail.has(n.toLowerCase())));
    state.pets[species] = [...older, ...fresh];
    picked = tryDraw(true) ?? tryDraw(false);
  }

  const finalPet =
    picked ??
    sourcePool.find((n) => !excluded.has(n.toLowerCase()) && !isReservedStaffName(n)) ??
    sourcePool[0];

  recordRecent(state.recentPets, finalPet, MAX_RECENT_PETS);
  savePersistedHistory(state);
  return finalPet;
}

export function assignUniqueCustomerIdentity(
  template: CustomerProfile,
  options?: { isVip?: boolean; excludeNames?: Iterable<string> }
): CustomerProfile {
  const excluded = normalizeExcludeSet(options?.excludeNames);
  if (options?.isVip) {
    const vip = drawUniqueVipIdentity(template.gender, excluded);
    return {
      ...template,
      name: vip.name,
      title: vip.title,
    };
  }

  if (template.partner) {
    const primaryFull = drawUniqueCustomerName(template.gender, excluded);
    const primaryFirst = primaryFull.split(' ')[0];
    excluded.add(primaryFull.toLowerCase());
    excluded.add(primaryFirst.toLowerCase());
    const partnerFull = drawUniqueCustomerName(template.partner.gender, excluded);
    const partnerFirst = partnerFull.split(' ')[0];
    return {
      ...template,
      name: `${primaryFirst} & ${partnerFirst}`,
      partner: {
        ...template.partner,
        name: partnerFull,
      },
    };
  }

  const uniqueName = drawUniqueCustomerName(template.gender, excluded);
  return {
    ...template,
    name: uniqueName,
  };
}

/** Deduplicate status/modifier chip strings (case-insensitive) */
export function dedupeLabels(labels: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of labels) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

/** Prevent quote banners from repeating the speaker's name right at the start of the quote */
export function cleanQuoteRedundancy(speaker: string, text: string): string {
  const cleanSpeaker = speaker.replace(/\s*\([^)]*\)\s*/g, '').trim();
  if (!cleanSpeaker) return text;
  const escaped = cleanSpeaker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Strip redundant leading "Name:" or "Hi! This is Name." when speaker badge already displays Name
  return text.replace(new RegExp(`^${escaped}\\s*[:\\-–]\\s*`, 'i'), '').trim();
}
