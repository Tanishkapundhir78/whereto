import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Check,
  Clock,
  MapPin,
  Minus,
  Plus,
  Star,
  Users,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { ScoredPlace } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';
import { getCategoryIcon } from './PlaceCard';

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
  quick: { label: 'Quick', timeText: '~45 mins', factor: 0.75 },
  chill: { label: 'Hangout', timeText: '~2 hrs', factor: 1.0 },
  long: { label: 'Slow', timeText: '~3.5 hrs', factor: 1.4 },
};

const ORDER_CONFIG: Record<OrderIntensity, { label: string; desc: string; factor: number }> = {
  light: { label: 'Light Sip', desc: 'Drink / snack', factor: 0.7 },
  standard: { label: 'Standard', desc: 'Drink + plate', factor: 1.0 },
  feast: { label: 'Feast', desc: 'Full spread', factor: 1.55 },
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
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [place?.id]);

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
      people >= 2 ? Math.round(place.avgCostPerPerson * 0.3 * Math.ceil(people / 2)) : 0;
    const subtotal = basePerPerson * people + shareables;
    const buffer = Math.round(subtotal * 0.08);
    const total = subtotal + buffer;
    return {
      total,
      perPerson: Math.round(total / people),
    };
  }, [place, people, duration, orderStyle]);

  if (!place || !estimate) return null;

  const photoSrc = place.imageUrl || place.photoUrl || '';

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-stretch justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#0B1020]/65 backdrop-blur-sm transition-opacity duration-200"
      />

      {/* Editorial Drawer (Bottom sheet on mobile, side drawer on desktop) */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={place.name}
        className={`relative z-10 w-full md:max-w-lg max-h-[90vh] md:max-h-full md:h-full rounded-t-3xl md:rounded-none overflow-y-auto border-t md:border-t-0 md:border-l shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        {/* Large Editorial Photo */}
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
            <p className="text-sm text-white/90 flex items-center gap-1.5 mt-2">
              <MapPin className="w-4 h-4 text-[#E05A47]" />
              {place.neighborhood}, {place.city} · {place.distanceKm} km ({place.travelTimeText})
            </p>
          </div>
        </div>

        {/* Editorial Body */}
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

          {/* One-line story */}
          <p className="text-base leading-relaxed font-medium">{place.tagline}</p>

          {/* Best time to go */}
          <div className={`p-4 rounded-2xl border space-y-1 ${theme.border} ${theme.surface}`}>
            <div className="text-xs font-mono-tech uppercase tracking-wider flex items-center gap-1.5 font-semibold text-[var(--wt-accent-text)]">
              <Clock className="w-3.5 h-3.5" />
              Best time to go
            </div>
            <p className="text-sm">{place.bestTimeHint}</p>
          </div>

          {/* Don't leave without ordering */}
          <div className={`p-4 rounded-2xl border space-y-1 ${theme.border} ${theme.surface}`}>
            <div className="text-xs font-mono-tech uppercase tracking-wider flex items-center gap-1.5 font-semibold text-[var(--wt-accent-text)]">
              <UtensilsCrossed className="w-3.5 h-3.5" />
              Don’t leave without ordering
            </div>
            <p className="text-sm font-semibold">{place.bestOrder}</p>
          </div>

          {/* Budget Estimator */}
          <section className={`p-5 rounded-2xl border space-y-4 ${theme.border}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-base">
                <Wallet className="w-4 h-4 text-[#E05A47]" />
                Budget Estimator
              </div>
              <span className="text-xs font-mono-tech uppercase px-2.5 py-0.5 rounded-full bg-[var(--wt-accent-soft)] text-[var(--wt-accent-text)] font-bold">
                {place.budgetTier}
              </span>
            </div>

            {/* People */}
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

            {/* Time Spent */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold uppercase tracking-wider opacity-80">
                Time spent
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(DURATION_CONFIG) as DurationPreset[]).map((k) => {
                  const active = duration === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setDuration(k)}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-[#E05A47] text-white border-[#E05A47]'
                          : `${theme.border} hover:opacity-85`
                      }`}
                    >
                      <div className="text-xs font-bold">{DURATION_CONFIG[k].label}</div>
                      <div className="text-xs opacity-85">{DURATION_CONFIG[k].timeText}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Order Style */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold uppercase tracking-wider opacity-80">
                Order style
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(ORDER_CONFIG) as OrderIntensity[]).map((k) => {
                  const active = orderStyle === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setOrderStyle(k)}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-[#E05A47] text-white border-[#E05A47]'
                          : `${theme.border} hover:opacity-85`
                      }`}
                    >
                      <div className="text-xs font-bold">{ORDER_CONFIG[k].label}</div>
                      <div className="text-xs opacity-85">{ORDER_CONFIG[k].desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Estimated Total */}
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
                <div className={`text-xs ${theme.textMuted}`}>Per person</div>
                <div className="text-base font-bold font-mono-tech text-[var(--wt-accent-text)]">
                  {place.currencySymbol}
                  {estimate.perPerson.toLocaleString()}
                </div>
              </div>
            </div>
          </section>

          {/* Single Primary CTA */}
          <button
            type="button"
            onClick={() => onToggleOutingStop(place)}
            className={`w-full py-3.5 px-5 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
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
        </div>
      </aside>
    </div>
  );
};
