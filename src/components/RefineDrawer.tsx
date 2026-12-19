import React from 'react';
import { SlidersHorizontal, Star, X } from 'lucide-react';
import { CityMeta, PlaceCategory } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  city: CityMeta;
  theme: CityThemeConfig;
  neighborhood: string;
  category: PlaceCategory | 'any';
  minRating: number;
  allAboveFour: boolean;
  onChangeNeighborhood: (val: string) => void;
  onChangeCategory: (val: PlaceCategory | 'any') => void;
  onChangeMinRating: (val: number) => void;
  onResetAll: () => void;
  onClose: () => void;
}

const CATEGORY_OPTIONS: { key: PlaceCategory | 'any'; label: string }[] = [
  { key: 'any', label: 'All Types' },
  { key: 'cafe', label: 'Cafes' },
  { key: 'rooftop', label: 'Rooftops' },
  { key: 'hidden-spot', label: 'Hidden Spots' },
  { key: 'bookstore', label: 'Bookstores' },
  { key: 'gallery', label: 'Art & Culture' },
  { key: 'viewpoint', label: 'Viewpoints' },
  { key: 'eatery', label: 'Eateries' },
  { key: 'nightlife', label: 'Nightlife' },
];

export const RefineDrawer: React.FC<Props> = ({
  isOpen,
  city,
  theme,
  neighborhood,
  category,
  minRating,
  allAboveFour,
  onChangeNeighborhood,
  onChangeCategory,
  onChangeMinRating,
  onResetAll,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#0B1020]/55 backdrop-blur-sm"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Refine places"
        className={`relative z-10 w-full max-w-sm h-full overflow-y-auto border-l p-6 space-y-6 shadow-2xl ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg">
            <SlidersHorizontal className="w-4 h-4 text-[#E05A47]" />
            Refine {city.name}
          </div>
          <button
            type="button"
            aria-label="Close refine drawer"
            onClick={onClose}
            className={`w-8 h-8 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Neighborhood / Area */}
        <div className="space-y-2">
          <label className="text-xs font-mono-tech uppercase tracking-wider font-semibold block">
            Area / Neighborhood
          </label>
          <select
            value={neighborhood}
            onChange={(e) => onChangeNeighborhood(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
          >
            <option value="any" className="text-slate-900">
              All {city.name} neighborhoods
            </option>
            {city.neighborhoods.map((n) => (
              <option key={n} value={n} className="text-slate-900">
                {n}
              </option>
            ))}
          </select>
        </div>

        {/* Place Type */}
        <div className="space-y-2">
          <div className="text-xs font-mono-tech uppercase tracking-wider font-semibold">
            Place Type
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_OPTIONS.map((c) => {
              const active = category === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => onChangeCategory(c.key)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-[#E05A47] text-white border-[#E05A47]'
                      : `${theme.border} hover:opacity-85`
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Rating Slider — automatically hidden when all city places are already above 4.0 */}
        {!allAboveFour && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono-tech uppercase tracking-wider font-semibold">
              <span>Minimum Rating</span>
              <span className="inline-flex items-center gap-1 text-[#E05A47]">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {minRating.toFixed(1)}+
              </span>
            </div>
            <input
              type="range"
              min={3.0}
              max={4.8}
              step={0.1}
              value={minRating}
              onChange={(e) => onChangeMinRating(Math.max(3.0, Number(e.target.value)))}
              className="w-full accent-[#E05A47]"
            />
          </div>
        )}

        <div className="pt-4 flex gap-3">
          <button
            type="button"
            onClick={() => {
              onResetAll();
              onClose();
            }}
            className={`flex-1 py-2.5 rounded-full border text-sm font-semibold ${theme.border} cursor-pointer`}
          >
            Reset All
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-full bg-[#E05A47] text-white text-sm font-bold cursor-pointer"
          >
            Apply
          </button>
        </div>
      </aside>
    </div>
  );
};
