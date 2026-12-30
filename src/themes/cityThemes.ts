import { ThemeKey, WeatherCondition } from '../../shared/types';

export type LayoutArchitecture =
  | 'editorial-arch'
  | 'cyber-bento'
  | 'coastal-wave'
  | 'art-deco'
  | 'indie-zine'
  | 'magazine-atelier';

export interface CityAtmosphere {
  themeName: string;
  heroPhoto: string;
  pageBgHex: string;
  pageBgDarkHex: string;
  overlayGradient: string;
  overlayDarkGradient: string;
  orbColors: [string, string, string];
  accentHex: string;
  accentHoverHex: string;
  accentTextHex: string;
  footerBgHex: string;
  footerAccentHex: string;
  motifLabel: string;
  taglineNote: string;
}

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
  atmosphere: CityAtmosphere;
}

const CITY_ATMOSPHERES: Record<string, CityAtmosphere> = {
  jaipur: {
    themeName: 'Royal Heritage',
    heroPhoto: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1800&q=85',
    pageBgHex: '#FAF0F2',
    pageBgDarkHex: '#211320',
    overlayGradient:
      'radial-gradient(circle at 12% 10%, rgba(236,102,148,0.34), transparent 44%), radial-gradient(circle at 86% 18%, rgba(246,192,98,0.32), transparent 42%), radial-gradient(circle at 72% 84%, rgba(138,92,202,0.24), transparent 46%)',
    overlayDarkGradient:
      'radial-gradient(circle at 14% 10%, rgba(226,90,136,0.28), transparent 42%), radial-gradient(circle at 86% 20%, rgba(146,96,216,0.22), transparent 40%)',
    orbColors: ['#F48FB1', '#E07A5F', '#B39DDB'],
    accentHex: '#C44D6B',
    accentHoverHex: '#A63C57',
    accentTextHex: '#9A2E4B',
    footerBgHex: '#3A1C32',
    footerAccentHex: '#F9D89C',
    motifLabel: 'JAIPUR · ROYAL HERITAGE',
    taglineNote: 'Vibrant pink, terracotta, royal purple & gold',
  },
  udaipur: {
    themeName: 'Lakeside Elegance',
    heroPhoto: 'https://images.unsplash.com/photo-1571586474585-eb06b013a79d?auto=format&fit=crop&w=1800&q=85',
    pageBgHex: '#EAF6F9',
    pageBgDarkHex: '#10212B',
    overlayGradient:
      'radial-gradient(circle at 10% 10%, rgba(64,196,214,0.34), transparent 44%), radial-gradient(circle at 85% 22%, rgba(178,158,238,0.3), transparent 42%), radial-gradient(circle at 65% 86%, rgba(248,164,176,0.28), transparent 46%)',
    overlayDarkGradient:
      'radial-gradient(circle at 15% 12%, rgba(44,172,196,0.26), transparent 42%), radial-gradient(circle at 85% 25%, rgba(138,118,214,0.22), transparent 42%)',
    orbColors: ['#4DD0E1', '#B39DDB', '#F48FB1'],
    accentHex: '#1E7F94',
    accentHoverHex: '#176778',
    accentTextHex: '#145D6D',
    footerBgHex: '#163547',
    footerAccentHex: '#B8EFF7',
    motifLabel: 'UDAIPUR · LAKESIDE ELEGANCE',
    taglineNote: 'Turquoise, deep lake blue, lavender & sunset pink',
  },
  mumbai: {
    themeName: 'Coastal Urban',
    heroPhoto: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1800&q=85',
    pageBgHex: '#EEF2FC',
    pageBgDarkHex: '#10182E',
    overlayGradient:
      'radial-gradient(circle at 10% 10%, rgba(66,142,244,0.32), transparent 44%), radial-gradient(circle at 88% 16%, rgba(252,134,108,0.32), transparent 42%), radial-gradient(circle at 52% 90%, rgba(154,108,228,0.24), transparent 46%)',
    overlayDarkGradient:
      'radial-gradient(circle at 12% 10%, rgba(56,122,226,0.28), transparent 42%), radial-gradient(circle at 88% 20%, rgba(240,118,92,0.24), transparent 40%)',
    orbColors: ['#64B5F6', '#FF8A65', '#BA68C8'],
    accentHex: '#2563EB',
    accentHoverHex: '#1D4ED8',
    accentTextHex: '#1E40AF',
    footerBgHex: '#172546',
    footerAccentHex: '#FFC2AD',
    motifLabel: 'MUMBAI · COASTAL URBAN',
    taglineNote: 'Electric blue, coral orange & twilight purple',
  },
  'new-delhi': {
    themeName: 'Heritage Meets Modern',
    heroPhoto: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1800&q=85',
    pageBgHex: '#F7EFEF',
    pageBgDarkHex: '#241418',
    overlayGradient:
      'radial-gradient(circle at 12% 12%, rgba(176,58,82,0.28), transparent 44%), radial-gradient(circle at 86% 18%, rgba(232,190,104,0.3), transparent 42%), radial-gradient(circle at 70% 88%, rgba(204,132,112,0.24), transparent 46%)',
    overlayDarkGradient:
      'radial-gradient(circle at 14% 12%, rgba(172,56,82,0.26), transparent 42%), radial-gradient(circle at 84% 24%, rgba(212,170,84,0.2), transparent 40%)',
    orbColors: ['#CE6A7E', '#E6C26E', '#D89A82'],
    accentHex: '#8E2942',
    accentHoverHex: '#731F34',
    accentTextHex: '#7A2037',
    footerBgHex: '#381822',
    footerAccentHex: '#F5D693',
    motifLabel: 'DELHI · HERITAGE MEETS MODERN',
    taglineNote: 'Burgundy, royal gold, deep red & sandstone',
  },
  goa: {
    themeName: 'Tropical Coastal',
    heroPhoto: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1800&q=85',
    pageBgHex: '#EBF9F7',
    pageBgDarkHex: '#0F2526',
    overlayGradient:
      'radial-gradient(circle at 14% 10%, rgba(45,212,191,0.34), transparent 44%), radial-gradient(circle at 86% 18%, rgba(252,148,128,0.32), transparent 42%), radial-gradient(circle at 46% 88%, rgba(74,222,128,0.24), transparent 46%)',
    overlayDarkGradient:
      'radial-gradient(circle at 14% 10%, rgba(36,184,166,0.26), transparent 42%), radial-gradient(circle at 86% 20%, rgba(242,130,108,0.24), transparent 40%)',
    orbColors: ['#2DD4BF', '#FF8F70', '#6EE7B7'],
    accentHex: '#0D9488',
    accentHoverHex: '#0F766E',
    accentTextHex: '#0F766E',
    footerBgHex: '#133F3D',
    footerAccentHex: '#FBCAB8',
    motifLabel: 'GOA · TROPICAL COASTAL',
    taglineNote: 'Tropical turquoise, coral, ocean blue & vibrant green',
  },
  manali: {
    themeName: 'Mountain Escape',
    heroPhoto: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1800&q=85',
    pageBgHex: '#EEF5FB',
    pageBgDarkHex: '#102026',
    overlayGradient:
      'radial-gradient(circle at 12% 10%, rgba(126,196,246,0.34), transparent 44%), radial-gradient(circle at 88% 22%, rgba(74,164,126,0.26), transparent 42%), radial-gradient(circle at 50% 90%, rgba(192,178,242,0.26), transparent 46%)',
    overlayDarkGradient:
      'radial-gradient(circle at 12% 10%, rgba(92,162,216,0.26), transparent 42%), radial-gradient(circle at 88% 24%, rgba(62,138,104,0.24), transparent 42%)',
    orbColors: ['#90CAF9', '#66BB9A', '#C5B3F0'],
    accentHex: '#1F6E58',
    accentHoverHex: '#175745',
    accentTextHex: '#175745',
    footerBgHex: '#16333B',
    footerAccentHex: '#CFE8FC',
    motifLabel: 'MANALI · MOUNTAIN ESCAPE',
    taglineNote: 'Icy blue, deep forest green & alpine lavender',
  },
  bengaluru: {
    themeName: 'Green Urban',
    heroPhoto: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=1800&q=85',
    pageBgHex: '#ECF7F2',
    pageBgDarkHex: '#10221C',
    overlayGradient:
      'radial-gradient(circle at 12% 10%, rgba(52,211,153,0.3), transparent 44%), radial-gradient(circle at 86% 20%, rgba(182,162,244,0.28), transparent 42%), radial-gradient(circle at 58% 88%, rgba(45,212,191,0.24), transparent 46%)',
    overlayDarkGradient:
      'radial-gradient(circle at 12% 10%, rgba(42,172,126,0.24), transparent 42%), radial-gradient(circle at 88% 22%, rgba(146,122,222,0.2), transparent 40%)',
    orbColors: ['#6EE7B7', '#5EEAD4', '#C4B5FD'],
    accentHex: '#059669',
    accentHoverHex: '#047857',
    accentTextHex: '#047857',
    footerBgHex: '#14382C',
    footerAccentHex: '#D1FAE5',
    motifLabel: 'BENGALURU · GREEN URBAN',
    taglineNote: 'Emerald, mint, electric teal & soft purple',
  },
  tokyo: {
    themeName: 'Neon Atelier',
    heroPhoto: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1800&q=85',
    pageBgHex: '#F3EEFC',
    pageBgDarkHex: '#15122A',
    overlayGradient:
      'radial-gradient(circle at 14% 12%, rgba(167,139,250,0.34), transparent 42%), radial-gradient(circle at 86% 20%, rgba(96,204,248,0.3), transparent 42%), radial-gradient(circle at 52% 86%, rgba(244,114,182,0.22), transparent 45%)',
    overlayDarkGradient:
      'radial-gradient(circle at 14% 12%, rgba(144,102,244,0.26), transparent 42%), radial-gradient(circle at 86% 20%, rgba(56,184,236,0.22), transparent 40%)',
    orbColors: ['#A78BFA', '#7DD3FC', '#F472B6'],
    accentHex: '#6D28D9',
    accentHoverHex: '#5B21B6',
    accentTextHex: '#5B21B6',
    footerBgHex: '#241B46',
    footerAccentHex: '#DDD6FE',
    motifLabel: 'TOKYO · NEON ATELIER',
    taglineNote: 'Violet glow, sky cyan & sakura neon',
  },
  paris: {
    themeName: 'Editorial Atelier',
    heroPhoto: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1800&q=85',
    pageBgHex: '#F8F0F4',
    pageBgDarkHex: '#221622',
    overlayGradient:
      'radial-gradient(circle at 14% 12%, rgba(232,162,192,0.34), transparent 42%), radial-gradient(circle at 86% 20%, rgba(176,208,238,0.32), transparent 42%), radial-gradient(circle at 55% 88%, rgba(246,214,162,0.24), transparent 45%)',
    overlayDarkGradient:
      'radial-gradient(circle at 14% 12%, rgba(196,112,152,0.24), transparent 42%), radial-gradient(circle at 86% 20%, rgba(112,152,192,0.2), transparent 40%)',
    orbColors: ['#F0A6C4', '#93C5FD', '#FDE68A'],
    accentHex: '#9D4468',
    accentHoverHex: '#803453',
    accentTextHex: '#803453',
    footerBgHex: '#351D2C',
    footerAccentHex: '#F8D8E6',
    motifLabel: 'PARIS · EDITORIAL ATELIER',
    taglineNote: 'Dusty rose, powder sky & warm champagne',
  },
};

