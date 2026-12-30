import React, { useEffect, useState } from 'react';
import {
  CloudRain,
  Compass,
  FlaskConical,
  MapPin,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import {
  CityMeta,
  EnvironmentPref,
  LiveWeather,
  MoodTag,
  ScoredPlace,
  WeatherCondition,
} from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  city: CityMeta;
  liveWeather: LiveWeather | null;
  userCoords: { lat: number; lng: number } | null;
  theme: CityThemeConfig;
  onClose: () => void;
  onSelectPlace: (place: ScoredPlace) => void;
}

const SCENARIO_PRESETS = [
  {
    label: 'Sudden Rainstorm',
    budgetTotal: 700,
    availableMinutes: 120,
    peopleCount: 2,
    weatherScenario: 'rainy' as WeatherCondition,
    maxDistanceKm: 10,
    environmentPref: 'indoor' as EnvironmentPref,
    mood: 'cozy' as MoodTag,
  },
  {
    label: 'Budget Jumps to ₹1,000',
    budgetTotal: 1000,
    availableMinutes: 180,
    peopleCount: 1,
    weatherScenario: 'golden' as WeatherCondition,
    maxDistanceKm: 12,
    environmentPref: 'mixed' as EnvironmentPref,
    mood: 'main-character' as MoodTag,
  },
  {
    label: 'Only 30 Minutes Free',
    budgetTotal: 400,
    availableMinutes: 30,
    peopleCount: 1,
    weatherScenario: 'sunny' as WeatherCondition,
    maxDistanceKm: 4,
    environmentPref: 'mixed' as EnvironmentPref,
    mood: 'any' as const,
  },
  {
    label: '3 More Friends Join!',
    budgetTotal: 2000,
    availableMinutes: 150,
    peopleCount: 4,
    weatherScenario: 'breezy' as WeatherCondition,
    maxDistanceKm: 12,
    environmentPref: 'mixed' as EnvironmentPref,
    mood: 'chill-social' as MoodTag,
  },
];

