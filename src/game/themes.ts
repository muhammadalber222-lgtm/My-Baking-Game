import { BakeryThemeId, MusicTrackId } from './types';

export interface BakeryThemeDef {
  id: BakeryThemeId;
  name: string;
  tagline: string;
  swatch: [string, string, string];
  // Canvas architectural palette
  wallTop: string;
  wallBottom: string;
  stripeColor: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  windowTrim: string;
  windowMullion: string;
  beamColor: string;
  awningA: string;
  awningB: string;
  tileBg: string;
  tileLine: string;
  shelfWood: string;
  shelfBracket: string;
  counterTop: string;
  counterMid: string;
  counterDark: string;
  counterEdge: string;
  counterHighlight: string;
  seatCushion: string;
  seatWood: string;
  tableTop: string;
  ambientKind: 'petals' | 'dust' | 'stars' | 'leaves' | 'snow';
  isNight: boolean;
  // UI Accent mood
  uiPrimary: string;
  uiPrimaryHover: string;
  uiSurfaceTint: string;
  uiBorder: string;
  uiBgOuter: string;
}

export const BAKERY_THEMES: Record<BakeryThemeId, BakeryThemeDef> = {
  sakura_cafe: {
    id: 'sakura_cafe',
    name: 'Sakura Tokyo Café',
    tagline: 'Blush cherry blossoms, pastel timber & sunlit spring breeze',
    swatch: ['#FDE8EE', '#E45C84', '#79A88F'],
    wallTop: '#FFF3F6',
    wallBottom: '#F9E1E8',
    stripeColor: 'rgba(232, 165, 186, 0.17)',
    skyTop: '#CBE6FA',
    skyMid: '#FCE2EC',
    skyBottom: '#FFD7E3',
    windowTrim: '#B57A66',
    windowMullion: '#FFF8FA',
    beamColor: 'rgba(255, 228, 240, 0.28)',
    awningA: '#E25B84',
    awningB: '#FFF7FA',
    tileBg: '#F6E6EB',
    tileLine: 'rgba(186, 128, 146, 0.22)',
    shelfWood: '#A36B52',
    shelfBracket: '#7A4C38',
    counterTop: '#D4A076',
    counterMid: '#BE875D',
    counterDark: '#9A6540',
    counterEdge: '#7D4D2E',
    counterHighlight: '#EBC19A',
    seatCushion: '#E47B9B',
    seatWood: '#8B5A42',
    tableTop: '#FFF5F7',
    ambientKind: 'petals',
    isNight: false,
    uiPrimary: '#D94668',
    uiPrimaryHover: '#BE3557',
    uiSurfaceTint: '#FFF9FB',
    uiBorder: '#E7C5D1',
    uiBgOuter: '#2B1920',
  },
  parisian_sunset: {
    id: 'parisian_sunset',
    name: 'Parisian Golden Hour',
    tagline: 'Warm terracotta sunset, striped bistro awning & honey oak',
    swatch: ['#FCEAD0', '#D96B38', '#C58A58'],
    wallTop: '#FDF4E5',
    wallBottom: '#F3DFC1',
    stripeColor: 'rgba(215, 170, 122, 0.16)',
    skyTop: '#F3A17B',
    skyMid: '#FAD09C',
    skyBottom: '#FFE5B4',
    windowTrim: '#B87E4E',
    windowMullion: '#FFF6E8',
    beamColor: 'rgba(255, 224, 158, 0.30)',
    awningA: '#C94D3B',
    awningB: '#FFF5E6',
    tileBg: '#F0DEC5',
    tileLine: 'rgba(166, 122, 84, 0.24)',
    shelfWood: '#8F5B3A',
    shelfBracket: '#6B4026',
    counterTop: '#C58A58',
    counterMid: '#B07546',
    counterDark: '#8F5831',
    counterEdge: '#714222',
    counterHighlight: '#DCA270',
    seatCushion: '#C95B48',
    seatWood: '#754629',
    tableTop: '#FDF2E1',
    ambientKind: 'dust',
    isNight: false,
    uiPrimary: '#C94D3B',
    uiPrimaryHover: '#AE3D2D',
    uiSurfaceTint: '#FFFBF5',
    uiBorder: '#DFCBB0',
    uiBgOuter: '#231712',
  },
  midnight_starry: {
    id: 'midnight_starry',
    name: 'Midnight Starry Patisserie',
    tagline: 'Velvet indigo sky, glowing café fairy lights & walnut wood',
    swatch: ['#232A4B', '#F5B841', '#5D3C2E'],
    wallTop: '#2E3250',
    wallBottom: '#23263E',
    stripeColor: 'rgba(124, 138, 198, 0.12)',
    skyTop: '#0E132B',
    skyMid: '#1C254B',
    skyBottom: '#353F72',
    windowTrim: '#C9964C',
    windowMullion: '#E8CFA0',
    beamColor: 'rgba(255, 214, 128, 0.14)',
    awningA: '#3D4675',
    awningB: '#E7C582',
    tileBg: '#323652',
    tileLine: 'rgba(232, 204, 150, 0.16)',
    shelfWood: '#5E3A2A',
    shelfBracket: '#3E2318',
    counterTop: '#7D4F36',
    counterMid: '#683E28',
    counterDark: '#4F2D1C',
    counterEdge: '#3A1F12',
    counterHighlight: '#A36E4E',
    seatCushion: '#8C3B57',
    seatWood: '#4B2B1C',
    tableTop: '#EAD8BE',
    ambientKind: 'stars',
    isNight: true,
    uiPrimary: '#C98A2E',
    uiPrimaryHover: '#B07520',
    uiSurfaceTint: '#FFFBF3',
    uiBorder: '#DEC499',
    uiBgOuter: '#141729',
  },
  mint_garden: {
    id: 'mint_garden',
    name: 'Mint Garden Conservatory',
    tagline: 'Sunlit greenhouse glass, sage wainscoting & botanical calm',
    swatch: ['#E5F6EE', '#2F9E72', '#C5A072'],
    wallTop: '#EEF9F3',
    wallBottom: '#DDF1E7',
    stripeColor: 'rgba(116, 184, 150, 0.15)',
    skyTop: '#A8DFF5',
    skyMid: '#D8F4EE',
    skyBottom: '#EEFCE8',
    windowTrim: '#4E826B',
    windowMullion: '#F6FFF9',
    beamColor: 'rgba(236, 255, 224, 0.28)',
    awningA: '#388E6C',
    awningB: '#F6FFF9',
    tileBg: '#E2F2EA',
    tileLine: 'rgba(84, 146, 118, 0.22)',
    shelfWood: '#9A7452',
    shelfBracket: '#705136',
    counterTop: '#CCA57C',
    counterMid: '#B89066',
    counterDark: '#96704A',
    counterEdge: '#745334',
    counterHighlight: '#E3C39E',
    seatCushion: '#469C79',
    seatWood: '#7D5B3E',
    tableTop: '#F5FBF8',
    ambientKind: 'leaves',
    isNight: false,
    uiPrimary: '#248A62',
    uiPrimaryHover: '#1B704E',
    uiSurfaceTint: '#F8FDFB',
    uiBorder: '#BDDCD0',
    uiBgOuter: '#162822',
  },
  alpine_winter: {
    id: 'alpine_winter',
    name: 'Alpine Winter Chalet',
    tagline: 'Falling snow outside frosted panes, cedar warmth & cocoa glow',
    swatch: ['#DCEAF5', '#3B6E9C', '#A6633C'],
    wallTop: '#F5EDE4',
    wallBottom: '#E6D6C5',
    stripeColor: 'rgba(176, 134, 102, 0.14)',
    skyTop: '#8FB7D9',
    skyMid: '#C7E0F4',
    skyBottom: '#EAF4FC',
    windowTrim: '#7D4E32',
    windowMullion: '#F4F9FD',
    beamColor: 'rgba(232, 244, 255, 0.24)',
    awningA: '#A83846',
    awningB: '#F7F1E8',
    tileBg: '#E6DCD2',
    tileLine: 'rgba(138, 110, 92, 0.22)',
    shelfWood: '#7C4B2E',
    shelfBracket: '#57331E',
    counterTop: '#B2744B',
    counterMid: '#9B603A',
    counterDark: '#7C4929',
    counterEdge: '#5E351B',
    counterHighlight: '#CF9369',
    seatCushion: '#A83F4C',
    seatWood: '#633A22',
    tableTop: '#FAF4EC',
    ambientKind: 'snow',
    isNight: false,
    uiPrimary: '#A83846',
    uiPrimaryHover: '#8E2B37',
    uiSurfaceTint: '#FCF9F5',
    uiBorder: '#D8C4B2',
    uiBgOuter: '#1E1A1F',
  },
};

