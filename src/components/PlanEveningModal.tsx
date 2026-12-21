import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Copy,
  GripVertical,
  Minus,
  Plus,
  Share2,
  Sparkles,
  Users,
  Vote,
  X,
} from 'lucide-react';
import {
  BudgetTier,
  CityMeta,
  OutingPlan,
  OutingStop,
  WeatherCondition,
} from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  city: CityMeta;
  weather: WeatherCondition;
  budgetTier: BudgetTier | 'any';
  theme: CityThemeConfig;
  onClose: () => void;
  onOpenSharedOuting: (shareId: string) => void;
  onOpenVotePoll: (pollId: string) => void;
}

const EVENING_SLOT_TIMES = [
  '4:30 PM · Chai / Coffee',
  '5:45 PM · Sunset & Explore',
  '8:00 PM · Dinner & Unwind',
];

function haversineRoadKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 1.38 * 10) / 10;
}

function recalcStops(stops: OutingStop[]): OutingStop[] {
  return stops.map((s, idx) => {
    const prev = idx > 0 ? stops[idx - 1] : null;
    const km = prev
      ? haversineRoadKm(prev.place.lat, prev.place.lng, s.place.lat, s.place.lng)
      : 0;
    const mins = Math.max(6, Math.round(km * 2.5 + 4));
    return {
      ...s,
      order: idx + 1,
      slotLabel: EVENING_SLOT_TIMES[idx] || `Stop ${idx + 1}`,
      travelNote:
        idx === 0
          ? `Meet in ${s.place.neighborhood}`
          : `~${mins} min (${km} km) from ${prev!.place.name}`,
    };
  });
}

