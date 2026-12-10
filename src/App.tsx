import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Check,
  Compass,
  Copy,
  Dices,
  Gem,
  Globe2,
  LocateFixed,
  MapPin,
  Play,
  Radar,
  Route,
  Search,
  Share2,
  Sparkles,
  Star,
  Sun,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AutoDiscoveryStatus,
  BudgetTier,
  CityMeta,
  GeoStateRegion,
  LiveWeather,
  MoodTag,
  PlaceCategory,
  ScoredPlace,
  SharedOuting,
  TimeOfDay,
  WeatherCondition,
} from '../shared/types';
import { resolveCityTheme } from './themes/cityThemes';
import { CityLandmarkArt } from './components/CityLandmarkArt';
import { PlaceCard } from './components/PlaceCard';
import { PlaceDetailDrawer } from './components/PlaceDetailDrawer';
import { SurpriseMeModal } from './components/SurpriseMeModal';
import { OutingBuilderModal } from './components/OutingBuilderModal';
import { SharedOutingView } from './components/SharedOutingView';
import { AutoDiscoveryModal } from './components/AutoDiscoveryModal';
import { RealTimeMap } from './components/RealTimeMap';
import { OpeningSlide } from './components/OpeningSlide';

function detectCurrentTimeOfDay(): TimeOfDay {
  const h = new Date().getHours();
  if (h >= 6 && h < 12) return 'morning';
  if (h >= 12 && h < 16) return 'afternoon';
  if (h >= 16 && h < 19) return 'golden-hour';
  if (h >= 19 && h < 23) return 'night';
  return 'late-night';
}

const MOOD_OPTIONS: { key: MoodTag | 'any'; label: string; emoji: string }[] = [
  { key: 'any', label: 'All Vibes', emoji: '✦' },
  { key: 'cozy', label: 'Cozy', emoji: '☕' },
  { key: 'main-character', label: 'Main Character', emoji: '🎬' },
  { key: 'romantic', label: 'Romantic', emoji: '🕯️' },
  { key: 'deep-work', label: 'Deep Work', emoji: '💻' },
  { key: 'artsy', label: 'Artsy', emoji: '🎨' },
  { key: 'chill-social', label: 'Social', emoji: '🪩' },
  { key: 'late-night', label: 'Late Night', emoji: '🌙' },
  { key: 'thrill', label: 'Spontaneous', emoji: '⚡' },
];

const WEATHER_OPTIONS: { key: WeatherCondition; label: string }[] = [
  { key: 'golden', label: 'Golden Hour' },
  { key: 'sunny', label: 'Sunny' },
  { key: 'breezy', label: 'Breezy' },
  { key: 'rainy', label: 'Rainy' },
  { key: 'cloudy', label: 'Cloudy' },
  { key: 'chilly', label: 'Chilly' },
];

const TIME_OPTIONS: { key: TimeOfDay; label: string }[] = [
  { key: 'morning', label: 'Morning' },
  { key: 'afternoon', label: 'Afternoon' },
  { key: 'golden-hour', label: 'Golden Hour' },
  { key: 'night', label: 'Night' },
  { key: 'late-night', label: 'Late Night' },
];

const CATEGORY_OPTIONS: { key: PlaceCategory | 'any'; label: string }[] = [
  { key: 'any', label: 'Everything' },
  { key: 'cafe', label: 'Cafes' },
  { key: 'rooftop', label: 'Rooftops' },
  { key: 'hidden-spot', label: 'Hidden Spots' },
  { key: 'bookstore', label: 'Bookstores' },
  { key: 'gallery', label: 'Art & Culture' },
  { key: 'viewpoint', label: 'Viewpoints' },
  { key: 'eatery', label: 'Eateries' },
  { key: 'nightlife', label: 'Nightlife' },
];