export const WhatIfModal: React.FC<Props> = ({
  isOpen,
  city,
  liveWeather,
  userCoords,
  theme,
  onClose,
  onSelectPlace,
}) => {
  const [budgetTotal, setBudgetTotal] = useState(500);
  const [availableMinutes, setAvailableMinutes] = useState(120);
  const [peopleCount, setPeopleCount] = useState(1);
  const [weatherScenario, setWeatherScenario] = useState<WeatherCondition>('golden');
  const [maxDistanceKm, setMaxDistanceKm] = useState(10);
  const [mood, setMood] = useState<MoodTag | 'any'>('any');
  const [environmentPref, setEnvironmentPref] = useState<EnvironmentPref>('mixed');

  const [loading, setLoading] = useState(false);
  const [scenarioLabel, setScenarioLabel] = useState('');
  const [perPersonCap, setPerPersonCap] = useState<number | null>(500);
  const [results, setResults] = useState<ScoredPlace[]>([]);

  const simulate = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/places/what-if', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          citySlug: city.slug,
          budgetTotal,
          peopleCount,
          availableMinutes,
          weatherScenario,
          maxDistanceKm,
          mood,
          environmentPref,
          userLat: userCoords?.lat,
          userLng: userCoords?.lng,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          scenarioLabel: string;
          perPersonCap: number | null;
          places: ScoredPlace[];
        };
        setScenarioLabel(data.scenarioLabel);
        setPerPersonCap(data.perPersonCap);
        setResults(data.places || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      simulate();
    }
  }, [
    isOpen,
    city.slug,
    budgetTotal,
    availableMinutes,
    peopleCount,
    weatherScenario,
    maxDistanceKm,
    mood,
    environmentPref,
  ]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1020]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="What If Simulator"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[var(--wt-radius-panel)] border p-6 shadow-2xl space-y-5 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5 font-bold">
              <FlaskConical className="w-4 h-4" />
              What If? Counterfactual Simulator · {city.name}
            </div>
            <h2 className="font-editorial text-3xl mt-0.5">
              Test changing conditions in real time
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close simulator"
            className={`w-9 h-9 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Distinct Separation Banner: Live Observation vs Simulated Scenario */}
        <div className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-xs ${theme.border} ${theme.surface}`}>
          <div>
            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 font-mono-tech font-bold mr-2">
              SIMULATED SCENARIO
            </span>
            <span>{scenarioLabel || 'Adjust sliders below to simulate shifts'}</span>
          </div>
          <div className={theme.textMuted}>
            Actual observed weather:{' '}
            <strong>
              {liveWeather?.available
                ? `${liveWeather.tempC}°C · ${liveWeather.label} (LIVE)`
                : 'Currently unavailable'}
            </strong>
          </div>
        </div>

        {/* Quick What-If Presets */}
        <div className="flex flex-wrap gap-2">
          {SCENARIO_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setBudgetTotal(preset.budgetTotal);
                setAvailableMinutes(preset.availableMinutes);
                setPeopleCount(preset.peopleCount);
                setWeatherScenario(preset.weatherScenario);
                setMaxDistanceKm(preset.maxDistanceKm);
                setEnvironmentPref(preset.environmentPref);
                setMood(preset.mood);
              }}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold cursor-pointer hover:border-[#E05A47] ${theme.border} ${theme.surface}`}
            >
              What if: {preset.label}
            </button>
          ))}
        </div>

        {/* Controls Grid */}
        <div className={`p-4 rounded-2xl border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${theme.border} ${theme.surface}`}>
          <div className="space-y-1">
            <label className="text-xs font-semibold flex justify-between">
              <span>Total Group Budget</span>
              <span className="font-mono-tech font-bold">
                {city.currencySymbol}
                {budgetTotal} ({city.currencySymbol}
                {perPersonCap}/ea)
              </span>
            </label>
            <input
              type="range"
              min={150}
              max={6000}
              step={50}
              value={budgetTotal}
              onChange={(e) => setBudgetTotal(Number(e.target.value))}
              className="w-full accent-[#E05A47]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold flex justify-between">
              <span>Available Time</span>
              <span className="font-mono-tech font-bold">{availableMinutes} min</span>
            </label>
            <input
              type="range"
              min={30}
              max={360}
              step={15}
              value={availableMinutes}
              onChange={(e) => setAvailableMinutes(Number(e.target.value))}
              className="w-full accent-[#E05A47]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold flex justify-between">
              <span className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> People
              </span>
              <span className="font-mono-tech font-bold">{peopleCount}</span>
            </label>
            <input
              type="range"
              min={1}
              max={10}
              value={peopleCount}
              onChange={(e) => setPeopleCount(Number(e.target.value))}
              className="w-full accent-[#E05A47]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold flex justify-between">
              <span className="flex items-center gap-1">
                <Compass className="w-3.5 h-3.5" /> Max Distance
              </span>
              <span className="font-mono-tech font-bold">{maxDistanceKm} km</span>
            </label>
            <input
              type="range"
              min={2}
              max={25}
              value={maxDistanceKm}
              onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
              className="w-full accent-[#E05A47]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold flex items-center gap-1">
              <CloudRain className="w-3.5 h-3.5" /> Simulated Weather
            </label>
            <select
              value={weatherScenario}
              onChange={(e) => setWeatherScenario(e.target.value as WeatherCondition)}
              className={`w-full px-3 py-2 rounded-xl border text-xs bg-transparent ${theme.border}`}
            >
              <option value="golden" className="text-slate-900">Golden Hour</option>
              <option value="sunny" className="text-slate-900">Hot / Sunny</option>
              <option value="rainy" className="text-slate-900">Rainstorm</option>
              <option value="breezy" className="text-slate-900">Breezy</option>
              <option value="cloudy" className="text-slate-900">Cloudy</option>
              <option value="chilly" className="text-slate-900">Chilly</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">Mood</label>
            <select
              value={mood}
              onChange={(e) => setMood(e.target.value as MoodTag | 'any')}
              className={`w-full px-3 py-2 rounded-xl border text-xs bg-transparent ${theme.border}`}
            >
              <option value="any" className="text-slate-900">Any Vibe</option>
              <option value="cozy" className="text-slate-900">Cozy</option>
              <option value="romantic" className="text-slate-900">Romantic</option>
              <option value="main-character" className="text-slate-900">Main Character</option>
              <option value="deep-work" className="text-slate-900">Deep Work</option>
              <option value="artsy" className="text-slate-900">Artsy</option>
              <option value="chill-social" className="text-slate-900">Social</option>
              <option value="thrill" className="text-slate-900">Adventurous</option>
            </select>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs font-semibold">Indoor / Outdoor Preference</label>
            <div className="grid grid-cols-3 gap-2">
              {(['mixed', 'indoor', 'outdoor'] as EnvironmentPref[]).map((env) => (
                <button
                  key={env}
                  type="button"
                  onClick={() => setEnvironmentPref(env)}
                  className={`py-2 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                    environmentPref === env
                      ? 'bg-[#E05A47] text-white border-[#E05A47]'
                      : `${theme.border} ${theme.surfaceElevated}`
                  }`}
                >
                  {env}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Simulated Results */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono-tech uppercase tracking-wider font-bold">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#E05A47]" />
              {loading ? 'Recalculating...' : `${results.length} Recalculated Matches`}
            </span>
          </div>

          {results.length === 0 ? (
            <div className={`p-6 rounded-2xl border border-dashed text-center text-sm ${theme.border} ${theme.textMuted}`}>
              No spots fit those tight constraints in {city.name}. Try raising budget or travel radius.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {results.slice(0, 9).map((place, idx) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => {
                    onSelectPlace(place);
                    onClose();
                  }}
                  className={`text-left p-3.5 rounded-2xl border space-y-1.5 cursor-pointer hover:border-[#E05A47] transition ${theme.border} ${theme.surface}`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono-tech">
                    <span className="font-bold text-[var(--wt-accent-text)]">
                      #{idx + 1} · {place.intelligenceScore}%
                    </span>
                    <span className="inline-flex items-center gap-0.5 font-bold">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {place.rating.toFixed(1)}
                    </span>
                  </div>
                  <div className="font-bold text-sm line-clamp-1">{place.name}</div>
                  <div className={`text-xs line-clamp-1 ${theme.textMuted}`}>
                    <MapPin className="w-3 h-3 inline mr-0.5 text-[#E05A47]" />
                    {place.neighborhood} · {place.distanceKm} km · ~{place.currencySymbol}
                    {place.avgCostPerPerson}
                  </div>
                  <div className="text-[11px] font-medium text-[var(--wt-accent-text)] capitalize">
                    {place.inferredEnvironment} · {place.category.replace('-', ' ')}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
