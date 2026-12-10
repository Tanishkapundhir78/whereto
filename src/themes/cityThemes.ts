import { ThemeKey, WeatherCondition } from '../../shared/types';

export type LayoutArchitecture =
  | 'editorial-arch'
  | 'cyber-bento'
  | 'coastal-wave'
  | 'art-deco'
  | 'indie-zine'
  | 'magazine-atelier';

export interface CityThemeConfig {
  key: ThemeKey;
  cityLabel: string;
  vibeBadge: string;
  layoutMode: LayoutArchitecture;
  isDark: boolean;
  pageBg: string;
  patternClass: string;
  textPrimary: string;
  textMuted: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  accentBg: string;
  accentText: string;
  accentSoft: string;
  secondaryPill: string;
  orbOne: string;
  orbTwo: string;
  heroTitleFont: string;
  cardRadius: string;
  gridVariant: 'asymmetric' | 'bento' | 'relaxed' | 'columns';
  tickerText: string;
  motifLabel: string;
}

export const CITY_THEMES: Record<Exclude<ThemeKey, 'dynamic'>, CityThemeConfig> = {
  jaipur: {
    key: 'jaipur',
    cityLabel: 'Jaipur · Pink City Edition',
    vibeBadge: 'Sandstone Jharokha Editorial',
    layoutMode: 'editorial-arch',
    isDark: false,
    pageBg: 'bg-[#FBF5EE]',
    patternClass: 'pattern-jaipur',
    textPrimary: 'text-[#1F1216]',
    textMuted: 'text-[#6A5156]',
    surface: 'bg-[#FFFDF9]/80 backdrop-blur-xl',
    surfaceElevated: 'bg-[#FFFFFF]/95 backdrop-blur-2xl',
    border: 'border-[#E6D3C5]',
    accentBg: 'bg-gradient-to-r from-[#B83B48] via-[#CE5A49] to-[#D9822B]',
    accentText: 'text-[#B83B48]',
    accentSoft: 'bg-[#F8E7E3] text-[#8F2834]',
    secondaryPill: 'bg-[#F6EDE3] text-[#6B422D] border-[#E5D0BE]',
    orbOne: 'bg-[#E89B8B]/20',
    orbTwo: 'bg-[#E9B872]/20',
    heroTitleFont: 'font-editorial tracking-tight font-normal',
    cardRadius: 'rounded-t-[2.25rem] rounded-b-2xl',
    gridVariant: 'asymmetric',
    tickerText: 'HAWA MAHAL GOLDEN HOUR · C-SCHEME SPECIALTY ROASTS · STEPWELL HIDDEN GEMS · ROOFTOP CHAI RADAR',
    motifLabel: 'JHAROKHA ARCH EDITION',
  },
  tokyo: {
    key: 'tokyo',
    cityLabel: 'Tokyo · Shibuya Night Grid',
    vibeBadge: 'Obsidian Cyber Bento',
    layoutMode: 'cyber-bento',
    isDark: true,
    pageBg: 'bg-[#07080F]',
    patternClass: 'pattern-tokyo',
    textPrimary: 'text-[#F5F7FF]',
    textMuted: 'text-[#969DB8]',
    surface: 'bg-[#10121E]/80 backdrop-blur-xl',
    surfaceElevated: 'bg-[#151828]/95 backdrop-blur-2xl',
    border: 'border-white/10',
    accentBg: 'bg-gradient-to-r from-[#FF2E63] via-[#9D4EDD] to-[#08D9D6]',
    accentText: 'text-[#08D9D6]',
    accentSoft: 'bg-[#FF2E63]/15 text-[#FF7A9E] border border-[#FF2E63]/25',
    secondaryPill: 'bg-white/5 text-[#08D9D6] border-white/10',
    orbOne: 'bg-[#FF2E63]/14',
    orbTwo: 'bg-[#08D9D6]/14',
    heroTitleFont: 'font-syne tracking-tight uppercase',
    cardRadius: 'rounded-2xl',
    gridVariant: 'bento',
    tickerText: 'SHIMOKITA VINYL LANES · 24H KISSATEN RADAR · DAIKANYAMA DESIGN BENTO · MIDNIGHT YAKITORI ALLEYS',
    motifLabel: '東京 // CYBER BENTO',
  },
  goa: {
    key: 'goa',
    cityLabel: 'Goa · Konkan Coastline',
    vibeBadge: 'Sunlit Coastal Wave',
    layoutMode: 'coastal-wave',
    isDark: false,
    pageBg: 'bg-[#F7FBF9]',
    patternClass: 'pattern-goa',
    textPrimary: 'text-[#0E242B]',
    textMuted: 'text-[#4F6D75]',
    surface: 'bg-white/80 backdrop-blur-xl',
    surfaceElevated: 'bg-white/95 backdrop-blur-2xl',
    border: 'border-[#CFE5E3]',
    accentBg: 'bg-gradient-to-r from-[#0A7B83] via-[#10B981] to-[#E05D52]',
    accentText: 'text-[#0A7B83]',
    accentSoft: 'bg-[#E1F4F4] text-[#085E64]',
    secondaryPill: 'bg-[#FDF0ED] text-[#B8453B] border-[#F4D0C9]',
    orbOne: 'bg-[#38BDF8]/18',
    orbTwo: 'bg-[#FB7185]/16',
    heroTitleFont: 'font-grotesk tracking-tight',
    cardRadius: 'rounded-[2rem]',
    gridVariant: 'relaxed',
    tickerText: 'CHAPORA CLIFF SUNDOWNERS · ASSAGAO FOREST CAFES · FONTAINHAS PASTEL WALK · NO-CROWD COASTLINE',
    motifLabel: 'PALM & TIDE EDITION',
  },
  mumbai: {
    key: 'mumbai',
    cityLabel: 'Mumbai · Marine Drive Deco',
    vibeBadge: 'Midnight Art Deco Brass',
    layoutMode: 'art-deco',
    isDark: true,
    pageBg: 'bg-[#09121C]',
    patternClass: 'pattern-mumbai',
    textPrimary: 'text-[#FAF4E4]',
    textMuted: 'text-[#A6B6C7]',
    surface: 'bg-[#101E2E]/85 backdrop-blur-xl',
    surfaceElevated: 'bg-[#142538]/95 backdrop-blur-2xl',
    border: 'border-amber-200/15',
    accentBg: 'bg-gradient-to-r from-[#E5A93C] via-[#E07A2F] to-[#D64550]',
    accentText: 'text-[#F0B949]',
    accentSoft: 'bg-[#E5A93C]/15 text-[#F6CA6E] border border-[#E5A93C]/25',
    secondaryPill: 'bg-white/5 text-[#F0B949] border-amber-200/15',
    orbOne: 'bg-[#E5A93C]/14',
    orbTwo: 'bg-[#38BDF8]/12',
    heroTitleFont: 'font-syne tracking-tight',
    cardRadius: 'rounded-2xl',
    gridVariant: 'bento',
    tickerText: 'BANDRA CACAO LABS · KALA GHODA HERITAGE · 2 AM MARINE DRIVE CHAI · MONSOON BOOK SANCTUARIES',
    motifLabel: 'BOMBAY ART DECO',
  },
  bengaluru: {
    key: 'bengaluru',
    cityLabel: 'Bengaluru · Canopy Zine',
    vibeBadge: 'Botanical Indie Editorial',
    layoutMode: 'indie-zine',
    isDark: false,
    pageBg: 'bg-[#F2F6F2]',
    patternClass: 'pattern-bengaluru',
    textPrimary: 'text-[#15231A]',
    textMuted: 'text-[#4D6354]',
    surface: 'bg-white/85 backdrop-blur-xl',
    surfaceElevated: 'bg-white/95 backdrop-blur-2xl',
    border: 'border-[#CCE0CE]',
    accentBg: 'bg-gradient-to-r from-[#1E4D38] via-[#2D6A4F] to-[#6D3FC7]',
    accentText: 'text-[#1E4D38]',
    accentSoft: 'bg-[#E3F1E6] text-[#1A4532]',
    secondaryPill: 'bg-[#F0EBFA] text-[#5B2EC2] border-[#DCD0F5]',
    orbOne: 'bg-[#52B788]/18',
    orbTwo: 'bg-[#8B5CF6]/14',
    heroTitleFont: 'font-grotesk tracking-tight',
    cardRadius: 'rounded-3xl',
    gridVariant: 'relaxed',
    tickerText: 'INDIRANAGAR MICRO-ROASTERS · CHURCH STREET BOOK HUNTS · SANKEY TANK CANOPY · INDIE POP-UP RADAR',
    motifLabel: 'GARDEN CITY ZINE',
  },
  paris: {
    key: 'paris',
    cityLabel: 'Paris · Atelier Editorial',
    vibeBadge: 'Champagne & Oxblood Print',
    layoutMode: 'magazine-atelier',
    isDark: false,
    pageBg: 'bg-[#FAF6F0]',
    patternClass: 'pattern-paris',
    textPrimary: 'text-[#1E1417]',
    textMuted: 'text-[#6A5459]',
    surface: 'bg-[#FFFDF9]/85 backdrop-blur-xl',
    surfaceElevated: 'bg-white/95 backdrop-blur-2xl',
    border: 'border-[#E3D5C7]',
    accentBg: 'bg-gradient-to-r from-[#6E1A32] via-[#972C45] to-[#B08735]',
    accentText: 'text-[#6E1A32]',
    accentSoft: 'bg-[#F3E1E6] text-[#6E1A32]',
    secondaryPill: 'bg-[#F5EFE4] text-[#75571E] border-[#E4D4B7]',
    orbOne: 'bg-[#6E1A32]/12',
    orbTwo: 'bg-[#B08735]/16',
    heroTitleFont: 'font-editorial tracking-tight font-normal',
    cardRadius: 'rounded-t-[2rem] rounded-b-xl',
    gridVariant: 'columns',
    tickerText: 'LE MARAIS MICRO-ESPRESSO · CANAL SAINT-MARTIN PICNICS · BELLEVILLE SKYLINE · HIDDEN WINE COURTYARDS',
    motifLabel: 'ATELIER PARISIEN',
  },
};

