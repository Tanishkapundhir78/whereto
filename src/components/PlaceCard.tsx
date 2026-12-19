import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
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

export const PlaceCard: React.FC<Props> = ({
  place,
  theme,
  isHighlighted = false,
  onOpenDetail,
}) => {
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
      className={`group relative cursor-pointer border overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${theme.surfaceElevated} ${theme.border} ${theme.cardRadius} ${
        isHighlighted
          ? 'ring-2 ring-[#E05A47] shadow-[0_18px_40px_rgba(224,90,71,0.22)] -translate-y-1'
          : 'hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(11,16,32,0.12)]'
      }`}
    >
      {/* Fixed 16:10 Aspect Ratio Photo with Blurred Placeholder & Branded Category Fallback */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-[#EFE4D6] via-[#E5CFC2] to-[#D9B6A8]">
        {/* Blurred shimmer placeholder while image loads */}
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
            className={`w-full h-full object-cover transition-all duration-300 group-hover:scale-[1.03] ${
              imgLoaded ? 'opacity-100 blur-0' : 'opacity-100'
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[#FAF5ED]/80 gap-2">
            {getCategoryIcon(place.category, 'w-9 h-9 text-[#E05A47]')}
            <span className="text-xs font-mono-tech uppercase tracking-widest opacity-75">
              {place.category.replace('-', ' ')}
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

        {/* Maximum 2 Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#0B1020]/80 text-[#FAF5ED] backdrop-blur-md">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            {place.rating.toFixed(1)}
          </span>

          {place.isHiddenGem ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#FAF5ED] text-[#0B1020] shadow-sm">
              <Gem className="w-3 h-3 text-[#C026D3]" />
              {place.intelligenceScore}% match
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-full text-xs font-mono-tech font-semibold bg-[#0B1020]/80 text-[#FAF5ED] backdrop-blur-md">
              {place.intelligenceScore}% match
            </span>
          )}
        </div>
      </div>

      {/* Disciplined Card Body: Name, One-Line Reason, Price, Distance (>= 14px AA contrast) */}
      <div className="p-4 sm:p-5 space-y-2.5">
        <h3 className={`text-lg font-bold leading-snug line-clamp-1 ${theme.textPrimary}`}>
          {place.name}
        </h3>

        <p className={`text-sm font-medium leading-snug line-clamp-1 ${theme.accentText}`}>
          {place.summaryReason}
        </p>

        <div className={`pt-2 border-t flex items-center justify-between gap-2 text-sm ${theme.border} ${theme.textMuted}`}>
          <span className="font-semibold text-[var(--wt-text)] shrink-0">
            ~{place.currencySymbol}
            {place.avgCostPerPerson}
            <span className={`font-normal ${theme.textMuted}`}> / person</span>
          </span>

          <span
            title={`${place.distanceKm} km ${place.distanceFromLabel} (${place.travelTimeText})`}
            className="inline-flex items-center gap-1 font-medium truncate"
          >
            <MapPin className="w-3.5 h-3.5 shrink-0 text-[#E05A47]" />
            <span className="truncate">
              ~{place.distanceKm} km · {place.distanceFromLabel.replace(/^from /, '')}
            </span>
          </span>
        </div>
      </div>
    </article>
  );
};
