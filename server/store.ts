import fs from 'fs';
import path from 'path';
import {
  AuthSession,
  CityMeta,
  ContactMessage,
  CrowdReport,
  DiscoveryLogEntry,
  FeedbackEntry,
  GroupVotePoll,
  LocalSubmission,
  MemoryEntry,
  Place,
  PlaceReview,
  SavedItinerary,
  SharedOuting,
  UserAccount,
  UserPreferences,
} from '../shared/types';
import { SEED_CITIES, SEED_PLACES } from './seedData';
import { buildAllGeoCitiesAndPlaces } from './cityCatalogBuilder';
import { PHOTO_POOLS, pickPhoto } from './photoLibrary';

export interface StoreSchema {
  schemaVersion: number;
  cities: CityMeta[];
  places: Place[];
  sharedOutings: Record<string, SharedOuting>;
  groupVotes: Record<string, GroupVotePoll>;
  users: Record<string, UserAccount>;
  sessions: Record<string, AuthSession>;
  savedItineraries: Record<string, SavedItinerary[]>; // keyed by userId
  memories: Record<string, MemoryEntry[]>; // keyed by userId
  crowdReports: Record<string, CrowdReport[]>; // keyed by placeId
  placeReviews: Record<string, PlaceReview[]>; // keyed by placeId
  localSubmissions: LocalSubmission[];
  contactMessages: ContactMessage[];
  feedbackEntries: FeedbackEntry[];
  discoveryLogs: DiscoveryLogEntry[];
  lastAutoDiscoveryAt: string;
}

const CURRENT_SCHEMA_VERSION = 7;
const DATA_DIR = process.env.DATA_DIR?.trim() || path.join(process.cwd(), 'server', 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const ALL_FALLBACK_PHOTOS = Object.values(PHOTO_POOLS).flat();

function defaultPreferences(homeCity = 'jaipur', favoriteMood: UserPreferences['favoriteMood'] = 'any'): UserPreferences {
  return {
    homeCity,
    preferredDistanceKm: 15,
    budgetPreference: 'any',
    favoriteActivities: ['cafe', 'hidden-spot', 'viewpoint'],
    preferredEnvironments: 'mixed',
    favoriteMood,
    travelStyle: 'besties',
  };
}

function normalizeUserAccount(u: Partial<UserAccount>): UserAccount | null {
  if (!u.id || !u.email) return null;
  const homeCity = u.homeCity || u.preferences?.homeCity || 'jaipur';
  const favMood = u.favoriteMood || u.preferences?.favoriteMood || 'any';
  return {
    id: u.id,
    name: u.name || 'Explorer',
    email: u.email.toLowerCase(),
    passwordHash: u.passwordHash || '',
    passwordSalt: u.passwordSalt || '',
    emailVerified: Boolean(u.emailVerified),
    verificationCode: u.verificationCode,
    resetTokenHash: u.resetTokenHash,
    resetExpiresAt: u.resetExpiresAt,
    googleSub: u.googleSub,
    avatarUrl: u.avatarUrl,
    homeCity,
    favoriteMood: favMood,
    preferences: {
      ...defaultPreferences(homeCity, favMood),
      ...(u.preferences || {}),
      homeCity,
      favoriteMood: favMood,
    },
    savedPlaceIds: Array.isArray(u.savedPlaceIds) ? u.savedPlaceIds : [],
    recentlyViewedIds: Array.isArray(u.recentlyViewedIds) ? u.recentlyViewedIds : [],
    searchHistory: Array.isArray(u.searchHistory) ? u.searchHistory : [],
    createdAt: u.createdAt || new Date().toISOString(),
  };
}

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

function migrateSessions(rawSessions: Record<string, unknown> | undefined): Record<string, AuthSession> {
  const out: Record<string, AuthSession> = {};
  if (!rawSessions) return out;
  const now = Date.now();
  for (const [token, val] of Object.entries(rawSessions)) {
    if (typeof val === 'string') {
      out[token] = {
        token,
        userId: val,
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + 1000 * 60 * 60 * 24 * 14).toISOString(),
      };
    } else if (val && typeof val === 'object' && 'userId' in val) {
      const s = val as AuthSession;
      if (new Date(s.expiresAt).getTime() > now) {
        out[token] = s;
      }
    }
  }
  return out;
}

