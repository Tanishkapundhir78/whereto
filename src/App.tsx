import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  Award,
  BadgeCheck,
  Bot,
  Camera,
  Check,
  Clock,
  Compass,
  Copy,
  Dices,
  FlaskConical,
  Gem,
  Globe2,
  HelpCircle,
  LayoutGrid,
  Loader2,
  LocateFixed,
  Mail,
  MapPin,
  Menu,
  MessageSquareHeart,
  Moon,
  Navigation,
  Play,
  Radar,
  Radio,
  RefreshCw,
  Route,
  Scale,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Sun,
  User as UserIcon,
  Vote,
} from 'lucide-react';
import {
  AutoDiscoveryStatus,
  BudgetTier,
  CityMeta,
  GeoStateRegion,
  GroupVotePoll,
  LiveWeather,
  MoodTag,
  PlaceCategory,
  PublicUser,
  ScoredPlace,
  SharedOuting,
  TimeOfDay,
  VibeEngineResponse,
  WeatherCondition,
} from '../shared/types';
import { applyCityAtmosphereToDom, buildUnifiedTheme } from './themes/cityThemes';
import { PlaceCard } from './components/PlaceCard';
import { PlaceDetailDrawer } from './components/PlaceDetailDrawer';
import { SurpriseMeModal } from './components/SurpriseMeModal';
import { OutingBuilderModal } from './components/OutingBuilderModal';
import { SharedOutingView } from './components/SharedOutingView';
import { AutoDiscoveryModal } from './components/AutoDiscoveryModal';
import { RealTimeMap } from './components/RealTimeMap';
import { GalaxyIntro } from './components/GalaxyIntro';
import { RefineDrawer } from './components/RefineDrawer';
import { VibeGalaxyView } from './components/VibeGalaxyView';
import { PlanEveningModal } from './components/PlanEveningModal';
import { GroupVoteView } from './components/GroupVoteView';
import { VibePhotoModal } from './components/VibePhotoModal';
import { LocalSubmitModal } from './components/LocalSubmitModal';
import { AuthModal } from './components/AuthModal';
import { SupportModal } from './components/SupportModal';
import { DashboardModal } from './components/DashboardModal';
import { VibeEngineStrip } from './components/VibeEngineStrip';
import { DecisionAssistantModal } from './components/DecisionAssistantModal';
import { WhatIfModal } from './components/WhatIfModal';
import { AdventureModal } from './components/AdventureModal';
import { WhereToLiveSection } from './components/WhereToLiveSection';
import { WeatherWidget } from './components/WeatherWidget';
import { Footer, FooterInfoPage } from './components/Footer';
import { InfoPagesView } from './components/InfoPagesView';
import { WhereToLogo } from './components/WhereToLogo';
import { AnimatedCityBackground } from './components/AnimatedCityBackground';
import { StyleMyDayPage } from './components/StyleMyDayPage';
import { WelcomeFeatureShortcut, WelcomeLandingPage } from './components/WelcomeLandingPage';
import { ExploreSidebar, SidebarFilterAction } from './components/ExploreSidebar';
import { DiscoveryIntentCard, WhatsThePlanSection } from './components/WhatsThePlanSection';
import { ComparePlacesModal } from './components/ComparePlacesModal';
import { WorthItVerdictModal } from './components/WorthItVerdictModal';
import { fetchOpenMeteoDirect } from './utils/clientWeather';

