import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CloudSun,
  Coffee,
  Compass,
  Gem,
  MapPin,
  Mountain,
  Palette,
  Star,
  Sunset,
  Utensils,
  Wine,
} from 'lucide-react';
import { PlaceCategory, ScoredPlace } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  place: ScoredPlace;
  theme: CityThemeConfig;
  isHighlighted?: boolean;
  isSaved?: boolean;
  onToggleSave?: (place: ScoredPlace) => void;
  onOpenDetail: (place: ScoredPlace) => void;
}

export function getCategoryIcon(category: PlaceCategory, className = 'w-8 h-8') {
  switch (category) {
    case 'cafe':
      return <Coffee className={className} />;
    case 'rooftop':
      return <Sunset className={className} />;
    case 'gallery':
      return <Palette className={className} />;
    case 'bookstore':
      return <BookOpen className={className} />;
    case 'viewpoint':
      return <Mountain className={className} />;
    case 'eatery':
      return <Utensils className={className} />;
    case 'nightlife':
      return <Wine className={className} />;
    default:
      return <Compass className={className} />;
  }
}

function getCategoryAccent(category: PlaceCategory) {
  switch (category) {
    case 'cafe':
    case 'bookstore':
      return {
        bg: 'var(--wt-peach)',
        border: 'var(--wt-peach-border)',
        text: 'var(--wt-peach-text)',
      };
    case 'hidden-spot':
      return {
        bg: 'var(--wt-sage)',
        border: 'var(--wt-sage-border)',
        text: 'var(--wt-sage-text)',
      };
    case 'gallery':
    case 'nightlife':
      return {
        bg: 'var(--wt-lavender)',
        border: 'var(--wt-lavender-border)',
        text: 'var(--wt-lavender-text)',
      };
    case 'viewpoint':
      return {
        bg: 'var(--wt-powder)',
        border: 'var(--wt-powder-border)',
        text: 'var(--wt-powder-text)',
      };
    default:
      return {
        bg: 'var(--wt-rose)',
        border: 'var(--wt-rose-border)',
        text: 'var(--wt-rose-text)',
      };
  }
}

export const PlaceCard: React.FC<Props> = ({
  place,
  theme,
  isHighlighted = false,
  isSaved = false,
  onToggleSave,
  onOpenDetail,
}) => {
  const catTone = getCategoryAccent(place.category);
  const src = place.imageUrl || place.photoUrl || '';
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(!src);

  useEffect(() => {
    setImgError(!src);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [src]);

  return (
    <article
      id={`place-card-${place.id}`}
      tabIndex={0}
      role="button"
      onClick={() => onOpenDetail(place)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenDetail(place);
        }
      }}
      style={{
        backgroundColor: 'var(--wt-warm-white)',
        borderColor: isHighlighted ? 'var(--wt-terracotta)' : catTone.border,
      }}
      className={`group relative cursor-pointer border overflow-hidden flex flex-col justify-between transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${theme.cardRadius} ${
        isHighlighted
          ? 'ring-2 ring-[#C97860] shadow-[0_18px_40px_rgba(38,53,74,0.18)] -translate-y-1'
          : 'hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(38,53,74,0.12)]'
      }`}
    >
      <div>
        {/* Fixed 16:10 Image with Shimmer & Category Fallback */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-[#EFE4D6] via-[#E5CFC2] to-[#D9B6A8]">
          {!imgLoaded && !imgError && (
            <div className="absolute inset-0 bg-gradient-to-br from-[#F2E7D8] to-[#DFC4B4] animate-pulse" />
          )}

          {!imgError && src ? (
            <img
              ref={imgRef}
              src={src}
              alt={place.name}
              loading="lazy"
              decoding="async"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#FAF5ED]/80 gap-2">
              {getCategoryIcon(place.category, 'w-9 h-9 text-[#E05A47]')}
              <span className="text-xs font-mono-tech uppercase tracking-widest opacity-75">
                {place.category.replace('-', ' ')}
              </span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />

          {/* Top badges: Rating + Save button */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#0B1020]/82 text-[#FAF5ED] backdrop-blur-md">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {place.rating.toFixed(1)}
            </span>

            <div className="flex items-center gap-1.5">
              {place.isHiddenGem && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#FAF5ED] text-[#0B1020] shadow-sm">
                  <Gem className="w-3 h-3 text-[#C026D3]" />
                  Gem
                </span>
              )}
              {onToggleSave && (
                <button
                  type="button"
                  aria-label={isSaved ? 'Remove from saved places' : 'Save place'}
                  title={isSaved ? 'Saved' : 'Save place'}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSave(place);
                  }}
                  className="w-8 h-8 rounded-full bg-[#0B1020]/75 hover:bg-[#0B1020] text-white flex items-center justify-center backdrop-blur-md transition cursor-pointer"
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#E05A47] text-[#E05A47]' : ''}`}
                  />
                </button>
              )}
            </div>
          </div>

          {/* Bottom image overlay: Category + Worth-It Score */}
          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-mono-tech">
            <span
              className="px-2.5 py-0.5 rounded-full uppercase tracking-wide font-bold shadow-sm"
              style={{ backgroundColor: catTone.bg, color: catTone.text }}
            >
              {place.worthItLabel || place.category.replace('-', ' ')}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#26354A] text-[#FAF9F6] font-bold">
              {place.worthItScore ?? place.intelligenceScore}/100 Worth-It
            </span>
          </div>
        </div>

        {/* Clean Editorial Body */}
        <div className="p-4 sm:p-5 space-y-2.5">
          <div>
            <h3 className={`text-lg font-bold leading-snug line-clamp-1 ${theme.textPrimary}`}>
              {place.name}
            </h3>
            <p className={`text-xs mt-0.5 flex items-center gap-1 ${theme.textMuted}`}>
              <MapPin className="w-3.5 h-3.5 text-[#C97860] shrink-0" />
              <span className="truncate">{place.neighborhood}</span>
              <span>·</span>
              <span
                className="shrink-0 font-mono-tech"
                title="Straight-line Haversine distance from your selected origin"
              >
                {place.distanceDisplayText || `${place.distanceKm} km away`} (straight-line)
              </span>
            </p>
          </div>

          <p className={`text-sm font-medium leading-snug line-clamp-1 ${theme.accentText}`}>
            {place.summaryReason}
          </p>

          {/* Vibe Tags + Weather Suitability */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {place.moods.slice(0, 2).map((m) => (
              <span
                key={m}
                className={`px-2 py-0.5 rounded-full border text-[11px] font-medium capitalize ${theme.border} ${theme.textMuted}`}
              >
                {m.replace('-', ' ')}
              </span>
            ))}
            {place.isWeatherIdeal && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                <CloudSun className="w-3 h-3" />
                Weather fit
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Consistent Card Footer with Subtle Category Tint */}
      <div
        className="px-4 sm:px-5 py-3 border-t flex items-center justify-between gap-2 text-sm"
        style={{ backgroundColor: catTone.bg, borderColor: catTone.border }}
      >
        <span className="font-bold text-[var(--wt-text)] shrink-0">
          ~{place.currencySymbol}
          {place.avgCostPerPerson}
          <span className="font-normal text-xs opacity-75"> / person</span>
        </span>
        <span
          className="inline-flex items-center gap-1 text-xs font-bold group-hover:translate-x-0.5 transition-transform"
          style={{ color: catTone.text }}
        >
          View Details
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </article>
  );
};
