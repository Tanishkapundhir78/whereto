import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Bookmark,
  Camera,
  Check,
  Clock,
  Compass,
  MapPin,
  Route,
  Settings,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  BudgetTier,
  CityMeta,
  EnvironmentPref,
  GroupType,
  MemoryEntry,
  MoodTag,
  Place,
  PlaceCategory,
  PublicUser,
  SavedItinerary,
  ScoredPlace,
} from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  user: PublicUser | null;
  authToken: string | null;
  cities: CityMeta[];
  allKnownPlaces: ScoredPlace[];
  theme: CityThemeConfig;
  initialTab?: 'journey' | 'saved' | 'profile';
  onClose: () => void;
  onUserUpdated: (user: PublicUser) => void;
  onOpenPlace: (place: ScoredPlace) => void;
}

const ALL_CATEGORIES: PlaceCategory[] = [
  'cafe',
  'rooftop',
  'hidden-spot',
  'viewpoint',
  'eatery',
  'bookstore',
  'gallery',
  'nightlife',
];

export const DashboardModal: React.FC<Props> = ({
  isOpen,
  user,
  authToken,
  cities,
  allKnownPlaces,
  theme,
  initialTab = 'journey',
  onClose,
  onUserUpdated,
  onOpenPlace,
}) => {
  const [tab, setTab] = useState<'journey' | 'saved' | 'profile'>(initialTab);
  const [loading, setLoading] = useState(false);
  const [savedPlaces, setSavedPlaces] = useState<Place[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Place[]>([]);
  const [itineraries, setItineraries] = useState<SavedItinerary[]>([]);
  const [memories, setMemories] = useState<MemoryEntry[]>([]);

  // Profile form state
  const [profName, setProfName] = useState(user?.name || '');
  const [profAvatar, setProfAvatar] = useState(user?.avatarUrl || '');
  const [homeCity, setHomeCity] = useState(user?.preferences?.homeCity || user?.homeCity || 'jaipur');
  const [distKm, setDistKm] = useState(user?.preferences?.preferredDistanceKm || 15);
  const [budgetPref, setBudgetPref] = useState<BudgetTier | 'any'>(
    user?.preferences?.budgetPreference || 'any'
  );
  const [envPref, setEnvPref] = useState<EnvironmentPref>(
    user?.preferences?.preferredEnvironments || 'mixed'
  );
  const [favMood, setFavMood] = useState<MoodTag | 'any'>(
    user?.preferences?.favoriteMood || 'any'
  );
  const [travelStyle, setTravelStyle] = useState<GroupType>(
    user?.preferences?.travelStyle || 'besties'
  );
  const [favActivities, setFavActivities] = useState<PlaceCategory[]>(
    user?.preferences?.favoriteActivities || ['cafe', 'hidden-spot']
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  const memoryMapContainerRef = useRef<HTMLDivElement | null>(null);
  const memoryMapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (user) {
      setProfName(user.name);
      setProfAvatar(user.avatarUrl || '');
      setHomeCity(user.preferences?.homeCity || user.homeCity);
      setDistKm(user.preferences?.preferredDistanceKm ?? 15);
      setBudgetPref(user.preferences?.budgetPreference ?? 'any');
      setEnvPref(user.preferences?.preferredEnvironments ?? 'mixed');
      setFavMood(user.preferences?.favoriteMood ?? 'any');
      setTravelStyle(user.preferences?.travelStyle ?? 'besties');
      setFavActivities(user.preferences?.favoriteActivities ?? ['cafe', 'hidden-spot']);
    }
  }, [user]);

  const loadDashboard = async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/auth/dashboard', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          user: PublicUser;
          savedPlaces: Place[];
          recentlyViewed: Place[];
          itineraries: SavedItinerary[];
          memories: MemoryEntry[];
        };
        setSavedPlaces(data.savedPlaces || []);
        setRecentlyViewed(data.recentlyViewed || []);
        setItineraries(data.itineraries || []);
        setMemories(data.memories || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && authToken) {
      loadDashboard();
    }
  }, [isOpen, authToken]);

  const journeyStats = useMemo(() => {
    const citySet = new Set(memories.map((m) => m.city));
    const catCount = new Map<PlaceCategory, number>();
    for (const m of memories) {
      catCount.set(m.category, (catCount.get(m.category) || 0) + 1);
    }
    const topCategory =
      Array.from(catCount.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    return {
      totalVisited: memories.length,
      citiesExplored: citySet.size,
      topCategory,
    };
  }, [memories]);

  // Memory Map Leaflet renderer
  useEffect(() => {
    if (!isOpen || tab !== 'journey' || !memoryMapContainerRef.current) return;

    if (memoryMapRef.current) {
      memoryMapRef.current.remove();
      memoryMapRef.current = null;
    }

    const centerLat = memories[0]?.lat ?? 23.5;
    const centerLng = memories[0]?.lng ?? 77.5;
    const zoom = memories.length > 0 ? 5 : 4;

    const map = L.map(memoryMapContainerRef.current, {
      center: [centerLat, centerLng],
      zoom,
      zoomControl: false,
      attributionControl: false,
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(map);
    memories.forEach((mem) => {
      const m = L.circleMarker([mem.lat, mem.lng], {
        radius: 8,
        color: '#ffffff',
        weight: 2,
        fillColor: '#E05A47',
        fillOpacity: 0.95,
      });
      m.bindTooltip(`<strong>${mem.placeName}</strong> (${mem.city}) · ${mem.rating}★`);
      m.addTo(map);
    });
    memoryMapRef.current = map;

    return () => {
      map.remove();
      memoryMapRef.current = null;
    };
  }, [isOpen, tab, memories]);

  if (!isOpen || !user) return null;

  const toggleActivity = (cat: PlaceCategory) => {
    setFavActivities((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSavingProfile(true);
    setProfileSavedMsg(null);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: profName,
          avatarUrl: profAvatar,
          preferences: {
            homeCity,
            preferredDistanceKm: distKm,
            budgetPreference: budgetPref,
            favoriteActivities: favActivities,
            preferredEnvironments: envPref,
            favoriteMood: favMood,
            travelStyle,
          },
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { user: PublicUser };
        onUserUpdated(data.user);
        setProfileSavedMsg('Preferences saved — recommendations are now tailored to you.');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeleteMemory = async (id: string) => {
    if (!authToken) return;
    await fetch(`/api/memories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    setMemories((prev) => prev.filter((m) => m.id !== id));
  };

  const handleDeleteItinerary = async (id: string) => {
    if (!authToken) return;
    await fetch(`/api/auth/itineraries/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    setItineraries((prev) => prev.filter((i) => i.id !== id));
  };

  const openKnownOrSynthetic = (place: Place) => {
    const existing = allKnownPlaces.find((p) => p.id === place.id);
    if (existing) {
      onOpenPlace(existing);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1020]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Personal Dashboard and Memory Map"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[var(--wt-radius-panel)] border p-6 shadow-2xl space-y-5 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-12 h-12 rounded-full object-cover border border-[#E05A47]"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-[#E05A47] text-white font-bold text-lg flex items-center justify-center">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--wt-accent-text)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                My WhereTo Journey
              </div>
              <h2 className="font-editorial text-3xl leading-tight">{user.name}</h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dashboard"
            className={`w-9 h-9 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className={`grid grid-cols-3 p-1 rounded-full border ${theme.border} ${theme.surface}`}>
          <button
            type="button"
            onClick={() => setTab('journey')}
            className={`py-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'journey' ? 'bg-[#E05A47] text-white' : theme.textMuted
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Memory Map ({memories.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('saved')}
            className={`py-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'saved' ? 'bg-[#E05A47] text-white' : theme.textMuted
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            Saved & History ({savedPlaces.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`py-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'profile' ? 'bg-[#E05A47] text-white' : theme.textMuted
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            Profile & Preferences
          </button>
        </div>

        {loading && (
          <div className={`text-xs font-mono-tech ${theme.textMuted}`}>Syncing dashboard...</div>
        )}

        {tab === 'journey' && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-3">
              <div className={`p-4 rounded-2xl border ${theme.border} ${theme.surface}`}>
                <div className={`text-xs ${theme.textMuted}`}>Total Visited</div>
                <div className="text-2xl font-bold mt-1">{journeyStats.totalVisited}</div>
              </div>
              <div className={`p-4 rounded-2xl border ${theme.border} ${theme.surface}`}>
                <div className={`text-xs ${theme.textMuted}`}>Cities Explored</div>
                <div className="text-2xl font-bold mt-1">{journeyStats.citiesExplored}</div>
              </div>
              <div className={`p-4 rounded-2xl border ${theme.border} ${theme.surface}`}>
                <div className={`text-xs ${theme.textMuted}`}>Favourite Type</div>
                <div className="text-xl font-bold mt-1 capitalize">
                  {journeyStats.topCategory ? journeyStats.topCategory.replace('-', ' ') : 'None yet'}
                </div>
              </div>
            </div>

            <div className={`rounded-2xl border overflow-hidden ${theme.border}`}>
              <div ref={memoryMapContainerRef} className="w-full h-56 z-0" />
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-mono-tech uppercase tracking-wider font-bold">
                Visited Places Log
              </div>
              {memories.length === 0 ? (
                <p className={`text-sm p-5 rounded-2xl border border-dashed ${theme.border} ${theme.textMuted}`}>
                  No memories recorded yet. Open any destination card and click “Mark Visited & Add to Memory Map”.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {memories.map((m) => (
                    <div
                      key={m.id}
                      className={`p-4 rounded-2xl border space-y-2 ${theme.border} ${theme.surface}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm">{m.placeName}</div>
                          <div className={`text-xs ${theme.textMuted}`}>
                            {m.city} · Visited {m.visitedAt}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-xs font-bold">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {m.rating}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteMemory(m.id)}
                            aria-label="Delete memory"
                            className="p-1 rounded-full hover:bg-rose-500/15 text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      {m.note && <p className="text-xs leading-relaxed">{m.note}</p>}
                      {m.photoUrl && (
                        <img
                          src={m.photoUrl}
                          alt={m.placeName}
                          className="w-full h-28 object-cover rounded-xl"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'saved' && (
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="text-xs font-mono-tech uppercase tracking-wider font-bold flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-[#E05A47]" />
                Saved Destinations ({savedPlaces.length})
              </div>
              {savedPlaces.length === 0 ? (
                <p className={`text-sm p-4 rounded-2xl border border-dashed ${theme.border} ${theme.textMuted}`}>
                  Save any café, rooftop, or hidden spot from its drawer to see it here.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {savedPlaces.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => openKnownOrSynthetic(p)}
                      className={`p-3.5 rounded-2xl border text-left flex items-center justify-between gap-3 cursor-pointer hover:border-[#E05A47] ${theme.border} ${theme.surface}`}
                    >
                      <div>
                        <div className="text-sm font-bold">{p.name}</div>
                        <div className={`text-xs ${theme.textMuted}`}>
                          {p.city} · {p.neighborhood}
                        </div>
                      </div>
                      <span className="text-xs font-mono-tech font-bold text-[#E05A47]">
                        {p.rating.toFixed(1)}★
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-mono-tech uppercase tracking-wider font-bold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#E05A47]" />
                Recently Viewed ({recentlyViewed.length})
              </div>
              {recentlyViewed.length === 0 ? (
                <p className={`text-xs ${theme.textMuted}`}>Destinations you inspect will appear here.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {recentlyViewed.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => openKnownOrSynthetic(p)}
                      className={`px-3.5 py-2 rounded-full border text-xs font-semibold cursor-pointer ${theme.border} ${theme.surface}`}
                    >
                      {p.name} · {p.city}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-mono-tech uppercase tracking-wider font-bold flex items-center gap-1.5">
                <Route className="w-3.5 h-3.5 text-[#E05A47]" />
                Saved Adventures & Itineraries ({itineraries.length})
              </div>
              {itineraries.length === 0 ? (
                <p className={`text-xs ${theme.textMuted}`}>
                  Use “Create My Adventure” to build and save a custom route here.
                </p>
              ) : (
                <div className="space-y-2">
                  {itineraries.map((itin) => (
                    <div
                      key={itin.id}
                      className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${theme.border} ${theme.surface}`}
                    >
                      <div>
                        <div className="font-bold text-sm">{itin.title}</div>
                        <div className={`text-xs ${theme.textMuted}`}>
                          {itin.city} · {itin.stops.length} stops · Est. {itin.currencySymbol}
                          {itin.estimatedPerPerson}/person
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteItinerary(itin.id)}
                        className="p-1.5 rounded-full hover:bg-rose-500/15 text-rose-500 cursor-pointer"
                        aria-label="Remove itinerary"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="space-y-4">
            {profileSavedMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/12 border border-emerald-500/35 text-xs text-emerald-600 font-semibold flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                {profileSavedMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Display Name</label>
                <input
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" />
                  Profile Photo URL (optional)
                </label>
                <input
                  value={profAvatar}
                  onChange={(e) => setProfAvatar(e.target.value)}
                  placeholder="https://..."
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Home City
                </label>
                <select
                  value={homeCity}
                  onChange={(e) => setHomeCity(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                >
                  {cities.slice(0, 50).map((c) => (
                    <option key={c.slug} value={c.slug} className="text-slate-900">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Budget Preference</label>
                <select
                  value={budgetPref}
                  onChange={(e) => setBudgetPref(e.target.value as BudgetTier | 'any')}
                  className={`w-full px-3 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                >
                  <option value="any" className="text-slate-900">Flexible</option>
                  <option value="pocket" className="text-slate-900">Pocket (Under ₹400)</option>
                  <option value="mid" className="text-slate-900">Mid (₹400–900)</option>
                  <option value="splurge" className="text-slate-900">Splurge</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Preferred Environment</label>
                <select
                  value={envPref}
                  onChange={(e) => setEnvPref(e.target.value as EnvironmentPref)}
                  className={`w-full px-3 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                >
                  <option value="mixed" className="text-slate-900">Indoor + Outdoor Mix</option>
                  <option value="indoor" className="text-slate-900">Mostly Indoor</option>
                  <option value="outdoor" className="text-slate-900">Mostly Outdoor</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">
                  Preferred Max Distance: <span className="font-mono-tech">{distKm} km</span>
                </label>
                <input
                  type="range"
                  min={2}
                  max={40}
                  value={distKm}
                  onChange={(e) => setDistKm(Number(e.target.value))}
                  className="w-full accent-[#E05A47]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Default Vibe</label>
                  <select
                    value={favMood}
                    onChange={(e) => setFavMood(e.target.value as MoodTag | 'any')}
                    className={`w-full px-3 py-2 rounded-xl border text-xs bg-transparent ${theme.border}`}
                  >
                    <option value="any" className="text-slate-900">Any</option>
                    <option value="cozy" className="text-slate-900">Cozy</option>
                    <option value="romantic" className="text-slate-900">Romantic</option>
                    <option value="main-character" className="text-slate-900">Main Character</option>
                    <option value="deep-work" className="text-slate-900">Deep Work</option>
                    <option value="artsy" className="text-slate-900">Artsy</option>
                    <option value="thrill" className="text-slate-900">Spontaneous</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">Travel Style</label>
                  <select
                    value={travelStyle}
                    onChange={(e) => setTravelStyle(e.target.value as GroupType)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs bg-transparent ${theme.border}`}
                  >
                    <option value="solo" className="text-slate-900">Solo</option>
                    <option value="besties" className="text-slate-900">Friends / Squad</option>
                    <option value="date" className="text-slate-900">Partner / Date</option>
                    <option value="family" className="text-slate-900">Family</option>
                    <option value="workation" className="text-slate-900">Workation</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold">Favourite Categories</label>
              <div className="flex flex-wrap gap-2">
                {ALL_CATEGORIES.map((c) => {
                  const active = favActivities.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleActivity(c)}
                      className={`px-3 py-1.5 rounded-full border text-xs font-semibold capitalize cursor-pointer ${
                        active
                          ? 'bg-[#E05A47] text-white border-[#E05A47]'
                          : `${theme.border} ${theme.surface}`
                      }`}
                    >
                      {c.replace('-', ' ')}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-3 rounded-full bg-[#E05A47] hover:bg-[#c94836] text-white font-bold text-sm cursor-pointer disabled:opacity-60"
            >
              {savingProfile ? 'Saving preferences...' : 'Save Personalization Preferences'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
