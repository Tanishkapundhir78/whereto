import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Mail,
  Send,
  Shield,
  Sparkles,
} from 'lucide-react';
import { PublicUser } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';
import { FooterInfoPage } from './Footer';

interface Props {
  page: FooterInfoPage;
  user: PublicUser | null;
  theme: CityThemeConfig;
  onBack: () => void;
  onNavigate: (page: FooterInfoPage) => void;
}

export const InfoPagesView: React.FC<Props> = ({
  page,
  user,
  theme,
  onBack,
  onNavigate,
}) => {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [topic, setTopic] = useState<'general' | 'city-request' | 'bug' | 'partnership'>('general');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setTicketId(null);
    if (!name.trim() || !email.includes('@') || !message.trim()) {
      setError('Please enter your name, a valid email address, and your message.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/support/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, topic, message }),
      });
      const data = (await res.json()) as { ticket?: { id: string }; error?: string };
      if (!res.ok || !data.ticket) {
        setError(data.error || 'Could not submit your message. Please try again.');
        return;
      }
      setTicketId(data.ticket.id);
      setMessage('');
    } catch {
      setError('Network error while contacting server. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-bold cursor-pointer ${theme.surfaceElevated} ${theme.border}`}
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Explore
        </button>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(['about', 'contact', 'privacy', 'terms'] as FooterInfoPage[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onNavigate(p)}
              className={`px-3.5 py-1.5 rounded-full border font-semibold capitalize cursor-pointer ${
                page === p
                  ? 'bg-[#26354A] text-[#FAF9F6] border-[#26354A]'
                  : `${theme.border} ${theme.surfaceElevated}`
              }`}
            >
              {p === 'about'
                ? 'About Us'
                : p === 'contact'
                  ? 'Contact Us'
                  : p === 'privacy'
                    ? 'Privacy'
                    : 'Terms'}
            </button>
          ))}
        </div>
      </div>

      {page === 'about' && (
        <article className={`rounded-[var(--wt-radius-panel)] border p-6 sm:p-10 space-y-6 ${theme.surfaceElevated} ${theme.border}`}>
          <div className="space-y-2">
            <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--wt-accent-text)] font-bold flex items-center gap-1.5">
              <Compass className="w-4 h-4" />
              About WhereTo
            </div>
            <h1 className="font-editorial text-4xl sm:text-5xl">
              Helping you decide where to go, right now.
            </h1>
          </div>

          <p className={`text-base leading-relaxed ${theme.textMuted}`}>
            WhereTo is a real-time local-experience discovery platform built around a simple
            everyday question: <em>“Given my current location, mood, budget, available time, and
            weather, what should I do right now?”</em>
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              className="p-5 rounded-2xl border space-y-2"
              style={{ backgroundColor: 'var(--wt-sage)', borderColor: 'var(--wt-sage-border)' }}
            >
              <h2 className="font-bold text-base" style={{ color: 'var(--wt-sage-text)' }}>
                The Problem We Solve
              </h2>
              <p className="text-sm leading-relaxed">
                Generic map lists treat every hour and mood the same. WhereTo narrows choices down
                to verified 3.0★+ spots that actually fit the moment—quiet reading cafés when it
                rains, scenic terraces before sunset, and pocket-friendly spots when you want to
                keep costs low.
              </p>
            </div>

            <div
              className="p-5 rounded-2xl border space-y-2"
              style={{ backgroundColor: 'var(--wt-lavender)', borderColor: 'var(--wt-lavender-border)' }}
            >
              <h2 className="font-bold text-base" style={{ color: 'var(--wt-lavender-text)' }}>
                How Recommendations Work
              </h2>
              <p className="text-sm leading-relaxed">
                Every destination is ranked with a transparent weighted score combining preference
                match, live weather suitability, budget alignment, distance from your chosen
                origin, time of day, and rating quality. Straight-line and road distances are
                always clearly distinguished.
              </p>
            </div>
          </div>

          <div
            className="p-5 rounded-2xl border space-y-2"
            style={{ backgroundColor: 'var(--wt-powder)', borderColor: 'var(--wt-powder-border)' }}
          >
            <h2 className="font-bold text-base flex items-center gap-1.5" style={{ color: 'var(--wt-powder-text)' }}>
              <Sparkles className="w-4 h-4" />
              Focus on Local Gems & Honest Data
            </h2>
            <p className="text-sm leading-relaxed">
              WhereTo prioritizes lesser-known cafés, viewpoints, stepwells, indie bookstores, and
              neighborhood favorites alongside city icons. We do not fabricate weather readings,
              opening hours, or user reviews—and community submissions go through moderation
              before carrying a Local-Verified badge.
            </p>
          </div>
        </article>
      )}

      {page === 'contact' && (
        <article className={`rounded-[var(--wt-radius-panel)] border p-6 sm:p-10 space-y-6 ${theme.surfaceElevated} ${theme.border}`}>
          <div className="space-y-1.5">
            <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--wt-accent-text)] font-bold flex items-center gap-1.5">
              <Mail className="w-4 h-4" />
              Contact WhereTo
            </div>
            <h1 className="font-editorial text-4xl sm:text-5xl">Get in touch</h1>
            <p className={`text-sm ${theme.textMuted}`}>
              Request a city, report inaccurate venue data, share a bug, or send a suggestion.
              Submissions are saved directly to the WhereTo backend.
            </p>
          </div>

          {ticketId && (
            <div className="p-4 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 text-sm flex items-center gap-2.5 text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>
                Message received! Reference ticket ID: <strong className="font-mono-tech">{ticketId}</strong>
              </span>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-2xl bg-rose-500/12 border border-rose-500/35 text-sm text-rose-600 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={submitContact} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Email Address</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Subject</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value as typeof topic)}
                className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
              >
                <option value="general" className="text-slate-900">General Question</option>
                <option value="city-request" className="text-slate-900">Request a New City</option>
                <option value="bug" className="text-slate-900">Report a Bug / Inaccurate Info</option>
                <option value="partnership" className="text-slate-900">Local Collaboration</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Message</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can help..."
                className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 rounded-full bg-[#26354A] hover:opacity-90 text-[#FAF9F6] font-bold text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </article>
      )}

      {page === 'privacy' && (
        <article className={`rounded-[var(--wt-radius-panel)] border p-6 sm:p-10 space-y-4 ${theme.surfaceElevated} ${theme.border}`}>
          <div className="text-xs font-mono-tech uppercase tracking-wider font-bold flex items-center gap-1.5 text-[var(--wt-accent-text)]">
            <Shield className="w-4 h-4" />
            Privacy Policy
          </div>
          <h1 className="font-editorial text-4xl">Your data stays minimal & transparent</h1>
          <ul className={`space-y-3 text-sm leading-relaxed list-disc pl-5 ${theme.textMuted}`}>
            <li>Browser geolocation is only requested when you click “Use Live GPS” and is used solely to calculate distances and local weather.</li>
            <li>Passwords are hashed with salted `scrypt` cryptography and never stored in plain text.</li>
            <li>Guest Mode allows exploring destinations, weather, maps, and group vote links without creating an account.</li>
            <li>Optional account data (saved places, preferences, itineraries, and Memory Map logs) is stored only to personalize your WhereTo experience.</li>
          </ul>
        </article>
      )}

      {page === 'terms' && (
        <article className={`rounded-[var(--wt-radius-panel)] border p-6 sm:p-10 space-y-4 ${theme.surfaceElevated} ${theme.border}`}>
          <div className="text-xs font-mono-tech uppercase tracking-wider font-bold text-[var(--wt-accent-text)]">
            Terms & Conditions
          </div>
          <h1 className="font-editorial text-4xl">Using WhereTo responsibly</h1>
          <ul className={`space-y-3 text-sm leading-relaxed list-disc pl-5 ${theme.textMuted}`}>
            <li>Estimated prices, travel times, and crowd patterns are informational estimates—always confirm live availability directly with venues before traveling.</li>
            <li>Straight-line distances use the Haversine formula; actual road distance is shown separately when routing data from OSRM is available.</li>
            <li>Community submissions and crowd reports must reflect real, accurate experiences; abusive or inaccurate reports may be flagged or removed.</li>
          </ul>
        </article>
      )}
    </main>
  );
};
