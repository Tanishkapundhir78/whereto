import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import {
  BudgetTier,
  GroupType,
  GroupVoteOption,
  GroupVotePoll,
  MoodTag,
  OutingPlan,
  Place,
  PlaceCategory,
  SharedOuting,
  TimeOfDay,
  VoteChoice,
  WeatherCondition,
} from '../shared/types';
import { addDiscoveredPlaces, getStore, saveStore } from './store';
import {
  generateEveningPlan,
  generatePersonalizedOuting,
  pickSurprisePlace,
  scoreAndFilterPlaces,
} from './intelligence';
import {
  discoverCityFromCoordinates,
  discoverNewCityAndPlaces,
  fetchLiveWeather,
  fetchOverpassPlacesForCity,
  getAutoSchedulerMeta,
  runScheduledAutoDiscovery,
  startAutoDiscoveryScheduler,
} from './autoDiscovery';
import { GEO_DIRECTORY } from './geoDirectory';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json());

// GET /api/health - Render / cloud health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'whereto', timestamp: new Date().toISOString() });
});

// GET /api/geo/directory - hierarchical States, Districts & Cities directory
app.get('/api/geo/directory', (_req, res) => {
  res.json({ states: GEO_DIRECTORY });
});

// GET /api/cities - all available cities with place counts
app.get('/api/cities', (_req, res) => {
  const store = getStore();
  const cities = store.cities.map((city) => {
    const cityPlaces = store.places.filter((p) => p.citySlug === city.slug && p.rating >= 3.0);
    return {
      ...city,
      placeCount: cityPlaces.length,
      autoDiscoveredCount: cityPlaces.filter((p) => p.source !== 'curated').length,
    };
  });
  res.json({ cities });
});

// GET /api/weather?lat=...&lng=...&citySlug=...
app.get('/api/weather', async (req, res) => {
  const store = getStore();
  const citySlug = String(req.query.citySlug || 'jaipur');
  const city = store.cities.find((c) => c.slug === citySlug);
  const lat = req.query.lat ? Number(req.query.lat) : city?.lat ?? 26.9124;
  const lng = req.query.lng ? Number(req.query.lng) : city?.lng ?? 75.7873;
  const weather = await fetchLiveWeather(lat, lng);
  res.json({ weather });
});

// GET /api/places - Real-Time Outing Intelligence filtered & scored recommendations (>= 3.0 strictly)
app.get('/api/places', async (req, res) => {
  const store = getStore();
  const citySlug = String(req.query.city || 'jaipur');
  const cityMeta = store.cities.find((c) => c.slug === citySlug);

  // If this city has no hand-curated spots yet, fetch real named places live from OpenStreetMap Overpass!
  if (cityMeta && !store.places.some((p) => p.citySlug === citySlug)) {
    try {
      const liveOsmPlaces = await fetchOverpassPlacesForCity(cityMeta);
      if (liveOsmPlaces.length > 0) {
        addDiscoveredPlaces(cityMeta, liveOsmPlaces, 'auto-osm');
      }
    } catch {
      // keep empty gracefully if Overpass is busy
    }
  }

  const minRating = Math.max(3.0, Number(req.query.minRating || 3.0));
  const places = scoreAndFilterPlaces(store.places, cityMeta, {
    citySlug,
    mood: (req.query.mood as MoodTag | 'any') || 'any',
    weather: (req.query.weather as WeatherCondition) || undefined,
    timeOfDay: (req.query.time as TimeOfDay) || undefined,
    budgetTier: (req.query.budget as BudgetTier | 'any') || 'any',
    category: (req.query.category as PlaceCategory | 'any') || 'any',
    neighborhood: (req.query.neighborhood as string) || 'any',
    hiddenGemsOnly: req.query.hiddenGems === 'true',
    strictContext: req.query.strictContext !== 'false',
    minRating,
    userLat: req.query.lat ? Number(req.query.lat) : undefined,
    userLng: req.query.lng ? Number(req.query.lng) : undefined,
    userLocationLabel: req.query.originLabel ? String(req.query.originLabel) : undefined,
    search: req.query.q ? String(req.query.q) : undefined,
  });

  res.json({
    city: cityMeta ?? null,
    count: places.length,
    minRatingEnforced: 3.0,
    places,
  });
});

