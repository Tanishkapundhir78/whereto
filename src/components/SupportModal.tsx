import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Mail,
  MessageSquareHeart,
  Send,
  Star,
  X,
} from 'lucide-react';
import { ContactMessage, FeedbackEntry, PublicUser } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  initialTab?: 'contact' | 'feedback' | 'faq';
  user: PublicUser | null;
  theme: CityThemeConfig;
  onClose: () => void;
}

export const SupportModal: React.FC<Props> = ({
  isOpen,
  initialTab = 'contact',
  user,
  theme,
  onClose,
}) => {
  const [tab, setTab] = useState<'contact' | 'feedback' | 'faq'>(initialTab);

  // Contact form
  const [cName, setCName] = useState(user?.name || '');
  const [cEmail, setCEmail] = useState(user?.email || '');
  const [cTopic, setCTopic] = useState<ContactMessage['topic']>('general');
  const [cMessage, setCMessage] = useState('');
  const [ticketId, setTicketId] = useState<string | null>(null);

  // Feedback form
  const [fName, setFName] = useState(user?.name || '');
  const [fRating, setFRating] = useState(5);
  const [fCategory, setFCategory] = useState<FeedbackEntry['category']>('experience');
  const [fMessage, setFMessage] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [recentFeedback, setRecentFeedback] = useState<FeedbackEntry[]>([]);
  const [avgFeedbackRating, setAvgFeedbackRating] = useState<number>(4.9);
  const [feedbackCount, setFeedbackCount] = useState<number>(0);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (user) {
      if (!cName) setCName(user.name);
      if (!cEmail) setCEmail(user.email);
      if (!fName) setFName(user.name);
    }
  }, [user]);

  const loadFeedback = async () => {
    try {
      const res = await fetch('/api/support/feedback');
      if (res.ok) {
        const data = (await res.json()) as {
          count: number;
          avgRating: number;
          recent: FeedbackEntry[];
        };
        setRecentFeedback(data.recent || []);
        setAvgFeedbackRating(data.avgRating);
        setFeedbackCount(data.count);
      }
    } catch {}
  };

  useEffect(() => {
    if (isOpen) {
      loadFeedback();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const submitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/support/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cName,
          email: cEmail,
          topic: cTopic,
          message: cMessage,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { ticket: ContactMessage };
        setTicketId(data.ticket.id);
        setCMessage('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/support/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fName || 'Explorer',
          rating: fRating,
          category: fCategory,
          message: fMessage,
        }),
      });
      if (res.ok) {
        setFeedbackSent(true);
        setFMessage('');
        loadFeedback();
      }
    } finally {
      setSubmitting(false);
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
        aria-label="Contact Us, Feedback and FAQ"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[var(--wt-radius-panel)] border p-6 shadow-2xl space-y-5 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--wt-accent-text)]">
              Whereto Community & Support
            </div>
            <h2 className="font-editorial text-3xl mt-1">
              We’d love to hear from you
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close support modal"
            onClick={onClose}
            className={`w-9 h-9 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className={`grid grid-cols-3 p-1 rounded-full border ${theme.border} ${theme.surface}`}>
          <button
            type="button"
            onClick={() => setTab('contact')}
            className={`py-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              tab === 'contact' ? 'bg-[#E05A47] text-white' : theme.textMuted
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Contact Us
          </button>
          <button
            type="button"
            onClick={() => setTab('feedback')}
            className={`py-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              tab === 'feedback' ? 'bg-[#E05A47] text-white' : theme.textMuted
            }`}
          >
            <MessageSquareHeart className="w-3.5 h-3.5" />
            Feedback
          </button>
          <button
            type="button"
            onClick={() => setTab('faq')}
            className={`py-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              tab === 'faq' ? 'bg-[#E05A47] text-white' : theme.textMuted
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            FAQ & Pledge
          </button>
        </div>

        {/* CONTACT US TAB */}
        {tab === 'contact' && (
          <div className="space-y-4">
            {ticketId && (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-bold">Message received!</div>
                  <div className="text-xs opacity-85">
                    Reference ID: <span className="font-mono-tech font-bold">{ticketId}</span>. Our team will get back to you soon.
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={submitContact} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="Your name"
                  className={`px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                />
                <input
                  required
                  type="email"
                  value={cEmail}
                  onChange={(e) => setCEmail(e.target.value)}
                  placeholder="Your email"
                  className={`px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                />
              </div>

              <select
                aria-label="Contact topic"
                value={cTopic}
                onChange={(e) => setCTopic(e.target.value as ContactMessage['topic'])}
                className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
              >
                <option value="general" className="text-slate-900">Topic: General Inquiry</option>
                <option value="city-request" className="text-slate-900">Topic: Request a New City / Neighborhood</option>
                <option value="bug" className="text-slate-900">Topic: Report an Issue / Wrong Info</option>
                <option value="partnership" className="text-slate-900">Topic: Cafe / Creator Partnership</option>
              </select>

              <textarea
                required
                rows={4}
                value={cMessage}
                onChange={(e) => setCMessage(e.target.value)}
                placeholder="Write your message, city suggestion, or partnership idea..."
                className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full bg-[#E05A47] hover:bg-[#c94836] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        )}

        {/* FEEDBACK TAB */}
        {tab === 'feedback' && (
          <div className="space-y-4">
            {feedbackSent && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Thank you! Your feedback has been saved and helps improve Whereto.
              </div>
            )}

            <form onSubmit={submitFeedback} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold">Rate your experience:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setFRating(n)}
                      aria-label={`Rate ${n} stars`}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          n <= fRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-400 opacity-50'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  value={fName}
                  onChange={(e) => setFName(e.target.value)}
                  placeholder="Your name (optional)"
                  className={`px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                />
                <select
                  aria-label="Feedback category"
                  value={fCategory}
                  onChange={(e) => setFCategory(e.target.value as FeedbackEntry['category'])}
                  className={`px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                >
                  <option value="experience" className="text-slate-900">App Experience</option>
                  <option value="vibe-galaxy" className="text-slate-900">Vibe Galaxy 3D</option>
                  <option value="places" className="text-slate-900">Places & Photos</option>
                  <option value="feature-idea" className="text-slate-900">Feature Idea</option>
                </select>
              </div>

              <textarea
                required
                rows={3}
                value={fMessage}
                onChange={(e) => setFMessage(e.target.value)}
                placeholder="What did you love, or what should we make even better?"
                className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
              />

              <button
                type="submit"
                disabled={submitting || !fMessage.trim()}
                className="w-full py-3 rounded-full bg-[#E05A47] hover:bg-[#c94836] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </form>

            {recentFeedback.length > 0 && (
              <div className={`pt-3 border-t space-y-2 ${theme.border}`}>
                <div className="text-xs font-mono-tech uppercase tracking-wider font-semibold">
                  Community Feedback ({feedbackCount} · Avg {avgFeedbackRating}★)
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {recentFeedback.map((fb) => (
                    <div
                      key={fb.id}
                      className={`p-3 rounded-xl border text-xs space-y-1 ${theme.border} ${theme.surface}`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span>{fb.name} · {fb.category}</span>
                        <span className="text-amber-500">{fb.rating}★</span>
                      </div>
                      <p className={theme.textMuted}>{fb.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* FAQ & PLEDGE TAB */}
        {tab === 'faq' && (
          <div className="space-y-3 text-sm">
            <div className={`p-4 rounded-2xl border space-y-1 ${theme.border} ${theme.surface}`}>
              <div className="font-bold">Why are all places 3.0★ or higher?</div>
              <p className={`text-xs leading-relaxed ${theme.textMuted}`}>
                Whereto enforces a strict ≥ 3.0★ quality floor across curated places, local-verified submissions, and live OpenStreetMap discoveries so low-rated spots never clutter your feed.
              </p>
            </div>
            <div className={`p-4 rounded-2xl border space-y-1 ${theme.border} ${theme.surface}`}>
              <div className="font-bold">How does Real-Time Weather Ranking work?</div>
              <p className={`text-xs leading-relaxed ${theme.textMuted}`}>
                We fetch live weather for your chosen city via Open-Meteo (no API key needed). When it rains or turns chilly, indoor cafes & book nooks move up automatically; at golden hour, rooftops and viewpoints rise.
              </p>
            </div>
            <div className={`p-4 rounded-2xl border space-y-1 ${theme.border} ${theme.surface}`}>
              <div className="font-bold">Do friends need an account to vote on outings?</div>
              <p className={`text-xs leading-relaxed ${theme.textMuted}`}>
                No! Group Vote links (`/?vote=...`) let anyone vote Yes/Maybe/No without signing in, while creating an account lets you save favorite places and sync your home city.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
