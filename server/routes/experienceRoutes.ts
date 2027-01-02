import express from 'express';
import {
  BudgetTier,
  CityMeta,
  CrowdLevel,
  CrowdReport,
  EnvironmentPref,
  LocalSubmission,
  MemoryEntry,
  MoodTag,
  Place,
  PlaceCategory,
  PlaceReview,
  TimeOfDay,
  TravelMode,
  WeatherCondition,
} from '../../shared/types';
import { getPlaceById, getStore, saveStore } from '../store';
import {
  buildVibeEngineRecommendations,
  findPlanBAlternatives,
  generateAdventurePlan,
  haversineKm,
  formatTravelTime,
  scoreAndFilterPlaces,
} from '../intelligence';
import { ParsedAssistantIntent, runDecisionAssistant } from '../assistantEngine';
import { buildCrowdIntelligence } from '../communityEngine';
import { getAuthenticatedUser } from './authRoutes';
import { getReliableWeather } from '../weatherService';
import { fetchRealPlacePhotos } from '../services/placePhotoService';

const crowdReportCooldown = new Map<string, number>();

export function registerExperienceRoutes(
  app: express.Express,
  actionLimiter: express.RequestHandler
): void {
  // Stage 4: Real-Time Vibe Engine ("YOUR <DAY> EVENING")
  app.get('/api/vibe-engine', (req, res) => {
    const store = getStore();
    const citySlug = String(req.query.city || 'jaipur');
    const cityMeta =
      store.cities.find((c) => c.slug === citySlug) || store.cities[0];
    const authUser = getAuthenticatedUser(req);

    const engine = buildVibeEngineRecommendations(store.places, cityMeta, {
      weather: (req.query.weather as WeatherCondition) || 'golden',
      timeOfDay: (req.query.time as TimeOfDay) || 'golden-hour',
      budgetTier: (req.query.budget as BudgetTier | 'any') || 'any',
      userLat: req.query.lat ? Number(req.query.lat) : undefined,
      userLng: req.query.lng ? Number(req.query.lng) : undefined,
      userPreferences: authUser?.preferences,
      sunsetWindowActive: req.query.sunsetActive === 'true',
    });

    res.json(engine);
  });

  // Stage 4: WhereTo Decision Assistant (NLU + follow-up refinement + verified DB picks)
  app.post('/api/assistant/chat', actionLimiter, async (req, res) => {
    const store = getStore();
    const authUser = getAuthenticatedUser(req);
    const { message, citySlug, weather, userLat, userLng, prevIntent } = req.body as {
      message?: string;
      citySlug?: string;
      weather?: WeatherCondition;
      userLat?: number;
      userLng?: number;
      prevIntent?: Partial<ParsedAssistantIntent>;
    };

    if (!message || !message.trim()) {
      res.status(400).json({ error: 'Please tell WhereTo Assistant what you are looking for.' });
      return;
    }

    const result = await runDecisionAssistant(store.places, store.cities, {
      message: message.trim().slice(0, 350),
      citySlug: citySlug || authUser?.homeCity || 'jaipur',
      weather: weather || 'golden',
      userLat,
      userLng,
      userPreferences: authUser?.preferences,
      prevIntent,
    });

    if (authUser) {
      authUser.searchHistory = [
        {
          query: message.trim().slice(0, 120),
          citySlug: result.parsedIntent.citySlug,
          at: new Date().toISOString(),
        },
        ...authUser.searchHistory,
      ].slice(0, 20);
      saveStore(store);
    }

    res.json(result);
  });

  // Stage 5: "What If?" Simulator
  app.post('/api/places/what-if', (req, res) => {
    const store = getStore();
    const authUser = getAuthenticatedUser(req);
    const {
      citySlug,
      budgetTotal,
      peopleCount,
      availableMinutes,
      weatherScenario,
      maxDistanceKm,
      mood,
      environmentPref,
      userLat,
      userLng,
    } = req.body as {
      citySlug?: string;
      budgetTotal?: number;
      peopleCount?: number;
      availableMinutes?: number;
      weatherScenario?: WeatherCondition;
      maxDistanceKm?: number;
      mood?: MoodTag | 'any';
      environmentPref?: EnvironmentPref;
      userLat?: number;
      userLng?: number;
    };

    const cityMeta =
      store.cities.find((c) => c.slug === (citySlug || 'jaipur')) || store.cities[0];
    const people = Math.max(1, Math.min(20, Number(peopleCount || 1)));
    const perPersonCap = budgetTotal ? Math.max(50, Math.round(Number(budgetTotal) / people)) : null;

    // Tight time reduces comfortable travel radius unless user set larger distance
    const effectiveDistance =
      typeof availableMinutes === 'number' && availableMinutes <= 45
        ? Math.min(maxDistanceKm || 6, 4.5)
        : maxDistanceKm || null;

    const results = scoreAndFilterPlaces(store.places, cityMeta, {
      citySlug: cityMeta.slug,
      mood: mood || 'any',
      weather: weatherScenario || 'golden',
      budgetMaxAmount: perPersonCap,
      maxDistanceKm: effectiveDistance,
      environmentPref: environmentPref || 'mixed',
      userLat,
      userLng,
      userPreferences: authUser?.preferences,
      strictContext: false,
    });

    res.json({
      simulated: true,
      scenarioLabel: `SIMULATED SCENARIO · ${weatherScenario || 'golden'} · ${cityMeta.currencySymbol}${perPersonCap ?? 'any'}/person · ${availableMinutes ?? 120}m`,
      perPersonCap,
      count: results.length,
      places: results.slice(0, 12),
    });
  });

  // Stage 5: Plan B Intelligent Alternatives
  app.get('/api/places/:id/plan-b', (req, res) => {
    const store = getStore();
    const target = getPlaceById(String(req.params.id));
    if (!target) {
      res.status(404).json({ error: 'Place not found.' });
      return;
    }
    const cityMeta =
      store.cities.find((c) => c.slug === target.citySlug) || store.cities[0];

    const planB = findPlanBAlternatives(store.places, cityMeta, target.id, {
      weather: (req.query.weather as WeatherCondition) || 'rainy',
      budgetMaxAmount: req.query.budgetMax ? Number(req.query.budgetMax) : null,
      maxDistanceKm: req.query.maxDistance ? Number(req.query.maxDistance) : null,
      userLat: req.query.lat ? Number(req.query.lat) : undefined,
      userLng: req.query.lng ? Number(req.query.lng) : undefined,
    });

    res.json(planB);
  });

  // Stage 5: Spontaneous Adventure Generator ("Create My Adventure")
  app.post('/api/adventures/generate', (req, res) => {
    const store = getStore();
    const {
      citySlug,
      durationPreset,
      budgetPerPerson,
      peopleCount,
      mood,
      weather,
      travelMode,
      startLat,
      startLng,
      startHour,
    } = req.body as {
      citySlug?: string;
      durationPreset?: '1h' | '2h' | 'half-day' | 'full-day';
      budgetPerPerson?: number;
      peopleCount?: number;
      mood?: MoodTag | 'any';
      weather?: WeatherCondition;
      travelMode?: TravelMode;
      startLat?: number;
      startLng?: number;
      startHour?: number;
    };

    const cityMeta =
      store.cities.find((c) => c.slug === (citySlug || 'jaipur')) || store.cities[0];

    const adventure = generateAdventurePlan(store.places, cityMeta, {
      durationPreset: durationPreset || '2h',
      budgetPerPerson: Number(budgetPerPerson || 800),
      peopleCount: Number(peopleCount || 2),
      mood: mood || 'any',
      weather: weather || 'golden',
      travelMode: travelMode || 'cab',
      startLat,
      startLng,
      startHour,
    });

    res.json({ outing: adventure });
  });

  // Stage 5: Regenerate a single stop in an adventure without replacing the whole route
  app.post('/api/adventures/regenerate-stop', (req, res) => {
    const store = getStore();
    const {
      citySlug,
      stopIndex,
      currentPlaceIds,
      weather,
      mood,
      travelMode,
      peopleCount,
    } = req.body as {
      citySlug?: string;
      stopIndex?: number;
      currentPlaceIds?: string[];
      weather?: WeatherCondition;
      mood?: MoodTag | 'any';
      travelMode?: TravelMode;
      peopleCount?: number;
    };

    const cityMeta =
      store.cities.find((c) => c.slug === (citySlug || 'jaipur')) || store.cities[0];
    const excluded = new Set(currentPlaceIds || []);

    const candidates = scoreAndFilterPlaces(store.places, cityMeta, {
      citySlug: cityMeta.slug,
      mood: mood || 'any',
      weather: weather || 'golden',
      strictContext: false,
    }).filter((p) => !excluded.has(p.id));

    const replacement = candidates[Math.floor(Math.random() * Math.min(4, candidates.length))] || null;
    if (!replacement) {
      res.status(404).json({ error: 'No additional alternate stops available in this city.' });
      return;
    }

    const idx = Math.max(0, Number(stopIndex || 0));
    const prevId = idx > 0 ? currentPlaceIds?.[idx - 1] : undefined;
    const prevPlace = prevId ? getPlaceById(prevId) : undefined;
    const km = prevPlace
      ? haversineKm(prevPlace.lat, prevPlace.lng, replacement.lat, replacement.lng)
      : replacement.distanceKm;

    res.json({
      replacementStop: {
        order: idx + 1,
        slotLabel: `Swapped Stop ${idx + 1}`,
        durationMinutes: 45,
        distanceFromPrevKm: km,
        estimatedStopCost: replacement.avgCostPerPerson,
        travelNote: prevPlace
          ? `${km} km (${formatTravelTime(km, travelMode || 'cab')}) from ${prevPlace.name}`
          : `Start in ${replacement.neighborhood}`,
        reason: replacement.summaryReason,
        suggestedActivity: `Order ${replacement.bestOrder} · ${replacement.vibeCheck}`,
        place: replacement,
      },
      peopleCount: peopleCount || 2,
    });
  });

  // Stage 6: Crowd Intelligence
  app.get('/api/places/:id/crowd', (req, res) => {
    const store = getStore();
    const place = getPlaceById(String(req.params.id));
    if (!place) {
      res.status(404).json({ error: 'Place not found.' });
      return;
    }
    const reports = store.crowdReports[place.id] || [];
    res.json(buildCrowdIntelligence(place, reports));
  });

  app.post('/api/places/:id/crowd', actionLimiter, (req, res) => {
    const store = getStore();
    const place = getPlaceById(String(req.params.id));
    if (!place) {
      res.status(404).json({ error: 'Place not found.' });
      return;
    }

    const authUser = getAuthenticatedUser(req);
    const reporterKey = `${authUser?.id || req.ip}::${place.id}`;
    const lastReportMs = crowdReportCooldown.get(reporterKey) || 0;
    if (Date.now() - lastReportMs < 5 * 60 * 1000) {
      res.status(429).json({ error: 'Please wait 5 minutes before submitting another crowd check-in for this place.' });
      return;
    }

    const { level, waitMinutes, note, reporterName } = req.body as {
      level?: CrowdLevel;
      waitMinutes?: number;
      note?: string;
      reporterName?: string;
    };

    const validLevels: CrowdLevel[] = ['very-quiet', 'moderate', 'crowded', 'extremely-crowded'];
    if (!level || !validLevels.includes(level)) {
      res.status(400).json({ error: 'Valid crowd level is required.' });
      return;
    }

    const entry: CrowdReport = {
      id: `cr-${Date.now().toString(36)}`,
      placeId: place.id,
      level,
      waitMinutes:
        typeof waitMinutes === 'number' && waitMinutes >= 0 && waitMinutes <= 180
          ? Math.round(waitMinutes)
          : undefined,
      note: note?.trim().slice(0, 140),
      reporterName: (authUser?.name || reporterName || 'Visitor').trim().slice(0, 32),
      reportedAt: new Date().toISOString(),
    };

    store.crowdReports[place.id] = [entry, ...(store.crowdReports[place.id] || [])].slice(0, 25);
    crowdReportCooldown.set(reporterKey, Date.now());
    saveStore(store);

    res.json(buildCrowdIntelligence(place, store.crowdReports[place.id]));
  });

  // Stage 7H: Real User Reviews (Auth-required, zero fake reviews)
  app.get('/api/places/:id/reviews', (req, res) => {
    const store = getStore();
    const reviews = store.placeReviews[req.params.id] || [];
    res.json({ reviews });
  });

  app.post('/api/places/:id/reviews', actionLimiter, (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in to post a destination review.' });
      return;
    }
    const place = getPlaceById(String(req.params.id));
    if (!place) {
      res.status(404).json({ error: 'Place not found.' });
      return;
    }
    const { rating, comment } = req.body as { rating?: number; comment?: string };
    if (!comment?.trim()) {
      res.status(400).json({ error: 'Review comment is required.' });
      return;
    }
    const store = getStore();
    const review: PlaceReview = {
      id: `rev-${Date.now().toString(36)}`,
      placeId: place.id,
      userId: user.id,
      userName: user.name,
      rating: Math.max(1, Math.min(5, Number(rating || 5))),
      comment: comment.trim().slice(0, 400),
      createdAt: new Date().toISOString(),
    };
    store.placeReviews[place.id] = [review, ...(store.placeReviews[place.id] || [])].slice(0, 50);
    saveStore(store);
    res.json({ review, reviews: store.placeReviews[place.id] });
  });

  // Stage 6: Memory Map ("My WhereTo Journey" - Auth-required)
  app.get('/api/memories', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in to access your Memory Map.' });
      return;
    }
    const store = getStore();
    const entries = store.memories[user.id] || [];
    const citiesCount = new Set(entries.map((e) => e.citySlug)).size;
    const catCounts = new Map<PlaceCategory, number>();
    for (const e of entries) {
      catCounts.set(e.category, (catCounts.get(e.category) || 0) + 1);
    }
    const favCategory =
      Array.from(catCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

    res.json({
      entries,
      stats: {
        totalVisited: entries.length,
        citiesExplored: citiesCount,
        favoriteCategory: favCategory,
      },
    });
  });

  app.post('/api/memories', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in to record a visit memory.' });
      return;
    }
    const { placeId, visitedAt, rating, note, photoUrl } = req.body as {
      placeId?: string;
      visitedAt?: string;
      rating?: number;
      note?: string;
      photoUrl?: string;
    };
    const place = placeId ? getPlaceById(placeId) : undefined;
    if (!place) {
      res.status(400).json({ error: 'Valid destination placeId is required.' });
      return;
    }
    const cleanPhoto =
      photoUrl && (photoUrl.startsWith('http') || photoUrl.startsWith('data:image/'))
        ? photoUrl
        : undefined;

    const store = getStore();
    const memory: MemoryEntry = {
      id: `mem-${Date.now().toString(36)}`,
      userId: user.id,
      placeId: place.id,
      placeName: place.name,
      city: place.city,
      citySlug: place.citySlug,
      category: place.category,
      lat: place.lat,
      lng: place.lng,
      visitedAt: visitedAt || new Date().toISOString().slice(0, 10),
      rating: Math.max(1, Math.min(5, Number(rating || 5))),
      note: (note || '').trim().slice(0, 500),
      photoUrl: cleanPhoto,
      createdAt: new Date().toISOString(),
    };
    store.memories[user.id] = [memory, ...(store.memories[user.id] || [])];
    saveStore(store);
    res.json({ memory });
  });

  app.delete('/api/memories/:id', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }
    const store = getStore();
    store.memories[user.id] = (store.memories[user.id] || []).filter(
      (m) => m.id !== req.params.id
    );
    saveStore(store);
    res.json({ ok: true });
  });

  // Stage 6: Local Lens (Moderated community submissions + inaccuracy reports)
  app.get('/api/local-lens', (req, res) => {
    const store = getStore();
    const citySlug = req.query.citySlug ? String(req.query.citySlug) : null;
    const list = citySlug
      ? store.localSubmissions.filter((s) => s.citySlug === citySlug)
      : store.localSubmissions;
    res.json({ submissions: list });
  });

  app.post('/api/local-lens/submit', actionLimiter, (req, res) => {
    const store = getStore();
    const authUser = getAuthenticatedUser(req);
    const {
      citySlug,
      name,
      neighborhood,
      category,
      avgCostPerPerson,
      bestOrder,
      description,
      photoUrl,
      submittedBy,
    } = req.body as {
      citySlug?: string;
      name?: string;
      neighborhood?: string;
      category?: PlaceCategory;
      avgCostPerPerson?: number;
      bestOrder?: string;
      description?: string;
      photoUrl?: string;
      submittedBy?: string;
    };

    if (!name?.trim() || !description?.trim()) {
      res.status(400).json({ error: 'Place name and local description are required.' });
      return;
    }

    const cityMeta: CityMeta =
      store.cities.find((c) => c.slug === (citySlug || 'jaipur')) || store.cities[0];
    const cleanPhoto =
      photoUrl && (photoUrl.startsWith('http') || photoUrl.startsWith('data:image/'))
        ? photoUrl
        : undefined;

    const submission: LocalSubmission = {
      id: `sub-${Date.now().toString(36)}`,
      citySlug: cityMeta.slug,
      cityName: cityMeta.name,
      name: name.trim().slice(0, 72),
      neighborhood: (neighborhood || cityMeta.neighborhoods[0] || 'Central').trim().slice(0, 48),
      category: category || 'cafe',
      avgCostPerPerson: Math.max(50, Number(avgCostPerPerson || 350)),
      bestOrder: (bestOrder || 'House Special').trim().slice(0, 72),
      description: description.trim().slice(0, 400),
      photoUrl: cleanPhoto,
      submittedBy: (authUser?.name || submittedBy || 'Local Contributor').trim().slice(0, 36),
      status: 'pending',
      reports: [],
      createdAt: new Date().toISOString(),
    };

    store.localSubmissions.unshift(submission);
    saveStore(store);

    res.json({
      submission,
      message: 'Submitted to Local Lens moderation queue. Unverified places are never auto-marked verified.',
    });
  });

  app.post('/api/local-lens/:id/moderate', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in to review/verify community submissions.' });
      return;
    }
    const store = getStore();
    const sub = store.localSubmissions.find((s) => s.id === req.params.id);
    if (!sub) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }

    const { decision } = req.body as { decision?: 'approved' | 'rejected' };
    if (decision !== 'approved' && decision !== 'rejected') {
      res.status(400).json({ error: 'Decision must be approved or rejected.' });
      return;
    }

    sub.status = decision;
    if (decision === 'approved') {
      const cityMeta =
        store.cities.find((c) => c.slug === sub.citySlug) || store.cities[0];
      const alreadyExists = store.places.some(
        (p) => p.id === `lv-${sub.id}` || p.name.toLowerCase() === sub.name.toLowerCase()
      );
      if (!alreadyExists) {
        const verifiedPlace: Place = {
          id: `lv-${sub.id}`,
          name: sub.name,
          city: cityMeta.name,
          citySlug: cityMeta.slug,
          neighborhood: sub.neighborhood,
          category: sub.category,
          rating: 4.0,
          reviewCount: 1,
          hiddenGemScore: 86,
          isHiddenGem: true,
          moods: ['cozy', 'chill-social'],
          bestWeather: ['sunny', 'breezy', 'cloudy', 'golden', 'rainy'],
          bestTimes: ['morning', 'afternoon', 'golden-hour', 'night'],
          budgetTier:
            sub.avgCostPerPerson <= 400 ? 'pocket' : sub.avgCostPerPerson <= 950 ? 'mid' : 'splurge',
          avgCostPerPerson: sub.avgCostPerPerson,
          currency: cityMeta.currency,
          currencySymbol: cityMeta.currencySymbol,
          lat: cityMeta.lat + (Math.random() - 0.5) * 0.015,
          lng: cityMeta.lng + (Math.random() - 0.5) * 0.015,
          tagline: sub.description.slice(0, 120),
          description: sub.description,
          vibeCheck: sub.description.slice(0, 80),
          bestOrder: sub.bestOrder,
          tags: ['local-verified', cityMeta.slug, sub.category],
          imageUrl: sub.photoUrl,
          photoUrl: sub.photoUrl,
          accentGradient: 'from-emerald-400 via-amber-300 to-rose-400',
          source: 'local-verified',
          discoveredAt: new Date().toISOString(),
          localVerified: {
            verifiedBy: `${sub.submittedBy} (reviewed by ${user.name})`,
            note: sub.description,
            photoUrl: sub.photoUrl,
            submittedAt: sub.createdAt,
          },
        };
        store.places.unshift(verifiedPlace);
      }
    }

    saveStore(store);
    res.json({ submission: sub });
  });

  app.post('/api/local-lens/:id/report', actionLimiter, (req, res) => {
    const store = getStore();
    const sub = store.localSubmissions.find((s) => s.id === req.params.id);
    if (!sub) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }
    const { reason } = req.body as { reason?: string };
    if (!reason?.trim()) {
      res.status(400).json({ error: 'Report reason is required.' });
      return;
    }
    sub.reports.push({
      id: `rep-${Date.now().toString(36)}`,
      reason: reason.trim().slice(0, 200),
      reportedAt: new Date().toISOString(),
    });
    if (sub.reports.length >= 2) {
      sub.status = 'pending'; // Return to review if flagged twice
    }
    saveStore(store);
    res.json({ submission: sub });
  });

  // Real landmark/place photographs from Wikipedia & Wikimedia Commons (key-free, cached 24h)
  app.get('/api/place-photo', async (req, res) => {
    const name = String(req.query.name || '').trim();
    const city = String(req.query.city || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Place name is required.' });
      return;
    }
    const photos = await fetchRealPlacePhotos(name, city);
    res.json({ photos });
  });

  // Live road distance & drive-time proxy using public OSRM routing API (never fakes road distance)
  app.get('/api/directions', async (req, res) => {
    const fromLat = Number(req.query.fromLat);
    const fromLng = Number(req.query.fromLng);
    const toLat = Number(req.query.toLat);
    const toLng = Number(req.query.toLng);
    if (
      !Number.isFinite(fromLat) ||
      !Number.isFinite(fromLng) ||
      !Number.isFinite(toLat) ||
      !Number.isFinite(toLng)
    ) {
      res.status(400).json({ error: 'Valid origin and destination coordinates are required.' });
      return;
    }

    const straightKm = haversineKm(fromLat, fromLng, toLat, toLng);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const url = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=false`;
      const osrmRes = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!osrmRes.ok) throw new Error(`OSRM HTTP ${osrmRes.status}`);
      const data = (await osrmRes.json()) as {
        routes?: Array<{ distance: number; duration: number }>;
      };
      const route = data.routes?.[0];
      if (!route) throw new Error('No road route returned');
      res.json({
        available: true,
        type: 'road',
        roadDistanceKm: Math.round((route.distance / 1000) * 10) / 10,
        durationMinutes: Math.max(1, Math.round(route.duration / 60)),
        straightLineKm: straightKm,
        provider: 'osrm',
      });
    } catch {
      res.json({
        available: false,
        type: 'straight-line',
        straightLineKm: straightKm,
        roadDistanceKm: null,
        durationMinutes: null,
        provider: 'haversine',
      });
    }
  });

  // Stage 8: "WhereTo Live" contextual around-me-right-now radar
  app.get('/api/live-radar', async (req, res) => {
    const store = getStore();
    const citySlug = String(req.query.city || 'jaipur');
    const cityMeta =
      store.cities.find((c) => c.slug === citySlug) || store.cities[0];

    const lat = req.query.lat ? Number(req.query.lat) : cityMeta.lat;
    const lng = req.query.lng ? Number(req.query.lng) : cityMeta.lng;
    const weather = await getReliableWeather(lat, lng);

    const maxDistanceKm = req.query.maxDistance ? Number(req.query.maxDistance) : undefined;
    const budgetTier = (req.query.budget as BudgetTier | 'any') || 'any';
    const mood = (req.query.mood as MoodTag | 'any') || 'any';
    const category = (req.query.category as PlaceCategory | 'any') || 'any';
    const timeOfDay = (req.query.time as TimeOfDay) || (weather.isDay ? 'golden-hour' : 'night');

    const all = scoreAndFilterPlaces(store.places, cityMeta, {
      citySlug: cityMeta.slug,
      weather: weather.condition,
      timeOfDay,
      budgetTier,
      mood,
      category,
      maxDistanceKm,
      userLat: lat,
      userLng: lng,
      strictContext: false,
    });

    const nearby = [...all].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 4);
    const weatherMatched = all.filter((p) => p.isWeatherIdeal).slice(0, 4);
    const foodPicks = all.filter((p) => p.category === 'eatery' || p.category === 'cafe').slice(0, 4);
    const hiddenGems = all.filter((p) => p.isHiddenGem).slice(0, 4);
    const sunsetSpots = all.filter((p) => p.bestTimes.includes('golden-hour') || p.category === 'viewpoint' || p.category === 'rooftop').slice(0, 4);
    const indoorBackups = all.filter((p) => p.inferredEnvironment !== 'outdoor').slice(0, 4);

    res.json({
      refreshedAt: new Date().toISOString(),
      city: cityMeta,
      weather,
      eventsNotice: process.env.EVENTBRITE_TOKEN
        ? 'Live event feed connected.'
        : 'No external event-ticketing API key (EVENTBRITE_TOKEN) configured — showing live weather + time-synced local venue experiences.',
      sections: {
        nearby,
        weatherMatched,
        foodPicks,
        hiddenGems,
        sunsetSpots,
        indoorBackups,
      },
    });
  });
}
