import React, { useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudRain,
  CloudSun,
  Droplets,
  Loader2,
  Moon,
  RefreshCw,
  Sun,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react';
import { LiveWeather } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  cityName: string;
  liveWeather: LiveWeather | null;
  loading: boolean;
  error: string | null;
  overridden: boolean;
  theme: CityThemeConfig;
  onRetry: () => void;
  onOpenFullLive: () => void;
}

function WeatherIcon({ weather }: { weather: LiveWeather }) {
  if (weather.condition === 'rainy') return <CloudRain className="w-6 h-6 text-sky-500" />;
  if (weather.condition === 'cloudy') return <Cloud className="w-6 h-6 text-slate-400" />;
  if (weather.condition === 'breezy') return <CloudSun className="w-6 h-6 text-amber-500" />;
  if (!weather.isDay) return <Moon className="w-6 h-6 text-indigo-400" />;
  return <Sun className="w-6 h-6 text-[#E05A47]" />;
}

export const WeatherWidget: React.FC<Props> = ({
  cityName,
  liveWeather,
  loading,
  error,
  overridden,
  theme,
  onRetry,
  onOpenFullLive,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (loading && !liveWeather) {
    return (
      <div className={`rounded-2xl border p-4 flex items-center gap-3 ${theme.border} ${theme.surfaceElevated}`}>
        <Loader2 className="w-5 h-5 animate-spin text-[#E05A47]" />
        <div className="text-sm">
          <div className="font-semibold">Loading live weather for {cityName}...</div>
          <div className={`text-xs ${theme.textMuted}`}>Checking coordinate forecast</div>
        </div>
      </div>
    );
  }

  if (error || !liveWeather?.available) {
    return (
      <div className="rounded-2xl border border-rose-500/35 bg-rose-500/8 p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-sm">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <div>
            <div className="font-bold">Weather unavailable for {cityName}</div>
            <div className={`text-xs ${theme.textMuted}`}>
              {error || liveWeather?.error || 'Could not retrieve live weather right now.'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="px-3.5 py-1.5 rounded-full bg-[#E05A47] text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div
      className="rounded-2xl border p-4 space-y-3 transition-all duration-200 shadow-sm"
      style={{
        backgroundColor: 'var(--wt-powder)',
        borderColor: 'var(--wt-powder-border)',
        color: 'var(--wt-powder-text)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center border bg-white/75 dark:bg-black/20"
            style={{ borderColor: 'var(--wt-powder-border)' }}
          >
            <WeatherIcon weather={liveWeather} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold font-mono-tech leading-none text-[var(--wt-text)]">
                {liveWeather.tempC}°C
              </span>
              <span className="text-sm font-semibold">{liveWeather.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono-tech font-bold ${
                  overridden
                    ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                    : 'bg-[#26354A] text-[#FAF9F6]'
                }`}
              >
                {overridden ? 'MANUAL' : 'LIVE'}
              </span>
            </div>
            <div className="text-xs mt-1 flex flex-wrap items-center gap-2 opacity-85">
              <span>{cityName}</span>
              <span>·</span>
              <span>Feels {liveWeather.feelsLikeC ?? liveWeather.tempC}°C</span>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5">
                <Droplets className="w-3 h-3" /> {liveWeather.humidity ?? '--'}%
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5">
                <Wind className="w-3 h-3" /> {liveWeather.windKph ?? '--'} km/h
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRetry}
            aria-label="Refresh weather"
            title="Refresh live weather"
            className={`p-2 rounded-full border cursor-pointer hover:opacity-80 ${theme.border}`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1 cursor-pointer ${theme.border}`}
          >
            {expanded ? 'Hide Forecast' : 'Forecast'}
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className={`pt-3 border-t space-y-3 ${theme.border}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <Sunrise className="w-3.5 h-3.5 text-amber-500" />
                Sunrise {liveWeather.sunrise?.slice(11, 16) || '--:--'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Sunset className="w-3.5 h-3.5 text-[#E05A47]" />
                Sunset {liveWeather.sunset?.slice(11, 16) || '--:--'}
              </span>
            </div>
            <span className={`font-mono-tech text-[11px] ${theme.textMuted}`}>
              {liveWeather.source} · Updated{' '}
              {liveWeather.updatedAt
                ? new Date(liveWeather.updatedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'N/A'}
            </span>
          </div>

          {liveWeather.hourly.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {liveWeather.hourly.slice(0, 6).map((h) => (
                <div key={h.time} className={`px-2.5 py-1.5 rounded-xl border text-center shrink-0 text-xs ${theme.border} ${theme.surface}`}>
                  <div className="font-mono-tech text-[11px] opacity-75">{h.time.slice(11, 16)}</div>
                  <div className="font-bold">{h.tempC}°C</div>
                  <div className="text-[10px] text-sky-600">{h.rainProbability}% rain</div>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenFullLive}
            className="text-xs font-semibold text-[var(--wt-accent-text)] underline underline-offset-4 cursor-pointer"
          >
            Open full WhereTo Live weather & nearby radar →
          </button>
        </div>
      )}
    </div>
  );
};
