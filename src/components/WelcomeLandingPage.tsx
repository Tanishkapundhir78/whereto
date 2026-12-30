import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  LogIn,
  MapPin,
  Sparkles,
  Star,
  UserPlus,
} from 'lucide-react';
import { CityMeta, ScoredPlace } from '../../shared/types';
import { buildUnifiedTheme } from '../themes/cityThemes';
import { WhereToLogo } from './WhereToLogo';

export type WelcomeFeatureShortcut =
  | 'mood'
  | 'hidden-gems'
  | 'evening'
  | 'cafes'
  | 'budget'
  | 'style';

interface Props {
  cities: CityMeta[];
  colorMode: 'light' | 'dark';
  onSignUp: (selectedCitySlug: string) => void;
  onSignIn: (selectedCitySlug: string) => void;
  onExploreGuest: (selectedCitySlug: string, shortcut?: WelcomeFeatureShortcut) => void;
}

const SHOWCASE_META: Record<
  string,
  { name: string; region: string; heroPhoto: string; tagline: string; tint: string }
> = {
  jaipur: {
    name: 'Jaipur',
    region: 'Rajasthan',
    heroPhoto: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1800&q=85',
    tagline: 'Sandstone rooftops, hidden stepwells & golden-hour chai.',
    tint: 'linear-gradient(125deg, rgba(64,22,48,0.82) 0%, rgba(164,58,92,0.52) 48%, rgba(44,24,78,0.72) 100%)',
  },
  goa: {
    name: 'Goa',
    region: 'Goa',
    heroPhoto: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1800&q=85',
    tagline: 'Turquoise coves, Portuguese courtyards & slow coastal sunsets.',
    tint: 'linear-gradient(125deg, rgba(12,52,58,0.84) 0%, rgba(18,128,126,0.48) 50%, rgba(188,88,68,0.62) 100%)',
  },
  udaipur: {
    name: 'Udaipur',
    region: 'Rajasthan',
    heroPhoto: 'https://images.unsplash.com/photo-1571586474585-eb06b013a79d?auto=format&fit=crop&w=1800&q=85',
    tagline: 'Calm lake reflections, marble palaces & twilight ghats.',
    tint: 'linear-gradient(125deg, rgba(18,48,68,0.84) 0%, rgba(36,118,142,0.48) 50%, rgba(112,78,158,0.64) 100%)',
  },
  mumbai: {
    name: 'Mumbai',
    region: 'Maharashtra',
    heroPhoto: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1800&q=85',
    tagline: 'Art Deco espresso bars, ocean promenades & electric nights.',
    tint: 'linear-gradient(125deg, rgba(16,30,66,0.86) 0%, rgba(37,99,235,0.44) 48%, rgba(214,94,72,0.62) 100%)',
  },
  manali: {
    name: 'Manali',
    region: 'Himachal Pradesh',
    heroPhoto: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1800&q=85',
    tagline: 'Snow-dusted peaks, cedar trails & warm mountain bakeries.',
    tint: 'linear-gradient(125deg, rgba(14,36,46,0.86) 0%, rgba(32,102,88,0.5) 52%, rgba(92,82,152,0.62) 100%)',
  },
  'new-delhi': {
    name: 'New Delhi',
    region: 'Delhi',
    heroPhoto: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1800&q=85',
    tagline: 'Mughal gardens, street-art alleys & contemporary café culture.',
    tint: 'linear-gradient(125deg, rgba(58,18,32,0.86) 0%, rgba(142,41,66,0.52) 50%, rgba(146,112,48,0.56) 100%)',
  },
};

const SHOWCASE_SLUGS = Object.keys(SHOWCASE_META);

