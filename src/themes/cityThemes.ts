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
  pageBgHex: string;
  pageBgDarkHex: string;
  overlayGradient: string;
  overlayDarkGradient: string;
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
    pageBgHex: '#F9F0EA',
    pageBgDarkHex: '#231618',
    overlayGradient:
      'radial-gradient(circle at 12% 10%, rgba(232,165,152,0.28), transparent 42%), radial-gradient(circle at 88% 18%, rgba(246,214,154,0.28), transparent 40%), radial-gradient(circle at 75% 85%, rgba(201,120,96,0.16), transparent 45%)',
    overlayDarkGradient:
      'radial-gradient(circle at 14% 10%, rgba(201,120,96,0.22), transparent 42%), radial-gradient(circle at 86% 20%, rgba(230,185,112,0.14), transparent 40%)',
    accentHex: '#C4624B',
    accentHoverHex: '#A94F3B',
    accentTextHex: '#9C422E',
    footerBgHex: '#3A2124',
    footerAccentHex: '#F5D2A8',
    motifLabel: 'JAIPUR · ROYAL HERITAGE',
    taglineNote: 'Sandstone, terracotta & heritage pink',
  },
  udaipur: {
    themeName: 'Lakeside Elegance',
    pageBgHex: '#EDF5F6',
    pageBgDarkHex: '#132127',
    overlayGradient:
      'radial-gradient(circle at 12% 12%, rgba(141,198,210,0.28), transparent 44%), radial-gradient(circle at 85% 22%, rgba(220,235,221,0.34), transparent 42%), radial-gradient(circle at 68% 85%, rgba(248,212,188,0.22), transparent 45%)',
    overlayDarkGradient:
      'radial-gradient(circle at 15% 12%, rgba(86,160,178,0.22), transparent 42%), radial-gradient(circle at 85% 25%, rgba(120,172,148,0.14), transparent 42%)',
    accentHex: '#2D7D8A',
    accentHoverHex: '#226570',
    accentTextHex: '#1E5B66',
    footerBgHex: '#1B3640',
    footerAccentHex: '#CFEAEF',
    motifLabel: 'UDAIPUR · LAKESIDE ELEGANCE',
    taglineNote: 'Lake aqua, ivory & sage serenity',
  },
  mumbai: {
    themeName: 'Coastal Urban',
    pageBgHex: '#EDF3F8',
    pageBgDarkHex: '#121B28',
    overlayGradient:
      'radial-gradient(circle at 10% 10%, rgba(99,151,198,0.26), transparent 44%), radial-gradient(circle at 88% 16%, rgba(244,174,148,0.28), transparent 40%), radial-gradient(circle at 50% 90%, rgba(164,182,199,0.2), transparent 45%)',
    overlayDarkGradient:
      'radial-gradient(circle at 12% 10%, rgba(72,126,176,0.22), transparent 42%), radial-gradient(circle at 88% 20%, rgba(224,126,102,0.18), transparent 40%)',
    accentHex: '#2E6694',
    accentHoverHex: '#224F75',
    accentTextHex: '#1F4B6E',
    footerBgHex: '#1C2E42',
    footerAccentHex: '#F7C9B6',
    motifLabel: 'MUMBAI · COASTAL URBAN',
    taglineNote: 'Ocean blue, sunset coral & Art Deco slate',
  },
  'new-delhi': {
    themeName: 'Heritage Meets Modern',
    pageBgHex: '#F4F0EC',
    pageBgDarkHex: '#201619',
    overlayGradient:
      'radial-gradient(circle at 12% 12%, rgba(188,143,124,0.24), transparent 42%), radial-gradient(circle at 86% 18%, rgba(176,188,158,0.24), transparent 42%), radial-gradient(circle at 70% 88%, rgba(138,62,78,0.14), transparent 45%)',
    overlayDarkGradient:
      'radial-gradient(circle at 14% 12%, rgba(154,68,86,0.22), transparent 42%), radial-gradient(circle at 84% 24%, rgba(136,154,116,0.14), transparent 40%)',
    accentHex: '#7E3546',
    accentHoverHex: '#662837',
    accentTextHex: '#6A2938',
    footerBgHex: '#331B22',
    footerAccentHex: '#E9D3B8',
    motifLabel: 'DELHI · HERITAGE MEETS MODERN',
    taglineNote: 'Burgundy, sandstone & Lutyens olive',
  },
  goa: {
    themeName: 'Tropical Coastal',
    pageBgHex: '#EDF6F3',
    pageBgDarkHex: '#112221',
    overlayGradient:
      'radial-gradient(circle at 14% 10%, rgba(114,202,188,0.28), transparent 44%), radial-gradient(circle at 86% 18%, rgba(248,214,178,0.3), transparent 40%), radial-gradient(circle at 45% 88%, rgba(244,158,136,0.2), transparent 45%)',
    overlayDarkGradient:
      'radial-gradient(circle at 14% 10%, rgba(64,168,152,0.22), transparent 42%), radial-gradient(circle at 86% 20%, rgba(235,146,120,0.16), transparent 40%)',
    accentHex: '#1F8A7A',
    accentHoverHex: '#176E61',
    accentTextHex: '#15665A',
    footerBgHex: '#173A36',
    footerAccentHex: '#F9D3B9',
    motifLabel: 'GOA · TROPICAL COASTAL',
    taglineNote: 'Seafoam, turquoise & warm beach coral',
  },
  manali: {
    themeName: 'Mountain Escape',
    pageBgHex: '#EFF4F7',
    pageBgDarkHex: '#131D22',
    overlayGradient:
      'radial-gradient(circle at 12% 10%, rgba(162,196,216,0.32), transparent 44%), radial-gradient(circle at 88% 22%, rgba(154,190,168,0.28), transparent 42%), radial-gradient(circle at 50% 90%, rgba(255,255,255,0.45), transparent 50%)',
    overlayDarkGradient:
      'radial-gradient(circle at 12% 10%, rgba(108,154,182,0.22), transparent 42%), radial-gradient(circle at 88% 24%, rgba(78,136,104,0.18), transparent 42%)',
    accentHex: '#2E614E',
    accentHoverHex: '#234C3D',
    accentTextHex: '#214A3B',
    footerBgHex: '#1D3338',
    footerAccentHex: '#DCEAF5',
    motifLabel: 'MANALI · MOUNTAIN ESCAPE',
    taglineNote: 'Misty blue, alpine forest & snow crispness',
  },
  bengaluru: {
    themeName: 'Green Urban',
    pageBgHex: '#F0F5F0',
    pageBgDarkHex: '#15201A',
    overlayGradient:
      'radial-gradient(circle at 12% 10%, rgba(168,204,174,0.32), transparent 44%), radial-gradient(circle at 86% 20%, rgba(233,226,248,0.3), transparent 42%), radial-gradient(circle at 60% 88%, rgba(220,235,221,0.3), transparent 45%)',
    overlayDarkGradient:
      'radial-gradient(circle at 12% 10%, rgba(92,152,108,0.22), transparent 42%), radial-gradient(circle at 88% 22%, rgba(138,118,198,0.14), transparent 40%)',
    accentHex: '#356E4B',
    accentHoverHex: '#28563A',
    accentTextHex: '#27573A',
    footerBgHex: '#1F3629',
    footerAccentHex: '#DCEBDD',
    motifLabel: 'BENGALURU · GREEN URBAN',
    taglineNote: 'Canopy sage, botanical green & calm light',
  },
  tokyo: {
    themeName: 'Neon Atelier',
    pageBgHex: '#F3EFF8',
    pageBgDarkHex: '#141326',
    overlayGradient:
      'radial-gradient(circle at 14% 12%, rgba(202,182,240,0.28), transparent 42%), radial-gradient(circle at 86% 20%, rgba(168,214,238,0.28), transparent 40%)',
    overlayDarkGradient:
      'radial-gradient(circle at 14% 12%, rgba(154,112,230,0.22), transparent 42%), radial-gradient(circle at 86% 20%, rgba(76,176,220,0.18), transparent 40%)',
    accentHex: '#5A4A9E',
    accentHoverHex: '#473980',
    accentTextHex: '#46387E',
    footerBgHex: '#221E3F',
    footerAccentHex: '#DCEAF5',
    motifLabel: 'TOKYO · NEON ATELIER',
    taglineNote: 'Soft indigo, porcelain & twilight glow',
  },
  paris: {
    themeName: 'Editorial Atelier',
    pageBgHex: '#F6F1F3',
    pageBgDarkHex: '#21181F',
    overlayGradient:
      'radial-gradient(circle at 14% 12%, rgba(232,196,208,0.3), transparent 42%), radial-gradient(circle at 86% 20%, rgba(212,226,238,0.3), transparent 42%)',
    overlayDarkGradient:
      'radial-gradient(circle at 14% 12%, rgba(190,118,142,0.2), transparent 42%), radial-gradient(circle at 86% 20%, rgba(110,148,178,0.16), transparent 40%)',
    accentHex: '#8E4B62',
    accentHoverHex: '#733B4E',
    accentTextHex: '#70384B',
    footerBgHex: '#33202B',
    footerAccentHex: '#F2DDE3',
    motifLabel: 'PARIS · EDITORIAL ATELIER',
    taglineNote: 'Dusty rose, limestone & Left Bank ink',
  },
};

