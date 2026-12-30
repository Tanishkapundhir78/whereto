import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  CloudRain,
  Compass,
  Droplets,
  Gem,
  Loader2,
  MapPin,
  Radio,
  RefreshCw,
  ShieldAlert,
  Star,
  Sun,
  Sunrise,
  Sunset,
  Utensils,
  Wind,
} from 'lucide-react';
import {
  BudgetTier,
  CityMeta,
  LiveWeather,
  MoodTag,
  PlaceCategory,
  ScoredPlace,
} from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  city: CityMeta;
  userCoords: { lat: number; lng: number } | null;
  weatherLoading: boolean;
  weatherError: string | null;
  liveWeather: LiveWeather | null;
  theme: CityThemeConfig;
  onRefreshWeather: () => void;
  onSelectPlace: (place: ScoredPlace) => void;
}

interface LiveRadarResponse {
  refreshedAt: string;
  eventsNotice: string;
  sections: {
    nearby: ScoredPlace[];
    weatherMatched: ScoredPlace[];
    foodPicks: ScoredPlace[];
    hiddenGems: ScoredPlace[];
    sunsetSpots: ScoredPlace[];
    indoorBackups: ScoredPlace[];
  };
}

export const WhereToLiveSection: React.FC<Props> = ({
  city,
  userCoords,
  weatherLoading,
  weatherError,
  liveWeather,
  theme,
  onRefreshWeather,
  onSelectPlace,
}) => {
  const [maxDistance, setMaxDistance] = useState<number>(15);
  const [budget, setBudget] = useState<BudgetTier | 'any'>('any');
  const [mood, setMood] = useState<MoodTag | 'any'>('any');
  const [category, setCategory] = useState<PlaceCategory | 'any'>('any');
  const [radar, setRadar] = useState<LiveRadarResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);

  const loadRadar = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        city: city.slug,
        maxDistance: String(maxDistance),
        budget,
        mood,
        category,
      });
      if (userCoords) {
        params.set('lat', String(userCoords.lat));
        params.set('lng', String(userCoords.lng));
      }
      const res = await fetch(`/api/live-radar?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as LiveRadarResponse;
        setRadar(data);
      }
    } finally {
      setLoading(false);
    }
  }, [city.slug, maxDistance, budget, mood, category, userCoords]);

  useEffect(() => {
    loadRadar();
  }, [loadRadar]);

  // Silent background context refresh every 90s when enabled
  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => {
      if (!document.hidden) loadRadar();
    }, 90000);
    return () => clearInterval(id);
  }, [autoRefresh, loadRadar]);

  const renderMiniGrid = (title: string, icon: React.ReactNode, items: ScoredPlace[]) => (
    <div className="space-y-2.5">
      <div className="text-xs font-mono-tech uppercase tracking-wider font-bold flex items-center gap-1.5">
        {icon}
        {title}
      </div>
      {items.length === 0 ? (
        <div className={`p-3 rounded-2xl border border-dashed text-xs ${theme.border} ${theme.textMuted}`}>
          No spots matched this narrow filter slice.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {items.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPlace(p)}
              className={`text-left p-3.5 rounded-2xl border space-y-1.5 cursor-pointer hover:border-[#E05A47] transition ${theme.surfaceElevated} ${theme.border}`}
            >
              <div className="flex items-center justify-between text-xs font-mono-tech">
                <span className="font-bold text-[var(--wt-accent-text)]">{p.distanceKm} km</span>
                <span className="inline-flex items-center gap-0.5 font-bold">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {p.rating.toFixed(1)}
                </span>
              </div>
              <div className="font-bold text-sm line-clamp-1">{p.name}</div>
              <div className={`text-xs line-clamp-1 ${theme.textMuted}`}>
                <MapPin className="w-3 h-3 inline mr-0.5 text-[#E05A47]" />
                {p.neighborhood} · ~{p.currencySymbol}
                {p.avgCostPerPerson}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <section className="space-y-6">
      {/* Live Weather Intelligence Telemetry Card */}
      <div className={`rounded-[var(--wt-radius-panel)] border p-5 sm:p-6 space-y-4 ${theme.surface} ${theme.border}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5" />
              WhereTo Live · Weather & Around-Me Intelligence
            </div>
            <h2 className="font-editorial text-3xl mt-0.5">
              What can you do around {city.name} right now?
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="accent-[#E05A47]"
              />
              Auto-sync (90s)
            </label>
            <button
              type="button"
              onClick={() => {
                onRefreshWeather();
                loadRadar();
              }}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${theme.border}`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${weatherLoading || loading ? 'animate-spin' : ''}`} />
              Refresh Live Data
            </button>
          </div>
        </div>

        {/* Weather State: Loading / Error / Real Telemetry */}
        {weatherLoading && !liveWeather ? (
          <div className="p-5 rounded-2xl border flex items-center gap-2.5 text-sm">
            <Loader2 className="w-4 h-4 animate-spin text-[#E05A47]" />
            Fetching live Open-Meteo telemetry for {city.name}...
          </div>
        ) : weatherError || !liveWeather?.available ? (
          <div className="p-4 rounded-2xl border border-rose-500/35 bg-rose-500/10 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
              <div>
                <div className="font-bold">Live weather currently unavailable</div>
                <div className="text-xs opacity-85">
                  {weatherError || liveWeather?.error || 'Weather API did not respond. No fabricated weather is displayed.'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onRefreshWeather}
              className="px-4 py-1.5 rounded-full bg-[#E05A47] text-white text-xs font-bold cursor-pointer"
            >
              Retry Weather
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              <div className={`p-3 rounded-2xl border ${theme.border} ${theme.surfaceElevated}`}>
                <div className={`text-[11px] ${theme.textMuted}`}>Current</div>
                <div className="text-xl font-bold font-mono-tech">{liveWeather.tempC}°C</div>
                <div className="text-[11px] text-[var(--wt-accent-text)] font-semibold">{liveWeather.label}</div>
              </div>
              <div className={`p-3 rounded-2xl border ${theme.border} ${theme.surfaceElevated}`}>
                <div className={`text-[11px] ${theme.textMuted}`}>Feels Like</div>
                <div className="text-xl font-bold font-mono-tech">{liveWeather.feelsLikeC ?? liveWeather.tempC}°C</div>
                <div className="text-[11px] opacity-75">Apparent temp</div>
              </div>
              <div className={`p-3 rounded-2xl border ${theme.border} ${theme.surfaceElevated}`}>
                <div className={`text-[11px] flex items-center gap-1 ${theme.textMuted}`}>
                  <Droplets className="w-3 h-3" /> Humidity
                </div>
                <div className="text-xl font-bold font-mono-tech">{liveWeather.humidity ?? '--'}%</div>
                <div className="text-[11px] opacity-75">Moisture</div>
              </div>
              <div className={`p-3 rounded-2xl border ${theme.border} ${theme.surfaceElevated}`}>
                <div className={`text-[11px] flex items-center gap-1 ${theme.textMuted}`}>
                  <Wind className="w-3 h-3" /> Wind
                </div>
                <div className="text-xl font-bold font-mono-tech">{liveWeather.windKph ?? '--'} km/h</div>
                <div className="text-[11px] opacity-75">10m wind</div>
              </div>
              <div className={`p-3 rounded-2xl border ${theme.border} ${theme.surfaceElevated}`}>
                <div className={`text-[11px] flex items-center gap-1 ${theme.textMuted}`}>
                  <CloudRain className="w-3 h-3" /> Rain Prob
                </div>
                <div className="text-xl font-bold font-mono-tech">{liveWeather.rainProbability ?? 0}%</div>
                <div className="text-[11px] opacity-75">Next hour</div>
              </div>
              <div className={`p-3 rounded-2xl border ${theme.border} ${theme.surfaceElevated}`}>
                <div className={`text-[11px] flex items-center gap-1 ${theme.textMuted}`}>
                  <Sunrise className="w-3 h-3 text-amber-500" /> Sunrise
                </div>
                <div className="text-lg font-bold font-mono-tech">{liveWeather.sunrise?.slice(11, 16) || '--:--'}</div>
                <div className="text-[11px] opacity-75">{liveWeather.timezone || 'Local'}</div>
              </div>
              <div className={`p-3 rounded-2xl border ${theme.border} ${theme.surfaceElevated}`}>
                <div className={`text-[11px] flex items-center gap-1 ${theme.textMuted}`}>
                  <Sunset className="w-3 h-3 text-[#E05A47]" /> Sunset
                </div>
                <div className="text-lg font-bold font-mono-tech">{liveWeather.sunset?.slice(11, 16) || '--:--'}</div>
                <div className="text-[11px] opacity-75">Golden cue</div>
              </div>
            </div>

            <div className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-xs ${theme.border} ${theme.accentSoft}`}>
              <span className="font-semibold flex items-center gap-2">
                <Sun className="w-4 h-4 shrink-0" />
                {liveWeather.intelligence.banner}
              </span>
              <span className="font-mono-tech text-[11px]">
                LIVE · {liveWeather.source} · Updated{' '}
                {liveWeather.updatedAt ? new Date(liveWeather.updatedAt).toLocaleTimeString() : 'N/A'}
              </span>
            </div>

            {/* Hourly & 3-Day Forecast Strip */}
            {(liveWeather.hourly.length > 0 || liveWeather.daily.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {liveWeather.hourly.length > 0 && (
                  <div className={`p-3.5 rounded-2xl border space-y-2 ${theme.border} ${theme.surfaceElevated}`}>
                    <div className="text-[11px] font-mono-tech uppercase tracking-wider font-bold">
                      Next Hours Forecast
                    </div>
                    <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                      {liveWeather.hourly.slice(0, 8).map((h) => (
                        <div key={h.time} className={`px-2.5 py-1.5 rounded-xl border text-center shrink-0 text-xs ${theme.border}`}>
                          <div className="font-mono-tech opacity-75">{h.time.slice(11, 16)}</div>
                          <div className="font-bold">{h.tempC}°C</div>
                          <div className="text-[10px] text-sky-600">{h.rainProbability}%</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {liveWeather.daily.length > 0 && (
                  <div className={`p-3.5 rounded-2xl border space-y-2 ${theme.border} ${theme.surfaceElevated}`}>
                    <div className="text-[11px] font-mono-tech uppercase tracking-wider font-bold">
                      3-Day Outlook
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      {liveWeather.daily.map((d) => (
                        <div key={d.date} className={`p-2 rounded-xl border ${theme.border}`}>
                          <div className="font-mono-tech text-[11px] opacity-75">{d.date.slice(5)}</div>
                          <div className="font-bold">
                            {d.tempMinC}° / {d.tempMaxC}°C
                          </div>
                          <div className="text-[11px] truncate">{d.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Radar Filters */}
      <div className={`p-4 rounded-2xl border flex flex-wrap items-center gap-3 ${theme.surface} ${theme.border}`}>
        <span className="text-xs font-mono-tech uppercase font-bold">Live Filters:</span>
        <label className="text-xs flex items-center gap-2">
          Max {maxDistance} km
          <input
            type="range"
            min={2}
            max={30}
            value={maxDistance}
            onChange={(e) => setMaxDistance(Number(e.target.value))}
            className="accent-[#E05A47]"
          />
        </label>
        <select
          value={budget}
          onChange={(e) => setBudget(e.target.value as BudgetTier | 'any')}
          className={`px-3 py-1.5 rounded-full border text-xs bg-transparent ${theme.border}`}
        >
          <option value="any" className="text-slate-900">Any Budget</option>
          <option value="pocket" className="text-slate-900">Pocket</option>
          <option value="mid" className="text-slate-900">Mid</option>
          <option value="splurge" className="text-slate-900">Splurge</option>
        </select>
        <select
          value={mood}
          onChange={(e) => setMood(e.target.value as MoodTag | 'any')}
          className={`px-3 py-1.5 rounded-full border text-xs bg-transparent ${theme.border}`}
        >
          <option value="any" className="text-slate-900">Any Mood</option>
          <option value="cozy" className="text-slate-900">Cozy</option>
          <option value="romantic" className="text-slate-900">Romantic</option>
          <option value="main-character" className="text-slate-900">Main Character</option>
          <option value="deep-work" className="text-slate-900">Deep Work</option>
          <option value="chill-social" className="text-slate-900">Social</option>
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as PlaceCategory | 'any')}
          className={`px-3 py-1.5 rounded-full border text-xs bg-transparent ${theme.border}`}
        >
          <option value="any" className="text-slate-900">All Categories</option>
          <option value="cafe" className="text-slate-900">Cafes</option>
          <option value="rooftop" className="text-slate-900">Rooftops</option>
          <option value="eatery" className="text-slate-900">Food & Eateries</option>
          <option value="hidden-spot" className="text-slate-900">Hidden Spots</option>
          <option value="viewpoint" className="text-slate-900">Viewpoints</option>
          <option value="bookstore" className="text-slate-900">Bookstores</option>
        </select>
      </div>

      {radar && (
        <div className="space-y-6">
          <div className={`text-xs flex flex-wrap items-center justify-between gap-2 px-2 ${theme.textMuted}`}>
            <span>{radar.eventsNotice}</span>
            <span className="font-mono-tech flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Radar synced {new Date(radar.refreshedAt).toLocaleTimeString()}
            </span>
          </div>

          {renderMiniGrid('Closest Right Now', <Compass className="w-4 h-4 text-[#E05A47]" />, radar.sections.nearby)}
          {renderMiniGrid('Best For Current Weather', <Sun className="w-4 h-4 text-amber-500" />, radar.sections.weatherMatched)}
          {renderMiniGrid('Sunset & Golden Experiences', <Sunset className="w-4 h-4 text-[#E05A47]" />, radar.sections.sunsetSpots)}
          {renderMiniGrid('Food & Café Picks', <Utensils className="w-4 h-4 text-emerald-600" />, radar.sections.foodPicks)}
          {renderMiniGrid('Hidden Gems Near You', <Gem className="w-4 h-4 text-fuchsia-600" />, radar.sections.hiddenGems)}
          {renderMiniGrid('Indoor Plan B Alternatives', <ShieldAlert className="w-4 h-4 text-sky-600" />, radar.sections.indoorBackups)}
        </div>
      )}
    </section>
  );
};
