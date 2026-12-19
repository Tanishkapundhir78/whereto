import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Flame,
  Gem,
  Heart,
  MapPin,
  MessageSquarePlus,
  Send,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { SharedOuting } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  outing: SharedOuting;
  theme: CityThemeConfig;
  onExitSharedView: () => void;
  onOutingUpdated: (updated: SharedOuting) => void;
}

export const SharedOutingView: React.FC<Props> = ({
  outing,
  theme,
  onExitSharedView,
  onOutingUpdated,
}) => {
  const [author, setAuthor] = useState('');
  const [noteText, setNoteText] = useState('');
  const [sending, setSending] = useState(false);

  const sendReaction = async (reaction?: 'heart' | 'fire' | 'sparkle', withNote = false) => {
    setSending(true);
    try {
      const res = await fetch(`/api/outings/share/${outing.id}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reaction,
          author: withNote ? author || 'Friend' : undefined,
          note: withNote ? noteText : undefined,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { sharedOuting: SharedOuting };
        onOutingUpdated(data.sharedOuting);
        if (withNote) setNoteText('');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-3xl mx-auto px-4 py-8 space-y-6"
    >
      <button
        type="button"
        onClick={onExitSharedView}
        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-bold ${theme.surface} ${theme.border} ${theme.textPrimary}`}
      >
        <ArrowLeft className="w-4 h-4" />
        Explore Full Whereto App
      </button>

      <div className={`rounded-3xl border p-6 sm:p-8 shadow-xl space-y-6 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono-tech font-bold ${theme.accentSoft}`}>
              <Sparkles className="w-3.5 h-3.5" />
              SHARED WHERETO OUTING · #{outing.id}
            </span>
            <h1 className={`text-3xl sm:text-4xl font-extrabold ${theme.heroTitleFont}`}>
              {outing.title}
            </h1>
            <p className={`text-sm ${theme.textMuted}`}>
              {outing.subtitle} · {outing.intelligenceSummary}
            </p>
          </div>

          <div className={`p-4 rounded-2xl border text-right ${theme.border}`}>
            <div className="text-[11px] font-mono-tech uppercase opacity-70 flex items-center justify-end gap-1">
              <Users className="w-3.5 h-3.5" />
              {outing.peopleCount} people split
            </div>
            <div className="text-2xl font-extrabold font-mono-tech">
              {outing.currencySymbol}
              {outing.estimatedPerPerson.toLocaleString()}
              <span className="text-xs font-normal opacity-75"> / person</span>
            </div>
            <div className={`text-xs ${theme.textMuted}`}>
              Total {outing.currencySymbol}
              {outing.estimatedTotal.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Reactions bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={sending}
            onClick={() => sendReaction('heart')}
            className={`px-3.5 py-2 rounded-full border text-xs font-bold flex items-center gap-1.5 hover:scale-105 transition ${theme.border}`}
          >
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            Down for this ({outing.reactions.heart})
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={() => sendReaction('fire')}
            className={`px-3.5 py-2 rounded-full border text-xs font-bold flex items-center gap-1.5 hover:scale-105 transition ${theme.border}`}
          >
            <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
            Immaculate vibe ({outing.reactions.fire})
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={() => sendReaction('sparkle')}
            className={`px-3.5 py-2 rounded-full border text-xs font-bold flex items-center gap-1.5 hover:scale-105 transition ${theme.border}`}
          >
            <Sparkles className="w-3.5 h-3.5 text-fuchsia-500" />
            Can’t wait ({outing.reactions.sparkle})
          </button>
        </div>

        {/* Stops timeline */}
        <div className="space-y-3">
          {outing.stops.map((stop, i) => (
            <div
              key={`${stop.place.id}-${i}`}
              className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${theme.border} ${theme.surface}`}
            >
              <div className="flex items-start gap-3.5">
                {stop.place.photoUrl ? (
                  <img
                    src={stop.place.photoUrl}
                    alt={stop.place.name}
                    className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-white/15"
                  />
                ) : (
                  <div className={`w-9 h-9 rounded-full ${theme.accentBg} text-white font-bold text-sm flex items-center justify-center shrink-0`}>
                    {stop.order}
                  </div>
                )}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold text-white ${theme.accentBg}`}>
                      Stop {stop.order}
                    </span>
                    <span className="font-mono-tech uppercase opacity-70">
                      {stop.slotLabel} · ~{stop.durationMinutes}m
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {stop.place.rating.toFixed(1)}
                    </span>
                    {stop.place.isHiddenGem && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-fuchsia-500">
                        <Gem className="w-3 h-3" /> Hidden Gem
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-base">{stop.place.name}</h3>
                  <p className={`text-xs flex items-center gap-1 ${theme.textMuted}`}>
                    <MapPin className="w-3.5 h-3.5" />
                    {stop.travelNote} · Order: {stop.place.bestOrder}
                  </p>
                </div>
              </div>
              <div className="text-right font-mono-tech text-xs font-bold shrink-0">
                ~{stop.place.currencySymbol}
                {stop.place.avgCostPerPerson}/head
              </div>
            </div>
          ))}
        </div>

        {/* Friends & Family notes */}
        <div className={`pt-4 border-t space-y-3 ${theme.border}`}>
          <div className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
            <MessageSquarePlus className="w-4 h-4" />
            Squad Notes ({outing.notes.length})
          </div>

          {outing.notes.length > 0 && (
            <div className="space-y-2">
              {outing.notes.map((n) => (
                <div key={n.id} className={`px-3.5 py-2.5 rounded-xl text-xs ${theme.accentSoft}`}>
                  <strong>{n.author}:</strong> {n.text}
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!noteText.trim()) return;
              sendReaction(undefined, true);
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Your name"
              className={`sm:w-36 px-3 py-2.5 rounded-xl border text-xs bg-transparent ${theme.border}`}
            />
            <input
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Drop a note (e.g. 'I’m bringing my film camera!')"
              className={`flex-1 px-3 py-2.5 rounded-xl border text-xs bg-transparent ${theme.border}`}
            />
            <button
              type="submit"
              disabled={sending || !noteText.trim()}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs text-white flex items-center justify-center gap-1.5 ${theme.accentBg} disabled:opacity-50`}
            >
              <Send className="w-3.5 h-3.5" />
              Post
            </button>
          </form>
        </div>
      </div>
    </motion.div>
  );
};
