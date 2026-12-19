import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  Check,
  Compass,
  Copy,
  Dices,
  Gem,
  Globe2,
  Loader2,
  LocateFixed,
  MapPin,
  Moon,
  Navigation,
  Play,
  Radar,
  Route,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Sun,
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
import { buildUnifiedTheme } from './themes/cityThemes';
import { PlaceCard } from './components/PlaceCard';
import { PlaceDetailDrawer } from './components/PlaceDetailDrawer';
import { SurpriseMeModal } from './components/SurpriseMeModal';
import { OutingBuilderModal } from './components/OutingBuilderModal';
import { SharedOutingView } from './components/SharedOutingView';
import { AutoDiscoveryModal } from './components/AutoDiscoveryModal';
import { RealTimeMap } from './components/RealTimeMap';
import { GalaxyIntro } from './components/GalaxyIntro';
import { RefineDrawer } from './components/RefineDrawer';

function detectCurrentTimeOfDay(): TimeOfDay {
  const h = new Date().getHours();
  if (h >= 6 && h < 12) return 'morning';
  if (h >= 12 && h < 16) return 'afternoon';
  if (h >= 16 && h < 19) return 'golden-hour';
  if (h >= 19 && h < 23) return 'night';
  return 'late-night';
}

// Exactly 8 vibe chips as designed in Phase 2
const VIBE_CHIPS: { key: MoodTag; label: string; emoji: string }[] = [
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

const QUICK_ORIGIN_OPTIONS: Array<{ label: string; lat: number; lng: number }> = [
  { label: 'Jaipur', lat: 26.9124, lng: 75.7873 },
  { label: 'New Delhi', lat: 28.6139, lng: 77.209 },
  { label: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { label: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { label: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { label: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { label: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { label: 'Pune', lat: 18.5204, lng: 73.8567 },
];

export function App() {
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('outing')) return false;
    return !sessionStorage.getItem('whereto_intro_seen');
  });

  const [colorMode, setColorMode] = useState<'light' | 'dark'>('light');
  const [cities, setCities] = useState<CityMeta[]>([]);
  const [geoStates, setGeoStates] = useState<GeoStateRegion[]>([]);
  const [citySlug, setCitySlug] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('city') || 'jaipur';
  });
  const [places, setPlaces] = useState<ScoredPlace[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState<boolean>(true);
  const [initialBooting, setInitialBooting] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Smart filter state: 3 smart defaults + 8-chip vibe row + Refine drawer
  const [mood, setMood] = useState<MoodTag | 'any'>('any');
  const [weather, setWeather] = useState<WeatherCondition>('golden');
  const [weatherOverridden, setWeatherOverridden] = useState<boolean>(false);
  const [liveWeather, setLiveWeather] = useState<LiveWeather | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(detectCurrentTimeOfDay);
  const [budgetTier, setBudgetTier] = useState<BudgetTier | 'any'>('any');
  const [category, setCategory] = useState<PlaceCategory | 'any'>('any');
  const [neighborhood, setNeighborhood] = useState<string>('any');
  const [hiddenGemsOnly, setHiddenGemsOnly] = useState<boolean>(false);
  const [minRating, setMinRating] = useState<number>(3.0);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Origin for real-time distance calculation
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [originLabel, setOriginLabel] = useState<string>('');
  const manualOriginChosenRef = useRef<boolean>(false);

  // UI panels & drawers
  const [showLiveMap, setShowLiveMap] = useState<boolean>(true);
  const [highlightedPlaceId, setHighlightedPlaceId] = useState<string | null>(null);
  const [refineOpen, setRefineOpen] = useState<boolean>(false);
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

  const [sharedOutingView, setSharedOutingView] = useState<SharedOuting | null>(null);

  // Sync light/dark theme attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', colorMode);
  }, [colorMode]);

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
    () =>
      buildUnifiedTheme(
        currentCity.name,
        currentCity.region,
        currentCity.themeKey,
        colorMode,
        weather
      ),
    [currentCity.name, currentCity.region, currentCity.themeKey, colorMode, weather]
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 4200);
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
      showToast(`Copied shareable link for ${currentCity.name}`);
      setTimeout(() => setSiteLinkCopied(false), 2500);
    } catch {
      showToast(`Share link: ${shareableSiteUrl}`);
    }
  };

  const fetchCities = useCallback(async () => {
    const res = await fetch('/api/cities');
    if (!res.ok) throw new Error('Server starting up');
    const data = (await res.json()) as { cities: CityMeta[] };
    setCities(data.cities);
  }, []);

  const fetchGeoDirectory = useCallback(async () => {
    try {
      const res = await fetch('/api/geo/directory');
      if (res.ok) {
        const data = (await res.json()) as { states: GeoStateRegion[] };
        setGeoStates(data.states || []);
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchWeatherForCity = useCallback(async (slug: string) => {
    try {
      const res = await fetch(`/api/weather?citySlug=${encodeURIComponent(slug)}`);
      if (!res.ok) return;
      const data = (await res.json()) as { weather: LiveWeather };
      setLiveWeather(data.weather);
      setWeather(data.weather.condition);
      setWeatherOverridden(false);
    } catch {
      // fallback silently
    }
  }, []);

  const fetchPlaces = useCallback(async () => {
    setLoadingPlaces(true);
    setLoadError(null);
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
        if (originLabel) params.set('originLabel', originLabel);
      }
      const res = await fetch(`/api/places?${params.toString()}`);
      if (!res.ok) throw new Error('Could not reach places API');
      const data = (await res.json()) as { places: ScoredPlace[] };
      setPlaces(data.places);
    } catch {
      setLoadError('Unable to reach Whereto server right now. Retrying or tap Retry below.');
    } finally {
      setLoadingPlaces(false);
      setInitialBooting(false);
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
    originLabel,
  ]);

  const fetchDiscoveryStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/discovery/status');
      if (!res.ok) return;
      const data = (await res.json()) as { status: AutoDiscoveryStatus };
      if (
        lastDiscoveryCountRef.current > 0 &&
        data.status.totalAutoAdded > lastDiscoveryCountRef.current
      ) {
        const latest = data.status.recentDiscoveries[0];
        if (latest) {
          showToast(`Auto-Radar added ${latest.name} (${latest.rating.toFixed(1)}★)`);
          fetchPlaces();
          fetchCities();
        }
      }
      lastDiscoveryCountRef.current = data.status.totalAutoAdded;
      setDiscoveryStatus(data.status);
    } catch {
      // ignore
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
        setShowIntro(false);
      } else {
        showToast('Could not find that shared outing link.');
      }
    },
    [showToast]
  );

  // Initial load + cold-start friendly retry + Render keep-alive ping
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await Promise.all([fetchCities(), fetchGeoDirectory(), fetchDiscoveryStatus()]);
      } catch {
        if (mounted) setInitialBooting(false);
      }
    })();

    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('outing');
    if (sharedId) loadSharedOutingById(sharedId);

    // Keep-alive health ping every 4 mins while open to reduce cold starts
    const keepAlive = setInterval(() => {
      if (!document.hidden) fetch('/api/health').catch(() => {});
    }, 240000);

    return () => {
      mounted = false;
      clearInterval(keepAlive);
    };
  }, [fetchCities, fetchGeoDirectory, fetchDiscoveryStatus, loadSharedOutingById]);

  useEffect(() => {
    fetchWeatherForCity(citySlug);
    setNeighborhood('any');
    setHighlightedPlaceId(null);
  }, [citySlug, fetchWeatherForCity]);

  useEffect(() => {
    fetchPlaces();
  }, [fetchPlaces]);

  useEffect(() => {
    const id = setInterval(fetchDiscoveryStatus, 30000);
    return () => clearInterval(id);
  }, [fetchDiscoveryStatus]);

  const handleSurpriseMe = async () => {
    setSurpriseOpen(true);
    setSurpriseSpinning(true);
    try {
      const params = new URLSearchParams({
        city: citySlug,
        mood,
        weather,
        time: timeOfDay,
      });
      if (userCoords) {
        params.set('lat', String(userCoords.lat));
        params.set('lng', String(userCoords.lng));
        if (originLabel) params.set('originLabel', originLabel);
      }
      if (surprisePick?.id) params.set('excludeId', surprisePick.id);
      const res = await fetch(`/api/surprise?${params.toString()}`);
      const data = (await res.json()) as { place: ScoredPlace | null };
      setTimeout(() => {
        setSurprisePick(data.place);
        setSurpriseSpinning(false);
        if (data.place) {
          confetti({ particleCount: 45, spread: 60, origin: { y: 0.6 } });
        }
      }, 600);
    } catch {
      setSurpriseSpinning(false);
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported in this browser.');
      return;
    }
    manualOriginChosenRef.current = false;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (manualOriginChosenRef.current) return;
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setOriginLabel('from your live GPS');
        showToast('Live GPS distance updated');
      },
      () => {
        showToast('GPS unavailable — pick a starting city instead');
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

  const resetAllFilters = () => {
    setMood('any');
    setBudgetTier('any');
    setCategory('any');
    setNeighborhood('any');
    setHiddenGemsOnly(false);
    setMinRating(3.0);
    setSearchQuery('');
  };

  const allPlacesAboveFour = useMemo(
    () => places.length > 0 && places.every((p) => p.rating > 4.0),
    [places]
  );

  // Authentic ranking shift banner from live Open-Meteo or active context
  const rankingShiftMessage = useMemo(() => {
    const tempText = liveWeather ? `${liveWeather.tempC}°C` : '';
    if (weather === 'rainy') {
      return `Rainy weather ${tempText ? `(${tempText})` : ''} — indoor cafes & book nooks moved up.`;
    }
    if (weather === 'golden') {
      return `Golden hour ${tempText ? `(${tempText})` : ''} — rooftops & sunset viewpoints boosted.`;
    }
    if (weather === 'breezy') {
      return `Breezy air ${tempText ? `(${tempText})` : ''} — open terraces & ridge trails moved up.`;
    }
    if (weather === 'chilly') {
      return `Crisp chilly air ${tempText ? `(${tempText})` : ''} — warm roasteries & lounges moved up.`;
    }
    if (timeOfDay === 'late-night' || timeOfDay === 'night') {
      return `Evening / late-night timing — night eateries & lounges prioritized.`;
    }
    if (weather === 'cloudy') {
      return `Cloudy skies ${tempText ? `(${tempText})` : ''} — cozy indoor spots & art spaces moved up.`;
    }
    return `Clear ${tempText || 'weather'} — outdoor courtyards, cafes & trails ranked by vibe.`;
  }, [weather, timeOfDay, liveWeather]);

  const isWeatherActuallyLive =
    liveWeather?.source === 'open-meteo' && !weatherOverridden;

  const activeRefineCount =
    (neighborhood !== 'any' ? 1 : 0) +
    (category !== 'any' ? 1 : 0) +
    (minRating > 3.0 ? 1 : 0);

  return (
    <div className={`min-h-screen pb-20 md:pb-10 transition-colors duration-200 ${theme.pageBg} ${theme.textPrimary}`}>
      {/* PHASE 1: Three.js Spiral Galaxy Cinematic Intro */}
      <GalaxyIntro isOpen={showIntro} onComplete={() => setShowIntro(false)} />

      {/* Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[1100] px-4 py-2.5 rounded-full bg-[#0B1020] text-[#FAF5ED] text-xs font-semibold shadow-xl flex items-center gap-2 border border-white/15"
        >
          <Sparkles className="w-4 h-4 text-[#E05A47]" />
          {toastMessage}
        </div>
      )}

      {/* Unified Header */}
      <header className={`sticky top-0 z-40 border-b ${theme.surface} ${theme.border}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSharedOutingView(null);
                window.history.replaceState({}, '', '/');
              }}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-[#0B1020] border border-[#FAF5ED]/20 flex items-center justify-center">
                <span className="w-3 h-3 rounded-full bg-[#E05A47]" />
              </div>
              <div>
                <div className="font-editorial text-2xl leading-none tracking-tight">
                  Whereto<span className="text-[#E05A47]">.</span>
                </div>
                <div className={`text-xs ${theme.textMuted}`}>
                  {currentCity.name}, {currentCity.region}
                </div>
              </div>
            </button>
          </div>

          {/* All-India & Global City Selector */}
          <div className="flex items-center gap-2 flex-1 max-w-md justify-center">
            <select
              aria-label="Select City"
              value={citySlug}
              onChange={(e) => {
                setSharedOutingView(null);
                setCitySlug(e.target.value);
              }}
              className={`w-full sm:w-auto min-w-[200px] px-4 py-2 rounded-full border text-sm font-semibold bg-transparent cursor-pointer ${theme.border}`}
            >
              {cities.map((c) => (
                <option key={c.slug} value={c.slug} className="text-slate-900">
                  {c.name} — {c.region}
                </option>
              ))}
            </select>
          </div>

          {/* Header Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem('whereto_intro_seen');
                setShowIntro(true);
              }}
              aria-label="Replay galaxy intro"
              title="Replay galaxy intro"
              className={`p-2.5 rounded-full border ${theme.border} hover:opacity-80 cursor-pointer`}
            >
              <Play className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setColorMode((m) => (m === 'light' ? 'dark' : 'light'))}
              aria-label={`Switch to ${colorMode === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${colorMode === 'light' ? 'dark' : 'light'} mode`}
              className={`p-2.5 rounded-full border ${theme.border} hover:opacity-80 cursor-pointer`}
            >
              {colorMode === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleCopySiteLink}
              className={`hidden sm:inline-flex px-3.5 py-2 rounded-full border text-xs font-semibold items-center gap-1.5 ${theme.border} hover:opacity-80 cursor-pointer`}
            >
              {siteLinkCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
              {siteLinkCopied ? 'Copied' : 'Share'}
            </button>

            <button
              type="button"
              onClick={() => setDiscoveryModalOpen(true)}
              className={`hidden sm:inline-flex px-3.5 py-2 rounded-full border text-xs font-semibold items-center gap-1.5 ${theme.border} hover:opacity-80 cursor-pointer`}
            >
              <Radar className="w-3.5 h-3.5 text-[#E05A47]" />
              Add City
            </button>

            <button
              type="button"
              onClick={() => setOutingModalOpen(true)}
              className="px-4 py-2 rounded-full font-bold text-xs text-white bg-[#E05A47] hover:bg-[#c94836] flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Route className="w-3.5 h-3.5" />
              <span>Outing</span>
              {customOutingStops.length > 0 && (
                <span className="px-1.5 rounded-full bg-white text-[#0B1020] text-[11px] font-extrabold">
                  {customOutingStops.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Friendly Cold-Start Loading Screen (e.g. Render wake-up) */}
      {initialBooting ? (
        <main className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
          <Loader2 className="w-8 h-8 mx-auto animate-spin text-[#E05A47]" />
          <h1 className="font-editorial text-3xl">Waking up Whereto...</h1>
          <p className={`text-sm ${theme.textMuted}`}>
            Fetching real-time weather and curated 3.0★+ spots for {currentCity.name}. This takes a moment if the server was resting.
          </p>
        </main>
      ) : sharedOutingView ? (
        <main>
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
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          {/* Editorial Hero + Authentic Open-Meteo Status */}
          <section className={`rounded-[var(--wt-radius-panel)] border p-6 sm:p-8 space-y-5 ${theme.surface} ${theme.border}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {liveWeather && (
                  <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium ${theme.border}`}>
                    <Sun className="w-3.5 h-3.5 text-[#E05A47]" />
                    <span className="font-mono-tech font-bold">{liveWeather.tempC}°C</span>
                    <span>{liveWeather.label}</span>
                    {isWeatherActuallyLive ? (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-mono-tech font-bold">
                        LIVE
                      </span>
                    ) : (
                      <span className={`text-[11px] ${theme.textMuted}`}>
                        ({weatherOverridden ? 'Manual override' : 'Estimated'})
                      </span>
                    )}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUseGps}
                  className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${theme.border}`}
                >
                  <LocateFixed className={`w-3.5 h-3.5 ${userCoords && originLabel === 'from your live GPS' ? 'text-emerald-500' : ''}`} />
                  {userCoords ? originLabel.replace(/^from /, '') : 'Use GPS'}
                </button>

                <select
                  aria-label="Distance starting city"
                  value={originLabel}
                  onChange={(e) => {
                    manualOriginChosenRef.current = true;
                    const chosen = QUICK_ORIGIN_OPTIONS.find(
                      (o) => `from ${o.label}` === e.target.value
                    );
                    if (chosen) {
                      setUserCoords({ lat: chosen.lat, lng: chosen.lng });
                      setOriginLabel(`from ${chosen.label}`);
                    } else {
                      setUserCoords(null);
                      setOriginLabel('');
                    }
                  }}
                  className={`px-3 py-1.5 rounded-full border text-xs font-semibold bg-transparent cursor-pointer ${theme.border}`}
                >
                  <option value="" className="text-slate-900">
                    From: {currentCity.name} Center
                  </option>
                  {originLabel === 'from your live GPS' && (
                    <option value="from your live GPS" className="text-slate-900">
                      From: Live GPS
                    </option>
                  )}
                  {QUICK_ORIGIN_OPTIONS.map((o) => (
                    <option key={o.label} value={`from ${o.label}`} className="text-slate-900">
                      From: {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <h1 className="font-editorial text-4xl sm:text-6xl leading-[1.02] tracking-tight">
                  Where to go in <span className="text-[var(--wt-accent-text)] italic">{currentCity.name}</span> right now.
                </h1>
                <p className={`text-sm sm:text-base ${theme.textMuted}`}>
                  {currentCity.tagline} Every pick is 3.0★+ and ranked by real weather, timing, mood, distance, and budget.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSurpriseMe}
                  className="px-5 py-2.5 rounded-full bg-[#E05A47] hover:bg-[#c94836] text-white font-semibold text-sm flex items-center gap-2 shadow-sm cursor-pointer transition"
                >
                  <Dices className="w-4 h-4" />
                  Surprise Me
                </button>
                <button
                  type="button"
                  onClick={() => setHiddenGemsOnly((v) => !v)}
                  className={`px-4 py-2.5 rounded-full border font-semibold text-sm flex items-center gap-2 cursor-pointer transition ${
                    hiddenGemsOnly
                      ? 'bg-[#0B1020] text-[#FAF5ED] border-[#0B1020]'
                      : `${theme.border} ${theme.surfaceElevated}`
                  }`}
                >
                  <Gem className="w-4 h-4 text-[#C026D3]" />
                  Hidden Gems
                </button>
                <button
                  type="button"
                  onClick={() => setShowLiveMap((v) => !v)}
                  className={`px-4 py-2.5 rounded-full border font-semibold text-sm flex items-center gap-2 cursor-pointer ${theme.border} ${theme.surfaceElevated}`}
                >
                  <Globe2 className="w-4 h-4 text-[#E05A47]" />
                  {showLiveMap ? 'Hide Map' : 'Show Map'}
                </button>
              </div>
            </div>
          </section>

          {/* Ranking Shift Banner */}
          <div className={`px-4 py-3 rounded-2xl border flex items-center gap-2.5 text-sm ${theme.border} ${theme.accentSoft}`}>
            <Navigation className="w-4 h-4 shrink-0" />
            <span className="font-medium">{rankingShiftMessage}</span>
          </div>

          {/* Real-Time Map (Skeleton, Clustered Pins, Synced with Cards) */}
          {showLiveMap && (
            <RealTimeMap
              cities={cities}
              geoStates={geoStates}
              currentCity={currentCity}
              places={places}
              highlightedPlaceId={highlightedPlaceId}
              theme={theme}
              onSelectCity={(slug) => setCitySlug(slug)}
              onHighlightPlace={(place) => {
                setHighlightedPlaceId(place.id);
                const el = document.getElementById(`place-card-${place.id}`);
                el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              onSelectPlace={(place) => setSelectedPlace(place)}
              onCityDiscovered={async (city, msg) => {
                await fetchCities();
                setCitySlug(city.slug);
                showToast(msg);
              }}
            />
          )}

          {/* Focused Filter Bar: 3 Smart Defaults + 8-Chip Vibe Row + Refine Button */}
          <section className={`rounded-[var(--wt-radius-panel)] border p-4 sm:p-5 space-y-4 ${theme.surface} ${theme.border}`}>
            {/* Search + 3 Smart Defaults (Weather, Time, Budget) + Refine */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className={`flex items-center gap-2 flex-1 min-w-[200px] px-3.5 py-2 rounded-full border ${theme.border} ${theme.surfaceElevated}`}>
                <Search className="w-4 h-4 opacity-60 shrink-0" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search in ${currentCity.name}...`}
                  className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--wt-text-muted)]"
                />
              </div>

              <select
                aria-label="Weather condition"
                value={weather}
                onChange={(e) => {
                  setWeather(e.target.value as WeatherCondition);
                  setWeatherOverridden(true);
                }}
                className={`px-3.5 py-2 rounded-full border text-sm font-medium bg-transparent cursor-pointer ${theme.border}`}
              >
                {WEATHER_OPTIONS.map((w) => (
                  <option key={w.key} value={w.key} className="text-slate-900">
                    {w.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Time of day"
                value={timeOfDay}
                onChange={(e) => setTimeOfDay(e.target.value as TimeOfDay)}
                className={`px-3.5 py-2 rounded-full border text-sm font-medium bg-transparent cursor-pointer ${theme.border}`}
              >
                {TIME_OPTIONS.map((t) => (
                  <option key={t.key} value={t.key} className="text-slate-900">
                    {t.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Budget tier"
                value={budgetTier}
                onChange={(e) => setBudgetTier(e.target.value as BudgetTier | 'any')}
                className={`px-3.5 py-2 rounded-full border text-sm font-medium bg-transparent cursor-pointer ${theme.border}`}
              >
                <option value="any" className="text-slate-900">Any budget</option>
                <option value="pocket" className="text-slate-900">Under ₹400</option>
                <option value="mid" className="text-slate-900">Mid (₹400–900)</option>
                <option value="splurge" className="text-slate-900">Splurge</option>
              </select>

              <button
                type="button"
                onClick={() => setRefineOpen(true)}
                className={`px-4 py-2 rounded-full border text-sm font-semibold flex items-center gap-1.5 cursor-pointer ${theme.border} ${theme.surfaceElevated}`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#E05A47]" />
                Refine
                {activeRefineCount > 0 && (
                  <span className="px-1.5 rounded-full bg-[#E05A47] text-white text-xs font-bold">
                    {activeRefineCount}
                  </span>
                )}
              </button>
            </div>

            {/* 8-Chip Vibe Row */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {VIBE_CHIPS.map((v) => {
                const active = mood === v.key;
                return (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => setMood(active ? 'any' : v.key)}
                    className={`px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap border transition duration-200 cursor-pointer ${
                      active
                        ? 'bg-[#E05A47] text-white border-[#E05A47]'
                        : `${theme.border} ${theme.surfaceElevated} hover:opacity-85`
                    }`}
                  >
                    {v.emoji} {v.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Error State */}
          {loadError && (
            <div className={`rounded-2xl border p-6 flex flex-wrap items-center justify-between gap-4 ${theme.border} ${theme.surfaceElevated}`}>
              <div className="flex items-center gap-3 text-sm">
                <AlertCircle className="w-5 h-5 text-[#E05A47] shrink-0" />
                <span>{loadError}</span>
              </div>
              <button
                type="button"
                onClick={fetchPlaces}
                className="px-4 py-2 rounded-full bg-[#E05A47] text-white text-sm font-semibold cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* Results Count */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">
              {places.length} curated {places.length === 1 ? 'place' : 'places'} in {currentCity.name}
            </h2>
            {mood !== 'any' && (
              <button
                type="button"
                onClick={() => setMood('any')}
                className="text-sm font-semibold text-[var(--wt-accent-text)] underline underline-offset-4 cursor-pointer"
              >
                Clear {mood.replace('-', ' ')} vibe
              </button>
            )}
          </div>

          {/* Cards Grid */}
          {loadingPlaces ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className={`h-72 rounded-[var(--wt-radius-card)] border animate-pulse ${theme.surfaceElevated} ${theme.border}`}
                />
              ))}
            </div>
          ) : places.length === 0 ? (
            <div className={`rounded-[var(--wt-radius-panel)] border border-dashed p-12 text-center space-y-3 ${theme.surfaceElevated} ${theme.border}`}>
              <MapPin className="w-8 h-8 mx-auto opacity-60" />
              <h3 className="text-lg font-bold">No places match that exact filter</h3>
              <p className={`text-sm max-w-md mx-auto ${theme.textMuted}`}>
                Clear a few filters or try another neighborhood in {currentCity.name}.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-5 py-2.5 rounded-full bg-[#E05A47] text-white text-sm font-semibold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {places.map((place) => (
                <PlaceCard
                  key={place.id}
                  place={place}
                  theme={theme}
                  isHighlighted={highlightedPlaceId === place.id}
                  onOpenDetail={(p) => {
                    setHighlightedPlaceId(p.id);
                    setSelectedPlace(p);
                  }}
                />
              ))}
            </section>
          )}

          {/* Shareable Link Footer */}
          <footer className={`rounded-[var(--wt-radius-panel)] border p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${theme.surface} ${theme.border}`}>
            <div>
              <div className="font-editorial text-2xl">
                Share Whereto<span className="text-[#E05A47]">.</span>
              </div>
              <p className={`text-sm ${theme.textMuted}`}>
                Send this {currentCity.name} view or create a shared squad outing link.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <input
                readOnly
                value={shareableSiteUrl}
                aria-label="Shareable site URL"
                className={`flex-1 md:w-64 px-3.5 py-2 rounded-full border text-xs font-mono-tech bg-transparent ${theme.border}`}
              />
              <button
                type="button"
                onClick={handleCopySiteLink}
                className="px-4 py-2 rounded-full bg-[#E05A47] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {siteLinkCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {siteLinkCopied ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          </footer>
        </main>
      )}

      {/* Mobile-First Thumb-Reachable Bottom Action Bar */}
      {!sharedOutingView && !showIntro && (
        <nav
          aria-label="Quick actions"
          className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t px-4 py-2.5 flex items-center justify-around ${theme.surface} ${theme.border}`}
        >
          <button
            type="button"
            onClick={handleSurpriseMe}
            className="flex flex-col items-center gap-0.5 text-xs font-semibold text-[#E05A47]"
          >
            <Dices className="w-5 h-5" />
            Surprise
          </button>
          <button
            type="button"
            onClick={() => setRefineOpen(true)}
            className="flex flex-col items-center gap-0.5 text-xs font-semibold"
          >
            <SlidersHorizontal className="w-5 h-5" />
            Refine
          </button>
          <button
            type="button"
            onClick={() => setShowLiveMap((v) => !v)}
            className="flex flex-col items-center gap-0.5 text-xs font-semibold"
          >
            <Globe2 className="w-5 h-5" />
            {showLiveMap ? 'Hide Map' : 'Map'}
          </button>
          <button
            type="button"
            onClick={() => setOutingModalOpen(true)}
            className="flex flex-col items-center gap-0.5 text-xs font-semibold"
          >
            <Route className="w-5 h-5" />
            Outing ({customOutingStops.length})
          </button>
        </nav>
      )}

      <RefineDrawer
        isOpen={refineOpen}
        city={currentCity}
        theme={theme}
        neighborhood={neighborhood}
        category={category}
        minRating={minRating}
        allAboveFour={allPlacesAboveFour}
        onChangeNeighborhood={setNeighborhood}
        onChangeCategory={setCategory}
        onChangeMinRating={setMinRating}
        onResetAll={resetAllFilters}
        onClose={() => setRefineOpen(false)}
      />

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
