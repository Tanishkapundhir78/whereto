import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import {
  BudgetTier,
  ContactMessage,
  EnvironmentPref,
  FeedbackEntry,
  GroupParticipantPref,
  GroupType,
  GroupVoteOption,
  GroupVotePoll,
  MoodTag,
  OutingPlan,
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
import { getAuthenticatedUser, registerAuthRoutes } from './routes/authRoutes';
import { registerExperienceRoutes } from './routes/experienceRoutes';
import { isEmailDeliveryConfigured, sendTransactionalEmail } from './services/emailService';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

// Security headers & JSON payload limit
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Lightweight in-memory rate limiter
function createRateLimiter(maxRequests: number, windowMs: number): express.RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (req, res, next) => {
    const key = `${req.ip || 'unknown'}::${req.path}`;
    const now = Date.now();
    const record = hits.get(key);
    if (!record || record.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (record.count >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests in a short window. Please pause briefly and try again.',
      });
      return;
    }
    record.count += 1;
    next();
  };
}

const authLimiter = createRateLimiter(25, 10 * 60 * 1000);
const actionLimiter = createRateLimiter(45, 5 * 60 * 1000);

// Register modular auth + WhereTo 2.0 intelligence/community routes
registerAuthRoutes(app, authLimiter);
registerExperienceRoutes(app, actionLimiter);

// GET /api/health - Render / cloud health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'whereto', version: '2.0', timestamp: new Date().toISOString() });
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

// GET /api/weather?lat=...&lng=...&citySlug=...&refresh=true
app.get('/api/weather', async (req, res) => {
  const store = getStore();
  const citySlug = String(req.query.citySlug || 'jaipur');
  const city = store.cities.find((c) => c.slug === citySlug);
  const lat = req.query.lat ? Number(req.query.lat) : city?.lat ?? 26.9124;
  const lng = req.query.lng ? Number(req.query.lng) : city?.lng ?? 75.7873;
  const forceRefresh = req.query.refresh === 'true';

  const weather = await fetchLiveWeather(lat, lng, forceRefresh);
  if (!weather.available) {
    res.status(503).json({ weather });
    return;
  }
  res.json({ weather });
});

// GET /api/places - Real-Time Outing Intelligence filtered & scored recommendations (>= 3.0 strictly)
app.get('/api/places', async (req, res) => {
  const store = getStore();
  const citySlug = String(req.query.city || 'jaipur');
  const cityMeta = store.cities.find((c) => c.slug === citySlug);
  const authUser = getAuthenticatedUser(req);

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
    budgetMaxAmount: req.query.budgetMax ? Number(req.query.budgetMax) : undefined,
    category: (req.query.category as PlaceCategory | 'any') || 'any',
    neighborhood: (req.query.neighborhood as string) || 'any',
    environmentPref: (req.query.environment as EnvironmentPref) || undefined,
    maxDistanceKm: req.query.maxDistance ? Number(req.query.maxDistance) : undefined,
    hiddenGemsOnly: req.query.hiddenGems === 'true',
    strictContext: req.query.strictContext !== 'false',
    minRating,
    userLat: req.query.lat ? Number(req.query.lat) : undefined,
    userLng: req.query.lng ? Number(req.query.lng) : undefined,
    userLocationLabel: req.query.originLabel ? String(req.query.originLabel) : undefined,
    search: req.query.q ? String(req.query.q) : undefined,
    userPreferences: authUser?.preferences,
  });

  res.json({
    city: cityMeta ?? null,
    count: places.length,
    minRatingEnforced: 3.0,
    places,
  });
});

