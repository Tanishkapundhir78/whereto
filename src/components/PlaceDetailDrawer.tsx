import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BadgeCheck,
  Bookmark,
  Camera,
  Check,
  Clock,
  Compass,
  ExternalLink,
  Info,
  MapPin,
  MessageSquare,
  Minus,
  Navigation,
  Plus,
  ShieldAlert,
  Shirt,
  Star,
  Users,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import {
  CrowdIntelligenceSummary,
  CrowdLevel,
  PlaceReview,
  PlanBResponse,
  ScoredPlace,
  WeatherCondition,
} from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';
import { getCategoryIcon } from './PlaceCard';

interface Props {
  place: ScoredPlace | null;
  weather: WeatherCondition;
  originCoords: { lat: number; lng: number } | null;
  authToken: string | null;
  theme: CityThemeConfig;
  isSelectedForOuting: boolean;
  isSaved: boolean;
  onClose: () => void;
  onToggleOutingStop: (place: ScoredPlace) => void;
  onToggleSavePlace: (place: ScoredPlace) => void;
  onSelectAlternativePlace: (place: ScoredPlace) => void;
  onPlanMyVisit?: (place: ScoredPlace) => void;
  onRequireAuth: () => void;
}

type DurationPreset = 'quick' | 'chill' | 'long';
type OrderIntensity = 'light' | 'standard' | 'feast';

const DURATION_CONFIG: Record<DurationPreset, { label: string; timeText: string; factor: number }> = {
  quick: { label: 'Quick', timeText: '~45 mins', factor: 0.75 },
  chill: { label: 'Hangout', timeText: '~2 hrs', factor: 1.0 },
  long: { label: 'Slow', timeText: '~3.5 hrs', factor: 1.4 },
};

const ORDER_CONFIG: Record<OrderIntensity, { label: string; desc: string; factor: number }> = {
  light: { label: 'Light Sip', desc: 'Drink / snack', factor: 0.7 },
  standard: { label: 'Standard', desc: 'Drink + plate', factor: 1.0 },
  feast: { label: 'Feast', desc: 'Full spread', factor: 1.55 },
};

