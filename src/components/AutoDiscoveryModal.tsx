import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe2, Radar, RefreshCw, Sparkles, Star, X } from 'lucide-react';
import { AutoDiscoveryStatus, CityMeta } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  status: AutoDiscoveryStatus | null;
  currentCity: CityMeta;
  theme: CityThemeConfig;
  onClose: () => void;
  onScanComplete: (newCitySlug?: string, message?: string) => void;
}

export const AutoDiscoveryModal: React.FC<Props> = ({
  isOpen,
  status,
  currentCity,
  theme,
  onClose,
  onScanComplete,
}) => {
  const [cityQuery, setCityQuery] = useState('');
  const [scanning, setScanning] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const runScan = async (customQuery?: string) => {
    setScanning(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/discovery/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          customQuery ? { cityQuery: customQuery } : { citySlug: currentCity.slug }
        ),
      });
      const data = (await res.json()) as {
        city: CityMeta | null;
        addedPlaces: unknown[];
        message: string;
      };
      setFeedback(data.message);
      onScanComplete(data.city?.slug, data.message);
      if (customQuery && data.city) {
        setCityQuery('');
      }
    } catch {
      setFeedback('Could not complete live scan right now.');
    } finally {
      setScanning(false);
    }
  };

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
            initial={{ scale: 0.94, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 14, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-3xl border p-6 shadow-2xl space-y-5 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider opacity-75">
                  <Radar className="w-4 h-4 text-emerald-500 animate-pulse" />
                  Automated Future-Place Pipeline
                </div>
                <h2 className="text-2xl font-extrabold mt-1">Auto-Discovery Radar</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-black/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className={`text-xs leading-relaxed ${theme.textMuted}`}>
              Whereto automatically scans live OpenStreetMap Overpass feeds & background discovery queues every{' '}
              <strong>{status?.intervalSeconds ?? 90}s</strong>. Any new cafe, rooftop, or hidden spot rated{' '}
              <strong>3.0★ or higher</strong> is auto-tagged for mood, weather & budget and added automatically—while anything under 3.0★ is filtered out.
            </p>

            {/* Explore / Auto-Add Any New City */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!cityQuery.trim()) return;
                runScan(cityQuery.trim());
              }}
              className={`p-4 rounded-2xl border space-y-2.5 ${theme.border}`}
            >
              <label className="text-xs font-bold flex items-center gap-1.5">
                <Globe2 className={`w-4 h-4 ${theme.accentText}`} />
                Auto-Discover Any New City in the World
              </label>
              <div className="flex gap-2">
                <input
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Try Udaipur, Seoul, Lisbon, Manali, London..."
                  className={`flex-1 px-3.5 py-2.5 rounded-xl border text-xs bg-transparent ${theme.border}`}
                />
                <button
                  type="submit"
                  disabled={scanning || !cityQuery.trim()}
                  className={`px-4 py-2.5 rounded-xl font-bold text-xs text-white ${theme.accentBg} disabled:opacity-50`}
                >
                  {scanning ? 'Scanning...' : 'Fetch & Add'}
                </button>
              </div>
            </form>

            {/* Instant Scan Current City */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-mono-tech">
                <div>Total Indexed (≥3.0★): <strong>{status?.totalPlaces ?? '—'}</strong></div>
                <div className={theme.textMuted}>
                  Auto-Added Spots: <strong>{status?.totalAutoAdded ?? 0}</strong>
                </div>
              </div>
              <button
                type="button"
                disabled={scanning}
                onClick={() => runScan()}
                className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${theme.border} hover:opacity-80`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
                Run Auto-Scan in {currentCity.name} Now
              </button>
            </div>

            {feedback && (
              <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${theme.accentSoft}`}>
                <Sparkles className="w-4 h-4 shrink-0" />
                {feedback}
              </div>
            )}

            {/* Recent Auto-Discoveries Log */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider opacity-75">
                Recently Auto-Added Spots
              </div>
              {status && status.recentDiscoveries.length > 0 ? (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {status.recentDiscoveries.map((entry) => (
                    <div
                      key={entry.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${theme.border}`}
                    >
                      <div>
                        <div className="font-bold">{entry.name}</div>
                        <div className={theme.textMuted}>
                          {entry.city} · {entry.category} · via {entry.source}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 font-bold font-mono-tech">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {entry.rating.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={`text-xs ${theme.textMuted}`}>
                  No auto-scans triggered yet—click “Run Auto-Scan” or search a new city above to watch new ≥3.0★ places stream in live!
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
