import React, { useState } from 'react';
import { Camera, Loader2, Sparkles, Star, Upload, X } from 'lucide-react';
import { CityMeta, MoodTag, ScoredPlace } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  city: CityMeta;
  theme: CityThemeConfig;
  onClose: () => void;
  onSelectPlace: (place: ScoredPlace) => void;
}

function analyzeImageVibe(file: File): Promise<{
  previewUrl: string;
  brightness: number;
  warmth: number;
  saturation: number;
  inferredMoods: MoodTag[];
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 48;
        canvas.height = 48;
        if (!ctx) {
          resolve({
            previewUrl: dataUrl,
            brightness: 0.5,
            warmth: 0.5,
            saturation: 0.4,
            inferredMoods: ['cozy', 'main-character'],
          });
          return;
        }
        ctx.drawImage(img, 0, 0, 48, 48);
        const pixels = ctx.getImageData(0, 0, 48, 48).data;
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let satSum = 0;
        const count = pixels.length / 4;

        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i] / 255;
          const g = pixels[i + 1] / 255;
          const b = pixels[i + 2] / 255;
          rSum += r;
          gSum += g;
          bSum += b;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          satSum += max === 0 ? 0 : (max - min) / max;
        }

        const rAvg = rSum / count;
        const gAvg = gSum / count;
        const bAvg = bSum / count;
        const brightness = (rAvg + gAvg + bAvg) / 3;
        const warmth = Math.max(0, Math.min(1, 0.5 + (rAvg - bAvg)));
        const saturation = satSum / count;

        const moods: MoodTag[] = [];
        if (brightness < 0.35) {
          moods.push('late-night', 'romantic');
        } else if (warmth > 0.56) {
          moods.push('main-character', 'cozy');
        } else if (saturation > 0.45) {
          moods.push('artsy', 'chill-social');
        } else {
          moods.push('deep-work', 'cozy');
        }

        resolve({
          previewUrl: dataUrl,
          brightness,
          warmth,
          saturation,
          inferredMoods: moods,
        });
      };
      img.onerror = reject;
      img.src = dataUrl;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const VibePhotoModal: React.FC<Props> = ({
  isOpen,
  city,
  theme,
  onClose,
  onSelectPlace,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [detectedMoods, setDetectedMoods] = useState<MoodTag[]>([]);
  const [analysisDisclosure, setAnalysisDisclosure] = useState<string | null>(null);
  const [matches, setMatches] = useState<ScoredPlace[]>([]);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    try {
      const analysis = await analyzeImageVibe(file);
      setPreviewUrl(analysis.previewUrl);
      const res = await fetch('/api/places/vibe-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          citySlug: city.slug,
          brightness: analysis.brightness,
          warmth: analysis.warmth,
          saturation: analysis.saturation,
          inferredMoods: analysis.inferredMoods,
        }),
      });
      const data = (await res.json()) as {
        detectedMoods: MoodTag[];
        analysisDisclosure?: string;
        places: ScoredPlace[];
      };
      setDetectedMoods(data.detectedMoods);
      setAnalysisDisclosure(data.analysisDisclosure || null);
      setMatches(data.places);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1020]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Vibe from a Photo"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[var(--wt-radius-panel)] border p-6 shadow-2xl space-y-5 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--wt-accent-text)] flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5" />
              Visual Vibe Matcher
            </div>
            <h2 className="font-editorial text-3xl mt-1">
              Find Places Matching a Photo
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close photo matcher"
            onClick={onClose}
            className={`w-9 h-9 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <label className={`block p-6 rounded-2xl border border-dashed text-center cursor-pointer transition hover:opacity-90 ${theme.border} ${theme.surface}`}>
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
          {previewUrl ? (
            <div className="space-y-3">
              <img
                src={previewUrl}
                alt="Uploaded vibe reference"
                className="mx-auto max-h-44 rounded-xl object-cover shadow"
              />
              <span className="text-xs font-semibold text-[var(--wt-accent-text)]">
                Tap to upload a different photo
              </span>
            </div>
          ) : (
            <div className="space-y-2 py-4">
              <Upload className="w-8 h-8 mx-auto text-[#E05A47]" />
              <div className="text-sm font-bold">
                Upload any aesthetic screenshot or photo
              </div>
              <p className={`text-xs ${theme.textMuted}`}>
                Whereto reads the lighting, warmth & color palette to return matching spots in {city.name}.
              </p>
            </div>
          )}
        </label>

        {loading && (
          <div className="py-6 flex items-center justify-center gap-2 text-sm">
            <Loader2 className="w-4 h-4 animate-spin text-[#E05A47]" />
            Reading visual palette...
          </div>
        )}

        {!loading && matches.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono-tech uppercase">
              <Sparkles className="w-3.5 h-3.5 text-[#E05A47]" />
              Detected vibes: {detectedMoods.join(', ')}
            </div>
            {analysisDisclosure && (
              <p className={`text-[11px] ${theme.textMuted}`}>{analysisDisclosure}</p>
            )}

            {matches.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onClose();
                  onSelectPlace(p);
                }}
                className={`w-full text-left p-3.5 rounded-2xl border flex items-center justify-between gap-3 hover:opacity-90 transition cursor-pointer ${theme.border} ${theme.surface}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {p.imageUrl && (
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-14 h-14 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">{p.name}</div>
                    <div className={`text-xs truncate ${theme.textMuted}`}>
                      {p.neighborhood} · {p.summaryReason}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold shrink-0">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {p.rating.toFixed(1)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