function buildFreshInitialStore(preserved?: Partial<StoreSchema>): StoreSchema {
  const seedFiltered = SEED_PLACES.filter((p) => p.rating >= 3.0).map(enrichPlacePhoto);
  const { cities, places } = buildAllGeoCitiesAndPlaces(SEED_CITIES, seedFiltered);

  const migratedUsers: Record<string, UserAccount> = {};
  if (preserved?.users) {
    for (const [uid, u] of Object.entries(preserved.users)) {
      const normalized = normalizeUserAccount(u);
      if (normalized) migratedUsers[uid] = normalized;
    }
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    cities,
    places: dedupeCityPhotos(places.filter((p) => p.rating >= 3.0).map(enrichPlacePhoto)),
    sharedOutings: preserved?.sharedOutings || {},
    groupVotes: preserved?.groupVotes || {},
    users: migratedUsers,
    sessions: migrateSessions(preserved?.sessions as Record<string, unknown> | undefined),
    savedItineraries: preserved?.savedItineraries || {},
    memories: preserved?.memories || {},
    crowdReports: preserved?.crowdReports || {},
    placeReviews: preserved?.placeReviews || {},
    localSubmissions: preserved?.localSubmissions || [],
    contactMessages: preserved?.contactMessages || [],
    feedbackEntries: preserved?.feedbackEntries || [],
    discoveryLogs: preserved?.discoveryLogs || [],
    lastAutoDiscoveryAt: preserved?.lastAutoDiscoveryAt || new Date().toISOString(),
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
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    if ((parsed.schemaVersion ?? 1) < CURRENT_SCHEMA_VERSION) {
      const upgraded = buildFreshInitialStore(parsed);
      fs.writeFileSync(STORE_PATH, JSON.stringify(upgraded, null, 2), 'utf-8');
      return upgraded;
    }

    const normalizedUsers: Record<string, UserAccount> = {};
    for (const [uid, u] of Object.entries(parsed.users || {})) {
      const norm = normalizeUserAccount(u);
      if (norm) normalizedUsers[uid] = norm;
    }

    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      cities: parsed.cities || SEED_CITIES,
      places: dedupeCityPhotos((parsed.places || []).filter((p) => p.rating >= 3.0).map(enrichPlacePhoto)),
      sharedOutings: parsed.sharedOutings || {},
      groupVotes: parsed.groupVotes || {},
      users: normalizedUsers,
      sessions: migrateSessions(parsed.sessions as Record<string, unknown> | undefined),
      savedItineraries: parsed.savedItineraries || {},
      memories: parsed.memories || {},
      crowdReports: parsed.crowdReports || {},
      placeReviews: parsed.placeReviews || {},
      localSubmissions: parsed.localSubmissions || [],
      contactMessages: parsed.contactMessages || [],
      feedbackEntries: parsed.feedbackEntries || [],
      discoveryLogs: parsed.discoveryLogs || [],
      lastAutoDiscoveryAt: parsed.lastAutoDiscoveryAt || new Date().toISOString(),
    };
  } catch {
    const fallback = buildFreshInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

let cachedStore: StoreSchema | null = null;
let placesByIdIndex = new Map<string, Place>();

function rebuildIndexes(store: StoreSchema): void {
  placesByIdIndex = new Map(store.places.map((p) => [p.id, p]));
}

export function getStore(): StoreSchema {
  if (!cachedStore) {
    cachedStore = ensureStoreFile();
    rebuildIndexes(cachedStore);
  }
  return cachedStore;
}

export function getPlaceById(placeId: string): Place | undefined {
  getStore();
  return placesByIdIndex.get(placeId);
}

export function saveStore(store: StoreSchema): void {
  store.places = store.places.filter((p) => Number(p.rating) >= 3.0);
  store.schemaVersion = CURRENT_SCHEMA_VERSION;
  cachedStore = store;
  rebuildIndexes(store);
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
