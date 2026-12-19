import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import {
  BudgetTier,
  GroupType,
  MoodTag,
  OutingPlan,
  PlaceCategory,
  SharedOuting,
  TimeOfDay,
  WeatherCondition,
} from '../shared/types';
import { addDiscoveredPlaces, getStore, saveStore } from './store';
import {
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
        ? `Auto-Radar discovered ${added.length} new ≥3.0★ spot${added.length > 1 ? 's' : ''}!`
        : 'Auto-Radar scanned live feeds — all current ≥3.0★ spots are synced.',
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
  console.log(`✨ Whereto Intelligence Server running on http://localhost:${PORT}`);
});
