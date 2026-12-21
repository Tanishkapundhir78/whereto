import React, { useState } from 'react';
import { BadgeCheck, Upload, X } from 'lucide-react';
import { CityMeta, PlaceCategory } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  city: CityMeta;
  theme: CityThemeConfig;
  onClose: () => void;
  onSubmitted: (placeName: string) => void;
}

export const LocalSubmitModal: React.FC<Props> = ({
  isOpen,
  city,
  theme,
  onClose,
  onSubmitted,
}) => {
  const [name, setName] = useState('');
  const [neighborhood, setNeighborhood] = useState(city.neighborhoods[0] || '');
  const [category, setCategory] = useState<PlaceCategory>('cafe');
  const [avgCost, setAvgCost] = useState('400');
  const [bestOrder, setBestOrder] = useState('');
  const [verifiedBy, setVerifiedBy] = useState('');
  const [note, setNote] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 720 / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setPhotoDataUrl(canvas.toDataURL('image/jpeg', 0.78));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !note.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/places/local-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          citySlug: city.slug,
          name,
          neighborhood,
          category,
          rating: 4.7,
          avgCostPerPerson: Number(avgCost) || 400,
          bestOrder: bestOrder || 'House Special',
          verifiedBy: verifiedBy || `${city.name} Local`,
          note,
          photoUrl: photoDataUrl || undefined,
        }),
      });
      if (res.ok) {
        const savedName = name.trim();
        setName('');
        setNote('');
        setPhotoDataUrl('');
        onSubmitted(savedName);
        onClose();
      }
    } finally {
      setSaving(false);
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
        aria-label="Submit Local-Verified Place"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[var(--wt-radius-panel)] border p-6 shadow-2xl space-y-4 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-emerald-600 flex items-center gap-1.5 font-bold">
              <BadgeCheck className="w-4 h-4" />
              Local-Verified Badge
            </div>
            <h2 className="font-editorial text-3xl mt-1">
              Verify a Spot in {city.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close local submit"
            onClick={onClose}
            className={`w-9 h-9 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Place name (e.g. Tapri Central)"
            className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
          />

          <div className="grid grid-cols-2 gap-2.5">
            <input
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="Neighborhood"
              className={`px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PlaceCategory)}
              className={`px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
            >
              <option value="cafe" className="text-slate-900">Cafe</option>
              <option value="rooftop" className="text-slate-900">Rooftop</option>
              <option value="eatery" className="text-slate-900">Eatery</option>
              <option value="bookstore" className="text-slate-900">Bookstore</option>
              <option value="gallery" className="text-slate-900">Art / Gallery</option>
              <option value="viewpoint" className="text-slate-900">Viewpoint</option>
              <option value="hidden-spot" className="text-slate-900">Hidden Spot</option>
              <option value="nightlife" className="text-slate-900">Nightlife</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="number"
              value={avgCost}
              onChange={(e) => setAvgCost(e.target.value)}
              placeholder={`Avg cost (${city.currencySymbol})`}
              className={`px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
            />
            <input
              value={verifiedBy}
              onChange={(e) => setVerifiedBy(e.target.value)}
              placeholder="Your name / neighborhood"
              className={`px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
            />
          </div>

          <input
            value={bestOrder}
            onChange={(e) => setBestOrder(e.target.value)}
            placeholder="Don't leave without ordering..."
            className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
          />

          <textarea
            required
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Short local note (e.g. 'Sit near the back window at 5 PM for great breeze')"
            className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
          />

          <label className={`flex items-center gap-3 p-3 rounded-xl border border-dashed cursor-pointer text-xs ${theme.border}`}>
            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            <Upload className="w-4 h-4 text-[#E05A47]" />
            <span>{photoDataUrl ? 'Local photo attached ✓' : 'Upload your own real photo (optional)'}</span>
          </label>

          <button
            type="submit"
            disabled={saving || !name.trim() || !note.trim()}
            className="w-full py-3 rounded-full bg-[#E05A47] hover:bg-[#c94836] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Verifying...' : 'Publish Local-Verified Spot'}
          </button>
        </form>
      </div>
    </div>
  );
};
