import fs from 'fs';
import path from 'path';
import {
  CityMeta,
  DiscoveryLogEntry,
  Place,
  SharedOuting,
} from '../shared/types';
import { SEED_CITIES, SEED_PLACES } from './seedData';

export interface StoreSchema {
  cities: CityMeta[];
  places: Place[];
  sharedOutings: Record<string, SharedOuting>;
  discoveryLogs: DiscoveryLogEntry[];
  lastAutoDiscoveryAt: string;
}

const DATA_DIR = path.join(process.cwd(), 'server', 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const DEFAULT_PHOTOS_BY_CATEGORY: Record<string, string[]> = {
  cafe: [
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80',
  ],
  rooftop: [
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1533777857889-4be7c70b33f7?auto=format&fit=crop&w=900&q=80',
  ],
  gallery: [
    'https://images.unsplash.com/photo-1545989253-02cc26577f88?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=900&q=80',
  ],
  'hidden-spot': [
    'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=900&q=80',
  ],
  eatery: [
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=80',
  ],
  bookstore: [
    'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=900&q=80',
  ],
  viewpoint: [
    'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=900&q=80',
  ],
  nightlife: [
    'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?auto=format&fit=crop&w=900&q=80',
  ],
};

function enrichPlacePhoto(place: Place, idx: number): Place {
  if (place.photoUrl) return place;
  const pool = DEFAULT_PHOTOS_BY_CATEGORY[place.category] || DEFAULT_PHOTOS_BY_CATEGORY.cafe;
  return { ...place, photoUrl: pool[idx % pool.length] };
}

function ensureStoreFile(): StoreSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(STORE_PATH)) {
    const initial: StoreSchema = {
      cities: SEED_CITIES,
      places: SEED_PLACES.filter((p) => p.rating >= 3.0).map(enrichPlacePhoto),
      sharedOutings: {},
      discoveryLogs: [],
      lastAutoDiscoveryAt: new Date().toISOString(),
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }

  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as StoreSchema;
    // Always guarantee rating >= 3.0 invariant and enrich missing photos
    parsed.places = (parsed.places || []).filter((p) => p.rating >= 3.0).map(enrichPlacePhoto);
    return parsed;
  } catch {
    const fallback: StoreSchema = {
      cities: SEED_CITIES,
      places: SEED_PLACES.filter((p) => p.rating >= 3.0).map(enrichPlacePhoto),
      sharedOutings: {},
      discoveryLogs: [],
      lastAutoDiscoveryAt: new Date().toISOString(),
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

let cachedStore: StoreSchema | null = null;

export function getStore(): StoreSchema {
  if (!cachedStore) {
    cachedStore = ensureStoreFile();
  }
  return cachedStore;
}

export function saveStore(store: StoreSchema): void {
  // Enforce >= 3.0 rating gate before persisting
  store.places = store.places.filter((p) => Number(p.rating) >= 3.0);
  cachedStore = store;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function addDiscoveredPlaces(
  cityMeta: CityMeta | null,
  newPlaces: Place[],
  source: 'auto-osm' | 'auto-feed'
): Place[] {
  const store = getStore();

  if (cityMeta && !store.cities.some((c) => c.slug === cityMeta.slug)) {
    store.cities.push(cityMeta);
  }

  const existingKeys = new Set(
    store.places.map((p) => `${p.citySlug}::${p.name.trim().toLowerCase()}`)
  );

  const accepted: Place[] = [];
  for (const candidate of newPlaces) {
    // Hard quality gate: strictly >= 3.0 stars
    if (candidate.rating < 3.0) continue;
    const key = `${candidate.citySlug}::${candidate.name.trim().toLowerCase()}`;
    if (existingKeys.has(key)) continue;

    existingKeys.add(key);
    const entry: Place = {
      ...candidate,
      source,
      isNewDiscovery: true,
      discoveredAt: candidate.discoveredAt || new Date().toISOString(),
    };
    store.places.unshift(entry);
    accepted.push(entry);

    store.discoveryLogs.unshift({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      placeId: entry.id,
      name: entry.name,
      city: entry.city,
      rating: entry.rating,
      category: entry.category,
      source,
      discoveredAt: entry.discoveredAt,
    });
  }

  store.discoveryLogs = store.discoveryLogs.slice(0, 40);
  store.lastAutoDiscoveryAt = new Date().toISOString();
  saveStore(store);

  return accepted;
}