export function App() {
  const [showOpeningSlide, setShowOpeningSlide] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return !params.get('outing');
  });

  const [cities, setCities] = useState<CityMeta[]>([]);
  const [geoStates, setGeoStates] = useState<GeoStateRegion[]>([]);
  const [citySlug, setCitySlug] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('city') || 'jaipur';
  });
  const [places, setPlaces] = useState<ScoredPlace[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState<boolean>(true);

  // Intelligence filters
  const [mood, setMood] = useState<MoodTag | 'any'>('any');
  const [weather, setWeather] = useState<WeatherCondition>('golden');
  const [liveWeather, setLiveWeather] = useState<LiveWeather | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(detectCurrentTimeOfDay);
  const [budgetTier, setBudgetTier] = useState<BudgetTier | 'any'>('any');
  const [category, setCategory] = useState<PlaceCategory | 'any'>('any');
  const [neighborhood, setNeighborhood] = useState<string>('any');
  const [hiddenGemsOnly, setHiddenGemsOnly] = useState<boolean>(false);
  const [minRating, setMinRating] = useState<number>(3.0);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [showFilters, setShowFilters] = useState<boolean>(true);
  const [showLiveMap, setShowLiveMap] = useState<boolean>(true);
  const [mapWorldModeOnOpen, setMapWorldModeOnOpen] = useState<boolean>(false);

  // Drawers & Modals
  const [selectedPlace, setSelectedPlace] = useState<ScoredPlace | null>(null);
  const [customOutingStops, setCustomOutingStops] = useState<ScoredPlace[]>([]);
  const [outingModalOpen, setOutingModalOpen] = useState<boolean>(false);
  const [surpriseOpen, setSurpriseOpen] = useState<boolean>(false);
  const [surpriseSpinning, setSurpriseSpinning] = useState<boolean>(false);
  const [surprisePick, setSurprisePick] = useState<ScoredPlace | null>(null);

  const [discoveryModalOpen, setDiscoveryModalOpen] = useState<boolean>(false);
  const [discoveryStatus, setDiscoveryStatus] = useState<AutoDiscoveryStatus | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [siteLinkCopied, setSiteLinkCopied] = useState<boolean>(false);
  const lastDiscoveryCountRef = useRef<number>(0);
  const mapSectionRef = useRef<HTMLDivElement | null>(null);

  const [sharedOutingView, setSharedOutingView] = useState<SharedOuting | null>(null);

  const currentCity: CityMeta = useMemo(() => {
    return (
      cities.find((c) => c.slug === citySlug) || {
        slug: 'jaipur',
        name: 'Jaipur',
        country: 'India',
        region: 'Rajasthan',
        tagline: 'Terracotta rooftops, heritage havelis & golden-hour chai.',
        currency: 'INR',
        currencySymbol: '₹',
        lat: 26.9124,
        lng: 75.7873,
        neighborhoods: ['C-Scheme', 'Bapu Nagar', 'Old City / Walled City', 'Civil Lines'],
        themeKey: 'jaipur',
      }
    );
  }, [cities, citySlug]);

  const theme = useMemo(
    () => resolveCityTheme(currentCity.themeKey, currentCity.name, weather),
    [currentCity.themeKey, currentCity.name, weather]
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 4500);
  }, []);

  const shareableSiteUrl = useMemo(() => {
    const url = new URL(window.location.origin);
    url.searchParams.set('city', citySlug);
    if (mood !== 'any') url.searchParams.set('mood', mood);
    if (hiddenGemsOnly) url.searchParams.set('gems', '1');
    return url.toString();
  }, [citySlug, mood, hiddenGemsOnly]);

  const handleCopySiteLink = async () => {
    try {
      await navigator.clipboard.writeText(shareableSiteUrl);
      setSiteLinkCopied(true);
      showToast(`Copied shareable link for ${currentCity.name}!`);
      setTimeout(() => setSiteLinkCopied(false), 2500);
    } catch {
      showToast(`Share URL ready: ${shareableSiteUrl}`);
    }
  };

  const fetchCities = useCallback(async () => {
    const res = await fetch('/api/cities');
    const data = (await res.json()) as { cities: CityMeta[] };
    setCities(data.cities);
  }, []);

  const fetchGeoDirectory = useCallback(async () => {
    try {
      const res = await fetch('/api/geo/directory');
      const data = (await res.json()) as { states: GeoStateRegion[] };
      setGeoStates(data.states || []);
    } catch {
      // ignore fallback
    }
  }, []);

  const fetchWeatherForCity = useCallback(async (slug: string) => {
    try {
      const res = await fetch(`/api/weather?citySlug=${encodeURIComponent(slug)}`);
      const data = (await res.json()) as { weather: LiveWeather };
      setLiveWeather(data.weather);
      setWeather(data.weather.condition);
    } catch {
      // keep current weather fallback
    }
  }, []);

  const fetchPlaces = useCallback(async () => {
    setLoadingPlaces(true);
    try {
      const params = new URLSearchParams({
        city: citySlug,
        mood,
        weather,
        time: timeOfDay,
        budget: budgetTier,
        category,
        neighborhood,
        hiddenGems: String(hiddenGemsOnly),
        minRating: String(Math.max(3.0, minRating)),
      });
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (userCoords) {
        params.set('lat', String(userCoords.lat));
        params.set('lng', String(userCoords.lng));
      }
      const res = await fetch(`/api/places?${params.toString()}`);
      const data = (await res.json()) as { places: ScoredPlace[] };
      setPlaces(data.places);
    } finally {
      setLoadingPlaces(false);
    }
  }, [
    citySlug,
    mood,
    weather,
    timeOfDay,
    budgetTier,
    category,
    neighborhood,
    hiddenGemsOnly,
    minRating,
    searchQuery,
    userCoords,
  ]);

  const fetchDiscoveryStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/discovery/status');
      const data = (await res.json()) as { status: AutoDiscoveryStatus };
      if (
        lastDiscoveryCountRef.current > 0 &&
        data.status.totalAutoAdded > lastDiscoveryCountRef.current
      ) {
        const latest = data.status.recentDiscoveries[0];
        if (latest) {
          showToast(`Auto-Radar added ${latest.name} (${latest.rating.toFixed(1)}★) in ${latest.city}!`);
          fetchPlaces();
          fetchCities();
        }
      }
      lastDiscoveryCountRef.current = data.status.totalAutoAdded;
      setDiscoveryStatus(data.status);
    } catch {
      // ignore transient poll error
    }
  }, [fetchCities, fetchPlaces, showToast]);

  const loadSharedOutingById = useCallback(
    async (id: string) => {
      const res = await fetch(`/api/outings/share/${encodeURIComponent(id)}`);
      if (res.ok) {
        const data = (await res.json()) as { sharedOuting: SharedOuting };
        setSharedOutingView(data.sharedOuting);
        setCitySlug(data.sharedOuting.citySlug);
        setOutingModalOpen(false);
        setShowOpeningSlide(false);
      } else {
        showToast('Could not find that shared outing link.');
      }
    },
    [showToast]
  );

  useEffect(() => {
    fetchCities();
    fetchGeoDirectory();
    fetchDiscoveryStatus();
    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('outing');
    if (sharedId) {
      loadSharedOutingById(sharedId);
    }
  }, [fetchCities, fetchGeoDirectory, fetchDiscoveryStatus, loadSharedOutingById]);

  useEffect(() => {
    fetchWeatherForCity(citySlug);
    setNeighborhood('any');
  }, [citySlug, fetchWeatherForCity]);

  useEffect(() => {
    fetchPlaces();
  }, [fetchPlaces]);

  useEffect(() => {
    const id = setInterval(fetchDiscoveryStatus, 25000);
    return () => clearInterval(id);
  }, [fetchDiscoveryStatus]);

  const handleSurpriseMe = async () => {
    setSurpriseOpen(true);
    setSurpriseSpinning(true);
    try {
      const params = new URLSearchParams({
        city: citySlug,
        weather,
        time: timeOfDay,
      });
      if (surprisePick?.id) params.set('excludeId', surprisePick.id);
      const res = await fetch(`/api/surprise?${params.toString()}`);
      const data = (await res.json()) as { place: ScoredPlace | null };
      setTimeout(() => {
        setSurprisePick(data.place);
        setSurpriseSpinning(false);
        if (data.place) {
          confetti({
            particleCount: 55,
            spread: 68,
            origin: { y: 0.6 },
          });
        }
      }, 700);
    } catch {
      setSurpriseSpinning(false);
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        showToast('Live GPS distance & proximity intelligence activated!');
      },
      () => {
        showToast('Location permission denied — using city center coordinates.');
      }
    );
  };

  const toggleOutingStop = (place: ScoredPlace) => {
    setCustomOutingStops((prev) =>
      prev.some((p) => p.id === place.id)
        ? prev.filter((p) => p.id !== place.id)
        : [...prev, place]
    );
  };

  const hiddenGemCount = useMemo(
    () => places.filter((p) => p.isHiddenGem || p.hiddenGemScore >= 82).length,
    [places]
  );

  return (
    <div
      className={`min-h-screen relative overflow-x-hidden transition-colors duration-500 ${theme.pageBg} ${theme.patternClass} ${theme.textPrimary}`}
    >
      {/* Premium Animated Opening Slide */}
      <OpeningSlide
        isOpen={showOpeningSlide}
        onEnter={(initialSlug, openMapFocus) => {
          if (initialSlug) setCitySlug(initialSlug);
          if (openMapFocus) {
            setShowLiveMap(true);
            setMapWorldModeOnOpen(true);
            setTimeout(() => {
              mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 650);
          }
          setShowOpeningSlide(false);
        }}
      />

      {/* Film-Grain Texture + Ambient Orbs */}
      <div className="pointer-events-none fixed inset-0 film-grain z-0" />
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <motion.div
          key={`orb1-${theme.key}`}
          animate={{ x: [0, 30, 0], y: [0, -25, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute -top-28 -left-24 w-[30rem] h-[30rem] rounded-full blur-3xl ${theme.orbOne}`}
        />
        <motion.div
          key={`orb2-${theme.key}`}
          animate={{ x: [0, -28, 0], y: [0, 32, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute top-1/3 -right-28 w-[32rem] h-[32rem] rounded-full blur-3xl ${theme.orbTwo}`}
        />
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[1100] px-4 py-2.5 rounded-full bg-slate-950/95 text-white text-xs font-bold shadow-2xl flex items-center gap-2 border border-white/15 backdrop-blur-md"
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Luxury Frosted Header */}
      <header className={`sticky top-0 z-40 border-b ${theme.surface} ${theme.border}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setSharedOutingView(null);
              window.history.replaceState({}, '', '/');
            }}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <div className={`w-9 h-9 rounded-2xl ${theme.accentBg} text-white flex items-center justify-center shadow-md`}>
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight">Whereto</span>
                <span className={`hidden sm:inline-block text-[10px] font-mono-tech px-2 py-0.5 rounded-full ${theme.accentSoft}`}>
                  {currentCity.name} · {currentCity.region}
                </span>
              </div>
              <div className={`text-[10px] font-mono-tech uppercase tracking-widest ${theme.textMuted}`}>
                {theme.motifLabel}
              </div>
            </div>
          </button>

          {/* City Quick-Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full py-1">
            {cities.slice(0, 7).map((c) => {
              const active = c.slug === citySlug && !sharedOutingView;
              return (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => {
                    setSharedOutingView(null);
                    setCitySlug(c.slug);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                    active
                      ? `${theme.accentBg} text-white border-transparent shadow-sm`
                      : `${theme.border} ${theme.textMuted} hover:opacity-80`
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowOpeningSlide(true)}
              title="Replay Opening Intro"
              className={`p-2 rounded-full border ${theme.border} hover:opacity-80 cursor-pointer`}
            >
              <Play className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleCopySiteLink}
              title="Copy Shareable Whereto Link"
              className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 ${theme.border} hover:opacity-80 cursor-pointer`}
            >
              {siteLinkCopied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
              <span className="hidden lg:inline">{siteLinkCopied ? 'Copied!' : 'Share Site'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLiveMap((v) => !v)}
              className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                showLiveMap ? `${theme.accentSoft} border-current` : `${theme.border}`
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{showLiveMap ? 'Map Open' : 'Live Map'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDiscoveryModalOpen(true)}
              className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 ${theme.border} hover:opacity-80 cursor-pointer`}
              title="Automated New Place Discovery"
            >
              <Radar className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              <span className="hidden xl:inline">Auto-Radar</span>
              <span className="font-mono-tech text-[11px] opacity-80">
                ({discoveryStatus?.totalPlaces ?? places.length})
              </span>
            </button>

            <button
              type="button"
              onClick={handleUseGps}
              className={`p-2 rounded-full border ${theme.border} hover:opacity-80 cursor-pointer`}
              title="Use my live GPS location"
            >
              <LocateFixed className={`w-4 h-4 ${userCoords ? 'text-emerald-500' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setOutingModalOpen(true)}
              className={`px-3.5 py-1.5 rounded-full font-bold text-xs text-white flex items-center gap-1.5 shadow-md ${theme.accentBg} cursor-pointer`}
            >
              <Route className="w-3.5 h-3.5" />
              <span>Outing</span>
              {customOutingStops.length > 0 && (
                <span className="px-1.5 rounded-full bg-white text-slate-900 text-[10px] font-extrabold">
                  {customOutingStops.length}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className={`border-t overflow-hidden py-1.5 text-[10px] font-mono-tech tracking-widest ${theme.border} opacity-70`}>
          <div className="animate-marquee gap-8">
            <span>{theme.tickerText}</span>
            <span>✦</span>
            <span>{theme.tickerText}</span>
            <span>✦</span>
            <span>{theme.tickerText}</span>
          </div>
        </div>
      </header>

      {sharedOutingView ? (
        <main className="relative z-10">
          <SharedOutingView
            outing={sharedOutingView}
            theme={theme}
            onExitSharedView={() => {
              setSharedOutingView(null);
              window.history.replaceState({}, '', '/');
            }}
            onOutingUpdated={setSharedOutingView}
          />
        </main>
      ) : (
        <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
          {/* EDITORIAL CITY-ADAPTIVE HERO */}
          <AnimatePresence mode="wait">
            <motion.section
              key={`${currentCity.slug}-${theme.layoutMode}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35 }}
              className={`relative border p-6 sm:p-10 overflow-hidden shadow-sm ${theme.surface} ${theme.border} ${
                theme.layoutMode === 'editorial-arch' || theme.layoutMode === 'magazine-atelier'
                  ? 'rounded-t-[3rem] rounded-b-3xl'
                  : 'rounded-[2rem]'
              }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 space-y-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${theme.accentSoft}`}>
                      {theme.cityLabel}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs border font-mono-tech ${theme.secondaryPill}`}>
                      {theme.vibeBadge}
                    </span>
                    {liveWeather && (
                      <span className={`px-3 py-1 rounded-full text-xs border font-mono-tech flex items-center gap-1.5 ${theme.border}`}>
                        <Sun className="w-3.5 h-3.5 text-amber-400" />
                        {liveWeather.tempC}°C · {liveWeather.label}
                      </span>
                    )}
                  </div>

                  <div className="space-y-3">
                    <h1 className={`text-4xl sm:text-5xl lg:text-[3.85rem] leading-[1.02] ${theme.heroTitleFont}`}>
                      Stop scrolling maps.
                      <br />
                      Discover{' '}
                      <span className={`${theme.accentText} italic`}>
                        {hiddenGemsOnly ? 'hidden gems' : currentCity.name}
                      </span>{' '}
                      in real time.
                    </h1>
                    <p className={`text-sm sm:text-base max-w-2xl leading-relaxed ${theme.textMuted}`}>
                      {currentCity.tagline} Every spot is strictly <strong>3.0★+</strong>, calibrated to your mood, live weather, time of day, and squad budget.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={handleSurpriseMe}
                      className={`px-5 py-3 rounded-full font-bold text-sm text-white flex items-center gap-2 shadow-lg ${theme.accentBg} cursor-pointer`}
                    >
                      <Dices className="w-4 h-4" />
                      Surprise Me
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => setHiddenGemsOnly((v) => !v)}
                      className={`px-5 py-3 rounded-full border font-bold text-sm flex items-center gap-2 transition-all cursor-pointer ${
                        hiddenGemsOnly
                          ? 'bg-fuchsia-600 text-white border-fuchsia-600 shadow-lg'
                          : `${theme.border} ${theme.surfaceElevated}`
                      }`}
                    >
                      <Gem className="w-4 h-4" />
                      Hidden Gems
                      <span className="text-[11px] font-mono-tech opacity-75">
                        ({hiddenGemCount})
                      </span>
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => setOutingModalOpen(true)}
                      className={`px-5 py-3 rounded-full border font-bold text-sm flex items-center gap-2 ${theme.border} ${theme.surfaceElevated} cursor-pointer`}
                    >
                      <Route className={`w-4 h-4 ${theme.accentText}`} />
                      Plan & Share Outing
                    </motion.button>
                  </div>
                </div>

                <div className="lg:col-span-4 flex flex-col items-center justify-center">
                  <div
                    className={`w-full max-w-[270px] h-56 border flex items-center justify-center p-4 ${theme.border} ${theme.surfaceElevated} ${
                      theme.layoutMode === 'editorial-arch' || theme.layoutMode === 'magazine-atelier'
                        ? 'rounded-t-full rounded-b-2xl'
                        : theme.layoutMode === 'coastal-wave'
                          ? 'rounded-[2.5rem]'
                          : 'rounded-3xl'
                    }`}
                  >
                    <CityLandmarkArt layoutMode={theme.layoutMode} cityName={currentCity.name} />
                  </div>
                </div>
              </div>
            </motion.section>
          </AnimatePresence>

          {/* REAL-TIME INTERACTIVE MAP (ALL STATES, DISTRICTS, CITIES, SATELLITE & TERRAIN) */}
          <AnimatePresence>
            {showLiveMap && (
              <motion.div
                ref={mapSectionRef}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
              >
                <RealTimeMap
                  cities={cities}
                  geoStates={geoStates}
                  currentCity={currentCity}
                  places={places}
                  theme={theme}
                  initialWorldMode={mapWorldModeOnOpen}
                  onSelectCity={(slug) => setCitySlug(slug)}
                  onSelectPlace={(p) => setSelectedPlace(p)}
                  onCityDiscovered={async (city, msg) => {
                    await fetchCities();
                    await fetchDiscoveryStatus();
                    setCitySlug(city.slug);
                    showToast(msg);
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* SLEEK EDITORIAL FILTER DOCK */}
          <section className={`rounded-[1.75rem] border p-4 sm:p-5 space-y-4 ${theme.surface} ${theme.border}`}>
            <div className="flex flex-wrap items-center gap-3">
              <div className={`flex items-center gap-2.5 flex-1 min-w-[220px] px-4 py-2.5 rounded-full border ${theme.border} ${theme.surfaceElevated}`}>
                <Search className="w-4 h-4 opacity-50 shrink-0" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search cafes, viewpoints, neighborhoods in ${currentCity.name}...`}
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowFilters((s) => !s)}
                className={`px-4 py-2.5 rounded-full border text-xs font-bold flex items-center gap-1.5 ${theme.border} ${theme.surfaceElevated} cursor-pointer`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {showFilters ? 'Compact' : 'Filters'}
              </button>
            </div>

            {showFilters && (
              <div className="space-y-3.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {MOOD_OPTIONS.map((m) => {
                    const active = mood === m.key;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setMood(m.key)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition cursor-pointer ${
                          active
                            ? `${theme.accentBg} text-white border-transparent shadow-sm`
                            : `${theme.border} hover:opacity-80`
                        }`}
                      >
                        {m.emoji} {m.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <select
                    aria-label="Weather"
                    value={weather}
                    onChange={(e) => setWeather(e.target.value as WeatherCondition)}
                    className={`px-3.5 py-2 rounded-full border text-xs font-semibold bg-transparent ${theme.border}`}
                  >
                    {WEATHER_OPTIONS.map((w) => (
                      <option key={w.key} value={w.key} className="text-slate-900">
                        Weather: {w.label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Time of day"
                    value={timeOfDay}
                    onChange={(e) => setTimeOfDay(e.target.value as TimeOfDay)}
                    className={`px-3.5 py-2 rounded-full border text-xs font-semibold bg-transparent ${theme.border}`}
                  >
                    {TIME_OPTIONS.map((t) => (
                      <option key={t.key} value={t.key} className="text-slate-900">
                        Time: {t.label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Budget"
                    value={budgetTier}
                    onChange={(e) => setBudgetTier(e.target.value as BudgetTier | 'any')}
                    className={`px-3.5 py-2 rounded-full border text-xs font-semibold bg-transparent ${theme.border}`}
                  >
                    <option value="any" className="text-slate-900">Budget: All</option>
                    <option value="pocket" className="text-slate-900">Budget: Pocket-Friendly</option>
                    <option value="mid" className="text-slate-900">Budget: Mid-Range</option>
                    <option value="splurge" className="text-slate-900">Budget: Splurge</option>
                  </select>

                  <select
                    aria-label="Neighborhood"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    className={`px-3.5 py-2 rounded-full border text-xs font-semibold bg-transparent ${theme.border}`}
                  >
                    <option value="any" className="text-slate-900">
                      Area: All {currentCity.name}
                    </option>
                    {currentCity.neighborhoods.map((n) => (
                      <option key={n} value={n} className="text-slate-900">
                        {n}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as PlaceCategory | 'any')}
                    className={`px-3.5 py-2 rounded-full border text-xs font-semibold bg-transparent ${theme.border}`}
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat.key} value={cat.key} className="text-slate-900">
                        Type: {cat.label}
                      </option>
                    ))}
                  </select>

                  <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs ${theme.border}`}>
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span className="font-mono-tech font-bold">≥ {minRating.toFixed(1)}</span>
                    <input
                      type="range"
                      min={3.0}
                      max={4.8}
                      step={0.1}
                      value={minRating}
                      onChange={(e) => setMinRating(Math.max(3.0, Number(e.target.value)))}
                      className="w-20 accent-rose-500"
                    />
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* RESULTS HEADER */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2.5">
              <h2 className="text-2xl font-extrabold tracking-tight">
                {hiddenGemsOnly
                  ? `Hidden Gems · ${currentCity.name}`
                  : `Curated in ${currentCity.name}`}
              </h2>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-mono-tech ${theme.accentSoft}`}>
                {places.length} spots ≥ {minRating.toFixed(1)}★
              </span>
            </div>
            <p className={`text-xs ${theme.textMuted}`}>
              Click any spot or map pin for its <strong>Smart Budget Estimator</strong>
            </p>
          </div>

          {/* PLACES GALLERY */}
          {loadingPlaces ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className={`h-80 rounded-3xl border animate-pulse ${theme.surface} ${theme.border}`}
                />
              ))}
            </div>
          ) : places.length === 0 ? (
            <div className={`rounded-3xl border border-dashed p-12 text-center space-y-3 ${theme.surface} ${theme.border}`}>
              <MapPin className="w-8 h-8 mx-auto opacity-60" />
              <h3 className="text-lg font-bold">No exact matches for that filter</h3>
              <p className={`text-xs max-w-md mx-auto ${theme.textMuted}`}>
                Reset your filters or scan {currentCity.name} via <strong>Auto-Radar</strong> to discover more ≥3.0★ spots.
              </p>
              <div className="flex justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setMood('any');
                    setBudgetTier('any');
                    setCategory('any');
                    setNeighborhood('any');
                    setHiddenGemsOnly(false);
                    setMinRating(3.0);
                    setSearchQuery('');
                  }}
                  className={`px-4 py-2 rounded-full font-bold text-xs text-white ${theme.accentBg}`}
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={() => setDiscoveryModalOpen(true)}
                  className={`px-4 py-2 rounded-full border font-bold text-xs ${theme.border}`}
                >
                  Open Auto-Radar
                </button>
              </div>
            </div>
          ) : (
            <motion.section
              layout
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              <AnimatePresence>
                {places.map((place, index) => (
                  <PlaceCard
                    key={place.id}
                    place={place}
                    theme={theme}
                    index={index}
                    isSelectedForOuting={customOutingStops.some((p) => p.id === place.id)}
                    onOpenDetail={setSelectedPlace}
                    onToggleOutingStop={toggleOutingStop}
                  />
                ))}
              </AnimatePresence>
            </motion.section>
          )}

          {/* SHAREABLE SITE LINK FOOTER */}
          <footer className={`rounded-[2rem] border p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${theme.surface} ${theme.border}`}>
            <div className="space-y-1">
              <div className="text-xs font-mono-tech uppercase tracking-widest opacity-70">
                Share Whereto With Friends & Family
              </div>
              <h3 className="text-lg font-extrabold">
                Send this live {currentCity.name} discovery view or create a squad outing link
              </h3>
              <p className={`text-xs ${theme.textMuted}`}>
                Every shared link opens straight into your chosen city, mood & ≥3.0★ curated picks.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <input
                readOnly
                value={shareableSiteUrl}
                aria-label="Shareable site URL"
                className={`flex-1 md:w-64 px-3.5 py-2.5 rounded-full border text-xs font-mono-tech bg-transparent ${theme.border}`}
              />
              <button
                type="button"
                onClick={handleCopySiteLink}
                className={`px-4 py-2.5 rounded-full font-bold text-xs text-white flex items-center gap-1.5 ${theme.accentBg} cursor-pointer`}
              >
                {siteLinkCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {siteLinkCopied ? 'Link Copied' : 'Copy Site Link'}
              </button>
              <button
                type="button"
                onClick={() => setOutingModalOpen(true)}
                className={`px-4 py-2.5 rounded-full border font-bold text-xs flex items-center gap-1.5 ${theme.border} cursor-pointer`}
              >
                <Route className="w-3.5 h-3.5" />
                Share Outing
              </button>
            </div>
          </footer>
        </main>
      )}

      <PlaceDetailDrawer
        place={selectedPlace}
        theme={theme}
        isSelectedForOuting={
          selectedPlace ? customOutingStops.some((p) => p.id === selectedPlace.id) : false
        }
        onClose={() => setSelectedPlace(null)}
        onToggleOutingStop={toggleOutingStop}
      />

      <SurpriseMeModal
        isOpen={surpriseOpen}
        isSpinning={surpriseSpinning}
        pick={surprisePick}
        theme={theme}
        onClose={() => setSurpriseOpen(false)}
        onReroll={handleSurpriseMe}
        onOpenPlace={(p) => setSelectedPlace(p)}
      />

      <OutingBuilderModal
        isOpen={outingModalOpen}
        city={currentCity}
        weather={weather}
        timeOfDay={timeOfDay}
        mood={mood}
        budgetTier={budgetTier}
        customStops={customOutingStops}
        theme={theme}
        onClose={() => setOutingModalOpen(false)}
        onRemoveCustomStop={(id) =>
          setCustomOutingStops((prev) => prev.filter((p) => p.id !== id))
        }
        onOpenSharedOuting={(shareId) => {
          window.history.replaceState({}, '', `/?outing=${shareId}`);
          loadSharedOutingById(shareId);
        }}
      />

      <AutoDiscoveryModal
        isOpen={discoveryModalOpen}
        status={discoveryStatus}
        currentCity={currentCity}
        theme={theme}
        onClose={() => setDiscoveryModalOpen(false)}
        onScanComplete={async (newCitySlug, msg) => {
          await fetchCities();
          await fetchDiscoveryStatus();
          if (newCitySlug) {
            setCitySlug(newCitySlug);
          } else {
            await fetchPlaces();
          }
          if (msg) showToast(msg);
        }}
      />
    </div>
  );
}

export default App;
