import React, { useMemo, useState } from 'react';
import { Scale, Sparkles, Star, X } from 'lucide-react';
import { ScoredPlace } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  cityName: string;
  places: ScoredPlace[];
  theme: CityThemeConfig;
  onClose: () => void;
  onSelectPlace: (place: ScoredPlace) => void;
}

export const ComparePlacesModal: React.FC<Props> = ({
  isOpen,
  cityName,
  places,
  theme,
  onClose,
  onSelectPlace,
}) => {
  const defaultIds = useMemo(() => {
    const amer = places.find((p) => p.name.toLowerCase().includes('amer'));
    const nahar = places.find((p) => p.name.toLowerCase().includes('nahargarh'));
    if (amer && nahar) return [amer.id, nahar.id];
    return places.slice(0, 2).map((p) => p.id);
  }, [places]);

  const [idA, setIdA] = useState<string>(defaultIds[0] || '');
  const [idB, setIdB] = useState<string>(defaultIds[1] || '');
  const [idC, setIdC] = useState<string>('');

  if (!isOpen) return null;

  const placeA = places.find((p) => p.id === idA) || places[0];
  const placeB = places.find((p) => p.id === idB) || places[1] || places[0];
  const placeC = idC ? places.find((p) => p.id === idC) : undefined;
  const selected = [placeA, placeB, placeC].filter((p): p is ScoredPlace => Boolean(p));

  const verdict = useMemo(() => {
    if (selected.length < 2) return 'Pick at least two places to compare.';
    const bestWorth = [...selected].sort(
      (a, b) => (b.worthItScore ?? b.intelligenceScore) - (a.worthItScore ?? a.intelligenceScore)
    )[0];
    const cheapest = [...selected].sort((a, b) => a.avgCostPerPerson - b.avgCostPerPerson)[0];
    const closest = [...selected].sort((a, b) => a.distanceKm - b.distanceKm)[0];
    return `Choose ${bestWorth.name} for the highest Worth-It Score (${bestWorth.worthItScore ?? bestWorth.intelligenceScore}/100). Pick ${cheapest.name} for the lowest estimated cost (~${cheapest.currencySymbol}${cheapest.avgCostPerPerson}), or ${closest.name} if you want the shortest trip (${closest.distanceKm} km away, straight-line).`;
  }, [selected]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1020]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Compare Destinations"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[var(--wt-radius-panel)] border p-6 shadow-2xl space-y-5 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--wt-accent-text)] font-bold flex items-center gap-1.5">
              <Scale className="w-4 h-4" />
              Experience Comparison · {cityName}
            </div>
            <h2 className="font-editorial text-3xl mt-0.5">Compare destinations side by side</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer ${theme.border}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            aria-label="First place"
            value={placeA?.id || ''}
            onChange={(e) => setIdA(e.target.value)}
            className={`px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
          >
            {places.map((p) => (
              <option key={p.id} value={p.id} className="text-slate-900">
                {p.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Second place"
            value={placeB?.id || ''}
            onChange={(e) => setIdB(e.target.value)}
            className={`px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
          >
            {places.map((p) => (
              <option key={p.id} value={p.id} className="text-slate-900">
                {p.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Third place (optional)"
            value={idC}
            onChange={(e) => setIdC(e.target.value)}
            className={`px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
          >
            <option value="" className="text-slate-900">
              + Optional 3rd place
            </option>
            {places.map((p) => (
              <option key={p.id} value={p.id} className="text-slate-900">
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Side-by-Side Comparison Grid */}
        <div className={`grid grid-cols-1 ${selected.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-4`}>
          {selected.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border overflow-hidden flex flex-col justify-between"
              style={{ backgroundColor: 'var(--wt-warm-white)', borderColor: 'var(--wt-border)' }}
            >
              <div>
                <img
                  src={p.imageUrl || p.photoUrl}
                  alt={p.name}
                  className="w-full h-36 object-cover"
                />
                <div className="p-4 space-y-2.5 text-sm">
                  <div className="font-bold text-base leading-snug">{p.name}</div>
                  <div className="flex flex-wrap gap-2 text-xs font-mono-tech">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#26354A] text-[#FAF9F6] font-bold">
                      {p.worthItScore ?? p.intelligenceScore}/100 Worth-It
                    </span>
                    <span className="inline-flex items-center gap-0.5 font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {p.rating.toFixed(1)}
                    </span>
                  </div>
                  <dl className={`space-y-1.5 text-xs pt-2 border-t ${theme.border}`}>
                    <div className="flex justify-between gap-2">
                      <dt className={theme.textMuted}>Category</dt>
                      <dd className="font-semibold capitalize">{p.category.replace('-', ' ')}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className={theme.textMuted}>Est. Cost</dt>
                      <dd className="font-semibold font-mono-tech">~{p.currencySymbol}{p.avgCostPerPerson}/person</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className={theme.textMuted}>Distance</dt>
                      <dd className="font-semibold font-mono-tech">{p.distanceKm} km (straight-line)</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className={theme.textMuted}>Setting</dt>
                      <dd className="font-semibold capitalize">{p.inferredEnvironment}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className={theme.textMuted}>Hidden Gem?</dt>
                      <dd className="font-semibold">{p.isHiddenGem ? 'Yes' : 'Well-known'}</dd>
                    </div>
                    <div className="pt-1.5">
                      <dt className={theme.textMuted}>Best Time</dt>
                      <dd className="font-medium mt-0.5">{p.bestTimeHint}</dd>
                    </div>
                  </dl>
                </div>
              </div>
              <div className="p-3 pt-0">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectPlace(p);
                  }}
                  className="w-full py-2 rounded-full bg-[#26354A] text-[#FAF9F6] text-xs font-bold cursor-pointer"
                >
                  Open Details
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Data-Backed Verdict */}
        <div
          className="p-4 rounded-2xl border text-sm flex items-start gap-2.5"
          style={{
            backgroundColor: 'var(--wt-lavender)',
            borderColor: 'var(--wt-lavender-border)',
            color: 'var(--wt-lavender-text)',
          }}
        >
          <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
          <p>
            <strong>WhereTo Verdict:</strong> {verdict}
          </p>
        </div>
      </div>
    </div>
  );
};