// GET /api/surprise - "Surprise Me" unexpected >= 3.0 discovery
app.get('/api/surprise', (req, res) => {
  const store = getStore();
  const citySlug = String(req.query.city || 'jaipur');
  const cityMeta = store.cities.find((c) => c.slug === citySlug);

  const scored = scoreAndFilterPlaces(store.places, cityMeta, {
    citySlug,
    mood: (req.query.mood as MoodTag | 'any') || 'any',
    weather: (req.query.weather as WeatherCondition) || undefined,
    timeOfDay: (req.query.time as TimeOfDay) || undefined,
    userLat: req.query.lat ? Number(req.query.lat) : undefined,
    userLng: req.query.lng ? Number(req.query.lng) : undefined,
    userLocationLabel: req.query.originLabel ? String(req.query.originLabel) : undefined,
    minRating: 3.0,
    strictContext: false,
  });

  const pick = pickSurprisePlace(scored, req.query.excludeId ? String(req.query.excludeId) : undefined);
  res.json({ place: pick });
});

// POST /api/outings/generate - Personalised Outing Intelligence builder
app.post('/api/outings/generate', (req, res) => {
  const store = getStore();
  const body = req.body as {
    citySlug?: string;
    groupType?: GroupType;
    peopleCount?: number;
    mood?: MoodTag | 'any';
    weather?: WeatherCondition;
    timeOfDay?: TimeOfDay;
    budgetTier?: BudgetTier | 'any';
    includeHiddenGem?: boolean;
  };

  const cityMeta =
    store.cities.find((c) => c.slug === (body.citySlug || 'jaipur')) || store.cities[0];

  const outing = generatePersonalizedOuting(store.places, cityMeta, {
    groupType: body.groupType || 'besties',
    peopleCount: body.peopleCount || 2,
    mood: body.mood || 'any',
    weather: body.weather || 'golden',
    timeOfDay: body.timeOfDay || 'golden-hour',
    budgetTier: body.budgetTier || 'any',
    includeHiddenGem: body.includeHiddenGem !== false,
  });

  res.json({ outing });
});

// POST /api/outings/share - Save & create a shareable outing link for friends & family
app.post('/api/outings/share', (req, res) => {
  const store = getStore();
  const outingPlan = req.body.outing as OutingPlan | undefined;
  if (!outingPlan || !Array.isArray(outingPlan.stops) || outingPlan.stops.length === 0) {
    res.status(400).json({ error: 'Valid outing plan with stops is required.' });
    return;
  }

  const shareId = `wt-${Math.random().toString(36).slice(2, 8)}`;
  const shared: SharedOuting = {
    ...outingPlan,
    id: shareId,
    createdAt: new Date().toISOString(),
    reactions: { heart: 1, fire: 0, sparkle: 1 },
    notes: [],
  };

  store.sharedOutings[shareId] = shared;
  saveStore(store);

  res.json({ id: shareId, sharedOuting: shared });
});

// GET /api/outings/share/:id - Retrieve a shared outing
app.get('/api/outings/share/:id', (req, res) => {
  const store = getStore();
  const shared = store.sharedOutings[req.params.id];
  if (!shared) {
    res.status(404).json({ error: 'Shared outing not found.' });
    return;
  }
  res.json({ sharedOuting: shared });
});

// POST /api/outings/share/:id/react - Friends/family react or leave a quick note on a shared outing
app.post('/api/outings/share/:id/react', (req, res) => {
  const store = getStore();
  const shared = store.sharedOutings[req.params.id];
  if (!shared) {
    res.status(404).json({ error: 'Shared outing not found.' });
    return;
  }

  const { reaction, author, note } = req.body as {
    reaction?: 'heart' | 'fire' | 'sparkle';
    author?: string;
    note?: string;
  };

  if (reaction && shared.reactions[reaction] !== undefined) {
    shared.reactions[reaction] += 1;
  }
  if (note && note.trim()) {
    shared.notes.push({
      id: `note-${Date.now()}`,
      author: (author || 'Friend').trim().slice(0, 24),
      text: note.trim().slice(0, 180),
      createdAt: new Date().toISOString(),
    });
  }

  saveStore(store);
  res.json({ sharedOuting: shared });
});

