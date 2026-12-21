import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  MapPin,
  Star,
  Users,
  Vote,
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
  const [choices, setChoices] = useState<Record<string, VoteChoice>>({});
  const [submitting, setSubmitting] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [copied, setCopied] = useState(false);

  // Live poll sync every 8 seconds so friends see winning option update in real time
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
          choices: filled,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { poll: GroupVotePoll };
        onPollUpdated(data.poll);
        setHasVoted(true);
      }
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
          {copied ? 'Vote Link Copied' : 'Copy Group Vote Link'}
        </button>
      </div>

      <section className={`rounded-[var(--wt-radius-panel)] border p-6 sm:p-8 shadow-xl space-y-6 ${theme.surfaceElevated} ${theme.border}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--wt-accent-text)] flex items-center gap-1.5">
              <Vote className="w-4 h-4" />
              Live Group Vote · No Sign-In Needed
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl">{poll.title}</h1>
            <p className={`text-sm ${theme.textMuted}`}>
              Vote Yes / Maybe / No on each of the 3 options below. Whereto crowns the winner live.
            </p>
          </div>

          <span className={`px-3 py-1.5 rounded-full border text-xs font-mono-tech font-bold flex items-center gap-1.5 ${theme.border}`}>
            <Users className="w-3.5 h-3.5 text-[#E05A47]" />
            {poll.votes.length} friend vote{poll.votes.length === 1 ? '' : 's'}
          </span>
        </div>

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
                            Leading Pick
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

                  {/* Yes / Maybe / No Buttons */}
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

                {/* Live Tally Bar */}
                <div className="flex items-center gap-4 text-xs font-mono-tech pt-1">
                  <span className="text-emerald-600 font-bold">Yes: {opt.yes}</span>
                  <span className="text-amber-600 font-bold">Maybe: {opt.maybe}</span>
                  <span className="text-rose-600 font-bold">No: {opt.no}</span>
                </div>
              </div>
            );
          })}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <input
              value={voterName}
              onChange={(e) => setVoterName(e.target.value)}
              placeholder="Your name (optional, no sign-in)"
              className={`flex-1 px-4 py-2.5 rounded-full border text-sm bg-transparent ${theme.border}`}
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-[#E05A47] hover:bg-[#c94836] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : hasVoted ? 'Vote Again / Update' : 'Submit Vote'}
            </button>
          </div>
        </form>

        {poll.votes.length > 0 && (
          <div className={`pt-4 border-t space-y-2 ${theme.border}`}>
            <div className="text-xs font-mono-tech uppercase tracking-wider font-semibold">
              Recent Votes
            </div>
            <div className="flex flex-wrap gap-2">
              {poll.votes.slice(-8).map((v) => (
                <span
                  key={v.id}
                  className={`px-3 py-1 rounded-full border text-xs ${theme.border}`}
                >
                  {v.voterName} voted
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
