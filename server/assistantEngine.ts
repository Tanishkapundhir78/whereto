import {
  AssistantMessageResponse,
  CityMeta,
  EnvironmentPref,
  GroupType,
  MoodTag,
  Place,
  ScoredPlace,
  UserPreferences,
  WeatherCondition,
} from '../shared/types';
import { scoreAndFilterPlaces } from './intelligence';

export interface ParsedAssistantIntent {
  citySlug: string;
  budgetMax: number | null;
  availableMinutes: number | null;
  mood: MoodTag | 'any';
  environment: EnvironmentPref;
  avoidCrowded: boolean;
  groupHint: GroupType | null;
  focusPhotography: boolean;
}

export function parseNaturalQuery(
  query: string,
  cities: CityMeta[],
  fallbackCitySlug: string,
  prevIntent?: Partial<ParsedAssistantIntent>
): ParsedAssistantIntent {
  const q = query.toLowerCase();

  let citySlug = prevIntent?.citySlug || fallbackCitySlug;
  for (const c of cities) {
    if (q.includes(c.name.toLowerCase()) || q.includes(c.slug)) {
      citySlug = c.slug;
      break;
    }
  }

  let budgetMax: number | null = prevIntent?.budgetMax ?? null;
  const budgetMatch = q.match(/(?:rs\.?|inr|₹|\$|under|budget|around|within)?\s*(\d{2,5})\b/);
  if (budgetMatch && !q.includes('min') && !q.includes('hour') && !q.includes('hr')) {
    const val = Number(budgetMatch[1]);
    if (val >= 50 && val <= 50000) budgetMax = val;
  }
  const rupeeExplicit = q.match(/(?:₹|rs\.?|inr)\s*(\d{2,5})/i);
  if (rupeeExplicit) budgetMax = Number(rupeeExplicit[1]);

  if (q.includes('cheap') || q.includes('budget') || q.includes('not spend much') || q.includes("don't want to spend much") || q.includes('affordable') || q.includes('pocket')) {
    budgetMax = budgetMax ? Math.max(150, Math.round(budgetMax * 0.72)) : 400;
  }

  let availableMinutes: number | null = prevIntent?.availableMinutes ?? null;
  const hourMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:hr|hrs|hour|hours)/);
  const wordHourMatch = q.includes('two hour') ? 120 : q.includes('one hour') ? 60 : q.includes('half day') ? 240 : null;
  const minMatch = q.match(/(\d{2,3})\s*(?:min|mins|minute|minutes)/);
  if (hourMatch) availableMinutes = Math.round(Number(hourMatch[1]) * 60);
  else if (wordHourMatch) availableMinutes = wordHourMatch;
  else if (minMatch) availableMinutes = Number(minMatch[1]);

  let mood: MoodTag | 'any' = prevIntent?.mood ?? 'any';
  if (q.includes('peaceful') || q.includes('quiet') || q.includes('calm') || q.includes('relax')) mood = 'cozy';
  else if (q.includes('romantic') || q.includes('date') || q.includes('partner')) mood = 'romantic';
  else if (q.includes('unusual') || q.includes('unique') || q.includes('bored') || q.includes('adventure') || q.includes('surprise')) mood = 'thrill';
  else if (q.includes('art') || q.includes('gallery') || q.includes('museum') || q.includes('heritage')) mood = 'artsy';
  else if (q.includes('work') || q.includes('laptop') || q.includes('study') || q.includes('read')) mood = 'deep-work';
  else if (q.includes('night') || q.includes('late') || q.includes('cocktail') || q.includes('club')) mood = 'late-night';
  else if (q.includes('friend') || q.includes('hangout') || q.includes('social')) mood = 'chill-social';
  else if (q.includes('photo') || q.includes('aesthetic') || q.includes('sunset')) mood = 'main-character';

  let environment: EnvironmentPref = prevIntent?.environment ?? 'mixed';
  if (q.includes('indoor') || q.includes('inside') || q.includes('rain') || q.includes('ac') || q.includes('shade')) {
    environment = 'indoor';
  } else if (q.includes('outdoor') || q.includes('open air') || q.includes('rooftop') || q.includes('park')) {
    environment = 'outdoor';
  }

  const avoidCrowded =
    Boolean(prevIntent?.avoidCrowded) ||
    q.includes('avoid crowd') ||
    q.includes('less crowd') ||
    q.includes('not crowded') ||
    q.includes('quiet') ||
    q.includes('peaceful') ||
    q.includes('parents');

  let groupHint: GroupType | null = prevIntent?.groupHint ?? null;
  if (q.includes('parent') || q.includes('family') || q.includes('mom') || q.includes('dad')) groupHint = 'family';
  else if (q.includes('date') || q.includes('girlfriend') || q.includes('boyfriend') || q.includes('romantic')) groupHint = 'date';
  else if (q.includes('solo') || q.includes('alone') || q.includes('myself')) groupHint = 'solo';
  else if (q.includes('friend') || q.includes('bestie') || q.includes('squad')) groupHint = 'besties';

  const focusPhotography =
    Boolean(prevIntent?.focusPhotography) ||
    q.includes('photo') ||
    q.includes('camera') ||
    q.includes('sunset') ||
    q.includes('scenic') ||
    q.includes('picture');

  return {
    citySlug,
    budgetMax,
    availableMinutes,
    mood,
    environment,
    avoidCrowded,
    groupHint,
    focusPhotography,
  };
}