// POST /api/outings/evening - Phase 3B: One-tap timed "Plan My Evening" route
app.post('/api/outings/evening', (req, res) => {
  const store = getStore();
  const { citySlug, peopleCount, weather, budgetTier } = req.body as {
    citySlug?: string;
    peopleCount?: number;
    weather?: WeatherCondition;
    budgetTier?: BudgetTier | 'any';
  };
  const cityMeta =
    store.cities.find((c) => c.slug === (citySlug || 'jaipur')) || store.cities[0];

  const evening = generateEveningPlan(store.places, cityMeta, {
    peopleCount: peopleCount || 2,
    weather: weather || 'golden',
    budgetTier: budgetTier || 'any',
  });

  res.json({ outing: evening });
});

function computePollWinner(options: GroupVoteOption[]): string | null {
  if (options.length === 0) return null;
  let best = options[0];
  let bestScore = best.yes * 2 + best.maybe - best.no * 2;
  for (const opt of options.slice(1)) {
    const score = opt.yes * 2 + opt.maybe - opt.no * 2;
    if (score > bestScore || (score === bestScore && opt.yes > best.yes)) {
      best = opt;
      bestScore = score;
    }
  }
  return best.id;
}

// POST /api/votes - Phase 3C: Create a 3-option Group Vote Link (no sign-in needed for voters)
app.post('/api/votes', (req, res) => {
  const store = getStore();
  const { citySlug, title, createdBy, placeIds, weather } = req.body as {
    citySlug?: string;
    title?: string;
    createdBy?: string;
    placeIds?: string[];
    weather?: WeatherCondition;
  };
  const cityMeta =
    store.cities.find((c) => c.slug === (citySlug || 'jaipur')) || store.cities[0];

  const scored = scoreAndFilterPlaces(store.places, cityMeta, {
    citySlug: cityMeta.slug,
    weather: weather || 'golden',
    strictContext: false,
  });

  let selected = (placeIds || [])
    .map((id) => scored.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  if (selected.length < 3) {
    const seen = new Set(selected.map((p) => p.id));
    for (const candidate of scored) {
      if (!seen.has(candidate.id)) {
        selected.push(candidate);
        seen.add(candidate.id);
      }
      if (selected.length >= 3) break;
    }
  }

  const options: GroupVoteOption[] = selected.slice(0, 3).map((place, idx) => ({
    id: `opt-${idx + 1}`,
    place,
    yes: idx === 0 ? 1 : 0,
    maybe: 0,
    no: 0,
  }));

  const pollId = `vote-${Math.random().toString(36).slice(2, 8)}`;
  const poll: GroupVotePoll = {
    id: pollId,
    title: (title || `${cityMeta.name} Tonight â€” Vote Our Spot`).slice(0, 80),
    city: cityMeta.name,
    citySlug: cityMeta.slug,
    createdBy: (createdBy || 'Host').trim().slice(0, 24),
    options,
    votes: [],
    winnerOptionId: computePollWinner(options),
    createdAt: new Date().toISOString(),
  };

  store.groupVotes = store.groupVotes || {};
  store.groupVotes[pollId] = poll;
  saveStore(store);

  res.json({ id: pollId, poll });
});

// GET /api/votes/:id - Retrieve live group vote poll
app.get('/api/votes/:id', (req, res) => {
  const store = getStore();
  const poll = store.groupVotes?.[req.params.id];
  if (!poll) {
    res.status(404).json({ error: 'Group vote link not found.' });
    return;
  }
  res.json({ poll });
});

// POST /api/votes/:id/cast - Cast Yes / Maybe / No votes anonymously (no sign-in)
app.post('/api/votes/:id/cast', (req, res) => {
  const store = getStore();
  const poll = store.groupVotes?.[req.params.id];
  if (!poll) {
    res.status(404).json({ error: 'Group vote link not found.' });
    return;
  }

  const { voterName, choices } = req.body as {
    voterName?: string;
    choices?: Record<string, VoteChoice>;
  };

  if (!choices || typeof choices !== 'object') {
    res.status(400).json({ error: 'Vote choices are required.' });
    return;
  }

  for (const opt of poll.options) {
    const ch = choices[opt.id];
    if (ch === 'yes') opt.yes += 1;
    else if (ch === 'maybe') opt.maybe += 1;
    else if (ch === 'no') opt.no += 1;
  }

  poll.votes.push({
    id: `vr-${Date.now()}`,
    voterName: (voterName || 'Friend').trim().slice(0, 24) || 'Friend',
    choices,
    createdAt: new Date().toISOString(),
  });
  poll.winnerOptionId = computePollWinner(poll.options);
  saveStore(store);

  res.json({ poll });
});

// POST /api/places/vibe-photo - Phase 3E: Match uploaded photo visual mood/palette to city spots
app.post('/api/places/vibe-photo', (req, res) => {
  const store = getStore();
  const { citySlug, brightness, warmth, saturation, inferredMoods, caption } = req.body as {
    citySlug?: string;
    brightness?: number;
    warmth?: number;
    saturation?: number;
    inferredMoods?: MoodTag[];
    caption?: string;
  };
  const cityMeta =
    store.cities.find((c) => c.slug === (citySlug || 'jaipur')) || store.cities[0];

  const moodsToMatch: MoodTag[] =
    inferredMoods && inferredMoods.length > 0 ? inferredMoods : ['cozy', 'main-character'];

  const allInCity = scoreAndFilterPlaces(store.places, cityMeta, {
    citySlug: cityMeta.slug,
    strictContext: false,
  });

  const ranked = allInCity
    .map((place) => {
      const overlap = place.moods.filter((m) => moodsToMatch.includes(m)).length;
      let boost = overlap * 22;
      if ((brightness ?? 0.5) < 0.35 && place.bestTimes.includes('late-night')) boost += 14;
      if ((warmth ?? 0.5) > 0.55 && place.bestTimes.includes('golden-hour')) boost += 14;
      if ((saturation ?? 0.4) > 0.45 && place.category === 'gallery') boost += 10;
      if (caption && place.tagline.toLowerCase().includes(caption.toLowerCase())) boost += 15;
      return {
        ...place,
        intelligenceScore: Math.min(98, Math.max(45, Math.round(place.intelligenceScore * 0.65 + boost))),
        summaryReason: `Photo vibe match Â· ${moodsToMatch.slice(0, 2).join(' + ')}`,
      };
    })
    .sort((a, b) => b.intelligenceScore - a.intelligenceScore)
    .slice(0, 4);

  res.json({
    detectedMoods: moodsToMatch,
    places: ranked,
  });
});

// POST /api/places/local-submit - Phase 3F: Local-Verified spot submission with photo + short note
app.post('/api/places/local-submit', (req, res) => {
  const store = getStore();
  const {
    citySlug,
    name,
    neighborhood,
    category,
    rating,
    avgCostPerPerson,
    bestOrder,
    tagline,
    verifiedBy,
    note,
    photoUrl,
  } = req.body as {
    citySlug?: string;
    name?: string;
    neighborhood?: string;
    category?: PlaceCategory;
    rating?: number;
    avgCostPerPerson?: number;
    bestOrder?: string;
    tagline?: string;
    verifiedBy?: string;
    note?: string;
    photoUrl?: string;
  };

  if (!name?.trim() || !note?.trim()) {
    res.status(400).json({ error: 'Place name and local note are required.' });
    return;
  }

  const parsedRating = Math.max(3.0, Math.min(5.0, Number(rating || 4.6)));
  const cityMeta =
    store.cities.find((c) => c.slug === (citySlug || 'jaipur')) || store.cities[0];

  const nowIso = new Date().toISOString();
  const cleanPhoto =
    photoUrl && (photoUrl.startsWith('http') || photoUrl.startsWith('data:image/'))
      ? photoUrl
      : undefined;

  const newPlace: Place = {
    id: `localver-${Date.now().toString(36)}`,
    name: name.trim().slice(0, 72),
    city: cityMeta.name,
    citySlug: cityMeta.slug,
    neighborhood: (neighborhood || cityMeta.neighborhoods[0] || 'Central').trim().slice(0, 48),
    category: category || 'cafe',
    rating: parsedRating,
    reviewCount: 42,
    hiddenGemScore: 92,
    isHiddenGem: true,
    moods: ['cozy', 'main-character', 'chill-social'],
    bestWeather: ['sunny', 'breezy', 'cloudy', 'golden', 'rainy'],
    bestTimes: ['morning', 'afternoon', 'golden-hour', 'night'],
    budgetTier:
      (avgCostPerPerson || 400) <= 400
        ? 'pocket'
        : (avgCostPerPerson || 400) <= 950
          ? 'mid'
          : 'splurge',
    avgCostPerPerson: Math.max(50, Number(avgCostPerPerson || 420)),
    currency: cityMeta.currency,
    currencySymbol: cityMeta.currencySymbol,
    lat: cityMeta.lat + (Math.random() - 0.5) * 0.018,
    lng: cityMeta.lng + (Math.random() - 0.5) * 0.018,
    tagline: (tagline || note).trim().slice(0, 140),
    description: `${note.trim()} â€” Verified by local ${verifiedBy?.trim() || 'community member'}.`,
    vibeCheck: note.trim().slice(0, 90),
    bestOrder: (bestOrder || 'House Special').trim().slice(0, 72),
    tags: ['local-verified', cityMeta.slug, category || 'cafe'],
    imageUrl: cleanPhoto,
    photoUrl: cleanPhoto,
    accentGradient: 'from-emerald-400 via-amber-300 to-rose-400',
    source: 'local-verified',
    discoveredAt: nowIso,
    localVerified: {
      verifiedBy: (verifiedBy || 'Local Explorer').trim().slice(0, 36),
      note: note.trim().slice(0, 180),
      photoUrl: cleanPhoto,
      submittedAt: nowIso,
    },
  };

  store.places.unshift(newPlace);
  saveStore(store);

  res.json({ place: newPlace });
});

// GET /api/discovery/status - Automated place discovery pipeline status & logs
app.get('/api/discovery/status', (_req, res) => {
  const store = getStore();
  const meta = getAutoSchedulerMeta();
  const autoPlaces = store.places.filter((p) => p.source !== 'curated');
  res.json({
    status: {
      enabled: meta.enabled,
      intervalSeconds: meta.intervalSeconds,
      lastRunAt: store.lastAutoDiscoveryAt,
      nextRunAt: meta.nextRunAt,
      totalPlaces: store.places.length,
      totalAutoAdded: autoPlaces.length,
      recentDiscoveries: store.discoveryLogs.slice(0, 12),
    },
  });
});

// POST /api/discovery/scan - Trigger instant automated place discovery (current city or any new city query)
app.post('/api/discovery/scan', async (req, res) => {
  const { cityQuery, citySlug } = req.body as { cityQuery?: string; citySlug?: string };
  if (cityQuery && cityQuery.trim()) {
    const result = await discoverNewCityAndPlaces(cityQuery.trim());
    res.json(result);
    return;
  }
  const added = await runScheduledAutoDiscovery(citySlug);
  res.json({
    city: null,
    addedPlaces: added,
    message:
      added.length > 0
        ? `Auto-Radar discovered ${added.length} new â‰¥3.0â˜… spot${added.length > 1 ? 's' : ''}!`
        : 'Auto-Radar scanned live feeds â€” all current â‰¥3.0â˜… spots are synced.',
  });
});

// POST /api/discovery/reverse - Pin any point on the real-time map to resolve City, State & auto-discover spots
app.post('/api/discovery/reverse', async (req, res) => {
  const { lat, lng } = req.body as { lat?: number; lng?: number };
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    res.status(400).json({ error: 'lat and lng numbers are required.' });
    return;
  }
  const result = await discoverCityFromCoordinates(lat, lng);
  res.json(result);
});

// Serve built frontend in production if dist/ exists
const distDir = path.join(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

startAutoDiscoveryScheduler();

app.listen(PORT, () => {
  console.log(`âœ¨ Whereto Intelligence Server running on http://localhost:${PORT}`);
});
