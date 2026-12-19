import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Copy,
  Gem,
  MapPin,
  Minus,
  Plus,
  Route,
  Share2,
  Sparkles,
  Star,
  Trash2,
  Users,
  Wand2,
  X,
  ExternalLink,
} from 'lucide-react';
import {
  BudgetTier,
  CityMeta,
  GroupType,
  MoodTag,
  OutingPlan,
  ScoredPlace,
  TimeOfDay,
  WeatherCondition,
} from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  city: CityMeta;
  weather: WeatherCondition;
  timeOfDay: TimeOfDay;
  mood: MoodTag | 'any';
  budgetTier: BudgetTier | 'any';
  customStops: ScoredPlace[];
  theme: CityThemeConfig;
  onClose: () => void;
  onRemoveCustomStop: (placeId: string) => void;
  onOpenSharedOuting: (shareId: string) => void;
}

const GROUP_OPTIONS: { key: GroupType; label: string; emoji: string }[] = [
  { key: 'solo', label: 'Solo Date', emoji: '🎧' },
  { key: 'besties', label: 'Besties', emoji: '🪩' },
  { key: 'date', label: 'Date Night', emoji: '🕯️' },
  { key: 'family', label: 'Family', emoji: '🫶' },
  { key: 'workation', label: 'Workation', emoji: '💻' },
];