export const THEME_ORDER: BakeryThemeId[] = [
  'sakura_cafe',
  'parisian_sunset',
  'midnight_starry',
  'mint_garden',
  'alpine_winter',
];

export interface MusicTrackInfo {
  id: MusicTrackId;
  title: string;
  vibe: string;
  bpm: number;
  accentColor: string;
}

export const MUSIC_TRACKS: MusicTrackInfo[] = [
  {
    id: 'sakura_lofi',
    title: 'Sakura Tea Lo-Fi',
    vibe: 'Chill Rhodes piano & soft café beats',
    bpm: 88,
    accentColor: '#E25B84',
  },
  {
    id: 'parisian_morning',
    title: 'Parisian Morning',
    vibe: 'Sunny French bossa-jazz & acoustic guitar',
    bpm: 112,
    accentColor: '#D96B38',
  },
  {
    id: 'sugar_waltz',
    title: 'Sugar Waltz',
    vibe: 'Dreamy 3/4 bakery accordion & harp',
    bpm: 124,
    accentColor: '#C98A2E',
  },
  {
    id: 'berry_swing',
    title: 'Berry Pop Swing',
    vibe: 'Upbeat playful marimba & bright kitchen groove',
    bpm: 128,
    accentColor: '#248A62',
  },
  {
    id: 'midnight_jazz',
    title: 'Midnight Cocoa Jazz',
    vibe: 'Smooth late-night lounge piano & walking bass',
    bpm: 94,
    accentColor: '#4F5D99',
  },
  {
    id: 'caramel_box',
    title: 'Caramel Music Box',
    vibe: 'Sparkling celesta chimes & gentle guitar lullaby',
    bpm: 102,
    accentColor: '#A83846',
  },
];
