import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Compass,
  Gem,
  LogIn,
  MapPin,
  Shirt,
  Sparkles,
  Star,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { CityMeta, MoodTag, ScoredPlace } from '../../shared/types';
import { buildUnifiedTheme } from '../themes/cityThemes';
import { WhereToLogo } from './WhereToLogo';
import { AnimatedCityBackground } from './AnimatedCityBackground';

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

const SHOWCASE_SLUGS = ['jaipur', 'goa', 'udaipur', 'mumbai', 'manali', 'new-delhi'];

const FEATURE_PREVIEWS: Array<{
  key: WelcomeFeatureShortcut;
  title: string;
  desc: string;
  icon: React.ReactNode;
  bgVar: string;
  borderVar: string;
  textVar: string;
}> = [
  {
    key: 'mood',
    title: 'Discover by mood',
    desc: 'Cozy, romantic, artsy, or spontaneous picks ranked live.',
    icon: <Sparkles className="w-5 h-5" />,
    bgVar: 'var(--wt-lavender)',
    borderVar: 'var(--wt-lavender-border)',
    textVar: 'var(--wt-lavender-text)',
  },
  {
    key: 'hidden-gems',
    title: 'Find hidden gems',
    desc: 'Stepwells, quiet courtyards & local-verified spots.',
    icon: <Gem className="w-5 h-5" />,
    bgVar: 'var(--wt-sage)',
    borderVar: 'var(--wt-sage-border)',
    textVar: 'var(--wt-sage-text)',
  },
  {
    key: 'evening',
    title: 'Plan an evening',
    desc: 'One-tap timed routes from chai to sunset to dinner.',
    icon: <Clock className="w-5 h-5" />,
    bgVar: 'var(--wt-peach)',
    borderVar: 'var(--wt-peach-border)',
    textVar: 'var(--wt-peach-text)',
  },
  {
    key: 'cafes',
    title: 'Explore aesthetic cafés',
    desc: 'Filter cafés with real photos & distance from you.',
    icon: <Compass className="w-5 h-5" />,
    bgVar: 'var(--wt-powder)',
    borderVar: 'var(--wt-powder-border)',
    textVar: 'var(--wt-powder-text)',
  },
  {
    key: 'budget',
    title: 'Experiences on a budget',
    desc: 'Pocket-friendly outings under ₹400 with cost estimates.',
    icon: <Wallet className="w-5 h-5" />,
    bgVar: 'var(--wt-butter)',
    borderVar: 'var(--wt-butter-border)',
    textVar: 'var(--wt-butter-text)',
  },
  {
    key: 'style',
    title: 'Weather-aware outfits',
    desc: 'Get outfit suggestions synced to today’s forecast.',
    icon: <Shirt className="w-5 h-5" />,
    bgVar: 'var(--wt-rose)',
    borderVar: 'var(--wt-rose-border)',
    textVar: 'var(--wt-rose-text)',
  },
];

