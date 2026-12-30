import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Shirt, Sparkles, Sun, Trash2 } from 'lucide-react';
import { CityMeta, LiveWeather, MoodTag, WeatherCondition } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface SavedLook {
  id: string;
  cityName: string;
  vibe: MoodTag;
  weather: WeatherCondition;
  title: string;
  pieces: string[];
  savedAt: string;
}

interface Props {
  city: CityMeta;
  weather: WeatherCondition;
  liveWeather: LiveWeather | null;
  theme: CityThemeConfig;
}

function buildLook(cityName: string, weather: WeatherCondition, vibe: MoodTag): Omit<SavedLook, 'id' | 'savedAt'> {
  if (weather === 'rainy') {
    return {
      cityName,
      vibe,
      weather,
      title: 'Monsoon-Ready Editorial Look',
      pieces: [
        'Quick-dry cropped jacket or light trench layer',
        'Relaxed dark trousers / culottes',
        'Water-resistant sneakers or boots',
        'Compact umbrella + crossbody bag',
      ],
    };
  }
  if (weather === 'chilly') {
    return {
      cityName,
      vibe,
      weather,
      title: 'Cozy Crisp Evening Layers',
      pieces: [
        'Warm knit sweater or structured wool shacket',
        'Soft neutral scarf or wrap',
        'Straight-fit denim or tailored pants',
        'Closed leather loafers or boots',
      ],
    };
  }
  if (vibe === 'romantic') {
    return {
      cityName,
      vibe,
      weather,
      title: 'Golden-Hour Date Aesthetic',
      pieces: [
        'Flowy midi dress or crisp linen button-down',
        'Minimal gold/silver jewelry accents',
        'Lightweight shawl for terrace breeze',
        'Strappy flats or clean minimalist sneakers',
      ],
    };
  }
  if (vibe === 'artsy' || vibe === 'main-character') {
    return {
      cityName,
      vibe,
      weather,
      title: `${cityName} Street-Style Statement`,
      pieces: [
        'Relaxed cotton co-ord or printed shirt',
        'Tote bag for books, camera & finds',
        'Retro sunglasses for bright afternoon light',
        'Comfortable walking sneakers',
      ],
    };
  }
  return {
    cityName,
    vibe,
    weather,
    title: 'Effortless Day-to-Night Fit',
    pieces: [
      'Breathable linen or soft cotton top',
      'Light overshirt for AC cafés & sunset wind',
      'Easy wide-leg trousers or chinos',
      'Cushioned everyday sneakers',
    ],
  };
}

export const StyleMyDayPage: React.FC<Props> = ({
  city,
  weather,
  liveWeather,
  theme,
}) => {
  const [vibe, setVibe] = useState<MoodTag>('main-character');
  const [savedNotice, setSavedNotice] = useState(false);
  const [savedLooks, setSavedLooks] = useState<SavedLook[]>(() => {
    try {
      const raw = localStorage.getItem('whereto_saved_looks');
      return raw ? (JSON.parse(raw) as SavedLook[]) : [];
    } catch {
      return [];
    }
  });

  const currentLook = useMemo(
    () => buildLook(city.name, weather, vibe),
    [city.name, weather, vibe]
  );

  const handleSaveLook = () => {
    const entry: SavedLook = {
      ...currentLook,
      id: `look-${Date.now()}`,
      savedAt: new Date().toLocaleDateString(),
    };
    const next = [entry, ...savedLooks].slice(0, 12);
    setSavedLooks(next);
    localStorage.setItem('whereto_saved_looks', JSON.stringify(next));
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const removeLook = (id: string) => {
    const next = savedLooks.filter((l) => l.id !== id);
    setSavedLooks(next);
    localStorage.setItem('whereto_saved_looks', JSON.stringify(next));
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <section
        className="rounded-[var(--wt-radius-panel)] border p-6 sm:p-10 space-y-5 shadow-lg"
        style={{ backgroundColor: 'var(--wt-rose)', borderColor: 'var(--wt-rose-border)' }}
      >
        <div className="space-y-1.5">
          <div
            className="text-xs font-mono-tech uppercase tracking-wider font-bold flex items-center gap-1.5"
            style={{ color: 'var(--wt-rose-text)' }}
          >
            <Shirt className="w-4 h-4" />
            Style My Day · Weather-Aware Outfits
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[var(--wt-text)]">
            What to wear in {city.name} right now
          </h1>
          <p className="text-sm text-[var(--wt-text-muted)] flex items-center gap-1.5">
            <Sun className="w-4 h-4 text-[#C97860]" />
            {liveWeather?.available
              ? `Synced to live weather: ${liveWeather.tempC}°C · ${liveWeather.label}`
              : `Calibrated for selected weather: ${weather}`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'main-character', label: 'Main Character' },
              { key: 'romantic', label: 'Romantic Date' },
              { key: 'cozy', label: 'Cozy Café' },
              { key: 'artsy', label: 'Art & Culture' },
              { key: 'chill-social', label: 'Friends Hangout' },
              { key: 'late-night', label: 'Evening Out' },
            ] as Array<{ key: MoodTag; label: string }>
          ).map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setVibe(m.key)}
              className={`px-4 py-1.5 rounded-full border text-xs font-bold cursor-pointer transition ${
                vibe === m.key
                  ? 'bg-[#26354A] text-[#FAF9F6] border-[#26354A]'
                  : 'bg-white/65 border-black/15 text-[var(--wt-text)] hover:bg-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="p-6 rounded-2xl bg-white/80 dark:bg-[#1B2436]/90 border border-black/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-xl flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C97860]" />
              {currentLook.title}
            </h2>
            <button
              type="button"
              onClick={handleSaveLook}
              className="px-4 py-2 rounded-full bg-[#26354A] text-[#FAF9F6] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {savedNotice ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Bookmark className="w-3.5 h-3.5" />}
              {savedNotice ? 'Look Saved!' : 'Save My Look'}
            </button>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {currentLook.pieces.map((item) => (
              <li
                key={item}
                className="p-3.5 rounded-xl border flex items-center gap-2.5"
                style={{ backgroundColor: 'var(--wt-lavender)', borderColor: 'var(--wt-lavender-border)' }}
              >
                <span className="w-2 h-2 rounded-full bg-[#26354A] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`rounded-[var(--wt-radius-panel)] border p-6 space-y-4 ${theme.surfaceElevated} ${theme.border}`}>
        <h3 className="font-bold text-lg">Saved Looks ({savedLooks.length})</h3>
        {savedLooks.length === 0 ? (
          <p className={`text-sm ${theme.textMuted}`}>
            Tap “Save My Look” above to bookmark outfit inspirations for your next outing.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {savedLooks.map((look) => (
              <div key={look.id} className={`p-4 rounded-2xl border space-y-2 ${theme.border} ${theme.surface}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm">{look.title}</div>
                    <div className={`text-xs ${theme.textMuted}`}>
                      {look.cityName} · {look.weather} · {look.savedAt}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLook(look.id)}
                    aria-label="Delete saved look"
                    className="p-1.5 rounded-full hover:bg-rose-500/15 text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs opacity-80">{look.pieces.join(' · ')}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