const DEFAULT_ATMOSPHERE: CityAtmosphere = {
  themeName: 'Vibrant Editorial',
  heroPhoto: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1800&q=85',
  pageBgHex: '#F3F2FA',
  pageBgDarkHex: '#13192B',
  overlayGradient:
    'radial-gradient(circle at 12% 10%, rgba(196,181,253,0.42), transparent 44%), radial-gradient(circle at 88% 18%, rgba(110,231,183,0.34), transparent 42%), radial-gradient(circle at 60% 88%, rgba(147,197,253,0.34), transparent 46%)',
  overlayDarkGradient:
    'radial-gradient(circle at 12% 10%, rgba(124,96,216,0.24), transparent 42%), radial-gradient(circle at 88% 20%, rgba(56,162,126,0.22), transparent 40%)',
  orbColors: ['#C4B5FD', '#6EE7B7', '#93C5FD'],
  accentHex: '#C97860',
  accentHoverHex: '#B4644D',
  accentTextHex: '#9D4E38',
  footerBgHex: '#26354A',
  footerAccentHex: '#F6EDC9',
  motifLabel: 'WHERETO EDITION',
  taglineNote: 'Vibrant multi-colour editorial atmosphere',
};

function resolveAtmosphere(cityName: string, region: string): CityAtmosphere {
  const slug = cityName.toLowerCase().trim().replace(/\s+/g, '-');
  if (CITY_ATMOSPHERES[slug]) return CITY_ATMOSPHERES[slug];
  if (slug.includes('delhi') || slug.includes('gurugram') || slug.includes('noida') || slug.includes('agra')) {
    return { ...CITY_ATMOSPHERES['new-delhi'], motifLabel: `${cityName.toUpperCase()} · HERITAGE` };
  }
  const r = region.toLowerCase();
  if (r.includes('rajasthan')) {
    return { ...CITY_ATMOSPHERES.jaipur, motifLabel: `${cityName.toUpperCase()} · RAJASTHAN HERITAGE` };
  }
  if (r.includes('himachal') || r.includes('uttarakhand') || r.includes('kashmir') || r.includes('ladakh') || r.includes('sikkim') || r.includes('meghalaya')) {
    return { ...CITY_ATMOSPHERES.manali, motifLabel: `${cityName.toUpperCase()} · MOUNTAIN ESCAPE` };
  }
  if (r.includes('kerala') || r.includes('goa') || r.includes('konkan') || r.includes('andaman') || r.includes('puducherry') || r.includes('tamil')) {
    return { ...CITY_ATMOSPHERES.goa, motifLabel: `${cityName.toUpperCase()} · COASTAL ESCAPE` };
  }
  if (r.includes('karnataka') || r.includes('telangana') || r.includes('madhya')) {
    return { ...CITY_ATMOSPHERES.bengaluru, motifLabel: `${cityName.toUpperCase()} · GREEN URBAN` };
  }
  if (r.includes('maharashtra') || r.includes('gujarat') || r.includes('west bengal')) {
    return { ...CITY_ATMOSPHERES.mumbai, motifLabel: `${cityName.toUpperCase()} · URBAN COAST` };
  }
  return { ...DEFAULT_ATMOSPHERE, motifLabel: `${cityName.toUpperCase()} EDITION` };
}