export const WelcomeLandingPage: React.FC<Props> = ({
  cities,
  colorMode,
  onSignUp,
  onSignIn,
  onExploreGuest,
}) => {
  const [selectedSlug, setSelectedSlug] = useState<string>('jaipur');
  const [previewPlaces, setPreviewPlaces] = useState<ScoredPlace[]>([]);
  const [loadingPreview, setLoadingPreview] = useState<boolean>(false);

  const showcaseCities = useMemo(() => {
    const matched = SHOWCASE_SLUGS.map((slug) =>
      cities.find((c) => c.slug === slug)
    ).filter((c): c is CityMeta => Boolean(c));
    if (matched.length >= 4) return matched;
    return [
      { slug: 'jaipur', name: 'Jaipur', region: 'Rajasthan', tagline: 'Pink sandstone rooftops, heritage havelis & golden-hour chai.' },
      { slug: 'goa', name: 'Goa', region: 'Goa', tagline: 'Portuguese courtyard cafés, turquoise coves & slow palms.' },
      { slug: 'udaipur', name: 'Udaipur', region: 'Rajasthan', tagline: 'Lake-edge terraces, marble reflection & calm sunsets.' },
      { slug: 'mumbai', name: 'Mumbai', region: 'Maharashtra', tagline: 'Art Deco espresso bars, sea-breeze promenades & midnight haunts.' },
      { slug: 'manali', name: 'Manali', region: 'Himachal Pradesh', tagline: 'Cedar trails, misty peaks & warm mountain bakeries.' },
      { slug: 'new-delhi', name: 'New Delhi', region: 'Delhi', tagline: 'Mughal gardens, indie art alleys & lively café culture.' },
    ] as CityMeta[];
  }, [cities]);

  const activeCity =
    showcaseCities.find((c) => c.slug === selectedSlug) || showcaseCities[0];

  const theme = useMemo(
    () =>
      buildUnifiedTheme(
        activeCity.name,
        activeCity.region,
        activeCity.themeKey || 'dynamic',
        colorMode,
        'golden'
      ),
    [activeCity.name, activeCity.region, activeCity.themeKey, colorMode]
  );

  // Fetch genuine verified places from the backend whenever the showcased city changes
  useEffect(() => {
    let active = true;
    setLoadingPreview(true);
    fetch(`/api/places?city=${encodeURIComponent(activeCity.slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { places?: ScoredPlace[] } | null) => {
        if (!active) return;
        setPreviewPlaces((data?.places || []).slice(0, 3));
      })
      .catch(() => {
        if (active) setPreviewPlaces([]);
      })
      .finally(() => {
        if (active) setLoadingPreview(false);
      });
    return () => {
      active = false;
    };
  }, [activeCity.slug]);

  const heroImage =
    previewPlaces[0]?.imageUrl ||
    previewPlaces[0]?.photoUrl ||
    'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=80';

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      <AnimatedCityBackground
        atmosphere={theme.atmosphere}
        colorMode={colorMode}
        weather="golden"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-12">
        {/* Minimal Welcome Header */}
        <header className="flex items-center justify-between gap-4">
          <WhereToLogo tone={colorMode === 'dark' ? 'dark' : 'light'} />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSignIn(activeCity.slug)}
              className="px-4 py-2 rounded-full border border-[#26354A]/20 bg-white/75 backdrop-blur-md text-xs font-bold text-[#1F2B3D] hover:bg-white cursor-pointer transition"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onSignUp(activeCity.slug)}
              className="px-4 py-2 rounded-full bg-[#26354A] text-[#FAF9F6] text-xs font-bold hover:opacity-90 cursor-pointer transition"
            >
              Sign Up
            </button>
          </div>
        </header>

        {/* Full-Impact Interactive Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-mono-tech font-bold uppercase tracking-wider shadow-xs"
              style={{
                backgroundColor: 'var(--wt-warm-white)',
                borderColor: 'rgba(38,53,74,0.14)',
                color: theme.atmosphere.accentTextHex,
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {theme.atmosphere.motifLabel}
            </div>

            <h1 className="font-editorial text-5xl sm:text-7xl leading-[0.98] tracking-tight text-[#1F2B3D] dark:text-[#FAF9F6]">
              Every city has a story.{' '}
              <span
                className="italic"
                style={{ color: theme.atmosphere.accentHex }}
              >
                Find yours.
              </span>
            </h1>

            <p className="text-base sm:text-lg leading-relaxed max-w-xl text-[#465366] dark:text-[#CBD5E1]">
              From hidden cafés to unforgettable experiences, discover places that
              match your mood, budget and the moment.
            </p>

            {/* Three Clear Entry Options */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onSignUp(activeCity.slug)}
                className="px-6 py-3.5 rounded-full text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg hover:opacity-95 cursor-pointer transition hover:-translate-y-0.5"
                style={{ backgroundColor: theme.atmosphere.accentHex }}
              >
                <UserPlus className="w-4 h-4" />
                Sign Up Free
              </button>

              <button
                type="button"
                onClick={() => onSignIn(activeCity.slug)}
                className="px-6 py-3.5 rounded-full bg-[#26354A] text-[#FAF9F6] font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md hover:opacity-90 cursor-pointer transition hover:-translate-y-0.5"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </button>

              <button
                type="button"
                onClick={() => onExploreGuest(activeCity.slug)}
                className="px-6 py-3.5 rounded-full border border-[#26354A]/25 bg-white/80 backdrop-blur-md text-[#1F2B3D] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-white cursor-pointer transition"
              >
                Explore Without Signing Up
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive City Photo Showcase Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl overflow-hidden border border-white/60 bg-white/85 backdrop-blur-xl shadow-2xl transition-all duration-500">
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <img
                  key={heroImage}
                  src={heroImage}
                  alt={`${activeCity.name} featured destination`}
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 text-[#FAF9F6]">
                  <div className="text-xs font-mono-tech uppercase tracking-wider text-white/80 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#F6EDC9]" />
                    {activeCity.region} · {theme.atmosphere.themeName}
                  </div>
                  <div className="font-editorial text-4xl leading-tight mt-0.5">
                    {activeCity.name}
                  </div>
                  <p className="text-xs text-white/85 mt-1 line-clamp-2">
                    {activeCity.tagline}
                  </p>
                </div>
              </div>

              <div className="p-4 flex items-center justify-between gap-3">
                <span className="text-xs text-[#465366]">
                  {loadingPreview
                    ? `Loading real spots in ${activeCity.name}...`
                    : `${previewPlaces.length} verified spots previewed below`}
                </span>
                <button
                  type="button"
                  onClick={() => onExploreGuest(activeCity.slug)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-[#FAF9F6] inline-flex items-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: theme.atmosphere.accentHex }}
                >
                  Explore {activeCity.name}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive City Switcher Strip + Real Destinations Preview */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-editorial text-3xl text-[#1F2B3D] dark:text-[#FAF9F6]">
              Preview a city atmosphere
            </h2>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {showcaseCities.map((c) => {
                const active = c.slug === activeCity.slug;
                return (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => setSelectedSlug(c.slug)}
                    className={`px-4 py-2 rounded-full border text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                      active
                        ? 'text-white shadow-md scale-[1.03]'
                        : 'bg-white/75 border-[#26354A]/15 text-[#1F2B3D] hover:bg-white'
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: theme.atmosphere.accentHex,
                            borderColor: theme.atmosphere.accentHex,
                          }
                        : undefined
                    }
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {previewPlaces.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => onExploreGuest(activeCity.slug)}
                className="text-left rounded-2xl overflow-hidden border border-white/70 bg-white/88 backdrop-blur-md shadow-md hover:-translate-y-1 hover:shadow-xl transition cursor-pointer"
              >
                <div className="relative h-40 overflow-hidden">
                  <img
                    src={place.imageUrl || place.photoUrl}
                    alt={place.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#26354A]/85 text-[#FAF9F6] text-xs font-bold">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {place.rating.toFixed(1)}
                  </span>
                </div>
                <div className="p-4 space-y-1">
                  <div className="font-bold text-sm text-[#1F2B3D] truncate">{place.name}</div>
                  <div className="text-xs text-[#465366] flex items-center justify-between">
                    <span className="truncate">{place.neighborhood}</span>
                    <span className="font-mono-tech font-bold shrink-0">
                      ~{place.currencySymbol}
                      {place.avgCostPerPerson}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Interactive Discovery Preview Grid */}
        <section className="space-y-5 pb-8">
          <div className="space-y-1">
            <h2 className="font-editorial text-3xl text-[#1F2B3D] dark:text-[#FAF9F6]">
              What you can do inside WhereTo
            </h2>
            <p className="text-sm text-[#465366] dark:text-[#CBD5E1]">
              Tap any card to launch directly into that experience in {activeCity.name}.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURE_PREVIEWS.map((feat) => (
              <button
                key={feat.key}
                type="button"
                onClick={() => onExploreGuest(activeCity.slug, feat.key)}
                style={{
                  backgroundColor: feat.bgVar,
                  borderColor: feat.borderVar,
                  color: feat.textVar,
                }}
                className="text-left p-5 rounded-2xl border space-y-2 shadow-xs hover:-translate-y-0.5 hover:shadow-md transition cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  {feat.icon}
                  <ArrowRight className="w-4 h-4 opacity-70" />
                </div>
                <div className="font-bold text-base text-[var(--wt-text)]">{feat.title}</div>
                <p className="text-xs leading-relaxed text-[var(--wt-text-muted)]">{feat.desc}</p>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