const DEFAULT_ATMOSPHERE: CityAtmosphere = {
  themeName: 'Editorial Pastel',
  pageBgHex: '#F4F3F7',
  pageBgDarkHex: '#121926',
  overlayGradient:
    'radial-gradient(circle at 12% 10%, rgba(233,226,248,0.45), transparent 42%), radial-gradient(circle at 88% 18%, rgba(220,235,221,0.4), transparent 40%), radial-gradient(circle at 60% 88%, rgba(220,234,245,0.38), transparent 45%)',
  overlayDarkGradient:
    'radial-gradient(circle at 12% 10%, rgba(102,84,160,0.2), transparent 42%), radial-gradient(circle at 88% 20%, rgba(56,118,92,0.18), transparent 40%)',
  accentHex: '#C97860',
  accentHoverHex: '#B4644D',
  accentTextHex: '#9D4E38',
  footerBgHex: '#26354A',
  footerAccentHex: '#F6EDC9',
  motifLabel: 'WHERETO EDITION',
  taglineNote: 'Multi-colour editorial palette',
};

function resolveAtmosphere(cityName: string, region: string): CityAtmosphere {
  const slug = cityName.toLowerCase().trim().replace(/\s+/g, '-');
  if (CITY_ATMOSPHERES[slug]) return CITY_ATMOSPHERES[slug];
  if (slug.includes('delhi') || slug.includes('gurugram') || slug.includes('noida')) {
    return { ...CITY_ATMOSPHERES['new-delhi'], motifLabel: `${cityName.toUpperCase()} · ${CITY_ATMOSPHERES['new-delhi'].themeName.toUpperCase()}` };
  }
  const r = region.toLowerCase();
  if (r.includes('rajasthan')) {
    return { ...CITY_ATMOSPHERES.jaipur, motifLabel: `${cityName.toUpperCase()} · RAJASTHAN HERITAGE` };
  }
  if (r.includes('himachal') || r.includes('uttarakhand') || r.includes('kashmir') || r.includes('sikkim')) {
    return { ...CITY_ATMOSPHERES.manali, motifLabel: `${cityName.toUpperCase()} · MOUNTAIN ESCAPE` };
  }
  if (r.includes('kerala') || r.includes('goa') || r.includes('konkan') || r.includes('andaman')) {
    return { ...CITY_ATMOSPHERES.goa, motifLabel: `${cityName.toUpperCase()} · COASTAL ESCAPE` };
  }
  if (r.includes('karnataka')) {
    return { ...CITY_ATMOSPHERES.bengaluru, motifLabel: `${cityName.toUpperCase()} · GREEN URBAN` };
  }
  if (r.includes('maharashtra')) {
    return { ...CITY_ATMOSPHERES.mumbai, motifLabel: `${cityName.toUpperCase()} · COASTAL METRO` };
  }
  return { ...DEFAULT_ATMOSPHERE, motifLabel: `${cityName.toUpperCase()} EDITION` };
}

export function applyCityAtmosphereToDom(
  atmosphere: CityAtmosphere,
  colorMode: 'light' | 'dark',
  weather: WeatherCondition
): void {
  const root = document.documentElement;
  const isDark = colorMode === 'dark';
  const weatherOverlay =
    weather === 'rainy'
      ? ', linear-gradient(180deg, rgba(64,94,128,0.08), rgba(64,94,128,0.03))'
      : weather === 'golden'
        ? ', linear-gradient(180deg, rgba(235,168,118,0.08), transparent)'
        : '';

  root.style.setProperty('--wt-bg', isDark ? atmosphere.pageBgDarkHex : atmosphere.pageBgHex);
  root.style.setProperty(
    '--wt-atmosphere-overlay',
    (isDark ? atmosphere.overlayDarkGradient : atmosphere.overlayGradient) + weatherOverlay
  );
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