// GET /api/surprise - "Surprise Me" unexpected >= 3.0 discovery with anti-repeat exclusion history
app.get('/api/surprise', (req, res) => {
  const store = getStore();
  const citySlug = String(req.query.city || 'jaipur');
  const cityMeta = store.cities.find((c) => c.slug === citySlug);
  const authUser = getAuthenticatedUser(req);

  const scored = scoreAndFilterPlaces(store.places, cityMeta, {
    citySlug,
    mood: (req.query.mood as MoodTag | 'any') || 'any',
    weather: (req.query.weather as WeatherCondition) || undefined,
    timeOfDay: (req.query.time as TimeOfDay) || undefined,
    userLat: req.query.lat ? Number(req.query.lat) : undefined,
    userLng: req.query.lng ? Number(req.query.lng) : undefined,
    userLocationLabel: req.query.originLabel ? String(req.query.originLabel) : undefined,
    userPreferences: authUser?.preferences,
    minRating: 3.0,
    strictContext: false,
  });

  const rawExcludes = req.query.excludeIds
    ? String(req.query.excludeIds).split(',').filter(Boolean)
    : req.query.excludeId
      ? [String(req.query.excludeId)]
      : [];

  const pick = pickSurprisePlace(scored, rawExcludes);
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

// POST /api/outings/share/:id/react - Friends/family react or leave a quick note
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

// POST /api/outings/evening - One-tap timed "Plan My Evening" route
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

function summarizeGroupCompatibility(poll: GroupVotePoll): string {
  const participants = poll.participants || [];
  const winner = poll.options.find((o) => o.id === poll.winnerOptionId) || poll.options[0];
  if (!winner) return 'Waiting for group votes.';
  if (participants.length === 0) {
    return `Top choice: ${winner.place.name} (~${winner.place.currencySymbol}${winner.place.avgCostPerPerson}/person).`;
  }
  const avgBudget = Math.round(
    participants.reduce((s, p) => s + p.budgetMax, 0) / participants.length
  );
  const withinBudget = winner.place.avgCostPerPerson <= avgBudget;
  return `${participants.length} group member${participants.length > 1 ? 's' : ''} aligned · Avg cap ${winner.place.currencySymbol}${avgBudget} · ${
    withinBudget
      ? `${winner.place.name} fits everyone's budget!`
      : `${winner.place.name} leads votes (slightly above group average cap).`
  }`;
}

// POST /api/votes - Upgraded Group Trip Decision Maker (participants, budgets, dates, expiration)
app.post('/api/votes', (req, res) => {
  const store = getStore();
  const authUser = getAuthenticatedUser(req);
  const { citySlug, title, createdBy, placeIds, weather, expiresHours, preferredDates } = req.body as {
    citySlug?: string;
    title?: string;
    createdBy?: string;
    placeIds?: string[];
    weather?: WeatherCondition;
    expiresHours?: number;
    preferredDates?: string[];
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
  const expHrs = Math.max(6, Math.min(168, Number(expiresHours || 72)));
  const poll: GroupVotePoll = {
    id: pollId,
    title: (title || `${cityMeta.name} Group Outing — Vote Our Spot`).slice(0, 80),
    city: cityMeta.name,
    citySlug: cityMeta.slug,
    createdBy: (authUser?.name || createdBy || 'Host').trim().slice(0, 32),
    expiresAt: new Date(Date.now() + expHrs * 3600 * 1000).toISOString(),
    preferredDates: Array.isArray(preferredDates) ? preferredDates.slice(0, 5) : [],
    participants: [],
    options,
    votes: [],
    winnerOptionId: computePollWinner(options),
    createdAt: new Date().toISOString(),
  };
  poll.groupCompatibilitySummary = summarizeGroupCompatibility(poll);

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
  if (poll.expiresAt && new Date(poll.expiresAt).getTime() <= Date.now()) {
    res.status(410).json({ error: 'This group voting link has expired.', poll });
    return;
  }
  res.json({ poll });
});

// POST /api/votes/:id/participant - Submit individual participant budget, dates, and moods
app.post('/api/votes/:id/participant', (req, res) => {
  const store = getStore();
  const poll = store.groupVotes?.[req.params.id];
  if (!poll) {
    res.status(404).json({ error: 'Group vote link not found.' });
    return;
  }
  if (poll.expiresAt && new Date(poll.expiresAt).getTime() <= Date.now()) {
    res.status(410).json({ error: 'This group voting link has expired.' });
    return;
  }

  const { name, budgetMax, preferredDate, moods } = req.body as Partial<GroupParticipantPref>;
  if (!name?.trim()) {
    res.status(400).json({ error: 'Participant name is required.' });
    return;
  }

  poll.participants = poll.participants || [];
  poll.participants.push({
    name: name.trim().slice(0, 28),
    budgetMax: Math.max(100, Number(budgetMax || 700)),
    preferredDate: (preferredDate || new Date().toISOString().slice(0, 10)).slice(0, 24),
    moods: Array.isArray(moods) ? moods.slice(0, 3) : ['chill-social'],
    joinedAt: new Date().toISOString(),
  });
  poll.groupCompatibilitySummary = summarizeGroupCompatibility(poll);
  saveStore(store);

  res.json({ poll });
});

// POST /api/votes/:id/cast - Cast Yes / Maybe / No votes (no sign-in required)
app.post('/api/votes/:id/cast', (req, res) => {
  const store = getStore();
  const poll = store.groupVotes?.[req.params.id];
  if (!poll) {
    res.status(404).json({ error: 'Group vote link not found.' });
    return;
  }
  if (poll.expiresAt && new Date(poll.expiresAt).getTime() <= Date.now()) {
    res.status(410).json({ error: 'This group voting link has expired.' });
    return;
  }

  const { voterName, choices, budgetMax, preferredDate } = req.body as {
    voterName?: string;
    choices?: Record<string, VoteChoice>;
    budgetMax?: number;
    preferredDate?: string;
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

  const cleanName = (voterName || 'Friend').trim().slice(0, 24) || 'Friend';
  poll.votes.push({
    id: `vr-${Date.now()}`,
    voterName: cleanName,
    budgetMax,
    preferredDate,
    choices,
    createdAt: new Date().toISOString(),
  });
  if (typeof budgetMax === 'number' && budgetMax > 0) {
    poll.participants = poll.participants || [];
    poll.participants.push({
      name: cleanName,
      budgetMax,
      preferredDate: preferredDate || new Date().toISOString().slice(0, 10),
      moods: [],
      joinedAt: new Date().toISOString(),
    });
  }
  poll.winnerOptionId = computePollWinner(poll.options);
  poll.groupCompatibilitySummary = summarizeGroupCompatibility(poll);
  saveStore(store);

  res.json({ poll });
});

// POST /api/places/vibe-photo - Honest visual palette & mood matcher (never claims fake landmark ID)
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
      let boost = overlap * 18;
      if ((brightness ?? 0.5) < 0.35 && place.bestTimes.includes('late-night')) boost += 12;
      if ((warmth ?? 0.5) > 0.55 && place.bestTimes.includes('golden-hour')) boost += 12;
      if ((saturation ?? 0.4) > 0.45 && place.category === 'gallery') boost += 9;
      if (caption && place.tagline.toLowerCase().includes(caption.toLowerCase())) boost += 14;
      return {
        ...place,
        intelligenceScore: Math.min(97, Math.max(42, Math.round(place.intelligenceScore * 0.65 + boost))),
        summaryReason: `Visual palette & mood match (${moodsToMatch.slice(0, 2).join(' + ')})`,
      };
    })
    .sort((a, b) => b.intelligenceScore - a.intelligenceScore)
    .slice(0, 4);

  res.json({
    detectedMoods: moodsToMatch,
    analysisDisclosure:
      'Matched by lighting, warmth, and color saturation palette against verified spots — visual tone analysis only, not GPS/landmark recognition.',
    places: ranked,
  });
});

// Backward-compatible Local Submit route -> enters Local Lens moderation queue (never auto-publishes fake 4.7 rating!)
app.post('/api/places/local-submit', actionLimiter, (req, res) => {
  const store = getStore();
  const authUser = getAuthenticatedUser(req);
  const {
    citySlug,
    name,
    neighborhood,
    category,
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

  const cityMeta =
    store.cities.find((c) => c.slug === (citySlug || 'jaipur')) || store.cities[0];
  const cleanPhoto =
    photoUrl && (photoUrl.startsWith('http') || photoUrl.startsWith('data:image/'))
      ? photoUrl
      : undefined;

  const submission = {
    id: `sub-${Date.now().toString(36)}`,
    citySlug: cityMeta.slug,
    cityName: cityMeta.name,
    name: name.trim().slice(0, 72),
    neighborhood: (neighborhood || cityMeta.neighborhoods[0] || 'Central').trim().slice(0, 48),
    category: category || 'cafe',
    avgCostPerPerson: Math.max(50, Number(avgCostPerPerson || 400)),
    bestOrder: (bestOrder || 'House Special').trim().slice(0, 72),
    description: `${(tagline || note).trim()}`.slice(0, 350),
    photoUrl: cleanPhoto,
    submittedBy: (authUser?.name || verifiedBy || 'Local Explorer').trim().slice(0, 36),
    status: 'pending' as const,
    reports: [],
    createdAt: new Date().toISOString(),
  };

  store.localSubmissions.unshift(submission);
  saveStore(store);

  res.json({
    submission,
    message: 'Submitted to Local Lens moderation queue. Unverified places are reviewed before appearing as Local-Verified.',
  });
});

// ================= CONTACT US & FEEDBACK HUB =================
app.post('/api/support/contact', actionLimiter, async (req, res) => {
  const store = getStore();
  const { name, email, topic, message } = req.body as {
    name?: string;
    email?: string;
    topic?: ContactMessage['topic'];
    message?: string;
  };
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!name?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !message?.trim()) {
    res.status(400).json({ error: 'Name, valid email, and message are required.' });
    return;
  }

  const entry: ContactMessage = {
    id: `WT-${Date.now().toString(36).toUpperCase()}`,
    name: name.trim().slice(0, 60),
    email: cleanEmail.slice(0, 90),
    topic: topic || 'general',
    message: message.trim().slice(0, 800),
    createdAt: new Date().toISOString(),
  };

  store.contactMessages.unshift(entry);
  saveStore(store);

  let acknowledgementEmailSent = false;
  let adminNotified = false;
  if (isEmailDeliveryConfigured()) {
    const ack = await sendTransactionalEmail({
      to: entry.email,
      subject: `We received your WhereTo message (${entry.id})`,
      text: `Hi ${entry.name},\n\nThanks for reaching out to WhereTo! Your ticket ID is ${entry.id}.\n\nMessage summary:\n${entry.message}`,
      html: `<p>Hi <strong>${entry.name}</strong>,</p><p>Thanks for contacting <strong>WhereTo</strong>! Reference ticket: <code>${entry.id}</code>.</p><blockquote>${entry.message}</blockquote>`,
    });
    acknowledgementEmailSent = ack.sent;

    const adminEmail = process.env.ADMIN_EMAIL?.trim();
    if (adminEmail) {
      const adm = await sendTransactionalEmail({
        to: adminEmail,
        subject: `[WhereTo Contact] ${entry.topic} (${entry.id})`,
        text: `From: ${entry.name} <${entry.email}>\nTopic: ${entry.topic}\n\n${entry.message}`,
        html: `<p><strong>From:</strong> ${entry.name} (${entry.email})</p><p><strong>Topic:</strong> ${entry.topic}</p><p>${entry.message}</p>`,
      });
      adminNotified = adm.sent;
    }
  }

  res.json({
    ticket: entry,
    acknowledgementEmailSent,
    adminNotified,
  });
});

app.get('/api/support/feedback', (_req, res) => {
  const store = getStore();
  const items = store.feedbackEntries || [];
  const avgRating =
    items.length > 0
      ? Math.round((items.reduce((s, f) => s + f.rating, 0) / items.length) * 10) / 10
      : null;
  res.json({
    count: items.length,
    avgRating,
    recent: items.slice(0, 8),
  });
});

app.post('/api/support/feedback', actionLimiter, (req, res) => {
  const store = getStore();
  const { name, rating, category, message } = req.body as {
    name?: string;
    rating?: number;
    category?: FeedbackEntry['category'];
    message?: string;
  };
  if (!message?.trim()) {
    res.status(400).json({ error: 'Feedback message is required.' });
    return;
  }

  const entry: FeedbackEntry = {
    id: `fb-${Date.now().toString(36)}`,
    name: (name || 'Explorer').trim().slice(0, 48),
    rating: Math.max(1, Math.min(5, Number(rating || 5))),
    category: category || 'experience',
    message: message.trim().slice(0, 500),
    createdAt: new Date().toISOString(),
  };

  store.feedbackEntries.unshift(entry);
  saveStore(store);

  res.json({ entry, totalCount: store.feedbackEntries.length });
});

// ================= AUTO-DISCOVERY PIPELINE =================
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
        ? `Auto-Radar discovered ${added.length} new 3.0★+ spot${added.length > 1 ? 's' : ''}!`
        : 'Auto-Radar scanned live feeds — all current 3.0★+ spots are synced.',
  });
});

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
  console.log(`Whereto 2.0 Intelligence Server running on http://localhost:${PORT}`);
});