export function resolveCityTheme(
  themeKey: ThemeKey,
  cityName: string,
  weather: WeatherCondition
): CityThemeConfig {
  if (themeKey !== 'dynamic' && CITY_THEMES[themeKey]) {
    return CITY_THEMES[themeKey];
  }

  const rainyOrNight = weather === 'rainy' || weather === 'chilly';
  if (rainyOrNight) {
    return {
      ...CITY_THEMES.mumbai,
      key: 'dynamic',
      cityLabel: `${cityName} · Atmospheric Night`,
      vibeBadge: `Adaptive ${weather.toUpperCase()} Edition`,
      tickerText: `LIVE AUTO-DISCOVERED SPOTS IN ${cityName.toUpperCase()} · ≥3.0★ QUALITY VERIFIED · REAL-TIME WEATHER INTELLIGENCE`,
      motifLabel: 'ADAPTIVE NIGHT RADAR',
    };
  }

  return {
    ...CITY_THEMES.jaipur,
    key: 'dynamic',
    cityLabel: `${cityName} · Live Editorial`,
    vibeBadge: `Adaptive ${weather.toUpperCase()} Edition`,
    tickerText: `LIVE AUTO-DISCOVERED SPOTS IN ${cityName.toUpperCase()} · ≥3.0★ QUALITY VERIFIED · HIDDEN GEM DISCOVERY`,
    motifLabel: 'ADAPTIVE CITY ENGINE',
  };
}
