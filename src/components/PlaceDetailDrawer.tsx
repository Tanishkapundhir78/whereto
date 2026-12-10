import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  Gem,
  MapPin,
  Minus,
  Plus,
  Sparkles,
  Star,
  Users,
  Wallet,
  X,
  Check,
  Navigation,
} from 'lucide-react';
import { ScoredPlace } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  place: ScoredPlace | null;
  theme: CityThemeConfig;
  isSelectedForOuting: boolean;
  onClose: () => void;
  onToggleOutingStop: (place: ScoredPlace) => void;
}

type DurationPreset = 'quick' | 'chill' | 'long';
type OrderIntensity = 'light' | 'standard' | 'feast';

const DURATION_CONFIG: Record<DurationPreset, { label: string; timeText: string; factor: number }> = {
  quick: { label: 'Quick Drop-In', timeText: '~45 mins', factor: 0.75 },
  chill: { label: 'Chill Hangout', timeText: '~2 hours', factor: 1.0 },
  long: { label: 'Slow Session', timeText: '~3.5+ hours', factor: 1.4 },
};

const ORDER_CONFIG: Record<OrderIntensity, { label: string; desc: string; factor: number }> = {
  light: { label: 'Light Sip', desc: '1 drink / light snack', factor: 0.7 },
  standard: { label: 'Signature', desc: 'Drink + main / dessert', factor: 1.0 },
  feast: { label: 'Full Feast', desc: 'Rounds + shareables', factor: 1.55 },
};

