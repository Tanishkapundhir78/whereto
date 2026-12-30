import React, { useEffect, useState } from 'react';
import { BadgeCheck, Check, Flag, ShieldAlert, Upload, X } from 'lucide-react';
import { CityMeta, LocalSubmission, PlaceCategory } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  city: CityMeta;
  authToken: string | null;
  theme: CityThemeConfig;
  onClose: () => void;
  onSubmitted: (placeName: string) => void;
  onRequireAuth: () => void;
}

export const LocalSubmitModal: React.FC<Props> = ({
  isOpen,
  city,
  authToken,
  theme,
  onClose,
  onSubmitted,
  onRequireAuth,
}) => {
  const [tab, setTab] = useState<'submit' | 'review'>('submit');
  const [name, setName] = useState('');
  const [neighborhood, setNeighborhood] = useState(city.neighborhoods[0] || '');
  const [category, setCategory] = useState<PlaceCategory>('cafe');
  const [avgCost, setAvgCost] = useState('400');
  const [bestOrder, setBestOrder] = useState('');
  const [verifiedBy, setVerifiedBy] = useState('');
  const [note, setNote] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const [submissions, setSubmissions] = useState<LocalSubmission[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadSubmissions = async () => {
    try {
      const res = await fetch(`/api/local-lens?citySlug=${encodeURIComponent(city.slug)}`);
      if (res.ok) {
        const data = (await res.json()) as { submissions: LocalSubmission[] };
        setSubmissions(data.submissions || []);
      }
    } catch {}
  };

  useEffect(() => {
    if (isOpen) {
      loadSubmissions();
      setStatusMsg(null);
    }
  }, [isOpen, city.slug]);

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
    setStatusMsg(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/local-lens/submit', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          citySlug: city.slug,
          name,
          neighborhood,
          category,
          avgCostPerPerson: Number(avgCost) || 400,
          bestOrder: bestOrder || 'House Special',
          submittedBy: verifiedBy || `${city.name} Local`,
          description: note,
          photoUrl: photoDataUrl || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const savedName = name.trim();
        setName('');
        setNote('');
        setPhotoDataUrl('');
        setStatusMsg(data.message || 'Submitted to moderation queue!');
        await loadSubmissions();
        onSubmitted(savedName);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleModerate = async (id: string, decision: 'approved' | 'rejected') => {
    if (!authToken) {
      onRequireAuth();
      return;
    }
    const res = await fetch(`/api/local-lens/${encodeURIComponent(id)}/moderate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ decision }),
    });
    if (res.ok) {
      await loadSubmissions();
      onSubmitted('Moderation update');
    }
  };

  const handleReport = async (id: string) => {
    const reason = window.prompt('What looks inaccurate about this spot?');
    if (!reason?.trim()) return;
    await fetch(`/api/local-lens/${encodeURIComponent(id)}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    await loadSubmissions();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1020]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Local Lens Community Discovery"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[var(--wt-radius-panel)] border p-6 shadow-2xl space-y-4 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-emerald-600 flex items-center gap-1.5 font-bold">
              <BadgeCheck className="w-4 h-4" />
              Local Lens · Moderated Community Discovery
            </div>
            <h2 className="font-editorial text-3xl mt-1">
              Local Lens in {city.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close local lens"
            onClick={onClose}
            className={`w-9 h-9 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className={`grid grid-cols-2 p-1 rounded-full border ${theme.border} ${theme.surface}`}>
          <button
            type="button"
            onClick={() => setTab('submit')}
            className={`py-1.5 rounded-full text-xs font-bold cursor-pointer ${
              tab === 'submit' ? 'bg-[#E05A47] text-white' : theme.textMuted
            }`}
          >
            Submit Hidden Gem
          </button>
          <button
            type="button"
            onClick={() => setTab('review')}
            className={`py-1.5 rounded-full text-xs font-bold cursor-pointer ${
              tab === 'review' ? 'bg-[#E05A47] text-white' : theme.textMuted
            }`}
          >
            Moderation Queue ({submissions.length})
          </button>
        </div>

        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/12 border border-emerald-500/35 text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
            {statusMsg}
          </div>
        )}

        {tab === 'submit' ? (
          <form onSubmit={handleSubmit} className="space-y-3">
            <p className={`text-xs ${theme.textMuted}`}>
              New spots enter moderation as <strong>Pending Review</strong> — unverified places are never marked verified automatically.
            </p>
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
                placeholder={`Est. cost (${city.currencySymbol})`}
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
              placeholder="Honest local note (atmosphere, seating, quiet hours)"
              className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
            />

            <label className={`flex items-center gap-3 p-3 rounded-xl border border-dashed cursor-pointer text-xs ${theme.border}`}>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              <Upload className="w-4 h-4 text-[#E05A47]" />
              <span>{photoDataUrl ? 'Local photo attached ✓' : 'Attach your own photo (optional)'}</span>
            </label>

            <button
              type="submit"
              disabled={saving || !name.trim() || !note.trim()}
              className="w-full py-3 rounded-full bg-[#E05A47] hover:bg-[#c94836] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Submitting...' : 'Submit for Local Verification'}
            </button>
          </form>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {submissions.length === 0 ? (
              <p className={`text-sm p-4 rounded-2xl border border-dashed ${theme.border} ${theme.textMuted}`}>
                No pending or recent Local Lens submissions for {city.name} yet.
              </p>
            ) : (
              submissions.map((sub) => (
                <div key={sub.id} className={`p-4 rounded-2xl border space-y-2 ${theme.border} ${theme.surface}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{sub.name}</div>
                      <div className={`text-xs ${theme.textMuted}`}>
                        {sub.neighborhood} · By {sub.submittedBy} · ~{city.currencySymbol}
                        {sub.avgCostPerPerson}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                        sub.status === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-700'
                          : sub.status === 'rejected'
                            ? 'bg-rose-500/15 text-rose-600'
                            : 'bg-amber-500/15 text-amber-700'
                      }`}
                    >
                      {sub.status}
                    </span>
                  </div>
                  <p className="text-xs">{sub.description}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {sub.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleModerate(sub.id, 'approved')}
                          className="px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" /> Verify & Publish
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerate(sub.id, 'rejected')}
                          className="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <ShieldAlert className="w-3 h-3" /> Reject
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleReport(sub.id)}
                      className={`px-3 py-1 rounded-full border text-xs font-semibold flex items-center gap-1 cursor-pointer ${theme.border}`}
                    >
                      <Flag className="w-3 h-3" /> Report Issue ({sub.reports.length})
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
