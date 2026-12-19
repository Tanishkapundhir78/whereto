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

export function buildUnifiedTheme(
  cityName: string,
  region: string,
  themeKey: ThemeKey,
  colorMode: 'light' | 'dark',
  _weather: WeatherCondition
): CityThemeConfig {
  const isDark = colorMode === 'dark';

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
    vibeBadge: isDark ? 'Night Navy Mode' : 'Warm Cream Mode',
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
    tickerText: `${cityName.toUpperCase()} · ${region.toUpperCase()} · REAL-TIME OUTING INTELLIGENCE`,
    motifLabel: `${cityName.toUpperCase()} EDITION`,
  };
}
