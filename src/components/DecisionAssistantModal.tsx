import React, { useEffect, useState } from 'react';
import {
  Bot,
  Loader2,
  MapPin,
  Send,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  AssistantMessageResponse,
  CityMeta,
  ScoredPlace,
  WeatherCondition,
} from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  city: CityMeta;
  weather: WeatherCondition;
  userCoords: { lat: number; lng: number } | null;
  authToken: string | null;
  theme: CityThemeConfig;
  initialQuery?: string;
  onInitialQueryConsumed?: () => void;
  onClose: () => void;
  onSelectPlace: (place: ScoredPlace) => void;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  usedModel?: AssistantMessageResponse['usedModel'];
  intent?: AssistantMessageResponse['parsedIntent'];
  recommendations?: ScoredPlace[];
}

const STARTER_PROMPTS = [
  "I'm bored. I have ₹700, two hours and I'm in Jaipur.",
  'I want somewhere peaceful with my parents.',
  "Romantic spot where I don't spend much.",
  'Explore somewhere unusual this weekend.',
];

const FOLLOWUP_CHIPS = [
  'Show something cheaper',
  'Find something closer',
  'Avoid crowded places',
  'Suggest indoor alternatives',
  'Better photography opportunities',
];

export const DecisionAssistantModal: React.FC<Props> = ({
  isOpen,
  city,
  weather,
  userCoords,
  authToken,
  theme,
  initialQuery,
  onInitialQueryConsumed,
  onClose,
  onSelectPlace,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastIntent, setLastIntent] = useState<AssistantMessageResponse['parsedIntent'] | undefined>(undefined);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Tell me your budget, mood, time window, or who you're with in ${city.name}. Every suggestion is pulled strictly from verified WhereTo places — never invented.`,
    },
  ]);

  useEffect(() => {
    if (isOpen && initialQuery?.trim()) {
      sendQuery(initialQuery.trim());
      onInitialQueryConsumed?.();
    }
  }, [isOpen, initialQuery]);

  if (!isOpen) return null;

  const sendQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userTurn: ChatTurn = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    setTurns((prev) => [...prev, userTurn]);
    setInput('');
    setLoading(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: trimmed,
          citySlug: city.slug,
          weather,
          userLat: userCoords?.lat,
          userLng: userCoords?.lng,
          prevIntent: lastIntent,
        }),
      });
      const data = (await res.json()) as AssistantMessageResponse & { error?: string };
      if (!res.ok) {
        setTurns((prev) => [
          ...prev,
          { id: `e-${Date.now()}`, role: 'assistant', text: data.error || 'Assistant could not process request.' },
        ]);
        return;
      }

      setLastIntent(data.parsedIntent);
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          usedModel: data.usedModel,
          intent: data.parsedIntent,
          recommendations: data.recommendations,
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'assistant', text: 'Could not reach assistant endpoint right now.' },
      ]);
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
        aria-label="WhereTo Decision Assistant"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[90vh] flex flex-col rounded-[var(--wt-radius-panel)] border shadow-2xl overflow-hidden ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        {/* Header */}
        <div className={`px-6 py-4 border-b flex items-center justify-between ${theme.border} ${theme.surface}`}>
          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--wt-accent-text)] flex items-center gap-1.5 font-bold">
              <Bot className="w-4 h-4" />
              WhereTo Decision Assistant · Database-Grounded
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl">Ask in plain English</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLastIntent(undefined);
                setTurns([turns[0]]);
              }}
              className={`px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${theme.border}`}
            >
              Reset Context
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close assistant"
              className={`w-9 h-9 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Starter chips */}
        <div className={`px-5 py-2.5 border-b flex items-center gap-2 overflow-x-auto ${theme.border}`}>
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendQuery(prompt)}
              className={`px-3 py-1 rounded-full border text-xs whitespace-nowrap cursor-pointer hover:border-[#E05A47] ${theme.border} ${theme.surface}`}
            >
              “{prompt}”
            </button>
          ))}
        </div>

        {/* Conversation Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {turns.map((turn) => (
            <div
              key={turn.id}
              className={`flex flex-col ${turn.role === 'user' ? 'items-end' : 'items-start'} space-y-2`}
            >
              <div
                className={`max-w-[88%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                  turn.role === 'user'
                    ? 'bg-[#E05A47] text-white'
                    : `border ${theme.border} ${theme.surface}`
                }`}
              >
                {turn.text}
                {turn.usedModel && (
                  <div className={`mt-1.5 text-[10px] font-mono-tech uppercase tracking-wider opacity-75`}>
                    Engine: {turn.usedModel === 'rule-engine' ? 'Deterministic DB NLU' : `${turn.usedModel} + DB Grounding`}
                  </div>
                )}
              </div>

              {turn.intent && (
                <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-tech">
                  <span className={`px-2 py-0.5 rounded-full border ${theme.border}`}>
                    city: {turn.intent.citySlug}
                  </span>
                  {turn.intent.budgetMax && (
                    <span className={`px-2 py-0.5 rounded-full border ${theme.border}`}>
                      max ₹{turn.intent.budgetMax}
                    </span>
                  )}
                  {turn.intent.availableMinutes && (
                    <span className={`px-2 py-0.5 rounded-full border ${theme.border}`}>
                      {turn.intent.availableMinutes}m
                    </span>
                  )}
                  {turn.intent.environment !== 'mixed' && (
                    <span className={`px-2 py-0.5 rounded-full border ${theme.border}`}>
                      {turn.intent.environment}
                    </span>
                  )}
                  {turn.intent.avoidCrowded && (
                    <span className={`px-2 py-0.5 rounded-full border ${theme.border}`}>
                      low crowd
                    </span>
                  )}
                </div>
              )}

              {turn.recommendations && turn.recommendations.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full pt-1">
                  {turn.recommendations.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onSelectPlace(p);
                        onClose();
                      }}
                      className={`text-left p-3 rounded-2xl border flex items-center gap-3 cursor-pointer hover:border-[#E05A47] transition ${theme.border} ${theme.surface}`}
                    >
                      <img
                        src={p.imageUrl || p.photoUrl}
                        alt={p.name}
                        className="w-14 h-14 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-sm truncate">{p.name}</div>
                        <div className={`text-xs truncate ${theme.textMuted}`}>
                          <MapPin className="w-3 h-3 inline mr-0.5 text-[#E05A47]" />
                          {p.neighborhood} · {p.distanceKm} km
                        </div>
                        <div className="text-xs font-mono-tech flex items-center gap-2 mt-0.5">
                          <span className="font-bold">
                            ~{p.currencySymbol}
                            {p.avgCostPerPerson}
                          </span>
                          <span className="inline-flex items-center gap-0.5">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {p.rating.toFixed(1)}
                          </span>
                          <span className="text-[var(--wt-accent-text)] font-bold">
                            {p.intelligenceScore}%
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className={`flex items-center gap-2 text-xs ${theme.textMuted}`}>
              <Loader2 className="w-4 h-4 animate-spin text-[#E05A47]" />
              Matching constraints against verified {city.name} spots...
            </div>
          )}
        </div>

        {/* Follow-up refinement bar + input */}
        <div className={`p-4 border-t space-y-2.5 ${theme.border} ${theme.surface}`}>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {FOLLOWUP_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendQuery(chip)}
                className={`px-3 py-1 rounded-full border text-xs font-semibold whitespace-nowrap cursor-pointer hover:bg-[#E05A47] hover:text-white transition ${theme.border}`}
              >
                <Sparkles className="w-3 h-3 inline mr-1" />
                {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery(input);
            }}
            className="flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Try: "Peaceful café under ₹500 for 2 hours in ${city.name}"`}
              className={`flex-1 px-4 py-2.5 rounded-full border text-sm bg-transparent ${theme.border}`}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-5 py-2.5 rounded-full bg-[#E05A47] text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              Ask
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
