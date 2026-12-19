import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dices, Gem, MapPin, Sparkles, Star, X, ArrowRight } from 'lucide-react';
import { ScoredPlace } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  isSpinning: boolean;
  pick: ScoredPlace | null;
  theme: CityThemeConfig;
  onClose: () => void;
  onReroll: () => void;
  onOpenPlace: (place: ScoredPlace) => void;
}

export const SurpriseMeModal: React.FC<Props> = ({
  isOpen,
  isSpinning,
  pick,
  theme,
  onClose,
  onReroll,
  onOpenPlace,
}) => {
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
            role="dialog"
            aria-modal="true"
            aria-label="Surprise Me recommendation"
            initial={{ scale: 0.9, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 18, opacity: 0 }}
            transition={{ type: 'spring', damping: 24, stiffness: 260 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-md rounded-3xl border p-6 shadow-2xl overflow-hidden ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
          >
            <button
              type="button"
              aria-label="Close Surprise Me modal"
              onClick={onClose}
              className="absolute right-4 top-4 z-20 w-8 h-8 rounded-full bg-black/20 flex items-center justify-center hover:bg-black/35 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative z-10 pr-10 flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider opacity-75 mb-3">
              <Dices className={`w-4 h-4 ${theme.accentText}`} />
              Indecisive Mode · ≥3.0★ Guaranteed
            </div>

            {isSpinning || !pick ? (
              <div className="py-12 flex flex-col items-center justify-center text-center gap-4">
                <motion.div
                  animate={{ rotate: 360, scale: [1, 1.15, 1] }}
                  transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
                  className={`w-16 h-16 rounded-2xl ${theme.accentBg} flex items-center justify-center text-white shadow-lg`}
                >
                  <Sparkles className="w-8 h-8" />
                </motion.div>
                <div className="space-y-1">
                  <h3 className="text-xl font-extrabold">Reading the city pulse...</h3>
                  <p className={`text-xs ${theme.textMuted}`}>
                    Checking live weather, time-of-day & hidden gem index
                  </p>
                </div>
              </div>
            ) : (
              <motion.div
                key={pick.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-5"
              >
                <div className="relative rounded-2xl overflow-hidden text-white">
                  {pick.photoUrl && (
                    <img
                      src={pick.photoUrl}
                      alt={pick.name}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}
                  <div className={`relative z-10 p-5 bg-gradient-to-t from-black/90 via-black/50 to-black/30 space-y-3`}>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md text-xs font-bold border border-white/15">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {pick.rating.toFixed(1)}
                      </span>
                      {pick.isHiddenGem && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-slate-900 text-xs font-bold">
                          <Gem className="w-3 h-3 text-fuchsia-600" />
                          Hidden Gem
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="text-2xl font-extrabold leading-tight">{pick.name}</h3>
                      <p className="text-xs text-white/90 flex flex-wrap items-center gap-1.5 mt-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {pick.neighborhood}, {pick.city} · {pick.distanceKm} km ({pick.travelTimeText}) · ~{pick.currencySymbol}
                        {pick.avgCostPerPerson}/person
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium">{pick.tagline}</p>
                  <div className={`p-3 rounded-xl text-xs ${theme.accentSoft}`}>
                    <strong>Why Whereto picked this right now:</strong>{' '}
                    {pick.matchReasons.join(' · ')}
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={onReroll}
                    className={`px-4 py-3 rounded-2xl border font-semibold text-sm flex items-center gap-2 ${theme.border} hover:opacity-80`}
                  >
                    <Dices className="w-4 h-4" />
                    Spin Again
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPlace(pick);
                    }}
                    className={`flex-1 py-3 px-4 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2 ${theme.accentBg}`}
                  >
                    Open & Estimate Budget
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
