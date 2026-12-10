import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  Gem,
  MapPin,
  Plus,
  Check,
  Sparkles,
  Star,
  ArrowUpRight,
} from 'lucide-react';
import { ScoredPlace } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  place: ScoredPlace;
  theme: CityThemeConfig;
  index: number;
  isSelectedForOuting: boolean;
  onOpenDetail: (place: ScoredPlace) => void;
  onToggleOutingStop: (place: ScoredPlace) => void;
}

const CATEGORY_EMOJI: Record<string, string> = {
  cafe: '☕',
  rooftop: '🌅',
  gallery: '🎨',
  'hidden-spot': '🗝️',
  eatery: '🍽️',
  bookstore: '📚',
  viewpoint: '🏔️',
  nightlife: '🍸',
};

export const PlaceCard: React.FC<Props> = ({
  place,
  theme,
  index,
  isSelectedForOuting,
  onOpenDetail,
  onToggleOutingStop,
}) => {
  const [imgError, setImgError] = useState(false);

  const isFeaturedArch =
    (theme.layoutMode === 'editorial-arch' || theme.layoutMode === 'magazine-atelier') &&
    index === 0;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.38, delay: Math.min(index * 0.04, 0.24) }}
      whileHover={{ y: -6 }}
      onClick={() => onOpenDetail(place)}
      className={`group relative cursor-pointer border overflow-hidden transition-all duration-300 ${theme.surfaceElevated} ${theme.border} ${theme.cardRadius} ${
        isFeaturedArch ? 'md:col-span-2' : ''
      } ${
        theme.isDark
          ? 'hover:border-white/30 hover:shadow-[0_24px_60px_rgba(0,0,0,0.55)]'
          : 'hover:shadow-[0_28px_56px_rgba(24,16,16,0.1)]'
      }`}
    >
      {/* Editorial Photo Visual Header */}
      <div
        className={`relative ${
          isFeaturedArch ? 'h-64' : 'h-56'
        } w-full bg-gradient-to-br ${place.accentGradient} overflow-hidden`}
      >
        {place.photoUrl && !imgError && (
          <img
            src={place.photoUrl}
            alt={place.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        )}

        {/* Cinematic Vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/15" />

        {/* Top Badges */}
        <div className="relative z-10 p-4 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-black/60 text-white backdrop-blur-md border border-white/15">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {place.rating.toFixed(1)}
            </span>

            {place.isHiddenGem && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/95 text-slate-950 shadow-sm">
                <Gem className="w-3 h-3 text-fuchsia-600" />
                Hidden Gem
              </span>
            )}

            {place.isNewDiscovery && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-400 text-slate-950 shadow-sm">
                <Sparkles className="w-3 h-3" />
                LIVE FIND
              </span>
            )}
          </div>

          <span className="px-2.5 py-1 rounded-full text-[11px] font-mono-tech font-semibold bg-black/60 text-white backdrop-blur-md border border-white/15">
            {place.intelligenceScore}% match
          </span>
        </div>

        {/* Bottom Caption Overlay */}
        <div className="absolute inset-x-0 bottom-0 z-10 p-4 sm:p-5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] text-white/80 font-mono-tech uppercase tracking-widest mb-1">
              <span>{CATEGORY_EMOJI[place.category] || '📍'}</span>
              <span>{place.category.replace('-', ' ')}</span>
              <span>·</span>
              <span>{place.distanceKm} km</span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white leading-tight truncate drop-shadow-sm">
              {place.name}
            </h3>
          </div>

          <span className="shrink-0 px-3 py-1 rounded-full bg-white/95 text-slate-950 text-xs font-extrabold shadow-md">
            ~{place.currencySymbol}
            {place.avgCostPerPerson}
          </span>
        </div>
      </div>

      {/* Editorial Card Body */}
      <div className="p-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className={`text-xs flex items-center gap-1.5 truncate ${theme.textMuted}`}>
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate font-medium">{place.neighborhood}</span>
            <span>·</span>
            <Clock className="w-3 h-3 shrink-0" />
            <span className={place.isOpenNowLikely ? 'text-emerald-500 font-semibold' : ''}>
              {place.isOpenNowLikely ? 'Prime now' : 'Off-peak'}
            </span>
          </p>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleOutingStop(place);
            }}
            title={isSelectedForOuting ? 'Remove from outing' : 'Add to outing'}
            className={`shrink-0 w-8 h-8 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
              isSelectedForOuting
                ? 'bg-emerald-500 border-emerald-500 text-white'
                : `${theme.border} ${theme.textPrimary} hover:scale-105`
            }`}
          >
            {isSelectedForOuting ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          </button>
        </div>

        <p className={`text-sm leading-relaxed line-clamp-2 ${theme.textPrimary}`}>
          {place.tagline}
        </p>

        <div className={`px-3 py-2 rounded-xl text-xs flex items-center gap-2 ${theme.accentSoft}`}>
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span className="font-medium truncate">
            {place.matchReasons[0] || place.vibeCheck}
          </span>
        </div>

        <div className={`pt-2.5 border-t flex items-center justify-between text-xs ${theme.border}`}>
          <span className={`truncate max-w-[66%] ${theme.textMuted}`}>
            <strong className={theme.textPrimary}>Try:</strong> {place.bestOrder}
          </span>
          <span className={`inline-flex items-center gap-1 font-bold ${theme.accentText}`}>
            Budget Split
            <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </span>
        </div>
      </div>
    </motion.article>
  );
};