export const PlanEveningModal: React.FC<Props> = ({
  isOpen,
  city,
  weather,
  budgetTier,
  theme,
  onClose,
  onOpenSharedOuting,
  onOpenVotePoll,
}) => {
  const [people, setPeople] = useState(2);
  const [plan, setPlan] = useState<OutingPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareKind, setShareKind] = useState<'outing' | 'vote' | null>(null);
  const [shareId, setShareId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const generate = async (count: number) => {
    setLoading(true);
    setShareUrl(null);
    setShareId(null);
    try {
      const res = await fetch('/api/outings/evening', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          citySlug: city.slug,
          peopleCount: count,
          weather,
          budgetTier,
        }),
      });
      const data = (await res.json()) as { outing: OutingPlan };
      setPlan(data.outing);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      generate(people);
    }
  }, [isOpen, city.slug]);

  if (!isOpen) return null;

  const moveStop = (from: number, to: number) => {
    if (!plan || from === to || to < 0 || to >= plan.stops.length) return;
    const next = [...plan.stops];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setPlan({ ...plan, stops: recalcStops(next) });
    setShareUrl(null);
  };

  const handleShareOuting = async () => {
    if (!plan) return;
    const res = await fetch('/api/outings/share', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ outing: { ...plan, peopleCount: people, estimatedTotal: plan.estimatedPerPerson * people } }),
    });
    const data = (await res.json()) as { id: string };
    const url = `${window.location.origin}/?outing=${data.id}`;
    setShareKind('outing');
    setShareId(data.id);
    setShareUrl(url);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleCreateVoteLink = async () => {
    if (!plan) return;
    const res = await fetch('/api/votes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        citySlug: city.slug,
        title: `${city.name} Evening Vote — Pick Our Main Spot`,
        placeIds: plan.stops.map((s) => s.place.id),
        weather,
      }),
    });
    const data = (await res.json()) as { id: string };
    const url = `${window.location.origin}/?vote=${data.id}`;
    setShareKind('vote');
    setShareId(data.id);
    setShareUrl(url);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const totalCost = plan ? plan.estimatedPerPerson * people : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1020]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Plan My Evening"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[var(--wt-radius-panel)] border p-6 shadow-2xl space-y-5 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--wt-accent-text)] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              One-Tap Timed Route · Drag to Reorder
            </div>
            <h2 className="font-editorial text-3xl mt-1">
              {city.name} Evening Plan
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close evening plan"
            onClick={onClose}
            className={`w-9 h-9 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Squad Size & Total Cost Header */}
        <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${theme.border} ${theme.surface}`}>
          <div className="flex items-center gap-3">
            <Users className="w-4 h-4 text-[#E05A47]" />
            <span className="text-sm font-semibold">People:</span>
            <button
              type="button"
              onClick={() => setPeople((p) => Math.max(1, p - 1))}
              className={`w-7 h-7 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="font-mono-tech font-bold w-5 text-center text-sm">{people}</span>
            <button
              type="button"
              onClick={() => setPeople((p) => Math.min(20, p + 1))}
              className={`w-7 h-7 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          {plan && (
            <div className="text-right font-mono-tech">
              <div className="text-sm font-extrabold">
                Total {plan.currencySymbol}
                {totalCost.toLocaleString()}
              </div>
              <div className={`text-xs ${theme.textMuted}`}>
                ~{plan.currencySymbol}
                {plan.estimatedPerPerson.toLocaleString()} / person
              </div>
            </div>
          )}
        </div>

        {/* Draggable Timed Route */}
        {loading || !plan ? (
          <div className="py-10 text-center text-sm opacity-75">
            Sequencing chai, sunset & dinner route for {city.name}...
          </div>
        ) : (
          <div className="space-y-3">
            {plan.stops.map((stop, idx) => (
              <div
                key={stop.place.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx !== null) moveStop(dragIdx, idx);
                  setDragIdx(null);
                }}
                className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition ${
                  dragIdx === idx ? 'opacity-50' : ''
                } ${theme.border} ${theme.surface}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GripVertical className="w-4 h-4 opacity-50 shrink-0 cursor-grab" />
                  {stop.place.imageUrl && (
                    <img
                      src={stop.place.imageUrl}
                      alt={stop.place.name}
                      className="w-14 h-14 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-mono-tech font-semibold text-[var(--wt-accent-text)]">
                      {stop.slotLabel}
                    </div>
                    <div className="font-bold text-base truncate">{stop.place.name}</div>
                    <div className={`text-xs truncate ${theme.textMuted}`}>
                      {stop.travelNote} · ~{stop.place.currencySymbol}
                      {stop.place.avgCostPerPerson}/person
                    </div>
                  </div>
                </div>

                {/* Accessible Reorder Buttons */}
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Move ${stop.place.name} up`}
                    disabled={idx === 0}
                    onClick={() => moveStop(idx, idx - 1)}
                    className={`p-1 rounded border ${theme.border} disabled:opacity-30 cursor-pointer`}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${stop.place.name} down`}
                    disabled={idx === plan.stops.length - 1}
                    onClick={() => moveStop(idx, idx + 1)}
                    className={`p-1 rounded border ${theme.border} disabled:opacity-30 cursor-pointer`}
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Action Buttons: Regenerate, Share Route, or Send Group Vote Link */}
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => generate(people)}
            className={`px-4 py-2.5 rounded-full border text-xs font-bold flex items-center gap-1.5 ${theme.border} cursor-pointer`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E05A47]" />
            Shuffle Route
          </button>

          <button
            type="button"
            onClick={handleShareOuting}
            className="flex-1 py-2.5 px-4 rounded-full bg-[#E05A47] hover:bg-[#c94836] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share Evening Route
          </button>

          <button
            type="button"
            onClick={handleCreateVoteLink}
            className={`flex-1 py-2.5 px-4 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5 ${theme.border} cursor-pointer`}
          >
            <Vote className="w-3.5 h-3.5 text-[#E05A47]" />
            Create Group Vote Link
          </button>
        </div>

        {shareUrl && (
          <div className={`p-4 rounded-2xl border space-y-2 ${theme.border} ${theme.surface}`}>
            <div className="text-xs font-bold">
              {shareKind === 'vote'
                ? 'Group Vote Link Ready (Friends vote Yes/No/Maybe without signing in):'
                : 'Shareable Evening Route Ready:'}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                readOnly
                value={shareUrl}
                className={`flex-1 px-3 py-2 rounded-full border text-xs font-mono-tech bg-transparent ${theme.border}`}
              />
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(shareUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className={`px-3.5 py-2 rounded-full border text-xs font-bold flex items-center gap-1 ${theme.border} cursor-pointer`}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              {shareId && (
                <button
                  type="button"
                  onClick={() => {
                    if (shareKind === 'vote') onOpenVotePoll(shareId);
                    else onOpenSharedOuting(shareId);
                  }}
                  className="px-4 py-2 rounded-full bg-[#E05A47] text-white text-xs font-bold cursor-pointer"
                >
                  Open Live
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