export const WelcomeLandingPage: React.FC<Props> = ({
  cities,
  colorMode,
  onSignUp,
  onSignIn,
  onExploreGuest,
}) => {
  const [selectedSlug, setSelectedSlug] = useState<string>('jaipur');
  const [previewPlaces, setPreviewPlaces] = useState<ScoredPlace[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState<boolean>(false);

  const meta = SHOWCASE_META[selectedSlug] || SHOWCASE_META.jaipur;
  const dbCity = cities.find((c) => c.slug === selectedSlug);
  const activeName = dbCity?.name || meta.name;
  const activeRegion = dbCity?.region || meta.region;
  const activeTagline = dbCity?.tagline || meta.tagline;

  const theme = useMemo(
    () =>
      buildUnifiedTheme(
        activeName,
        activeRegion,
        dbCity?.themeKey || 'dynamic',
        colorMode,
        'golden'
      ),
    [activeName, activeRegion, dbCity?.themeKey, colorMode]
  );

  // Pull genuine destinations from the live backend whenever the city changes
  useEffect(() => {
    let alive = true;
    setLoadingPlaces(true);
    fetch(`/api/places?city=${encodeURIComponent(selectedSlug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { places?: ScoredPlace[] } | null) => {
        if (!alive) return;
        setPreviewPlaces((data?.places || []).slice(0, 3));
      })
      .catch(() => {
        if (alive) setPreviewPlaces([]);
      })
      .finally(() => {
        if (alive) setLoadingPlaces(false);
      });
    return () => {
      alive = false;
    };
  }, [selectedSlug]);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#121622] text-[#FAF9F6] flex flex-col justify-between">
      {/* FULL-SCREEN CINEMATIC DESTINATION PHOTOGRAPH */}
      <img
        key={meta.heroPhoto}
        src={meta.heroPhoto}
        alt={`${activeName} scenic destination`}
        className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-105 transition-all duration-1000 wt-bg-drift"
      />

      {/* CITY-SPECIFIC ANIMATED COLOUR ATMOSPHERE VEIL */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{ backgroundImage: meta.tint }}
      />

      {/* Soft Ambient Floating Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-24 w-[28rem] h-[28rem] rounded-full blur-3xl opacity-35 wt-orb-float-slow"
        style={{ backgroundColor: theme.atmosphere.orbColors[0] }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-24 w-[26rem] h-[26rem] rounded-full blur-3xl opacity-30 wt-orb-float-rev"
        style={{ backgroundColor: theme.atmosphere.orbColors[1] }}
      />

      {/* TOP BAR */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 pt-6 flex items-center justify-between gap-4">
        <WhereToLogo tone="dark" />

        <div className="hidden sm:flex items-center gap-2 text-xs font-mono-tech uppercase tracking-widest text-white/80 bg-white/10 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/20">
          <Sparkles className="w-3.5 h-3.5 text-[#F6EDC9]" />
          <span>{theme.atmosphere.motifLabel}</span>
        </div>
      </header>

      {/* CENTER HERO COMPOSITION */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center flex-1">
        <div className="lg:col-span-7 space-y-7">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/14 backdrop-blur-md border border-white/25 text-xs font-semibold text-[#F6EDC9]">
            <MapPin className="w-3.5 h-3.5" />
            Now previewing {activeName}, {activeRegion}
          </div>

          <h1 className="font-editorial text-5xl sm:text-7xl lg:text-[5.25rem] leading-[0.95] tracking-tight drop-shadow-sm">
            The world is waiting.
            <br />
            <span className="italic text-[#F6EDC9]">WhereTo?</span>
          </h1>

          <p className="text-base sm:text-xl text-white/90 max-w-xl leading-relaxed font-normal">
            Discover places, experiences and hidden gems that match your vibe.
          </p>

          {/* THREE DISTINCT, PROMINENT ENTRY OPTIONS */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onSignUp(selectedSlug)}
              className="px-7 py-3.5 rounded-full text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-xl hover:opacity-95 hover:-translate-y-0.5 transition cursor-pointer"
              style={{ backgroundColor: theme.atmosphere.accentHex }}
            >
              <UserPlus className="w-4 h-4" />
              Create Your Account
            </button>

            <button
              type="button"
              onClick={() => onSignIn(selectedSlug)}
              className="px-7 py-3.5 rounded-full bg-white/15 backdrop-blur-md border border-white/40 text-white font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-white/25 transition cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Sign In
            </button>

            <button
              type="button"
              onClick={() => onExploreGuest(selectedSlug)}
              className="px-7 py-3.5 rounded-full bg-[#FAF9F6] text-[#182232] font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg hover:bg-white hover:-translate-y-0.5 transition cursor-pointer"
            >
              Explore as Guest
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* FLOATING REAL DESTINATION PREVIEW STACK */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-mono-tech uppercase tracking-widest text-white/75 flex items-center justify-between">
            <span>{activeName} highlights</span>
            <button
              type="button"
              onClick={() => onExploreGuest(selectedSlug)}
              className="underline underline-offset-4 text-[#F6EDC9] hover:text-white cursor-pointer"
            >
              Explore This City →
            </button>
          </div>

          {loadingPlaces && previewPlaces.length === 0 ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 rounded-2xl bg-white/12 backdrop-blur-md animate-pulse border border-white/15" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {previewPlaces.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => onExploreGuest(selectedSlug)}
                  className="w-full text-left p-3 rounded-2xl bg-white/14 hover:bg-white/22 backdrop-blur-xl border border-white/25 flex items-center gap-3.5 shadow-lg transition hover:translate-x-1 cursor-pointer"
                >
                  <img
                    src={place.imageUrl || place.photoUrl}
                    alt={place.name}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white/25"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm text-white truncate">{place.name}</div>
                    <div className="text-xs text-white/80 truncate">{place.neighborhood}</div>
                    <div className="flex items-center gap-2.5 text-xs font-mono-tech mt-1 text-[#F6EDC9]">
                      <span className="inline-flex items-center gap-0.5 font-bold">
                        <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                        {place.rating.toFixed(1)}
                      </span>
                      <span>
                        ~{place.currencySymbol}
                        {place.avgCostPerPerson}
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-white/75 shrink-0" />
                </button>
              ))}
            </div>
          )}

          <p className="text-xs text-white/75 italic pt-1">{activeTagline}</p>
        </div>
      </main>

      {/* BOTTOM INTERACTIVE CITY SWITCHER DOCK */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 pb-6 sm:pb-8">
        <div className="p-2 rounded-3xl sm:rounded-full bg-black/35 backdrop-blur-xl border border-white/20 flex items-center gap-2 overflow-x-auto">
          {SHOWCASE_SLUGS.map((slug) => {
            const c = SHOWCASE_META[slug];
            const active = slug === selectedSlug;
            return (
              <button
                key={slug}
                type="button"
                onClick={() => setSelectedSlug(slug)}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition flex items-center gap-2 cursor-pointer ${
                  active
                    ? 'bg-[#FAF9F6] text-[#182232] shadow-md'
                    : 'text-white/85 hover:bg-white/15'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: active ? theme.atmosphere.accentHex : 'rgba(255,255,255,0.45)',
                  }}
                />
                {c.name}
              </button>
            );
          })}

          <div className="hidden md:flex ml-auto pr-3 text-[11px] font-mono-tech text-white/70 whitespace-nowrap">
            {cities.length || 125} cities inside
          </div>
        </div>
      </footer>
    </div>
  );
};