function detectCurrentTimeOfDay(): TimeOfDay {
  const h = new Date().getHours();
  if (h >= 6 && h < 12) return 'morning';
  if (h >= 12 && h < 16) return 'afternoon';
  if (h >= 16 && h < 19) return 'golden-hour';
  if (h >= 19 && h < 23) return 'night';
  return 'late-night';
}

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
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('outing') || params.get('vote') || params.get('city')) return false;
    if (localStorage.getItem('whereto_auth_token')) return false;
    return !sessionStorage.getItem('whereto_entered_app');
  });
  const [showIntro, setShowIntro] = useState<boolean>(false);

  const [colorMode, setColorMode] = useState<'light' | 'dark'>('light');
  const [viewMode, setViewMode] = useState<'list' | 'live' | 'map' | 'galaxy'>('list');
  const [cities, setCities] = useState<CityMeta[]>([]);
  const [geoStates, setGeoStates] = useState<GeoStateRegion[]>([]);
  const [citySlug, setCitySlug] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('city') || localStorage.getItem('whereto_selected_city') || 'jaipur';
  });
  const [infoPage, setInfoPage] = useState<FooterInfoPage | null>(null);
  const [stylePageOpen, setStylePageOpen] = useState<boolean>(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState<boolean>(false);
  const [activeSidebarId, setActiveSidebarId] = useState<string>('all');
  const [energySlider, setEnergySlider] = useState<number>(50);
  const [compareOpen, setCompareOpen] = useState<boolean>(false);
  const [worthItOpen, setWorthItOpen] = useState<boolean>(false);
  const [places, setPlaces] = useState<ScoredPlace[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState<boolean>(true);
  const [initialBooting, setInitialBooting] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters
  const [mood, setMood] = useState<MoodTag | 'any'>('any');
  const [weather, setWeather] = useState<WeatherCondition>('golden');
  const [weatherOverridden, setWeatherOverridden] = useState<boolean>(false);
  const [liveWeather, setLiveWeather] = useState<LiveWeather | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(detectCurrentTimeOfDay);
  const [budgetTier, setBudgetTier] = useState<BudgetTier | 'any'>('any');
  const [category, setCategory] = useState<PlaceCategory | 'any'>('any');
  const [neighborhood, setNeighborhood] = useState<string>('any');
  const [hiddenGemsOnly, setHiddenGemsOnly] = useState<boolean>(false);
  const [minRating, setMinRating] = useState<number>(3.0);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Origin for real-time distance
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [originLabel, setOriginLabel] = useState<string>('');
  const manualOriginChosenRef = useRef<boolean>(false);

  // Drawers & Modals
  const [highlightedPlaceId, setHighlightedPlaceId] = useState<string | null>(null);
  const [refineOpen, setRefineOpen] = useState<boolean>(false);
  const [selectedPlace, setSelectedPlace] = useState<ScoredPlace | null>(null);
  const [customOutingStops, setCustomOutingStops] = useState<ScoredPlace[]>([]);
  const [outingModalOpen, setOutingModalOpen] = useState<boolean>(false);
  const [eveningModalOpen, setEveningModalOpen] = useState<boolean>(false);
  const [vibePhotoOpen, setVibePhotoOpen] = useState<boolean>(false);
  const [localSubmitOpen, setLocalSubmitOpen] = useState<boolean>(false);
  const [surpriseOpen, setSurpriseOpen] = useState<boolean>(false);
  const [surpriseSpinning, setSurpriseSpinning] = useState<boolean>(false);
  const [surprisePick, setSurprisePick] = useState<ScoredPlace | null>(null);
  const [surpriseSeenIds, setSurpriseSeenIds] = useState<string[]>([]);

  // WhereTo 2.0 Auth, Personal Dashboard, AI Assistant, Simulator & Support
  const [authToken, setAuthToken] = useState<string | null>(() =>
    localStorage.getItem('whereto_auth_token')
  );
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authInitialMode, setAuthInitialMode] = useState<'signup' | 'login'>('signup');
  const [dashboardOpen, setDashboardOpen] = useState<boolean>(false);
  const [dashboardTab, setDashboardTab] = useState<'journey' | 'saved' | 'profile'>('journey');

  const [vibeEngine, setVibeEngine] = useState<VibeEngineResponse | null>(null);
  const [vibeEngineLoading, setVibeEngineLoading] = useState<boolean>(false);
  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);
  const [heroNlQuery, setHeroNlQuery] = useState<string>('');
  const [assistantInitialQuery, setAssistantInitialQuery] = useState<string | undefined>(undefined);
  const [whatIfOpen, setWhatIfOpen] = useState<boolean>(false);
  const [adventureOpen, setAdventureOpen] = useState<boolean>(false);
  const [supportModalOpen, setSupportModalOpen] = useState<boolean>(false);
  const [supportTab, setSupportTab] = useState<'contact' | 'feedback' | 'faq'>('contact');

  const [discoveryModalOpen, setDiscoveryModalOpen] = useState<boolean>(false);
  const [discoveryStatus, setDiscoveryStatus] = useState<AutoDiscoveryStatus | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [siteLinkCopied, setSiteLinkCopied] = useState<boolean>(false);
  const lastDiscoveryCountRef = useRef<number>(0);

  const [sharedOutingView, setSharedOutingView] = useState<SharedOuting | null>(null);
  const [groupVoteView, setGroupVoteView] = useState<GroupVotePoll | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', colorMode);
  }, [colorMode]);

  useEffect(() => {
    localStorage.setItem('whereto_selected_city', citySlug);
  }, [citySlug]);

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

  useEffect(() => {
    applyCityAtmosphereToDom(theme.atmosphere, colorMode, weather);
  }, [theme.atmosphere, colorMode, weather]);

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
    } catch {}
  }, []);

  const fetchWeatherForCity = useCallback(
    async (slug: string, forceRefresh = false) => {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const params = new URLSearchParams({ citySlug: slug });
        if (userCoords && originLabel === 'from your live GPS') {
          params.set('lat', String(userCoords.lat));
          params.set('lng', String(userCoords.lng));
        }
        if (forceRefresh) params.set('refresh', 'true');
        const res = await fetch(`/api/weather?${params.toString()}`);
        const data = (await res.json()) as { weather: LiveWeather };
        if (res.ok && data.weather?.available) {
          setLiveWeather(data.weather);
          setWeather(data.weather.condition);
          setWeatherOverridden(false);
          return;
        }
        // Fallback: query Open-Meteo directly from the user's browser (no API key, CORS enabled)
        const targetCity = cities.find((c) => c.slug === slug);
        const fbLat =
          userCoords && originLabel === 'from your live GPS'
            ? userCoords.lat
            : targetCity?.lat ?? 26.9124;
        const fbLng =
          userCoords && originLabel === 'from your live GPS'
            ? userCoords.lng
            : targetCity?.lng ?? 75.7873;
        const directWeather = await fetchOpenMeteoDirect(fbLat, fbLng);
        if (directWeather) {
          setLiveWeather(directWeather);
          setWeather(directWeather.condition);
          setWeatherOverridden(false);
          return;
        }
        setLiveWeather(data.weather || null);
        setWeatherError(
          data.weather?.error || 'Live weather cannot currently be retrieved.'
        );
      } catch {
        const targetCity = cities.find((c) => c.slug === slug);
        const directWeather = await fetchOpenMeteoDirect(
          userCoords?.lat ?? targetCity?.lat ?? 26.9124,
          userCoords?.lng ?? targetCity?.lng ?? 75.7873
        );
        if (directWeather) {
          setLiveWeather(directWeather);
          setWeather(directWeather.condition);
          setWeatherOverridden(false);
        } else {
          setWeatherError('Unable to contact weather service right now.');
        }
      } finally {
        setWeatherLoading(false);
      }
    },
    [userCoords, originLabel, cities]
  );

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
      const headers: Record<string, string> = {};
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch(`/api/places?${params.toString()}`, { headers });
      if (!res.ok) throw new Error('Could not reach places API');
      const data = (await res.json()) as { places: ScoredPlace[] };
      setPlaces(data.places);
    } catch {
      setLoadError('Unable to reach Whereto server right now. Tap Retry below.');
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
    authToken,
  ]);

  const fetchVibeEngine = useCallback(async () => {
    setVibeEngineLoading(true);
    try {
      const params = new URLSearchParams({
        city: citySlug,
        weather,
        time: timeOfDay,
        budget: budgetTier,
        sunsetActive: String(Boolean(liveWeather?.intelligence?.sunsetWindowActive)),
      });
      if (userCoords) {
        params.set('lat', String(userCoords.lat));
        params.set('lng', String(userCoords.lng));
      }
      const headers: Record<string, string> = {};
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch(`/api/vibe-engine?${params.toString()}`, { headers });
      if (res.ok) {
        const data = (await res.json()) as VibeEngineResponse;
        setVibeEngine(data);
      }
    } catch {
      // keep silent gracefully
    } finally {
      setVibeEngineLoading(false);
    }
  }, [
    citySlug,
    weather,
    timeOfDay,
    budgetTier,
    userCoords,
    authToken,
    liveWeather?.intelligence?.sunsetWindowActive,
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
    } catch {}
  }, [fetchCities, fetchPlaces, showToast]);

  const loadSharedOutingById = useCallback(
    async (id: string) => {
      const res = await fetch(`/api/outings/share/${encodeURIComponent(id)}`);
      if (res.ok) {
        const data = (await res.json()) as { sharedOuting: SharedOuting };
        setGroupVoteView(null);
        setSharedOutingView(data.sharedOuting);
        setCitySlug(data.sharedOuting.citySlug);
        setOutingModalOpen(false);
        setEveningModalOpen(false);
        setShowIntro(false);
      } else {
        showToast('Could not find that shared outing link.');
      }
    },
    [showToast]
  );

  const loadVotePollById = useCallback(
    async (id: string) => {
      const res = await fetch(`/api/votes/${encodeURIComponent(id)}`);
      if (res.ok) {
        const data = (await res.json()) as { poll: GroupVotePoll };
        setSharedOutingView(null);
        setGroupVoteView(data.poll);
        setCitySlug(data.poll.citySlug);
        setEveningModalOpen(false);
        setShowIntro(false);
      } else {
        showToast('Could not find that group vote link.');
      }
    },
    [showToast]
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await Promise.all([fetchCities(), fetchGeoDirectory(), fetchDiscoveryStatus()]);
      } catch {
        if (mounted) setInitialBooting(false);
      }
    })();

    const savedTok = localStorage.getItem('whereto_auth_token');
    if (savedTok) {
      fetch('/api/auth/me', { headers: { Authorization: `Bearer ${savedTok}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { user?: PublicUser } | null) => {
          if (mounted && data?.user) {
            setUser(data.user);
            setAuthToken(savedTok);
          } else if (mounted) {
            localStorage.removeItem('whereto_auth_token');
            setAuthToken(null);
          }
        })
        .catch(() => {});
    }

    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('outing');
    const voteId = params.get('vote');
    if (sharedId) loadSharedOutingById(sharedId);
    else if (voteId) loadVotePollById(voteId);

    const keepAlive = setInterval(() => {
      if (!document.hidden) fetch('/api/health').catch(() => {});
    }, 240000);

    return () => {
      mounted = false;
      clearInterval(keepAlive);
    };
  }, [fetchCities, fetchGeoDirectory, fetchDiscoveryStatus, loadSharedOutingById, loadVotePollById]);

  useEffect(() => {
    fetchWeatherForCity(citySlug);
    setNeighborhood('any');
    setHighlightedPlaceId(null);
  }, [citySlug, fetchWeatherForCity]);

  useEffect(() => {
    fetchPlaces();
    fetchVibeEngine();
  }, [fetchPlaces, fetchVibeEngine]);

  const handleAuthSuccess = (token: string, authedUser: PublicUser) => {
    localStorage.setItem('whereto_auth_token', token);
    setAuthToken(token);
    setUser(authedUser);
    showToast(`Welcome to Whereto, ${authedUser.name}!`);
  };

  const handleLogout = async () => {
    if (authToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    localStorage.removeItem('whereto_auth_token');
    setAuthToken(null);
    setUser(null);
    showToast('Signed out of Whereto.');
  };

  const openPlaceWithTracking = (place: ScoredPlace) => {
    setHighlightedPlaceId(place.id);
    setSelectedPlace(place);
    if (authToken) {
      fetch('/api/auth/recently-viewed', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ placeId: place.id }),
      }).catch(() => {});
    }
  };

  const handleToggleSavePlace = async (place: ScoredPlace) => {
    if (!authToken || !user) {
      setAuthInitialMode('signup');
      setAuthModalOpen(true);
      showToast('Sign in or create an account to save favourite spots.');
      return;
    }
    try {
      const res = await fetch('/api/auth/save-place', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ placeId: place.id }),
      });
      if (res.ok) {
        const data = (await res.json()) as { saved: boolean; user: PublicUser };
        setUser(data.user);
        showToast(data.saved ? `Saved ${place.name} to your account` : `Removed ${place.name} from saved`);
      }
    } catch {
      showToast('Could not update saved places right now.');
    }
  };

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
      if (surprisePick?.id) {
        const nextExcludes = Array.from(new Set([surprisePick.id, ...surpriseSeenIds])).slice(0, 12);
        params.set('excludeIds', nextExcludes.join(','));
      } else if (surpriseSeenIds.length > 0) {
        params.set('excludeIds', surpriseSeenIds.join(','));
      }
      const res = await fetch(`/api/surprise?${params.toString()}`);
      const data = (await res.json()) as { place: ScoredPlace | null };
      setTimeout(() => {
        setSurprisePick(data.place);
        setSurpriseSpinning(false);
        if (data.place) {
          setSurpriseSeenIds((prev) => Array.from(new Set([data.place!.id, ...prev])).slice(0, 12));
          confetti({ particleCount: 45, spread: 60, origin: { y: 0.6 } });
        }
      }, 600);
    } catch {
      setSurpriseSpinning(false);
    }
  };

  const handleStartQuickGroupVote = async () => {
    try {
      const topIds = (customOutingStops.length >= 3 ? customOutingStops : places)
        .slice(0, 3)
        .map((p) => p.id);
      const res = await fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          citySlug: currentCity.slug,
          title: `${currentCity.name} Tonight — Vote Our Spot`,
          placeIds: topIds,
          weather,
        }),
      });
      const data = (await res.json()) as { id: string; poll: GroupVotePoll };
      window.history.replaceState({}, '', `/?vote=${data.id}`);
      setGroupVoteView(data.poll);
    } catch {
      showToast('Could not create group vote link right now.');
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

  const rankingShiftMessage = useMemo(() => {
    if (liveWeather?.available && !weatherOverridden) {
      return liveWeather.intelligence.banner;
    }
    const tempText = liveWeather?.available && liveWeather.tempC !== null ? `${liveWeather.tempC}°C` : '';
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
  }, [weather, timeOfDay, liveWeather, weatherOverridden]);

  const isWeatherActuallyLive =
    Boolean(liveWeather?.available) &&
    (liveWeather?.source === 'open-meteo' || liveWeather?.source === 'openweathermap') &&
    !weatherOverridden;

  const activeRefineCount =
    (neighborhood !== 'any' ? 1 : 0) +
    (category !== 'any' ? 1 : 0) +
    (minRating > 3.0 ? 1 : 0);

  const enterMainApp = (targetCitySlug: string, shortcut?: WelcomeFeatureShortcut) => {
    sessionStorage.setItem('whereto_entered_app', '1');
    setCitySlug(targetCitySlug);
    setShowWelcome(false);
    if (shortcut === 'hidden-gems') {
      setHiddenGemsOnly(true);
      setViewMode('list');
    } else if (shortcut === 'evening') {
      setEveningModalOpen(true);
    } else if (shortcut === 'cafes') {
      setCategory('cafe');
      setViewMode('list');
    } else if (shortcut === 'budget') {
      setBudgetTier('pocket');
      setViewMode('list');
    } else if (shortcut === 'style') {
      setStylePageOpen(true);
    } else if (shortcut === 'mood') {
      setMood('cozy');
      setViewMode('list');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (showWelcome) {
    return (
      <>
        <WelcomeLandingPage
          cities={cities}
          colorMode={colorMode}
          onSignUp={(slug) => {
            enterMainApp(slug);
            setAuthInitialMode('signup');
            setAuthModalOpen(true);
          }}
          onSignIn={(slug) => {
            enterMainApp(slug);
            setAuthInitialMode('login');
            setAuthModalOpen(true);
          }}
          onExploreGuest={(slug, shortcut) => enterMainApp(slug, shortcut)}
        />
        <AuthModal
          isOpen={authModalOpen}
          user={user}
          cities={cities}
          savedPlaces={[]}
          theme={theme}
          initialMode={authInitialMode}
          authToken={authToken}
          onClose={() => setAuthModalOpen(false)}
          onAuthSuccess={handleAuthSuccess}
          onUserUpdated={(u) => setUser(u)}
          onLogout={handleLogout}
          onSelectSavedPlace={openPlaceWithTracking}
          onOpenDashboard={() => {
            setDashboardTab('journey');
            setDashboardOpen(true);
          }}
        />
      </>
    );
  }

  return (
    <div
      className={`relative min-h-screen pb-24 md:pb-10 transition-colors duration-500 ${theme.textPrimary}`}
    >
      <AnimatedCityBackground
        atmosphere={theme.atmosphere}
        colorMode={colorMode}
        weather={weather}
      />
      <div className="relative z-10">
      <GalaxyIntro isOpen={showIntro} onComplete={() => setShowIntro(false)} />

      {toastMessage && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[1100] px-4 py-2.5 rounded-full bg-[#0B1020] text-[#FAF5ED] text-xs font-semibold shadow-xl flex items-center gap-2 border border-white/15"
        >
          <Sparkles className="w-4 h-4 text-[#E05A47]" />
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <header className={`sticky top-0 z-40 border-b ${theme.surface} ${theme.border}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarMobileOpen(true)}
              aria-label="Open category sidebar"
              className={`md:hidden p-2 rounded-full border cursor-pointer ${theme.border}`}
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSharedOutingView(null);
                setGroupVoteView(null);
                setInfoPage(null);
                setStylePageOpen(false);
                setViewMode('list');
                setActiveSidebarId('all');
                window.history.replaceState({}, '', '/');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2 text-left cursor-pointer"
            >
              <WhereToLogo tone={colorMode === 'dark' ? 'dark' : 'light'} />
            </button>
          </div>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setInfoPage(null);
                setStylePageOpen(false);
                setViewMode('list');
              }}
              className={`px-3 py-1.5 rounded-full cursor-pointer transition ${
                !infoPage && !stylePageOpen && viewMode === 'list'
                  ? 'bg-[#26354A] text-[#FAF9F6]'
                  : 'hover:bg-black/5'
              }`}
            >
              Explore
            </button>
            <button
              type="button"
              onClick={() => {
                setInfoPage(null);
                setStylePageOpen(false);
                setViewMode('live');
              }}
              className={`px-3 py-1.5 rounded-full cursor-pointer transition ${
                !infoPage && !stylePageOpen && viewMode === 'live'
                  ? 'bg-[#26354A] text-[#FAF9F6]'
                  : 'hover:bg-black/5'
              }`}
            >
              Live
            </button>
            <button
              type="button"
              onClick={() => {
                setInfoPage(null);
                setStylePageOpen(false);
                setViewMode('map');
              }}
              className={`px-3 py-1.5 rounded-full cursor-pointer transition ${
                !infoPage && !stylePageOpen && viewMode === 'map'
                  ? 'bg-[#26354A] text-[#FAF9F6]'
                  : 'hover:bg-black/5'
              }`}
            >
              Map
            </button>
            <button
              type="button"
              onClick={() => {
                setInfoPage(null);
                setStylePageOpen(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`px-3 py-1.5 rounded-full cursor-pointer transition ${
                stylePageOpen ? 'bg-[#26354A] text-[#FAF9F6]' : 'hover:bg-black/5'
              }`}
            >
              Style My Day
            </button>
          </nav>

          <div className="flex items-center gap-2 flex-1 max-w-md justify-center">
            <select
              aria-label="Select City"
              value={citySlug}
              onChange={(e) => {
                setSharedOutingView(null);
                setGroupVoteView(null);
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

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem('whereto_entered_app');
                setShowWelcome(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label="Open Welcome Page"
              title="Back to Welcome Page"
              className={`p-2.5 rounded-full border ${theme.border} hover:opacity-80 cursor-pointer`}
            >
              <Play className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setColorMode((m) => (m === 'light' ? 'dark' : 'light'))}
              aria-label={`Switch to ${colorMode === 'light' ? 'dark' : 'light'} mode`}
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
              className={`hidden md:inline-flex px-3.5 py-2 rounded-full border text-xs font-semibold items-center gap-1.5 ${theme.border} hover:opacity-80 cursor-pointer`}
            >
              <Radar className="w-3.5 h-3.5 text-[#E05A47]" />
              Add City
            </button>

            <button
              type="button"
              onClick={() => {
                setSupportTab('feedback');
                setSupportModalOpen(true);
              }}
              aria-label="Contact and Feedback"
              title="Contact Us & Feedback"
              className={`p-2.5 rounded-full border ${theme.border} hover:opacity-80 cursor-pointer`}
            >
              <MessageSquareHeart className="w-4 h-4 text-[#E05A47]" />
            </button>

            <button
              type="button"
              onClick={() => setOutingModalOpen(true)}
              className={`px-3.5 py-2 rounded-full border font-semibold text-xs flex items-center gap-1.5 cursor-pointer ${theme.border}`}
            >
              <Route className="w-3.5 h-3.5 text-[#E05A47]" />
              <span>Outing</span>
              {customOutingStops.length > 0 && (
                <span className="px-1.5 rounded-full bg-[#E05A47] text-white text-[11px] font-extrabold">
                  {customOutingStops.length}
                </span>
              )}
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => {
                  setDashboardTab('journey');
                  setDashboardOpen(true);
                }}
                className="px-3.5 py-2 rounded-full bg-[#0B1020] text-[#FAF5ED] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <UserIcon className="w-3.5 h-3.5 text-[#E05A47]" />
                <span>{user.name.split(' ')[0]}</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setAuthInitialMode('login');
                    setAuthModalOpen(true);
                  }}
                  className={`hidden sm:inline-flex px-3.5 py-2 rounded-full border text-xs font-semibold cursor-pointer ${theme.border}`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthInitialMode('signup');
                    setAuthModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-full font-bold text-xs text-white bg-[#E05A47] hover:bg-[#c94836] shadow-sm cursor-pointer"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {initialBooting ? (
        <main className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
          <Loader2 className="w-8 h-8 mx-auto animate-spin text-[#E05A47]" />
          <h1 className="font-editorial text-3xl">Waking up Whereto...</h1>
          <p className={`text-sm ${theme.textMuted}`}>
            Fetching live Open-Meteo weather and 3.0★+ spots for {currentCity.name}.
          </p>
        </main>
      ) : stylePageOpen ? (
        <>
          <StyleMyDayPage
            city={currentCity}
            weather={weather}
            liveWeather={liveWeather}
            theme={theme}
          />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
            <Footer
              city={currentCity}
              theme={theme}
              shareableSiteUrl={shareableSiteUrl}
              siteLinkCopied={siteLinkCopied}
              onCopySiteLink={handleCopySiteLink}
              onAction={(action) => {
                setStylePageOpen(false);
                if (action === 'about' || action === 'contact' || action === 'privacy' || action === 'terms') {
                  setInfoPage(action);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else if (action === 'support') {
                  setSupportTab('faq');
                  setSupportModalOpen(true);
                } else if (action === 'map') {
                  setViewMode('map');
                } else if (action === 'plan-evening') {
                  setEveningModalOpen(true);
                } else if (action === 'surprise') {
                  handleSurpriseMe();
                } else if (action === 'group') {
                  handleStartQuickGroupVote();
                } else if (action === 'outfit') {
                  setStylePageOpen(true);
                }
              }}
            />
          </div>
        </>
      ) : infoPage ? (
        <>
          <InfoPagesView
            page={infoPage}
            user={user}
            theme={theme}
            onBack={() => {
              setInfoPage(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigate={(nextPage) => {
              setInfoPage(nextPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
            <Footer
              city={currentCity}
              theme={theme}
              shareableSiteUrl={shareableSiteUrl}
              siteLinkCopied={siteLinkCopied}
              onCopySiteLink={handleCopySiteLink}
              onAction={(action) => {
                if (action === 'about' || action === 'contact' || action === 'privacy' || action === 'terms') {
                  setInfoPage(action);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else if (action === 'support') {
                  setSupportTab('faq');
                  setSupportModalOpen(true);
                } else if (action === 'explore') {
                  setInfoPage(null);
                  setViewMode('list');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else if (action === 'hidden-gems') {
                  setInfoPage(null);
                  setHiddenGemsOnly(true);
                  setViewMode('list');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else if (action === 'plan-evening') {
                  setEveningModalOpen(true);
                } else if (action === 'surprise') {
                  handleSurpriseMe();
                } else if (action === 'map') {
                  setInfoPage(null);
                  setViewMode('map');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else if (action === 'group') {
                  handleStartQuickGroupVote();
                } else if (action === 'saved' || action === 'trips' || action === 'profile') {
                  if (!user) {
                    setAuthInitialMode('signup');
                    setAuthModalOpen(true);
                  } else {
                    setDashboardTab(action === 'saved' ? 'saved' : action === 'profile' ? 'profile' : 'journey');
                    setDashboardOpen(true);
                  }
                } else if (action === 'outfit' && places[0]) {
                  setInfoPage(null);
                  openPlaceWithTracking(places[0]);
                }
              }}
            />
          </div>
        </>
      ) : groupVoteView ? (
        <main>
          <GroupVoteView
            poll={groupVoteView}
            theme={theme}
            onExitVoteView={() => {
              setGroupVoteView(null);
              window.history.replaceState({}, '', '/');
            }}
            onPollUpdated={setGroupVoteView}
          />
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
        <div className="flex items-start w-full">
          <ExploreSidebar
            collapsed={sidebarCollapsed}
            mobileOpen={sidebarMobileOpen}
            activeId={activeSidebarId}
            theme={theme}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
            onCloseMobile={() => setSidebarMobileOpen(false)}
            onSelect={(action: SidebarFilterAction) => {
              setActiveSidebarId(action.id);
              setInfoPage(null);
              if (action.focusMode === 'style') {
                setStylePageOpen(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
              }
              setStylePageOpen(false);
              if (action.category !== undefined) setCategory(action.category);
              if (action.mood !== undefined) setMood(action.mood);
              if (action.hiddenGemsOnly !== undefined) setHiddenGemsOnly(action.hiddenGemsOnly);
              if (action.budgetTier !== undefined) setBudgetTier(action.budgetTier);
              if (action.searchQuery !== undefined) setSearchQuery(action.searchQuery);
              if (action.focusMode) setViewMode(action.focusMode);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
          <main className="flex-1 min-w-0 max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          {/* Refined Editorial Hero: "Your next experience starts here." */}
          <section className={`rounded-[var(--wt-radius-panel)] border p-6 sm:p-8 space-y-6 ${theme.surface} ${theme.border}`}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-4">
                <div className="text-xs font-mono-tech uppercase tracking-[0.16em] text-[var(--wt-accent-text)] font-bold">
                  {currentCity.name}, {currentCity.region} · Real-Time Experience Discovery
                </div>

                <h1 className="font-editorial text-4xl sm:text-6xl leading-[1.01] tracking-tight">
                  Your next experience <span className="text-[var(--wt-accent-text)] italic">starts here.</span>
                </h1>

                <p className={`text-sm sm:text-base max-w-xl ${theme.textMuted}`}>
                  {currentCity.tagline} Every pick is 3.0★+ and ranked by live weather, timing, mood, distance, and budget.
                </p>

                {/* Interactive Natural-Language Search Bar */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const q = heroNlQuery.trim();
                    if (!q) {
                      setAssistantOpen(true);
                      return;
                    }
                    setAssistantInitialQuery(q);
                    setAssistantOpen(true);
                    setHeroNlQuery('');
                  }}
                  className={`flex items-center gap-2 p-1.5 pl-4 rounded-full border shadow-sm transition focus-within:ring-2 focus-within:ring-[#E05A47]/40 ${theme.border} ${theme.surfaceElevated}`}
                >
                  <Search className="w-4 h-4 text-[#E05A47] shrink-0" />
                  <input
                    value={heroNlQuery}
                    onChange={(e) => setHeroNlQuery(e.target.value)}
                    placeholder={`Ask anything in ${currentCity.name} — e.g. “aesthetic cafés under ₹500”`}
                    className="flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--wt-text-muted)]"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full bg-[#E05A47] hover:bg-[#c94836] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition"
                  >
                    <Bot className="w-4 h-4" />
                    Ask WhereTo
                  </button>
                </form>

                {/* Useful Clickable Example Search Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    'Find aesthetic cafés under ₹500',
                    'Romantic places for tonight',
                    'Hidden gems near me',
                    'Places to visit during sunset',
                    'A comfortable place to spend two hours',
                  ].map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => {
                        setAssistantInitialQuery(example);
                        setAssistantOpen(true);
                      }}
                      className={`px-3 py-1 rounded-full border text-xs font-medium cursor-pointer transition hover:border-[#E05A47] hover:text-[var(--wt-accent-text)] ${theme.border} ${theme.surfaceElevated}`}
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Column: Live Weather Widget + GPS/Origin + Primary Quick Actions */}
              <div className="lg:col-span-5 space-y-3">
                <WeatherWidget
                  cityName={currentCity.name}
                  liveWeather={liveWeather}
                  loading={weatherLoading}
                  error={weatherError}
                  overridden={weatherOverridden}
                  theme={theme}
                  onRetry={() => fetchWeatherForCity(citySlug, true)}
                  onOpenFullLive={() => setViewMode('live')}
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseGps}
                    className={`flex-1 min-w-[130px] px-3 py-2 rounded-full border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${theme.border} ${theme.surfaceElevated}`}
                  >
                    <LocateFixed className={`w-3.5 h-3.5 ${userCoords && originLabel === 'from your live GPS' ? 'text-emerald-500' : 'text-[#E05A47]'}`} />
                    {userCoords ? originLabel.replace(/^from /, '') : 'Use Live GPS'}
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
                    className={`flex-1 min-w-[140px] px-3 py-2 rounded-full border text-xs font-semibold bg-transparent cursor-pointer ${theme.border}`}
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

                {/* Primary Hero Actions — Distinct Pastel Identities */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setEveningModalOpen(true)}
                    style={{
                      backgroundColor: 'var(--wt-lavender)',
                      borderColor: 'var(--wt-lavender-border)',
                      color: 'var(--wt-lavender-text)',
                    }}
                    className="px-3 py-2.5 rounded-2xl border font-bold text-xs flex flex-col items-center justify-center gap-1 cursor-pointer transition hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <Clock className="w-4 h-4" />
                    <span>Plan Evening</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSurpriseMe}
                    style={{
                      backgroundColor: 'var(--wt-peach)',
                      borderColor: 'var(--wt-peach-border)',
                      color: 'var(--wt-peach-text)',
                    }}
                    className="px-3 py-2.5 rounded-2xl border font-bold text-xs flex flex-col items-center justify-center gap-1 cursor-pointer transition hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <Dices className="w-4 h-4" />
                    <span>Surprise Me</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVibePhotoOpen(true)}
                    style={{
                      backgroundColor: 'var(--wt-rose)',
                      borderColor: 'var(--wt-rose-border)',
                      color: 'var(--wt-rose-text)',
                    }}
                    className="px-3 py-2.5 rounded-2xl border font-bold text-xs flex flex-col items-center justify-center gap-1 cursor-pointer transition hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Vibe Photo</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Secondary Discovery Tools Strip — Coordinated Multi-Colour Pills */}
            <div className={`pt-4 border-t flex flex-wrap items-center gap-2 ${theme.border}`}>
              <button
                type="button"
                onClick={() => setAdventureOpen(true)}
                className="px-3.5 py-1.5 rounded-full bg-[#26354A] text-[#FAF9F6] hover:opacity-90 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-[#F6EDC9]" />
                Plan My Day / Adventure
              </button>

              <button
                type="button"
                onClick={() => setWhatIfOpen(true)}
                style={{
                  backgroundColor: 'var(--wt-butter)',
                  borderColor: 'var(--wt-butter-border)',
                  color: 'var(--wt-butter-text)',
                }}
                className="px-3.5 py-1.5 rounded-full border font-semibold text-xs flex items-center gap-1.5 cursor-pointer hover:opacity-90"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                What If? Simulator
              </button>

              <button
                type="button"
                onClick={handleStartQuickGroupVote}
                style={{
                  backgroundColor: 'var(--wt-rose)',
                  borderColor: 'var(--wt-rose-border)',
                  color: 'var(--wt-rose-text)',
                }}
                className="px-3.5 py-1.5 rounded-full border font-semibold text-xs flex items-center gap-1.5 cursor-pointer hover:opacity-90"
              >
                <Vote className="w-3.5 h-3.5" />
                Group Trips & Vote
              </button>

              <button
                type="button"
                onClick={() => setHiddenGemsOnly((v) => !v)}
                style={
                  hiddenGemsOnly
                    ? { backgroundColor: '#224B31', borderColor: '#224B31', color: '#FAF9F6' }
                    : {
                        backgroundColor: 'var(--wt-sage)',
                        borderColor: 'var(--wt-sage-border)',
                        color: 'var(--wt-sage-text)',
                      }
                }
                className="px-3.5 py-1.5 rounded-full border font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition"
              >
                <Gem className="w-3.5 h-3.5" />
                Hidden Gems
              </button>

              <button
                type="button"
                onClick={() => setLocalSubmitOpen(true)}
                style={{
                  backgroundColor: 'var(--wt-powder)',
                  borderColor: 'var(--wt-powder-border)',
                  color: 'var(--wt-powder-text)',
                }}
                className="px-3.5 py-1.5 rounded-full border font-semibold text-xs flex items-center gap-1.5 cursor-pointer hover:opacity-90"
              >
                <BadgeCheck className="w-3.5 h-3.5" />
                Verify Local Spot
              </button>

              <button
                type="button"
                onClick={() => setWorthItOpen(true)}
                style={{
                  backgroundColor: 'var(--wt-butter)',
                  borderColor: 'var(--wt-butter-border)',
                  color: 'var(--wt-butter-text)',
                }}
                className="px-3.5 py-1.5 rounded-full border font-semibold text-xs flex items-center gap-1.5 cursor-pointer hover:opacity-90"
              >
                <Award className="w-3.5 h-3.5" />
                Is It Worth It?
              </button>

              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                style={{
                  backgroundColor: 'var(--wt-lavender)',
                  borderColor: 'var(--wt-lavender-border)',
                  color: 'var(--wt-lavender-text)',
                }}
                className="px-3.5 py-1.5 rounded-full border font-semibold text-xs flex items-center gap-1.5 cursor-pointer hover:opacity-90"
              >
                <Scale className="w-3.5 h-3.5" />
                Compare Spots
              </button>
            </div>
          </section>

          {/* Interactive "What's the plan today?" photo-card discovery */}
          <WhatsThePlanSection
            cityName={currentCity.name}
            energySlider={energySlider}
            activeBudget={budgetTier}
            theme={theme}
            onChangeEnergy={(val) => {
              setEnergySlider(val);
              if (val < 30) setMood('cozy');
              else if (val > 72) setMood('thrill');
              else setMood('any');
            }}
            onSelectBudgetCard={(tier) => setBudgetTier(tier)}
            onPickCard={(card: DiscoveryIntentCard) => {
              if (card.apply.surprise) {
                handleSurpriseMe();
                return;
              }
              if (card.apply.openEvening) {
                setEveningModalOpen(true);
                return;
              }
              if (card.apply.focusMap) {
                setViewMode('map');
                return;
              }
              if (card.apply.mood !== undefined) setMood(card.apply.mood);
              if (card.apply.category !== undefined) setCategory(card.apply.category);
              if (card.apply.budgetTier !== undefined) setBudgetTier(card.apply.budgetTier);
              if (card.apply.hiddenGemsOnly !== undefined) setHiddenGemsOnly(card.apply.hiddenGemsOnly);
              if (card.apply.searchQuery !== undefined) setSearchQuery(card.apply.searchQuery);
              setViewMode('list');
              document.getElementById('wt-results-heading')?.scrollIntoView({ behavior: 'smooth' });
            }}
          />

          {/* Ranking Shift Banner — Powder Blue */}
          <div
            className="px-4 py-3 rounded-2xl border flex items-center gap-2.5 text-sm shadow-xs"
            style={{
              backgroundColor: 'var(--wt-powder)',
              borderColor: 'var(--wt-powder-border)',
              color: 'var(--wt-powder-text)',
            }}
          >
            <Navigation className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{rankingShiftMessage}</span>
          </div>

          {/* Focused Filter Bar: 3 Smart Defaults + 8-Chip Vibe Row + Refine */}
          <section className={`rounded-[var(--wt-radius-panel)] border p-4 sm:p-5 space-y-4 ${theme.surface} ${theme.border}`}>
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

          {/* View Mode Toggle: Galaxy View | Map View | List View */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 id="wt-results-heading" className="text-xl font-bold">
                {places.length} curated {places.length === 1 ? 'place' : 'places'} in {currentCity.name}
              </h2>
              {mood !== 'any' && (
                <button
                  type="button"
                  onClick={() => setMood('any')}
                  className="text-sm font-semibold text-[var(--wt-accent-text)] underline underline-offset-4 cursor-pointer"
                >
                  Clear {mood.replace('-', ' ')}
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Discovery view mode"
              className={`inline-flex items-center p-1 rounded-full border ${theme.border} ${theme.surfaceElevated}`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === 'list' ? 'bg-[#E05A47] text-white' : theme.textMuted
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Explore
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'live'}
                onClick={() => setViewMode('live')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === 'live' ? 'bg-[#E05A47] text-white' : theme.textMuted
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                WhereTo Live
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'galaxy'}
                onClick={() => setViewMode('galaxy')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === 'galaxy' ? 'bg-[#E05A47] text-white' : theme.textMuted
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Vibe Galaxy
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'map'}
                onClick={() => setViewMode('map')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === 'map' ? 'bg-[#E05A47] text-white' : theme.textMuted
                }`}
              >
                <Globe2 className="w-3.5 h-3.5" />
                Map View
              </button>
            </div>
          </div>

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

          {/* Stage 4: Real-Time Vibe Engine Top 5 Strip */}
          {viewMode === 'list' && (
            <VibeEngineStrip
              engine={vibeEngine}
              loading={vibeEngineLoading}
              theme={theme}
              onSelectPlace={openPlaceWithTracking}
            />
          )}

          {/* Stage 8: WhereTo Live Hub */}
          {viewMode === 'live' && (
            <WhereToLiveSection
              city={currentCity}
              userCoords={userCoords}
              weatherLoading={weatherLoading}
              weatherError={weatherError}
              liveWeather={liveWeather}
              theme={theme}
              onRefreshWeather={() => fetchWeatherForCity(citySlug, true)}
              onSelectPlace={openPlaceWithTracking}
            />
          )}

          {/* Active View: Vibe Galaxy or Map View */}
          {viewMode === 'galaxy' && (
            <VibeGalaxyView
              places={places}
              cityName={currentCity.name}
              activeMood={mood}
              theme={theme}
              onSelectClusterMood={(nextMood) => setMood(nextMood)}
              onSelectPlace={openPlaceWithTracking}
            />
          )}

          {viewMode === 'map' && (
            <RealTimeMap
              cities={cities}
              geoStates={geoStates}
              currentCity={currentCity}
              places={places}
              highlightedPlaceId={highlightedPlaceId}
              userCoords={userCoords}
              theme={theme}
              onSelectCity={(slug) => setCitySlug(slug)}
              onHighlightPlace={(place) => {
                setHighlightedPlaceId(place.id);
                const el = document.getElementById(`place-card-${place.id}`);
                el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              onSelectPlace={openPlaceWithTracking}
              onCityDiscovered={async (city, msg) => {
                await fetchCities();
                setCitySlug(city.slug);
                showToast(msg);
              }}
            />
          )}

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
                  isSaved={Boolean(user?.savedPlaceIds.includes(place.id))}
                  onToggleSave={handleToggleSavePlace}
                  onOpenDetail={openPlaceWithTracking}
                />
              ))}
            </section>
          )}

          <Footer
            city={currentCity}
            theme={theme}
            shareableSiteUrl={shareableSiteUrl}
            siteLinkCopied={siteLinkCopied}
            onCopySiteLink={handleCopySiteLink}
            onAction={(action) => {
              if (action === 'about' || action === 'contact' || action === 'privacy' || action === 'terms') {
                setInfoPage(action);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              } else if (action === 'support') {
                setSupportTab('faq');
                setSupportModalOpen(true);
              } else if (action === 'explore') {
                setViewMode('list');
                setHiddenGemsOnly(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              } else if (action === 'hidden-gems') {
                setHiddenGemsOnly(true);
                setViewMode('list');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              } else if (action === 'plan-evening') {
                setEveningModalOpen(true);
              } else if (action === 'surprise') {
                handleSurpriseMe();
              } else if (action === 'map') {
                setViewMode('map');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              } else if (action === 'group') {
                handleStartQuickGroupVote();
              } else if (action === 'saved' || action === 'trips' || action === 'profile') {
                if (!user) {
                  setAuthInitialMode('signup');
                  setAuthModalOpen(true);
                } else {
                  setDashboardTab(action === 'saved' ? 'saved' : action === 'profile' ? 'profile' : 'journey');
                  setDashboardOpen(true);
                }
              } else if (action === 'outfit') {
                setStylePageOpen(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />
        </main>
        </div>
      )}

      {/* Mobile-First Thumb-Reachable Bottom Action Bar */}
      {!sharedOutingView && !groupVoteView && !showIntro && (
        <nav
          aria-label="Quick actions"
          className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t px-3 py-2.5 flex items-center justify-around ${theme.surface} ${theme.border}`}
        >
          <button
            type="button"
            onClick={() => setViewMode('live')}
            className={`flex flex-col items-center gap-0.5 text-xs font-semibold ${viewMode === 'live' ? 'text-[#E05A47]' : ''}`}
          >
            <Radio className="w-5 h-5" />
            Live
          </button>
          <button
            type="button"
            onClick={() => setAssistantOpen(true)}
            className="flex flex-col items-center gap-0.5 text-xs font-semibold text-[#E05A47]"
          >
            <Bot className="w-5 h-5" />
            Assistant
          </button>
          <button
            type="button"
            onClick={() => setAdventureOpen(true)}
            className="flex flex-col items-center gap-0.5 text-xs font-semibold"
          >
            <Compass className="w-5 h-5" />
            Adventure
          </button>
          <button
            type="button"
            onClick={() => setViewMode((v) => (v === 'map' ? 'list' : 'map'))}
            className={`flex flex-col items-center gap-0.5 text-xs font-semibold ${viewMode === 'map' ? 'text-[#E05A47]' : ''}`}
          >
            <Globe2 className="w-5 h-5" />
            Map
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
        weather={weather}
        originCoords={userCoords || { lat: currentCity.lat, lng: currentCity.lng }}
        authToken={authToken}
        theme={theme}
        isSelectedForOuting={
          selectedPlace ? customOutingStops.some((p) => p.id === selectedPlace.id) : false
        }
        isSaved={
          Boolean(selectedPlace && user?.savedPlaceIds.includes(selectedPlace.id))
        }
        onClose={() => setSelectedPlace(null)}
        onToggleOutingStop={toggleOutingStop}
        onToggleSavePlace={handleToggleSavePlace}
        onSelectAlternativePlace={openPlaceWithTracking}
        onPlanMyVisit={(p) => {
          setSelectedPlace(null);
          setAssistantInitialQuery(`Plan a practical visit to ${p.name} in ${p.city} including nearby food and best timing.`);
          setAssistantOpen(true);
        }}
        onRequireAuth={() => {
          setAuthInitialMode('signup');
          setAuthModalOpen(true);
        }}
      />

      <PlanEveningModal
        isOpen={eveningModalOpen}
        city={currentCity}
        weather={weather}
        budgetTier={budgetTier}
        theme={theme}
        onClose={() => setEveningModalOpen(false)}
        onOpenSharedOuting={(shareId) => {
          window.history.replaceState({}, '', `/?outing=${shareId}`);
          loadSharedOutingById(shareId);
        }}
        onOpenVotePoll={(pollId) => {
          window.history.replaceState({}, '', `/?vote=${pollId}`);
          loadVotePollById(pollId);
        }}
      />

      <VibePhotoModal
        isOpen={vibePhotoOpen}
        city={currentCity}
        theme={theme}
        onClose={() => setVibePhotoOpen(false)}
        onSelectPlace={(p) => setSelectedPlace(p)}
      />

      <LocalSubmitModal
        isOpen={localSubmitOpen}
        city={currentCity}
        authToken={authToken}
        theme={theme}
        onClose={() => setLocalSubmitOpen(false)}
        onSubmitted={(name) => {
          showToast(`Local Lens updated: ${name}`);
          fetchPlaces();
        }}
        onRequireAuth={() => {
          setAuthInitialMode('signup');
          setAuthModalOpen(true);
        }}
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

      <AuthModal
        isOpen={authModalOpen}
        user={user}
        cities={cities}
        savedPlaces={places.filter((p) => user?.savedPlaceIds.includes(p.id))}
        theme={theme}
        initialMode={authInitialMode}
        authToken={authToken}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        onUserUpdated={(u) => setUser(u)}
        onLogout={handleLogout}
        onSelectSavedPlace={openPlaceWithTracking}
        onOpenDashboard={() => {
          setDashboardTab('journey');
          setDashboardOpen(true);
        }}
      />

      <DashboardModal
        isOpen={dashboardOpen}
        user={user}
        authToken={authToken}
        cities={cities}
        allKnownPlaces={places}
        theme={theme}
        initialTab={dashboardTab}
        onClose={() => setDashboardOpen(false)}
        onUserUpdated={(u) => {
          setUser(u);
          fetchPlaces();
          fetchVibeEngine();
        }}
        onOpenPlace={openPlaceWithTracking}
      />

      <DecisionAssistantModal
        isOpen={assistantOpen}
        city={currentCity}
        weather={weather}
        userCoords={userCoords}
        authToken={authToken}
        theme={theme}
        initialQuery={assistantInitialQuery}
        onInitialQueryConsumed={() => setAssistantInitialQuery(undefined)}
        onClose={() => setAssistantOpen(false)}
        onSelectPlace={openPlaceWithTracking}
      />

      <WhatIfModal
        isOpen={whatIfOpen}
        city={currentCity}
        liveWeather={liveWeather}
        userCoords={userCoords}
        theme={theme}
        onClose={() => setWhatIfOpen(false)}
        onSelectPlace={openPlaceWithTracking}
      />

      <AdventureModal
        isOpen={adventureOpen}
        city={currentCity}
        weather={weather}
        userCoords={userCoords}
        authToken={authToken}
        theme={theme}
        onClose={() => setAdventureOpen(false)}
        onOpenSharedOuting={(shareId) => {
          window.history.replaceState({}, '', `/?outing=${shareId}`);
          loadSharedOutingById(shareId);
        }}
        onRequireAuth={() => {
          setAuthInitialMode('signup');
          setAuthModalOpen(true);
        }}
      />

      <SupportModal
        isOpen={supportModalOpen}
        initialTab={supportTab}
        user={user}
        theme={theme}
        onClose={() => setSupportModalOpen(false)}
      />

      <ComparePlacesModal
        isOpen={compareOpen}
        cityName={currentCity.name}
        places={places}
        theme={theme}
        onClose={() => setCompareOpen(false)}
        onSelectPlace={openPlaceWithTracking}
      />

      <WorthItVerdictModal
        isOpen={worthItOpen}
        cityName={currentCity.name}
        places={places}
        theme={theme}
        onClose={() => setWorthItOpen(false)}
        onSelectPlace={openPlaceWithTracking}
      />
      </div>
    </div>
  );
}

export default App;
