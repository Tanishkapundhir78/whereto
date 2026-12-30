import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkCheck,
  Check,
  Clock,
  Copy,
  MapPin,
  RefreshCw,
  Route,
  Share2,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  CityMeta,
  MoodTag,
  OutingPlan,
  OutingStop,
  TravelMode,
  WeatherCondition,
} from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  city: CityMeta;
  weather: WeatherCondition;
  userCoords: { lat: number; lng: number } | null;
  authToken: string | null;
  theme: CityThemeConfig;
  onClose: () => void;
  onOpenSharedOuting: (shareId: string) => void;
  onRequireAuth: () => void;
}

export const AdventureModal: React.FC<Props> = ({
  isOpen,
  city,
  weather,
  userCoords,
  authToken,
  theme,
  onClose,
  onOpenSharedOuting,
  onRequireAuth,
}) => {
  const [durationPreset, setDurationPreset] = useState<'1h' | '2h' | 'half-day' | 'full-day'>('2h');
  const [budgetPerPerson, setBudgetPerPerson] = useState(800);
  const [peopleCount, setPeopleCount] = useState(2);
  const [mood, setMood] = useState<MoodTag | 'any'>('any');
  const [travelMode, setTravelMode] = useState<TravelMode>('cab');

  const [plan, setPlan] = useState<OutingPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [swappingIdx, setSwappingIdx] = useState<number | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareId, setShareId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    setLoading(true);
    setShareUrl(null);
    setShareId(null);
    setSavedNotice(false);
    try {
      const res = await fetch('/api/adventures/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          citySlug: city.slug,
          durationPreset,
          budgetPerPerson,
          peopleCount,
          mood,
          weather,
          travelMode,
          startLat: userCoords?.lat,
          startLng: userCoords?.lng,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { outing: OutingPlan };
        setPlan(data.outing);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      generate();
    }
  }, [isOpen, city.slug]);

  if (!isOpen) return null;

  const regenerateSingleStop = async (idx: number) => {
    if (!plan) return;
    setSwappingIdx(idx);
    try {
      const currentPlaceIds = plan.stops.map((s) => s.place.id);
      const res = await fetch('/api/adventures/regenerate-stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          citySlug: city.slug,
          stopIndex: idx,
          currentPlaceIds,
          weather,
          mood,
          travelMode,
          peopleCount,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { replacementStop: OutingStop };
        const updatedStops = plan.stops.map((st, i) =>
          i === idx
            ? {
                ...data.replacementStop,
                order: idx + 1,
                arrivalTimeText: st.arrivalTimeText,
                slotLabel: st.arrivalTimeText
                  ? `Stop ${idx + 1} · ${st.arrivalTimeText}`
                  : data.replacementStop.slotLabel,
              }
            : st
        );
        const perPerson = updatedStops.reduce((s, st) => s + st.place.avgCostPerPerson, 0);
        setPlan({
          ...plan,
          stops: updatedStops,
          estimatedPerPerson: perPerson,
          estimatedTotal: perPerson * peopleCount,
        });
      }
    } finally {
      setSwappingIdx(null);
    }
  };

  const moveStop = (from: number, to: number) => {
    if (!plan || to < 0 || to >= plan.stops.length) return;
    const copy = [...plan.stops];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    const reordered = copy.map((st, idx) => ({
      ...st,
      order: idx + 1,
      slotLabel: st.arrivalTimeText ? `Stop ${idx + 1} · ${st.arrivalTimeText}` : `Stop ${idx + 1}`,
    }));
    setPlan({ ...plan, stops: reordered });
  };

  const handleSaveToDashboard = async () => {
    if (!authToken) {
      onRequireAuth();
      return;
    }
    if (!plan) return;
    const res = await fetch('/api/auth/itineraries', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ outing: plan }),
    });
    if (res.ok) setSavedNotice(true);
  };

  const handleCreateShareLink = async () => {
    if (!plan) return;
    const res = await fetch('/api/outings/share', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ outing: plan }),
    });
    if (res.ok) {
      const data = (await res.json()) as { id: string };
      setShareId(data.id);
      setShareUrl(`${window.location.origin}/?outing=${data.id}`);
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
        aria-label="Create My Adventure"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[var(--wt-radius-panel)] border p-6 shadow-2xl space-y-5 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--wt-accent-text)] flex items-center gap-1.5 font-bold">
              <Route className="w-4 h-4" />
              Spontaneous Adventure Generator · {city.name}
            </div>
            <h2 className="font-editorial text-3xl mt-0.5">
              Create My Adventure
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close adventure modal"
            className={`w-9 h-9 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Adventure Controls */}
        <div className={`p-4 rounded-2xl border grid grid-cols-2 sm:grid-cols-5 gap-3 ${theme.border} ${theme.surface}`}>
          <div className="space-y-1">
            <label className="text-xs font-semibold">Duration</label>
            <select
              value={durationPreset}
              onChange={(e) => setDurationPreset(e.target.value as '1h' | '2h' | 'half-day' | 'full-day')}
              className={`w-full px-2.5 py-2 rounded-xl border text-xs bg-transparent ${theme.border}`}
            >
              <option value="1h" className="text-slate-900">1 Hour (2 stops)</option>
              <option value="2h" className="text-slate-900">2 Hours (3 stops)</option>
              <option value="half-day" className="text-slate-900">Half Day (4 stops)</option>
              <option value="full-day" className="text-slate-900">Full Day (5 stops)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">
              Budget / Person ({city.currencySymbol}{budgetPerPerson})
            </label>
            <input
              type="range"
              min={200}
              max={3500}
              step={100}
              value={budgetPerPerson}
              onChange={(e) => setBudgetPerPerson(Number(e.target.value))}
              className="w-full accent-[#E05A47]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Travellers ({peopleCount})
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
            <label className="text-xs font-semibold">Travel Mode</label>
            <select
              value={travelMode}
              onChange={(e) => setTravelMode(e.target.value as TravelMode)}
              className={`w-full px-2.5 py-2 rounded-xl border text-xs bg-transparent ${theme.border}`}
            >
              <option value="cab" className="text-slate-900">Cab / Auto</option>
              <option value="walk" className="text-slate-900">Walking</option>
              <option value="bike" className="text-slate-900">Two-Wheeler</option>
              <option value="transit" className="text-slate-900">Metro / Bus</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">Experience</label>
            <select
              value={mood}
              onChange={(e) => setMood(e.target.value as MoodTag | 'any')}
              className={`w-full px-2.5 py-2 rounded-xl border text-xs bg-transparent ${theme.border}`}
            >
              <option value="any" className="text-slate-900">Unexpected Mix</option>
              <option value="cozy" className="text-slate-900">Cozy</option>
              <option value="romantic" className="text-slate-900">Romantic</option>
              <option value="artsy" className="text-slate-900">Arts & Heritage</option>
              <option value="main-character" className="text-slate-900">Photography</option>
              <option value="thrill" className="text-slate-900">Adventurous</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={generate}
          disabled={loading}
          className="w-full py-2.5 rounded-full bg-[#E05A47] hover:bg-[#c94836] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4" />
          {loading ? 'Sequencing route...' : 'Generate Mini-Adventure'}
        </button>

        {plan && (
          <div className="space-y-4">
            <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${theme.border} ${theme.surface}`}>
              <div>
                <h3 className="font-bold text-base">{plan.title}</h3>
                <p className={`text-xs ${theme.textMuted}`}>{plan.subtitle}</p>
              </div>
              <div className="text-right">
                <div className="font-mono-tech font-bold text-base">
                  Est. {plan.currencySymbol}
                  {plan.estimatedPerPerson} / person
                </div>
                <div className={`text-xs ${theme.textMuted}`}>
                  Group total: ~{plan.currencySymbol}
                  {plan.estimatedTotal} (Estimated)
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {plan.stops.map((stop, idx) => (
                <div
                  key={`${stop.place.id}-${idx}`}
                  className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${theme.border} ${theme.surface}`}
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tech">
                      <span className="px-2 py-0.5 rounded-full bg-[#E05A47] text-white font-bold">
                        {stop.slotLabel}
                      </span>
                      <span className={`inline-flex items-center gap-1 ${theme.textMuted}`}>
                        <Clock className="w-3 h-3" /> {stop.durationMinutes} min
                      </span>
                      <span className="font-bold">
                        ~{stop.place.currencySymbol}
                        {stop.place.avgCostPerPerson}
                      </span>
                    </div>
                    <div className="font-bold text-base">{stop.place.name}</div>
                    <div className={`text-xs ${theme.textMuted}`}>
                      <MapPin className="w-3 h-3 inline mr-1 text-[#E05A47]" />
                      {stop.travelNote}
                    </div>
                    {stop.suggestedActivity && (
                      <div className="text-xs font-medium text-[var(--wt-accent-text)]">
                        {stop.suggestedActivity}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => regenerateSingleStop(idx)}
                      disabled={swappingIdx === idx}
                      title="Swap just this stop"
                      className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1 cursor-pointer hover:border-[#E05A47] ${theme.border}`}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${swappingIdx === idx ? 'animate-spin' : ''}`} />
                      Swap Stop
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStop(idx, idx - 1)}
                      disabled={idx === 0}
                      aria-label="Move stop up"
                      className={`p-1.5 rounded-full border cursor-pointer disabled:opacity-30 ${theme.border}`}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStop(idx, idx + 1)}
                      disabled={idx === plan.stops.length - 1}
                      aria-label="Move stop down"
                      className={`p-1.5 rounded-full border cursor-pointer disabled:opacity-30 ${theme.border}`}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleSaveToDashboard}
                className="flex-1 min-w-[160px] py-2.5 rounded-full bg-[#0B1020] text-[#FAF5ED] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <BookmarkCheck className="w-4 h-4 text-[#E05A47]" />
                {savedNotice ? 'Saved to Dashboard!' : 'Save Adventure'}
              </button>
              <button
                type="button"
                onClick={handleCreateShareLink}
                className={`flex-1 min-w-[160px] py-2.5 rounded-full border font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer ${theme.border} ${theme.surface}`}
              >
                <Share2 className="w-4 h-4 text-[#E05A47]" />
                Share Adventure Link
              </button>
            </div>

            {shareUrl && shareId && (
              <div className={`p-3 rounded-2xl border flex flex-wrap items-center gap-2 ${theme.border} ${theme.surface}`}>
                <input
                  readOnly
                  value={shareUrl}
                  className="flex-1 min-w-[200px] text-xs font-mono-tech bg-transparent outline-none"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(shareUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#E05A47] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSharedOuting(shareId)}
                  className="text-xs font-bold underline cursor-pointer"
                >
                  Open
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
