import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Copy,
  Crown,
  MapPin,
  Sparkles,
  Star,
  Users,
  Vote,
  Wallet,
} from 'lucide-react';
import { GroupVotePoll, VoteChoice } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  poll: GroupVotePoll;
  theme: CityThemeConfig;
  onExitVoteView: () => void;
  onPollUpdated: (updated: GroupVotePoll) => void;
}

export const GroupVoteView: React.FC<Props> = ({
  poll,
  theme,
  onExitVoteView,
  onPollUpdated,
}) => {
  const [voterName, setVoterName] = useState('');
  const [budgetMax, setBudgetMax] = useState('750');
  const [preferredDate, setPreferredDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [choices, setChoices] = useState<Record<string, VoteChoice>>({});
  const [submitting, setSubmitting] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/votes/${encodeURIComponent(poll.id)}`);
        if (res.ok) {
          const data = (await res.json()) as { poll: GroupVotePoll };
          onPollUpdated(data.poll);
        }
      } catch {}
    }, 8000);
    return () => clearInterval(id);
  }, [poll.id, onPollUpdated]);

  const setChoice = (optId: string, choice: VoteChoice) => {
    setChoices((prev) => ({ ...prev, [optId]: choice }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const filled: Record<string, VoteChoice> = {};
      for (const opt of poll.options) {
        filled[opt.id] = choices[opt.id] || 'maybe';
      }
      const res = await fetch(`/api/votes/${encodeURIComponent(poll.id)}/cast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voterName: voterName.trim() || 'Friend',
          budgetMax: Number(budgetMax) || undefined,
          preferredDate,
          choices: filled,
        }),
      });
      const data = (await res.json()) as { poll?: GroupVotePoll; error?: string };
      if (!res.ok || !data.poll) {
        setError(data.error || 'Could not record vote.');
        return;
      }
      onPollUpdated(data.poll);
      setHasVoted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const shareUrl = `${window.location.origin}/?vote=${poll.id}`;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExitVoteView}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-bold ${theme.surface} ${theme.border} cursor-pointer`}
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Whereto
        </button>

        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-bold ${theme.surface} ${theme.border} cursor-pointer`}
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Vote Link Copied' : 'Copy Group Invite Link'}
        </button>
      </div>

      <section className={`rounded-[var(--wt-radius-panel)] border p-6 sm:p-8 shadow-xl space-y-6 ${theme.surfaceElevated} ${theme.border}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--wt-accent-text)] flex items-center gap-1.5">
              <Vote className="w-4 h-4" />
              Group Trip Decision Maker · No Sign-In Required
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl">{poll.title}</h1>
            <p className={`text-sm ${theme.textMuted}`}>
              Submit your budget, preferred date, and Yes / Maybe / No votes. Whereto calculates group compatibility live.
            </p>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <span className={`px-3 py-1.5 rounded-full border text-xs font-mono-tech font-bold flex items-center gap-1.5 ${theme.border}`}>
              <Users className="w-3.5 h-3.5 text-[#E05A47]" />
              {poll.votes.length} vote{poll.votes.length === 1 ? '' : 's'}
            </span>
            {poll.expiresAt && (
              <span className={`text-[11px] font-mono-tech flex items-center gap-1 ${theme.textMuted}`}>
                <Clock className="w-3 h-3" />
                Expires {new Date(poll.expiresAt).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>

        {poll.groupCompatibilitySummary && (
          <div className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center gap-2 ${theme.border} ${theme.accentSoft}`}>
            <Sparkles className="w-4 h-4 shrink-0" />
            {poll.groupCompatibilitySummary}
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-500 font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {poll.options.map((opt) => {
            const isWinner = poll.winnerOptionId === opt.id;
            const current = choices[opt.id];
            const img = opt.place.imageUrl || opt.place.photoUrl;
            return (
              <div
                key={opt.id}
                className={`p-4 rounded-2xl border transition space-y-3 ${
                  isWinner ? 'ring-2 ring-[#E05A47]' : ''
                } ${theme.border} ${theme.surface}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    {img && (
                      <img
                        src={img}
                        alt={opt.place.name}
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
                    )}
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {isWinner && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E05A47] text-white text-[11px] font-bold">
                            <Crown className="w-3 h-3" />
                            Group Winner
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-xs font-bold">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {opt.place.rating.toFixed(1)}
                        </span>
                      </div>
                      <h3 className="font-bold text-base">{opt.place.name}</h3>
                      <p className={`text-xs flex items-center gap-1 ${theme.textMuted}`}>
                        <MapPin className="w-3.5 h-3.5" />
                        {opt.place.neighborhood} · ~{opt.place.currencySymbol}
                        {opt.place.avgCostPerPerson}/person
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {(['yes', 'maybe', 'no'] as VoteChoice[]).map((ch) => {
                      const active = current === ch;
                      return (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => setChoice(opt.id, ch)}
                          className={`px-3.5 py-2 rounded-full text-xs font-bold capitalize border transition cursor-pointer ${
                            active
                              ? ch === 'yes'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : ch === 'maybe'
                                  ? 'bg-amber-500 text-white border-amber-500'
                                  : 'bg-rose-600 text-white border-rose-600'
                              : `${theme.border} hover:opacity-85`
                          }`}
                        >
                          {ch}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs font-mono-tech pt-1">
                  <span className="text-emerald-600 font-bold">Yes: {opt.yes}</span>
                  <span className="text-amber-600 font-bold">Maybe: {opt.maybe}</span>
                  <span className="text-rose-600 font-bold">No: {opt.no}</span>
                </div>
              </div>
            );
          })}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
            <input
              value={voterName}
              onChange={(e) => setVoterName(e.target.value)}
              placeholder="Your name"
              className={`px-4 py-2.5 rounded-full border text-sm bg-transparent ${theme.border}`}
            />
            <div className={`flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm ${theme.border}`}>
              <Wallet className="w-4 h-4 text-[#E05A47] shrink-0" />
              <input
                type="number"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                placeholder="Max budget"
                aria-label="Your max budget"
                className="w-full bg-transparent outline-none"
              />
            </div>
            <div className={`flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm ${theme.border}`}>
              <Calendar className="w-4 h-4 text-[#E05A47] shrink-0" />
              <input
                type="date"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                aria-label="Preferred date"
                className="w-full bg-transparent outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-full bg-[#E05A47] hover:bg-[#c94836] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : hasVoted ? 'Submit Updated Vote & Budget' : 'Submit Group Vote'}
          </button>
        </form>

        {(poll.participants?.length || poll.votes.length) > 0 && (
          <div className={`pt-4 border-t space-y-2 ${theme.border}`}>
            <div className="text-xs font-mono-tech uppercase tracking-wider font-semibold">
              Participants & Budgets
            </div>
            <div className="flex flex-wrap gap-2">
              {poll.votes.slice(-10).map((v) => (
                <span
                  key={v.id}
                  className={`px-3 py-1 rounded-full border text-xs ${theme.border}`}
                >
                  {v.voterName}
                  {v.budgetMax ? ` · cap ${poll.options[0]?.place.currencySymbol || '₹'}${v.budgetMax}` : ''}
                  {v.preferredDate ? ` · ${v.preferredDate}` : ''}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