export const OutingBuilderModal: React.FC<Props> = ({
  isOpen,
  city,
  weather,
  timeOfDay,
  mood,
  budgetTier,
  customStops,
  theme,
  onClose,
  onRemoveCustomStop,
  onOpenSharedOuting,
}) => {
  const [groupType, setGroupType] = useState<GroupType>('besties');
  const [peopleCount, setPeopleCount] = useState<number>(3);
  const [includeHiddenGem, setIncludeHiddenGem] = useState<boolean>(true);
  const [generatedOuting, setGeneratedOuting] = useState<OutingPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareId, setShareId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const activeOuting: OutingPlan | null = React.useMemo(() => {
    if (generatedOuting) {
      const perPerson = generatedOuting.stops.reduce((s, st) => s + st.place.avgCostPerPerson, 0);
      return {
        ...generatedOuting,
        peopleCount,
        estimatedPerPerson: perPerson,
        estimatedTotal: perPerson * peopleCount,
      };
    }
    if (customStops.length > 0) {
      const perPerson = customStops.reduce((s, p) => s + p.avgCostPerPerson, 0);
      return {
        title: `${city.name} Custom Crew Outing`,
        subtitle: `${customStops.length} hand-picked stop${customStops.length > 1 ? 's' : ''} · ${peopleCount} people`,
        city: city.name,
        citySlug: city.slug,
        groupType,
        peopleCount,
        mood,
        weather,
        timeOfDay,
        budgetTier,
        stops: customStops.map((place, i) => ({
          order: i + 1,
          slotLabel: `Stop ${i + 1}`,
          durationMinutes: 75,
          travelNote: i === 0 ? `Meet at ${place.neighborhood}` : `Head to ${place.neighborhood}`,
          reason: place.matchReasons[0] || `Rated ${place.rating.toFixed(1)}★`,
          place,
        })),
        estimatedPerPerson: perPerson,
        estimatedTotal: perPerson * peopleCount,
        currencySymbol: city.currencySymbol,
        intelligenceSummary: `Custom outing curated with ${customStops.length} ≥3.0★ spots in ${city.name}.`,
      };
    }
    return null;
  }, [generatedOuting, customStops, peopleCount, city, groupType, mood, weather, timeOfDay, budgetTier]);

  const handleGenerate = async () => {
    setLoading(true);
    setShareUrl(null);
    setShareId(null);
    try {
      const res = await fetch('/api/outings/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          citySlug: city.slug,
          groupType,
          peopleCount,
          mood,
          weather,
          timeOfDay,
          budgetTier,
          includeHiddenGem,
        }),
      });
      const data = (await res.json()) as { outing: OutingPlan };
      setGeneratedOuting(data.outing);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (!activeOuting) return;
    setSharing(true);
    try {
      const res = await fetch('/api/outings/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outing: activeOuting }),
      });
      const data = (await res.json()) as { id: string };
      const url = `${window.location.origin}/?outing=${data.id}`;
      setShareId(data.id);
      setShareUrl(url);
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // clipboard may be blocked in non-HTTPS contexts
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 16, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border p-6 shadow-2xl space-y-6 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider opacity-75">
                  <Route className={`w-4 h-4 ${theme.accentText}`} />
                  Real-Time Outing Intelligence
                </div>
                <h2 className="text-2xl font-extrabold mt-1">
                  Personalised Outing Planner · {city.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-black/15 flex items-center justify-center hover:bg-black/25"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Config Controls */}
            <div className={`p-4 rounded-2xl border space-y-4 ${theme.border}`}>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider opacity-75 block mb-2">
                  Who’s going?
                </label>
                <div className="flex flex-wrap gap-2">
                  {GROUP_OPTIONS.map((g) => {
                    const active = groupType === g.key;
                    return (
                      <button
                        key={g.key}
                        type="button"
                        onClick={() => setGroupType(g.key)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                          active
                            ? `${theme.accentBg} text-white border-transparent`
                            : `${theme.border} hover:opacity-80`
                        }`}
                      >
                        <span>{g.emoji}</span>
                        {g.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Users className="w-4 h-4 opacity-75" />
                  <span className="text-xs font-bold">Squad Size:</span>
                  <button
                    type="button"
                    onClick={() => setPeopleCount((p) => Math.max(1, p - 1))}
                    className={`w-7 h-7 rounded-full border flex items-center justify-center ${theme.border}`}
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-mono-tech font-bold w-5 text-center">{peopleCount}</span>
                  <button
                    type="button"
                    onClick={() => setPeopleCount((p) => Math.min(20, p + 1))}
                    className={`w-7 h-7 rounded-full border flex items-center justify-center ${theme.border}`}
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeHiddenGem}
                    onChange={(e) => setIncludeHiddenGem(e.target.checked)}
                    className="rounded accent-rose-500 w-4 h-4"
                  />
                  <Gem className="w-3.5 h-3.5 text-fuchsia-500" />
                  Slip in a Hidden Gem
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={loading}
                  className={`flex-1 py-3 px-5 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2 ${theme.accentBg} hover:opacity-95 transition`}
                >
                  <Wand2 className="w-4 h-4" />
                  {loading ? 'Sequencing Real-Time Route...' : 'Generate Smart 3-Stop Outing'}
                </button>
                {generatedOuting && customStops.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setGeneratedOuting(null);
                      setShareUrl(null);
                    }}
                    className={`px-4 py-3 rounded-2xl border text-xs font-bold ${theme.border}`}
                  >
                    Use My {customStops.length} Picked Stops
                  </button>
                )}
              </div>
            </div>

            {/* Active Outing Itinerary */}
            {activeOuting ? (
              <div className="space-y-4">
                <div className={`p-4 rounded-2xl ${theme.accentSoft} flex flex-wrap items-center justify-between gap-3`}>
                  <div>
                    <div className="font-extrabold text-base">{activeOuting.title}</div>
                    <div className="text-xs opacity-85">{activeOuting.intelligenceSummary}</div>
                  </div>
                  <div className="text-right font-mono-tech">
                    <div className="text-[11px] uppercase opacity-75">Total Group Est.</div>
                    <div className="text-lg font-extrabold">
                      {activeOuting.currencySymbol}
                      {activeOuting.estimatedTotal.toLocaleString()}
                    </div>
                    <div className="text-[11px] opacity-80">
                      ~{activeOuting.currencySymbol}
                      {activeOuting.estimatedPerPerson.toLocaleString()}/head
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  {activeOuting.stops.map((stop, idx) => (
                    <div
                      key={`${stop.place.id}-${idx}`}
                      className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${theme.border} ${theme.surface}`}
                    >
                      <div className="flex items-start gap-3">
                        {stop.place.photoUrl ? (
                          <img
                            src={stop.place.photoUrl}
                            alt={stop.place.name}
                            className="w-14 h-14 rounded-xl object-cover shrink-0 border border-white/15"
                          />
                        ) : (
                          <div className={`w-8 h-8 rounded-full ${theme.accentBg} text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5`}>
                            {stop.order}
                          </div>
                        )}
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold text-white ${theme.accentBg}`}>
                              Stop {stop.order}
                            </span>
                            <span className="text-[11px] font-mono-tech uppercase tracking-wider opacity-70">
                              {stop.slotLabel} · ~{stop.durationMinutes}m
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-xs font-bold">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {stop.place.rating.toFixed(1)}
                            </span>
                            {stop.place.isHiddenGem && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-fuchsia-500/15 text-fuchsia-500 font-bold">
                                Hidden Gem
                              </span>
                            )}
                          </div>
                          <h4 className="font-bold text-sm">{stop.place.name}</h4>
                          <p className={`text-xs flex items-center gap-1 ${theme.textMuted}`}>
                            <MapPin className="w-3 h-3" />
                            {stop.travelNote} · ~{stop.place.currencySymbol}
                            {stop.place.avgCostPerPerson}/person
                          </p>
                          <p className="text-xs opacity-85 flex items-center gap-1">
                            <Sparkles className="w-3 h-3 shrink-0" />
                            {stop.reason}
                          </p>
                        </div>
                      </div>

                      {!generatedOuting && (
                        <button
                          type="button"
                          onClick={() => onRemoveCustomStop(stop.place.id)}
                          className="p-2 rounded-xl hover:bg-rose-500/15 text-rose-500"
                          title="Remove stop"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Shareable Outing Link for Friends & Family */}
                <div className={`p-4 rounded-2xl border space-y-3 ${theme.border}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-sm flex items-center gap-2">
                        <Share2 className={`w-4 h-4 ${theme.accentText}`} />
                        Share Outing Link with Friends & Family
                      </div>
                      <p className={`text-xs ${theme.textMuted}`}>
                        They can open the route, check the split budget, react & leave notes!
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleShare}
                      disabled={sharing}
                      className={`px-4 py-2.5 rounded-xl font-bold text-xs text-white flex items-center gap-2 ${theme.accentBg}`}
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      {sharing ? 'Creating Link...' : shareUrl ? 'Regenerate Link' : 'Create Share Link'}
                    </button>
                  </div>

                  {shareUrl && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                      <input
                        readOnly
                        value={shareUrl}
                        className={`flex-1 px-3 py-2 rounded-xl border text-xs font-mono-tech bg-transparent ${theme.border}`}
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(shareUrl);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${theme.border}`}
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                      {shareId && (
                        <button
                          type="button"
                          onClick={() => onOpenSharedOuting(shareId)}
                          className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${theme.border}`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Preview Invite
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className={`p-8 rounded-2xl border border-dashed text-center space-y-2 ${theme.border}`}>
                <p className="font-bold text-sm">No stops queued yet</p>
                <p className={`text-xs ${theme.textMuted}`}>
                  Click <strong>Generate Smart 3-Stop Outing</strong> above, or tap <strong>+</strong> on any place card to build your own!
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