export const PlaceDetailDrawer: React.FC<Props> = ({
  place,
  theme,
  isSelectedForOuting,
  onClose,
  onToggleOutingStop,
}) => {
  const [people, setPeople] = useState<number>(2);
  const [duration, setDuration] = useState<DurationPreset>('chill');
  const [orderStyle, setOrderStyle] = useState<OrderIntensity>('standard');

  const estimate = useMemo(() => {
    if (!place) return null;
    const durFactor = DURATION_CONFIG[duration].factor;
    const ordFactor = ORDER_CONFIG[orderStyle].factor;

    const baseItemsPerPerson = Math.round(place.avgCostPerPerson * durFactor * ordFactor);
    // Group shareables discount slightly as group grows
    const shareablesTotal =
      people >= 2 ? Math.round(place.avgCostPerPerson * 0.35 * Math.ceil(people / 2)) : 0;
    const subtotal = baseItemsPerPerson * people + shareablesTotal;
    const taxAndTipBuffer = Math.round(subtotal * 0.1);
    const total = subtotal + taxAndTipBuffer;
    const perPerson = Math.round(total / people);

    return {
      baseItemsPerPerson,
      shareablesTotal,
      taxAndTipBuffer,
      total,
      perPerson,
    };
  }, [place, people, duration, orderStyle]);

  return (
    <AnimatePresence>
      {place && estimate && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
          />

          {/* Side Panel (Desktop) / Bottom Sheet (Mobile) */}
          <motion.aside
            initial={{ x: '100%', opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.7 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className={`fixed right-0 top-0 bottom-0 z-50 w-full max-w-lg overflow-y-auto border-l shadow-2xl ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
          >
            {/* Header editorial photo + gradient art */}
            <div className={`relative h-56 bg-gradient-to-br ${place.accentGradient} p-6 flex flex-col justify-between overflow-hidden`}>
              {place.photoUrl && (
                <img
                  src={place.photoUrl}
                  alt={place.name}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/25" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-black/70 text-white backdrop-blur-md border border-white/15">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {place.rating.toFixed(1)} ({place.reviewCount.toLocaleString()} reviews)
                </span>
                <button
                  type="button"
                  aria-label="Close drawer"
                  onClick={onClose}
                  className="w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative z-10">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {place.isHiddenGem && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-white text-slate-900">
                      <Gem className="w-3 h-3 text-fuchsia-600" />
                      Hidden Gem · {place.hiddenGemScore}/100
                    </span>
                  )}
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono-tech font-semibold bg-black/65 text-white">
                    {place.intelligenceScore}% Match Right Now
                  </span>
                </div>
                <h2 className="text-2xl font-extrabold text-white drop-shadow-sm">
                  {place.name}
                </h2>
                <p className="text-white/90 text-xs flex items-center gap-1.5 mt-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {place.neighborhood}, {place.city} · {place.distanceKm} km away
                </p>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Vibe & Description */}
              <div className="space-y-2.5">
                <p className={`text-sm leading-relaxed ${theme.textMuted}`}>{place.description}</p>
                <div className={`p-3.5 rounded-2xl border ${theme.border} ${theme.accentSoft} space-y-1.5`}>
                  <div className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Real-Time Outing Intelligence
                  </div>
                  <ul className="text-xs space-y-1">
                    {place.matchReasons.map((r, i) => (
                      <li key={i}>• {r}</li>
                    ))}
                  </ul>
                  <p className="text-xs pt-1 font-semibold">
                    Vibe check: <span className="font-normal">{place.vibeCheck}</span>
                  </p>
                </div>
              </div>

              {/* Best Order & Tags */}
              <div className={`p-4 rounded-2xl border ${theme.border} space-y-2`}>
                <div className="text-xs font-mono-tech uppercase tracking-wider opacity-70">
                  Don’t Leave Without Ordering
                </div>
                <div className="font-semibold text-sm">{place.bestOrder}</div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {place.tags.map((tag) => (
                    <span
                      key={tag}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] border ${theme.secondaryPill}`}
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* INTERACTIVE ESTIMATED BUDGET CALCULATOR (SIDE/END PANEL) */}
              <section className={`p-5 rounded-3xl border-2 ${theme.border} space-y-5`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 font-bold text-base">
                      <Wallet className={`w-5 h-5 ${theme.accentText}`} />
                      Smart Estimated Budget
                    </div>
                    <p className={`text-xs mt-0.5 ${theme.textMuted}`}>
                      Live split based on group size, time & order style
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${theme.accentSoft}`}>
                    {place.budgetTier} tier
                  </span>
                </div>

                {/* Number of People */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Users className="w-4 h-4 opacity-75" />
                    Number of People
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPeople((p) => Math.max(1, p - 1))}
                      className={`w-8 h-8 rounded-full border flex items-center justify-center ${theme.border} hover:opacity-80`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-7 text-center font-bold font-mono-tech text-base">
                      {people}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPeople((p) => Math.min(15, p + 1))}
                      className={`w-8 h-8 rounded-full border flex items-center justify-center ${theme.border} hover:opacity-80`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Duration / Time Spent */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-75">
                    <Clock className="w-3.5 h-3.5" />
                    Time You’ll Spend
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(DURATION_CONFIG) as DurationPreset[]).map((key) => {
                      const active = duration === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setDuration(key)}
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            active
                              ? `${theme.accentBg} text-white border-transparent shadow-sm`
                              : `${theme.border} hover:opacity-80`
                          }`}
                        >
                          <div className="text-xs font-bold">{DURATION_CONFIG[key].label}</div>
                          <div className={`text-[11px] ${active ? 'text-white/85' : theme.textMuted}`}>
                            {DURATION_CONFIG[key].timeText}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Order Style */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider opacity-75">
                    Order Vibe
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(ORDER_CONFIG) as OrderIntensity[]).map((key) => {
                      const active = orderStyle === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setOrderStyle(key)}
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            active
                              ? `${theme.accentBg} text-white border-transparent shadow-sm`
                              : `${theme.border} hover:opacity-80`
                          }`}
                        >
                          <div className="text-xs font-bold">{ORDER_CONFIG[key].label}</div>
                          <div className={`text-[10px] ${active ? 'text-white/85' : theme.textMuted}`}>
                            {ORDER_CONFIG[key].desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Cost Breakdown */}
                <div className={`pt-3 border-t space-y-2 text-xs ${theme.border}`}>
                  <div className="flex justify-between">
                    <span className={theme.textMuted}>
                      Base order ({people} × {place.currencySymbol}
                      {estimate.baseItemsPerPerson})
                    </span>
                    <span className="font-mono-tech font-semibold">
                      {place.currencySymbol}
                      {(estimate.baseItemsPerPerson * people).toLocaleString()}
                    </span>
                  </div>
                  {estimate.shareablesTotal > 0 && (
                    <div className="flex justify-between">
                      <span className={theme.textMuted}>Table shareables / plates</span>
                      <span className="font-mono-tech font-semibold">
                        {place.currencySymbol}
                        {estimate.shareablesTotal.toLocaleString()}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className={theme.textMuted}>Taxes & service buffer (~10%)</span>
                    <span className="font-mono-tech font-semibold">
                      {place.currencySymbol}
                      {estimate.taxAndTipBuffer.toLocaleString()}
                    </span>
                  </div>

                  <div className={`pt-3 border-t flex items-end justify-between ${theme.border}`}>
                    <div>
                      <div className={`text-[11px] uppercase tracking-wider ${theme.textMuted}`}>
                        Estimated Total ({people} {people === 1 ? 'person' : 'people'})
                      </div>
                      <div className="text-2xl font-extrabold font-mono-tech">
                        {place.currencySymbol}
                        {estimate.total.toLocaleString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-[11px] ${theme.textMuted}`}>Split per person</div>
                      <div className={`text-base font-bold font-mono-tech ${theme.accentText}`}>
                        {place.currencySymbol}
                        {estimate.perPerson.toLocaleString()} / head
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onToggleOutingStop(place)}
                  className={`flex-1 py-3 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                    isSelectedForOuting
                      ? 'bg-emerald-500 text-white'
                      : `${theme.accentBg} text-white hover:opacity-95`
                  }`}
                >
                  {isSelectedForOuting ? (
                    <>
                      <Check className="w-4 h-4" />
                      Added to My Outing
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      Add to Outing Plan
                    </>
                  )}
                </button>

                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${place.name} ${place.neighborhood} ${place.city}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className={`py-3 px-4 rounded-2xl border font-semibold text-sm flex items-center justify-center gap-2 ${theme.border} hover:opacity-80`}
                >
                  <Navigation className="w-4 h-4" />
                  Directions
                </a>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