const CROWD_LABELS: Record<CrowdLevel, { text: string; tone: string }> = {
  'very-quiet': { text: 'Very Quiet', tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
  moderate: { text: 'Moderate', tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
  crowded: { text: 'Crowded', tone: 'bg-orange-500/15 text-orange-700 dark:text-orange-300' },
  'extremely-crowded': { text: 'Extremely Crowded', tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' },
};

export const PlaceDetailDrawer: React.FC<Props> = ({
  place,
  weather,
  originCoords,
  authToken,
  theme,
  isSelectedForOuting,
  isSaved,
  onClose,
  onToggleOutingStop,
  onToggleSavePlace,
  onSelectAlternativePlace,
  onPlanMyVisit,
  onRequireAuth,
}) => {
  const [people, setPeople] = useState<number>(2);
  const [duration, setDuration] = useState<DurationPreset>('chill');
  const [orderStyle, setOrderStyle] = useState<OrderIntensity>('standard');
  const [includeCab, setIncludeCab] = useState<boolean>(true);
  const [imgError, setImgError] = useState(false);

  const [crowd, setCrowd] = useState<CrowdIntelligenceSummary | null>(null);
  const [crowdMsg, setCrowdMsg] = useState<string | null>(null);
  const [planB, setPlanB] = useState<PlanBResponse | null>(null);
  const [reviews, setReviews] = useState<PlaceReview[]>([]);
  const [roadRoute, setRoadRoute] = useState<{
    available: boolean;
    roadDistanceKm: number | null;
    durationMinutes: number | null;
    straightLineKm: number;
  } | null>(null);
  const [wikiPhotos, setWikiPhotos] = useState<
    Array<{ url: string; title: string; source: string; attributionUrl: string }>
  >([]);

  // Memory Map record form
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [memoryDate, setMemoryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [memoryRating, setMemoryRating] = useState(5);
  const [memoryNote, setMemoryNote] = useState('');
  const [memorySaved, setMemorySaved] = useState(false);

  // Review form
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revError, setRevError] = useState<string | null>(null);

  useEffect(() => {
    setImgError(false);
    setCrowdMsg(null);
    setMemoryOpen(false);
    setMemorySaved(false);
    setRevError(null);
    if (!place) return;

    fetch(`/api/places/${encodeURIComponent(place.id)}/crowd`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setCrowd(d))
      .catch(() => {});

    fetch(`/api/places/${encodeURIComponent(place.id)}/plan-b?weather=${encodeURIComponent(weather)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setPlanB(d))
      .catch(() => {});

    fetch(`/api/places/${encodeURIComponent(place.id)}/reviews`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setReviews(d.reviews || []))
      .catch(() => {});

    setRoadRoute(null);
    if (originCoords) {
      fetch(
        `/api/directions?fromLat=${originCoords.lat}&fromLng=${originCoords.lng}&toLat=${place.lat}&toLng=${place.lng}`
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setRoadRoute(d))
        .catch(() => {});
    }

    setWikiPhotos([]);
    fetch(
      `/api/place-photo?name=${encodeURIComponent(place.name)}&city=${encodeURIComponent(place.city)}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { photos?: typeof wikiPhotos } | null) => {
        if (d?.photos?.length) setWikiPhotos(d.photos);
      })
      .catch(() => {});
  }, [place?.id, weather, originCoords?.lat, originCoords?.lng]);

  useEffect(() => {
    if (!place) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [place, onClose]);

  const estimate = useMemo(() => {
    if (!place) return null;
    const durFactor = DURATION_CONFIG[duration].factor;
    const ordFactor = ORDER_CONFIG[orderStyle].factor;
    const basePerPerson = Math.round(place.avgCostPerPerson * durFactor * ordFactor);
    const shareables =
      people >= 2 ? Math.round(place.avgCostPerPerson * 0.25 * Math.ceil(people / 2)) : 0;
    const transportEstimate = includeCab ? Math.max(40, Math.round(place.distanceKm * 22)) : 0;
    const subtotal = basePerPerson * people + shareables + transportEstimate;
    const buffer = Math.round(subtotal * 0.06);
    const total = subtotal + buffer;
    return {
      total,
      perPerson: Math.round(total / people),
      transportEstimate,
    };
  }, [place, people, duration, orderStyle, includeCab]);

  if (!place || !estimate) return null;

  const photoSrc = wikiPhotos[0]?.url || place.imageUrl || place.photoUrl || '';
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`;

  const submitCrowdCheckIn = async (level: CrowdLevel) => {
    setCrowdMsg(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch(`/api/places/${encodeURIComponent(place.id)}/crowd`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ level }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCrowdMsg(data.error || 'Could not log crowd report.');
        return;
      }
      setCrowd(data);
      setCrowdMsg('Thanks — live crowd check-in recorded!');
    } catch {
      setCrowdMsg('Could not submit crowd check-in right now.');
    }
  };

  const submitMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) {
      onRequireAuth();
      return;
    }
    const res = await fetch('/api/memories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        placeId: place.id,
        visitedAt: memoryDate,
        rating: memoryRating,
        note: memoryNote,
      }),
    });
    if (res.ok) {
      setMemorySaved(true);
      setMemoryNote('');
      setTimeout(() => setMemoryOpen(false), 1200);
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevError(null);
    if (!authToken) {
      onRequireAuth();
      return;
    }
    const res = await fetch(`/api/places/${encodeURIComponent(place.id)}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ rating: revRating, comment: revComment }),
    });
    const data = await res.json();
    if (!res.ok) {
      setRevError(data.error || 'Review submission failed.');
      return;
    }
    setReviews(data.reviews || []);
    setRevComment('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-stretch justify-end">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#0B1020]/65 backdrop-blur-sm transition-opacity duration-200"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={place.name}
        className={`relative z-10 w-full md:max-w-xl max-h-[92vh] md:max-h-full md:h-full rounded-t-3xl md:rounded-none overflow-y-auto border-t md:border-t-0 md:border-l shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        {/* Hero Photo */}
        <div className="relative h-64 w-full bg-gradient-to-br from-[#16203A] to-[#4A2524] overflow-hidden">
          {!imgError && photoSrc ? (
            <img
              src={photoSrc}
              alt={place.name}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#FAF5ED]">
              {getCategoryIcon(place.category, 'w-12 h-12 text-[#E05A47]')}
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/20" />

          <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#0B1020]/80 text-[#FAF5ED] backdrop-blur-md">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {place.rating.toFixed(1)} · {place.intelligenceScore}% match
            </span>
            <button
              type="button"
              aria-label="Close place details"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-[#0B1020]/80 text-white flex items-center justify-center hover:bg-[#0B1020] transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="absolute bottom-4 left-5 right-5 text-[#FAF5ED]">
            <h2 className="font-editorial text-3xl sm:text-4xl leading-none">{place.name}</h2>
            <p className="text-sm text-white/90 flex flex-wrap items-center gap-1.5 mt-2">
              <MapPin className="w-4 h-4 text-[#E05A47]" />
              <span>{place.neighborhood}, {place.city}</span>
              <span>·</span>
              {roadRoute?.available && roadRoute.roadDistanceKm !== null ? (
                <span className="font-mono-tech text-xs bg-black/50 px-2 py-0.5 rounded-full">
                  {roadRoute.roadDistanceKm} km by road (~{roadRoute.durationMinutes} min drive)
                </span>
              ) : (
                <span className="font-mono-tech text-xs">
                  {place.distanceDisplayText || `${place.distanceKm} km away`} (straight-line)
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Profile Content */}
        <div className="p-6 space-y-5">
          {place.localVerified && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-1">
              <div className="text-xs font-mono-tech uppercase tracking-wider font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <BadgeCheck className="w-4 h-4" />
                Local-Verified by {place.localVerified.verifiedBy}
              </div>
              <p className="text-sm">{place.localVerified.note}</p>
            </div>
          )}

          {/* Story, Navigation & AI Plan My Visit */}
          <div className="space-y-3">
            <p className="text-base leading-relaxed font-medium">{place.tagline}</p>

            {/* Real Wikimedia Commons Gallery (when matched) */}
            {wikiPhotos.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {wikiPhotos.map((wp) => (
                    <a
                      key={wp.url}
                      href={wp.attributionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`${wp.title} (${wp.source})`}
                      className="shrink-0"
                    >
                      <img
                        src={wp.url}
                        alt={wp.title}
                        className="w-24 h-16 rounded-xl object-cover border border-black/10 hover:opacity-90"
                        loading="lazy"
                      />
                    </a>
                  ))}
                </div>
                <p className={`text-[10px] font-mono-tech ${theme.textMuted}`}>
                  Real venue photos via Wikipedia / Wikimedia Commons (click photo for attribution)
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {onPlanMyVisit && (
                <button
                  type="button"
                  onClick={() => onPlanMyVisit(place)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#C97860] hover:bg-[#b4644d] text-white font-bold cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  Plan My Visit (AI)
                </button>
              )}
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0B1020] text-[#FAF5ED] font-semibold"
              >
                <Navigation className="w-3.5 h-3.5 text-[#E05A47]" />
                Navigate in Maps
                <ExternalLink className="w-3 h-3 opacity-75" />
              </a>
              <button
                type="button"
                onClick={() => {
                  if (!authToken) onRequireAuth();
                  else setMemoryOpen((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border font-semibold cursor-pointer ${theme.border} ${theme.surface}`}
              >
                <Camera className="w-3.5 h-3.5 text-[#E05A47]" />
                {memorySaved ? 'Recorded in Memory Map ✓' : 'Log to Memory Map'}
              </button>
            </div>
          </div>

          {/* WhereTo Worth-It Score */}
          {typeof place.worthItScore === 'number' && (
            <div
              className="p-4 rounded-2xl border space-y-2"
              style={{ backgroundColor: 'var(--wt-butter)', borderColor: 'var(--wt-butter-border)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-mono-tech uppercase tracking-wider font-bold" style={{ color: 'var(--wt-butter-text)' }}>
                  WhereTo Worth-It Score
                </div>
                <div className="flex items-center gap-2">
                  {place.worthItLabel && (
                    <span className="px-2 py-0.5 rounded-full bg-[#26354A] text-[#FAF9F6] text-[10px] font-bold">
                      {place.worthItLabel}
                    </span>
                  )}
                  <span className="text-lg font-extrabold font-mono-tech" style={{ color: 'var(--wt-butter-text)' }}>
                    {place.worthItScore}/100
                  </span>
                </div>
              </div>
              {place.worthItReasons && place.worthItReasons.length > 0 && (
                <ul className="text-xs space-y-1 list-disc pl-4">
                  {place.worthItReasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
              <p className="text-[10px] opacity-75">
                Transparent estimate from authenticity, quality, value, cultural weight, weather & distance.
              </p>
            </div>
          )}

          {memoryOpen && (
            <form onSubmit={submitMemory} className={`p-4 rounded-2xl border space-y-2.5 ${theme.border} ${theme.surface}`}>
              <div className="text-xs font-bold flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#E05A47]" />
                Save Visit to “My WhereTo Journey”
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={memoryDate}
                  onChange={(e) => setMemoryDate(e.target.value)}
                  className={`px-3 py-1.5 rounded-xl border text-xs bg-transparent ${theme.border}`}
                />
                <select
                  value={memoryRating}
                  onChange={(e) => setMemoryRating(Number(e.target.value))}
                  className={`px-3 py-1.5 rounded-xl border text-xs bg-transparent ${theme.border}`}
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r} className="text-slate-900">
                      {r}★ Personal Rating
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                value={memoryNote}
                onChange={(e) => setMemoryNote(e.target.value)}
                placeholder="Personal memory note..."
                className={`w-full px-3 py-2 rounded-xl border text-xs bg-transparent ${theme.border}`}
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-full bg-[#E05A47] text-white text-xs font-bold cursor-pointer"
              >
                Save Memory
              </button>
            </form>
          )}

          {/* Transparent Match Score Breakdown */}
          {place.scoreBreakdown && (
            <div className={`p-4 rounded-2xl border space-y-2 ${theme.border} ${theme.surface}`}>
              <div className="text-xs font-mono-tech uppercase tracking-wider font-bold text-[var(--wt-accent-text)]">
                Why {place.intelligenceScore}% Match? (Weighted Formula)
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs font-mono-tech">
                <div>Pref: {place.scoreBreakdown.preferenceScore}/{place.scoreBreakdown.weights.preference}</div>
                <div>Weather: {place.scoreBreakdown.weatherScore}/{place.scoreBreakdown.weights.weather}</div>
                <div>Budget: {place.scoreBreakdown.budgetScore}/{place.scoreBreakdown.weights.budget}</div>
                <div>Distance: {place.scoreBreakdown.distanceScore}/{place.scoreBreakdown.weights.distance}</div>
                <div>Time: {place.scoreBreakdown.timeScore}/{place.scoreBreakdown.weights.time}</div>
                <div>Rating: {place.scoreBreakdown.ratingScore}/{place.scoreBreakdown.weights.rating}</div>
              </div>
            </div>
          )}

          {/* Best time & Honest Hours — Powder Blue */}
          <div
            className="p-4 rounded-2xl border space-y-1.5"
            style={{ backgroundColor: 'var(--wt-powder)', borderColor: 'var(--wt-powder-border)' }}
          >
            <div
              className="text-xs font-mono-tech uppercase tracking-wider flex items-center gap-1.5 font-semibold"
              style={{ color: 'var(--wt-powder-text)' }}
            >
              <Clock className="w-3.5 h-3.5" />
              Best time to go & Hours
            </div>
            <p className="text-sm">{place.bestTimeHint}</p>
            <p className={`text-xs flex items-center gap-1 ${theme.textMuted}`}>
              <Info className="w-3.5 h-3.5 shrink-0" />
              {place.openingHoursText
                ? `Hours: ${place.openingHoursText}`
                : 'Opening hours not verified from live venue feed — double-check locally before late trips.'}
            </p>
          </div>

          {/* Don't leave without ordering — Soft Peach */}
          <div
            className="p-4 rounded-2xl border space-y-1"
            style={{ backgroundColor: 'var(--wt-peach)', borderColor: 'var(--wt-peach-border)' }}
          >
            <div
              className="text-xs font-mono-tech uppercase tracking-wider flex items-center gap-1.5 font-semibold"
              style={{ color: 'var(--wt-peach-text)' }}
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
              Don’t leave without ordering
            </div>
            <p className="text-sm font-semibold">{place.bestOrder}</p>
          </div>

          {/* Weather- & Vibe-Derived Outfit Recommendation — Dusty Rose */}
          <div
            className="p-4 rounded-2xl border space-y-1"
            style={{ backgroundColor: 'var(--wt-rose)', borderColor: 'var(--wt-rose-border)' }}
          >
            <div
              className="text-xs font-mono-tech uppercase tracking-wider flex items-center gap-1.5 font-semibold"
              style={{ color: 'var(--wt-rose-text)' }}
            >
              <Shirt className="w-3.5 h-3.5" />
              What to wear ({weather} · {place.inferredEnvironment})
            </div>
            <p className="text-sm">
              {weather === 'rainy'
                ? 'Quick-dry layers, compact umbrella, and closed-toe shoes suited for wet lanes.'
                : weather === 'chilly'
                  ? 'Light jacket, scarf, or cozy knitwear — evenings dip noticeably outdoors.'
                  : weather === 'sunny' && place.inferredEnvironment === 'outdoor'
                    ? 'Breathable cotton/linen, sunglasses, and comfortable walking sneakers.'
                    : place.category === 'rooftop' || place.category === 'nightlife'
                      ? 'Smart-casual evening wear with a light layer for terrace breeze.'
                      : 'Relaxed smart-casuals — comfy enough for wandering nearby spots afterward.'}
            </p>
          </div>

          {/* Crowd Intelligence — Sage Green */}
          {crowd && (
            <div
              className="p-4 rounded-2xl border space-y-3"
              style={{ backgroundColor: 'var(--wt-sage)', borderColor: 'var(--wt-sage-border)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-mono-tech uppercase tracking-wider font-bold flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-[#E05A47]" />
                  Crowd Intelligence
                </div>
                <span className="px-2 py-0.5 rounded bg-[#0B1020] text-[#FAF5ED] text-[10px] font-mono-tech font-bold">
                  {crowd.dataSourceLabel}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`px-2.5 py-1 rounded-full font-bold ${CROWD_LABELS[crowd.currentLevel].tone}`}>
                  {CROWD_LABELS[crowd.currentLevel].text}
                </span>
                <span className={theme.textMuted}>{crowd.waitEstimateText}</span>
              </div>

              <div className="grid grid-cols-6 gap-1.5 pt-1 items-end h-14">
                {crowd.hourlyPattern.map((slot) => (
                  <div key={slot.hourLabel} className="flex flex-col items-center gap-1 h-full justify-end">
                    <div
                      className="w-full rounded-t bg-[#E05A47]/70"
                      style={{ height: `${Math.max(18, Math.round(slot.occupancyPct * 0.42))}px` }}
                      title={`${slot.hourLabel}: ${slot.occupancyPct}% (${CROWD_LABELS[slot.level].text})`}
                    />
                    <span className="text-[10px] font-mono-tech opacity-75">{slot.hourLabel}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 pt-1">
                <div className={`text-[11px] font-semibold ${theme.textMuted}`}>
                  Are you here right now? Report live crowd level:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['very-quiet', 'moderate', 'crowded', 'extremely-crowded'] as CrowdLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => submitCrowdCheckIn(lvl)}
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer hover:border-[#E05A47] ${theme.border}`}
                    >
                      {CROWD_LABELS[lvl].text}
                    </button>
                  ))}
                </div>
                {crowdMsg && <div className="text-xs font-semibold text-[var(--wt-accent-text)]">{crowdMsg}</div>}
              </div>
            </div>
          )}

          {/* Better Alternatives (Looking for something similar?) — Soft Lavender */}
          {planB && planB.alternatives.length > 0 && (
            <div
              className="p-4 rounded-2xl border space-y-2.5"
              style={{ backgroundColor: 'var(--wt-lavender)', borderColor: 'var(--wt-lavender-border)' }}
            >
              <div className="text-xs font-mono-tech uppercase tracking-wider font-bold flex items-center gap-1.5 text-[var(--wt-accent-text)]">
                <ShieldAlert className="w-4 h-4" />
                Better Alternatives · Looking for something similar?
              </div>
              <p className={`text-xs ${theme.textMuted}`}>{planB.triggerReason}</p>
              <div className="space-y-2">
                {planB.alternatives.map((alt) => (
                  <button
                    key={alt.id}
                    type="button"
                    onClick={() => onSelectAlternativePlace(alt)}
                    className={`w-full text-left p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer hover:border-[#E05A47] ${theme.border} ${theme.surfaceElevated}`}
                  >
                    <div>
                      <div className="text-xs font-bold">{alt.name}</div>
                      <div className={`text-[11px] ${theme.textMuted}`}>{alt.planBReason}</div>
                    </div>
                    <span className="text-xs font-mono-tech font-bold text-[var(--wt-accent-text)]">
                      {alt.rating.toFixed(1)}★
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Budget Estimator — Butter Yellow */}
          <section
            className="p-5 rounded-2xl border space-y-4"
            style={{ backgroundColor: 'var(--wt-butter)', borderColor: 'var(--wt-butter-border)' }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-base">
                <Wallet className="w-4 h-4 text-[#E05A47]" />
                Budget Estimator <span className={`text-xs font-normal ${theme.textMuted}`}>(Estimated)</span>
              </div>
              <span className="text-xs font-mono-tech uppercase px-2.5 py-0.5 rounded-full bg-[var(--wt-accent-soft)] text-[var(--wt-accent-text)] font-bold">
                {place.budgetTier}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium flex items-center gap-2">
                <Users className="w-4 h-4 opacity-75" />
                People
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Decrease people"
                  onClick={() => setPeople((p) => Math.max(1, p - 1))}
                  className={`w-8 h-8 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-6 text-center font-mono-tech font-bold text-sm">{people}</span>
                <button
                  type="button"
                  aria-label="Increase people"
                  onClick={() => setPeople((p) => Math.min(15, p + 1))}
                  className={`w-8 h-8 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(DURATION_CONFIG) as DurationPreset[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDuration(k)}
                  className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                    duration === k ? 'bg-[#E05A47] text-white border-[#E05A47]' : `${theme.border}`
                  }`}
                >
                  <div className="text-xs font-bold">{DURATION_CONFIG[k].label}</div>
                  <div className="text-[11px] opacity-85">{DURATION_CONFIG[k].timeText}</div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(ORDER_CONFIG) as OrderIntensity[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setOrderStyle(k)}
                  className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                    orderStyle === k ? 'bg-[#E05A47] text-white border-[#E05A47]' : `${theme.border}`
                  }`}
                >
                  <div className="text-xs font-bold">{ORDER_CONFIG[k].label}</div>
                  <div className="text-[11px] opacity-85">{ORDER_CONFIG[k].desc}</div>
                </button>
              ))}
            </div>

            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span>Include local cab/auto transport estimate (~{place.currencySymbol}{estimate.transportEstimate})</span>
              <input
                type="checkbox"
                checked={includeCab}
                onChange={(e) => setIncludeCab(e.target.checked)}
                className="accent-[#E05A47]"
              />
            </label>

            <div className={`pt-3 border-t flex items-end justify-between ${theme.border}`}>
              <div>
                <div className={`text-xs ${theme.textMuted}`}>
                  Estimated total ({people} {people === 1 ? 'person' : 'people'})
                </div>
                <div className="text-2xl font-extrabold font-mono-tech">
                  {place.currencySymbol}
                  {estimate.total.toLocaleString()}
                </div>
              </div>
              <div className="text-right">
                <div className={`text-xs ${theme.textMuted}`}>Est. per person</div>
                <div className="text-base font-bold font-mono-tech text-[var(--wt-accent-text)]">
                  {place.currencySymbol}
                  {estimate.perPerson.toLocaleString()}
                </div>
              </div>
            </div>
          </section>

          {/* Real User Reviews (never fabricated) */}
          <section className={`p-4 rounded-2xl border space-y-3 ${theme.border} ${theme.surface}`}>
            <div className="text-xs font-mono-tech uppercase tracking-wider font-bold flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-[#E05A47]" />
              Community Reviews ({reviews.length})
            </div>

            {reviews.length === 0 ? (
              <p className={`text-xs ${theme.textMuted}`}>
                No user reviews submitted on WhereTo yet. Be the first signed-in explorer to leave an honest note!
              </p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {reviews.map((rev) => (
                  <div key={rev.id} className={`p-2.5 rounded-xl border text-xs ${theme.border}`}>
                    <div className="flex justify-between font-bold">
                      <span>{rev.userName}</span>
                      <span>{rev.rating}★</span>
                    </div>
                    <p className="mt-1">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={submitReview} className="space-y-2 pt-1">
              {revError && <div className="text-xs text-rose-500 font-semibold">{revError}</div>}
              <div className="flex gap-2">
                <select
                  value={revRating}
                  onChange={(e) => setRevRating(Number(e.target.value))}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs bg-transparent ${theme.border}`}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n} className="text-slate-900">
                      {n}★
                    </option>
                  ))}
                </select>
                <input
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder={authToken ? 'Share an honest tip or review...' : 'Sign in to leave a review'}
                  className={`flex-1 px-3 py-1.5 rounded-xl border text-xs bg-transparent ${theme.border}`}
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-xl bg-[#0B1020] text-white text-xs font-bold cursor-pointer"
                >
                  Post
                </button>
              </div>
            </form>
          </section>

          {/* Primary CTA + Save Bookmark */}
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => onToggleOutingStop(place)}
              className={`flex-1 py-3.5 px-5 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                isSelectedForOuting
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-[#E05A47] hover:bg-[#c94836] text-white shadow-lg'
              }`}
            >
              {isSelectedForOuting ? (
                <>
                  <Check className="w-4 h-4" />
                  Added to Outing Plan
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Add to Outing Plan
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleSavePlace(place)}
              aria-label={isSaved ? 'Remove from saved places' : 'Save place'}
              className={`px-4 py-3.5 rounded-full border font-semibold text-sm flex items-center gap-1.5 transition cursor-pointer ${
                isSaved
                  ? 'bg-[#0B1020] text-[#FAF5ED] border-[#0B1020]'
                  : `${theme.border} ${theme.surface}`
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#E05A47] text-[#E05A47]' : ''}`} />
              {isSaved ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
