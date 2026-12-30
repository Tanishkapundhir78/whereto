import React from 'react';
import { Camera, Coffee, Gem, Heart, Leaf, Sparkles } from 'lucide-react';
import { ScoredPlace, VibeEnginePick, VibeEngineResponse } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  engine: VibeEngineResponse | null;
  loading: boolean;
  theme: CityThemeConfig;
  onSelectPlace: (place: ScoredPlace) => void;
}

function getSlotIcon(slot: VibeEnginePick['slot']) {
  switch (slot) {
    case 'peaceful':
      return <Leaf className="w-3.5 h-3.5 text-emerald-600" />;
    case 'romantic':
      return <Heart className="w-3.5 h-3.5 text-rose-500" />;
    case 'food':
      return <Coffee className="w-3.5 h-3.5 text-amber-600" />;
    case 'photography':
      return <Camera className="w-3.5 h-3.5 text-sky-600" />;
    default:
      return <Gem className="w-3.5 h-3.5 text-fuchsia-600" />;
  }
}

function getSlotPalette(slot: VibeEnginePick['slot']) {
  switch (slot) {
    case 'peaceful':
      return { bg: 'var(--wt-sage)', border: 'var(--wt-sage-border)', text: 'var(--wt-sage-text)' };
    case 'romantic':
      return { bg: 'var(--wt-rose)', border: 'var(--wt-rose-border)', text: 'var(--wt-rose-text)' };
    case 'food':
      return { bg: 'var(--wt-peach)', border: 'var(--wt-peach-border)', text: 'var(--wt-peach-text)' };
    case 'photography':
      return { bg: 'var(--wt-powder)', border: 'var(--wt-powder-border)', text: 'var(--wt-powder-text)' };
    default:
      return { bg: 'var(--wt-butter)', border: 'var(--wt-butter-border)', text: 'var(--wt-butter-text)' };
  }
}

export const VibeEngineStrip: React.FC<Props> = ({
  engine,
  loading,
  theme,
  onSelectPlace,
}) => {
  if (loading && !engine) {
    return (
      <section className={`rounded-[var(--wt-radius-panel)] border p-5 animate-pulse ${theme.surface} ${theme.border}`}>
        <div className="h-5 w-56 rounded bg-black/10 mb-3" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-32 rounded-2xl bg-black/10" />
          ))}
        </div>
      </section>
    );
  }

  if (!engine || engine.picks.length === 0) return null;

  return (
    <section
      aria-label="Real-Time Vibe Engine"
      className="rounded-[var(--wt-radius-panel)] border p-5 sm:p-6 space-y-4 shadow-sm"
      style={{
        backgroundColor: 'var(--wt-lavender)',
        borderColor: 'var(--wt-lavender-border)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div
            className="text-xs font-mono-tech uppercase tracking-wider flex items-center gap-1.5 font-bold"
            style={{ color: 'var(--wt-lavender-text)' }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Real-Time Vibe Engine · Transparent Scoring
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl mt-0.5 text-[var(--wt-text)]">{engine.headline}</h2>
        </div>
        <div className="text-xs opacity-80 text-[var(--wt-text)]">{engine.contextSummary}</div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {engine.picks.map((pick) => {
          const pal = getSlotPalette(pick.slot);
          return (
            <button
              key={`${pick.slot}-${pick.place.id}`}
              type="button"
              onClick={() => onSelectPlace(pick.place)}
              style={{
                backgroundColor: pal.bg,
                borderColor: pal.border,
              }}
              className="text-left p-3.5 rounded-2xl border flex flex-col justify-between gap-2.5 cursor-pointer transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: pal.text }}
                  >
                    {getSlotIcon(pick.slot)}
                    {pick.title.replace('Best ', '')}
                  </span>
                  <span className="text-[11px] font-mono-tech font-bold px-1.5 py-0.5 rounded bg-[#26354A] text-[#FAF9F6]">
                    {pick.place.intelligenceScore}%
                  </span>
                </div>
                <div className="font-bold text-sm line-clamp-1 text-[var(--wt-text)]">{pick.place.name}</div>
                <p className="text-xs leading-relaxed line-clamp-3 text-[var(--wt-text-muted)]">
                  {pick.whySelected}
                </p>
              </div>
              <div
                className="pt-2 border-t flex items-center justify-between text-[11px] font-mono-tech text-[var(--wt-text-muted)]"
                style={{ borderColor: pal.border }}
              >
                <span>
                  {pick.place.currencySymbol}
                  {pick.place.avgCostPerPerson}
                </span>
                <span>{pick.place.distanceKm} km</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