export function applyCityAtmosphereToDom(
  atmosphere: CityAtmosphere,
  colorMode: 'light' | 'dark',
  _weather: WeatherCondition
): void {
  const root = document.documentElement;
  const isDark = colorMode === 'dark';
  root.style.setProperty('--wt-bg', isDark ? atmosphere.pageBgDarkHex : atmosphere.pageBgHex);
  root.style.setProperty('--wt-city-accent', atmosphere.accentHex);
  root.style.setProperty('--wt-city-footer', atmosphere.footerBgHex);
  root.style.setProperty('--wt-city-footer-accent', atmosphere.footerAccentHex);
}

export function buildUnifiedTheme(
  cityName: string,
  region: string,
  themeKey: ThemeKey,
  colorMode: 'light' | 'dark',
  _weather: WeatherCondition
): CityThemeConfig {
  const isDark = colorMode === 'dark';
  const atmosphere = resolveAtmosphere(cityName, region);

  const layoutMode: LayoutArchitecture =
    themeKey === 'jaipur'
      ? 'editorial-arch'
      : themeKey === 'tokyo'
        ? 'cyber-bento'
        : themeKey === 'goa'
          ? 'coastal-wave'
          : themeKey === 'mumbai'
            ? 'art-deco'
            : themeKey === 'bengaluru'
              ? 'indie-zine'
              : themeKey === 'paris'
                ? 'magazine-atelier'
                : 'editorial-arch';

  return {
    key: themeKey,
    cityLabel: `${cityName} · ${region}`,
    vibeBadge: atmosphere.themeName,
    layoutMode,
    isDark,
    pageBg: 'bg-[var(--wt-bg)]',
    patternClass: '',
    textPrimary: 'text-[var(--wt-text)]',
    textMuted: 'text-[var(--wt-text-muted)]',
    surface: 'bg-[var(--wt-surface)] backdrop-blur-xl',
    surfaceElevated: 'bg-[var(--wt-surface-elevated)]',
    border: 'border-[var(--wt-border)]',
    accentBg: 'bg-[var(--wt-accent)] hover:bg-[var(--wt-accent-hover)]',
    accentText: 'text-[var(--wt-accent-text)]',
    accentSoft: 'bg-[var(--wt-accent-soft)] text-[var(--wt-accent-text)]',
    secondaryPill: 'bg-[var(--wt-surface-elevated)] text-[var(--wt-text-muted)] border-[var(--wt-border)]',
    orbOne: isDark ? 'bg-[#E05A47]/10' : 'bg-[#E05A47]/8',
    orbTwo: isDark ? 'bg-[#3B82F6]/10' : 'bg-[#0B1020]/5',
    heroTitleFont: 'font-editorial tracking-tight font-normal',
    cardRadius: 'rounded-[var(--wt-radius-card)]',
    gridVariant: 'relaxed',
    tickerText: atmosphere.motifLabel,
    motifLabel: atmosphere.motifLabel,
    atmosphere,
  };
}
