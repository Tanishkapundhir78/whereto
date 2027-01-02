import React, { useMemo, useState } from 'react';
import { Award, Search, Star, X } from 'lucide-react';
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

export const WorthItVerdictModal: React.FC<Props> = ({
  isOpen,
  cityName,
  places,
  theme,
  onClose,
  onSelectPlace,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return places.slice(0, 6);
    return places.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.neighborhood.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [places, query]);

  if (!isOpen) return null;

  const getVerdictLabel = (score: number) => {
    if (score >= 88) return { label: 'Absolutely Worth It', bg: 'var(--wt-sage)', text: 'var(--wt-sage-text)' };
    if (score >= 78) return { label: 'Worth Visiting', bg: 'var(--wt-powder)', text: 'var(--wt-powder-text)' };
    if (score >= 65) return { label: 'Depends on Your Preferences', bg: 'var(--wt-butter)', text: 'var(--wt-butter-text)' };
    return { label: 'Better Alternatives Available', bg: 'var(--wt-peach)', text: 'var(--wt-peach-text)' };
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1020]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Is It Worth It Verdict"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[var(--wt-radius-panel)] border p-6 shadow-2xl space-y-5 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--wt-accent-text)] font-bold flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              Signature Feature · {cityName}
            </div>
            <h2 className="font-editorial text-3xl mt-0.5">Is it worth visiting?</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Worth It modal"
            className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer ${theme.border}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className={`flex items-center gap-2 px-4 py-2.5 rounded-full border ${theme.border} ${theme.surface}`}>
          <Search className="w-4 h-4 opacity-60 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search a place in ${cityName} (e.g. Hawa Mahal, Amer Fort)...`}
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        <div className="space-y-3">
          {filtered.length === 0 ? (
            <p className={`text-sm p-4 text-center ${theme.textMuted}`}>
              No matching place found in {cityName}.
            </p>
          ) : (
            filtered.map((p) => {
              const score = p.worthItScore ?? p.intelligenceScore;
              const verdict = getVerdictLabel(score);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectPlace(p);
                  }}
                  className="w-full text-left p-4 rounded-2xl border flex items-center gap-4 hover:-translate-y-0.5 hover:shadow-md transition cursor-pointer"
                  style={{ backgroundColor: verdict.bg, borderColor: 'rgba(38,53,74,0.12)' }}
                >
                  <img
                    src={p.imageUrl || p.photoUrl}
                    alt={p.name}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[var(--wt-text)] truncate">{p.name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#26354A] text-[#FAF9F6] text-[11px] font-mono-tech font-bold shrink-0">
                        {score}/100
                      </span>
                    </div>
                    <div className="text-xs font-bold" style={{ color: verdict.text }}>
                      Verdict: {verdict.label}
                    </div>
                    <div className="text-xs text-[var(--wt-text-muted)] flex items-center gap-2">
                      <span className="inline-flex items-center gap-0.5">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        {p.rating.toFixed(1)}
                      </span>
                      <span>· ~{p.currencySymbol}{p.avgCostPerPerson}/person</span>
                      <span>· {p.distanceKm} km (straight-line)</span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
