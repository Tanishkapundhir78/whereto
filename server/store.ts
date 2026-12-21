import fs from 'fs';
import path from 'path';
import {
  CityMeta,
  DiscoveryLogEntry,
  GroupVotePoll,
  Place,
  SharedOuting,
} from '../shared/types';
import { SEED_CITIES, SEED_PLACES } from './seedData';
import { buildAllGeoCitiesAndPlaces } from './cityCatalogBuilder';
import { PHOTO_POOLS, pickPhoto } from './photoLibrary';

export interface StoreSchema {
  schemaVersion?: number;
  cities: CityMeta[];
  places: Place[];
  sharedOutings: Record<string, SharedOuting>;
  groupVotes?: Record<string, GroupVotePoll>;
  discoveryLogs: DiscoveryLogEntry[];
  lastAutoDiscoveryAt: string;
}

const CURRENT_SCHEMA_VERSION = 6;
const DATA_DIR = path.join(process.cwd(), 'server', 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const ALL_FALLBACK_PHOTOS = Object.values(PHOTO_POOLS).flat();

function enrichPlacePhoto(place: Place, idx: number): Place {
  const resolved = place.imageUrl || place.photoUrl || pickPhoto(place.category, idx);
  return {
    ...place,
    imageUrl: resolved,
    photoUrl: resolved,
  };
}

function dedupeCityPhotos(places: Place[]): Place[] {
  const usedPerCity = new Map<string, Set<string>>();
  return places.map((place, idx) => {
    const used = usedPerCity.get(place.citySlug) || new Set<string>();
    usedPerCity.set(place.citySlug, used);

    let chosen = place.imageUrl || place.photoUrl || pickPhoto(place.category, idx);
    if (used.has(chosen)) {
      const catPool = PHOTO_POOLS[place.category] || ALL_FALLBACK_PHOTOS;
      const altInCat = catPool.find((u) => !used.has(u));
      const altAny = ALL_FALLBACK_PHOTOS.find((u) => !used.has(u));
      chosen = altInCat || altAny || chosen;
    }
    used.add(chosen);
    return {
      ...place,
      imageUrl: chosen,
      photoUrl: chosen,
    };
  });
}

function buildFreshInitialStore(
  existingSharedOutings: Record<string, SharedOuting> = {},
  existingLogs: DiscoveryLogEntry[] = [],
  existingVotes: Record<string, GroupVotePoll> = {}
): StoreSchema {
  const seedFiltered = SEED_PLACES.filter((p) => p.rating >= 3.0).map(enrichPlacePhoto);
  const { cities, places } = buildAllGeoCitiesAndPlaces(SEED_CITIES, seedFiltered);
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    cities,
    places: dedupeCityPhotos(places.filter((p) => p.rating >= 3.0).map(enrichPlacePhoto)),
    sharedOutings: existingSharedOutings,
    groupVotes: existingVotes,
    discoveryLogs: existingLogs,
    lastAutoDiscoveryAt: new Date().toISOString(),
  };
}

function ensureStoreFile(): StoreSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(STORE_PATH)) {
    const initial = buildFreshInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }

  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as StoreSchema;
    if ((parsed.schemaVersion ?? 1) < CURRENT_SCHEMA_VERSION) {
      // Upgrade seamlessly to full all-India catalog & distinct vibes while keeping shared outings!
      const upgraded = buildFreshInitialStore(
        parsed.sharedOutings || {},
        parsed.discoveryLogs || [],
        parsed.groupVotes || {}
      );
      fs.writeFileSync(STORE_PATH, JSON.stringify(upgraded, null, 2), 'utf-8');
      return upgraded;
    }

    parsed.groupVotes = parsed.groupVotes || {};
    parsed.places = dedupeCityPhotos(
      (parsed.places || []).filter((p) => p.rating >= 3.0).map(enrichPlacePhoto)
    );
    return parsed;
  } catch {
    const fallback = buildFreshInitialStore();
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
  store.places = store.places.filter((p) => Number(p.rating) >= 3.0);
  store.schemaVersion = CURRENT_SCHEMA_VERSION;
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
  let idx = 0;
  for (const candidate of newPlaces) {
    if (candidate.rating < 3.0) continue;
    const key = `${candidate.citySlug}::${candidate.name.trim().toLowerCase()}`;
    if (existingKeys.has(key)) continue;

    existingKeys.add(key);
    const entry: Place = enrichPlacePhoto(
      {
        ...candidate,
        source,
        isNewDiscovery: true,
        discoveredAt: candidate.discoveredAt || new Date().toISOString(),
      },
      idx++
    );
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

  store.places = dedupeCityPhotos(store.places);
  store.discoveryLogs = store.discoveryLogs.slice(0, 40);
  store.lastAutoDiscoveryAt = new Date().toISOString();
  saveStore(store);

  return accepted;
}