async function generateGroundedLlmSummary(
  query: string,
  cityName: string,
  intent: ParsedAssistantIntent,
  picks: ScoredPlace[]
): Promise<{ text: string; model: 'gemini' | 'openai' } | null> {
  const facts = picks.map((p, i) => ({
    rank: i + 1,
    name: p.name,
    neighborhood: p.neighborhood,
    category: p.category,
    avgCostPerPerson: `${p.currencySymbol}${p.avgCostPerPerson}`,
    distanceKm: p.distanceKm,
    rating: p.rating,
    bestOrder: p.bestOrder,
    reason: p.summaryReason,
  }));

  const systemPrompt =
    'You are the Whereto Decision Assistant. Respond concisely in 2-3 friendly sentences explaining WHY these verified database places match the user request. STRICT RULE: ONLY mention places from the JSON list provided below. Never invent venue names, prices, ratings, or opening hours.';

  const userPrompt = `User request: "${query}"\nCity: ${cityName}\nDetected constraints: ${JSON.stringify(intent)}\nVerified matches: ${JSON.stringify(facts)}`;

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
            generationConfig: { temperature: 0.35, maxOutputTokens: 220 },
          }),
          signal: controller.signal,
        }
      );
      clearTimeout(timer);
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) return { text, model: 'gemini' };
      }
    } catch {
      // fall through cleanly
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.35,
          max_tokens: 220,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = json.choices?.[0]?.message?.content?.trim();
        if (text) return { text, model: 'openai' };
      }
    } catch {
      // fall through cleanly
    }
  }

  return null;
}

export async function runDecisionAssistant(
  allPlaces: Place[],
  cities: CityMeta[],
  opts: {
    message: string;
    citySlug: string;
    weather: WeatherCondition;
    userLat?: number;
    userLng?: number;
    userPreferences?: Partial<UserPreferences>;
    prevIntent?: Partial<ParsedAssistantIntent>;
  }
): Promise<AssistantMessageResponse> {
  const intent = parseNaturalQuery(opts.message, cities, opts.citySlug, opts.prevIntent);
  const cityMeta = cities.find((c) => c.slug === intent.citySlug) || cities[0];

  const closerRequested = opts.message.toLowerCase().includes('closer') || (intent.availableMinutes !== null && intent.availableMinutes <= 60);
  const maxDistanceKm = closerRequested ? 4.5 : undefined;

  let scored = scoreAndFilterPlaces(allPlaces, cityMeta, {
    citySlug: cityMeta.slug,
    mood: intent.mood,
    weather: opts.weather,
    budgetMaxAmount: intent.budgetMax,
    environmentPref: intent.environment,
    maxDistanceKm,
    userLat: opts.userLat,
    userLng: opts.userLng,
    userPreferences: opts.userPreferences,
    strictContext: false,
  });

  if (scored.length === 0) {
    // Relax mood/environment gradually while honoring city + verified records
    scored = scoreAndFilterPlaces(allPlaces, cityMeta, {
      citySlug: cityMeta.slug,
      weather: opts.weather,
      budgetMaxAmount: intent.budgetMax ? Math.round(intent.budgetMax * 1.25) : null,
      userLat: opts.userLat,
      userLng: opts.userLng,
      strictContext: false,
    });
  }

  if (intent.avoidCrowded) {
    scored = [...scored].sort((a, b) => {
      const aQuiet = a.isHiddenGem || a.reviewCount < 1100 ? 1 : 0;
      const bQuiet = b.isHiddenGem || b.reviewCount < 1100 ? 1 : 0;
      return bQuiet - aQuiet || b.intelligenceScore - a.intelligenceScore;
    });
  }

  if (intent.focusPhotography) {
    scored = [...scored].sort((a, b) => {
      const aPhoto = a.category === 'viewpoint' || a.category === 'gallery' || a.category === 'rooftop' ? 1 : 0;
      const bPhoto = b.category === 'viewpoint' || b.category === 'gallery' || b.category === 'rooftop' ? 1 : 0;
      return bPhoto - aPhoto || b.intelligenceScore - a.intelligenceScore;
    });
  }

  const topPicks = scored.slice(0, 4);

  const llm = topPicks.length > 0 ? await generateGroundedLlmSummary(opts.message, cityMeta.name, intent, topPicks) : null;
  if (llm) {
    return {
      reply: llm.text,
      parsedIntent: intent,
      usedModel: llm.model,
      recommendations: topPicks,
    };
  }

  // Deterministic grounded summary
  if (topPicks.length === 0) {
    return {
      reply: `No verified spots in ${cityMeta.name} matched that exact combination yet. Try loosening your budget or switching to all environments.`,
      parsedIntent: intent,
      usedModel: 'rule-engine',
      recommendations: [],
    };
  }

  const parts: string[] = [`Top verified matches in ${cityMeta.name}`];
  if (intent.budgetMax) parts.push(`within ~${cityMeta.currencySymbol}${intent.budgetMax}/person`);
  if (intent.availableMinutes) parts.push(`fitting ~${intent.availableMinutes} mins`);
  if (intent.environment !== 'mixed') parts.push(`(${intent.environment} friendly)`);
  if (intent.avoidCrowded) parts.push(`focused on calmer spots`);
  if (intent.focusPhotography) parts.push(`prioritizing scenic photography spots`);

  const topNames = topPicks.slice(0, 3).map((p) => `${p.name} (~${p.currencySymbol}${p.avgCostPerPerson}, ${p.distanceKm} km)`).join(', ');
  return {
    reply: `${parts.join(' ')}: ${topNames}. Ask follow-ups like "show something cheaper", "find something closer", or "suggest indoor alternatives".`,
    parsedIntent: intent,
    usedModel: 'rule-engine',
    recommendations: topPicks,
  };
}
