export type MoodTag =
  | 'cozy'
  | 'main-character'
  | 'late-night'
  | 'deep-work'
  | 'artsy'
  | 'thrill'
  | 'romantic'
  | 'chill-social';

export type WeatherCondition =
  | 'sunny'
  | 'rainy'
  | 'breezy'
  | 'golden'
  | 'chilly'
  | 'cloudy';

export type TimeOfDay =
  | 'morning'
  | 'afternoon'
  | 'golden-hour'
  | 'night'
  | 'late-night';

export type BudgetTier = 'pocket' | 'mid' | 'splurge';

export type PlaceCategory =
  | 'cafe'
  | 'rooftop'
  | 'gallery'
  | 'hidden-spot'
  | 'eatery'
  | 'bookstore'
  | 'viewpoint'
  | 'nightlife';

export type ThemeKey =
  | 'jaipur'
  | 'tokyo'
  | 'goa'
  | 'paris'
  | 'mumbai'
  | 'bengaluru'
  | 'dynamic';

export interface LocalVerification {
  verifiedBy: string;
  note: string;
  photoUrl?: string;
  submittedAt: string;
}

export interface Place {
  id: string;
  name: string;
  city: string;
  citySlug: string;
  neighborhood: string;
  category: PlaceCategory;
  rating: number; // Strictly >= 3.0
  reviewCount: number;
  hiddenGemScore: number; // 0 - 100
  isHiddenGem: boolean;
  moods: MoodTag[];
  bestWeather: WeatherCondition[];
  bestTimes: TimeOfDay[];
  budgetTier: BudgetTier;
  avgCostPerPerson: number;
  currency: string;
  currencySymbol: string;
  lat: number;
  lng: number;
  tagline: string;
  description: string;
  vibeCheck: string;
  bestOrder: string;
  tags: string[];
  imageUrl?: string;
  photoUrl?: string;
  accentGradient: string;
  source: 'curated' | 'auto-osm' | 'auto-feed' | 'local-verified';
  discoveredAt: string;
  isNewDiscovery?: boolean;
  localVerified?: LocalVerification;
}

export interface ScoredPlace extends Place {
  intelligenceScore: number;
  summaryReason: string;
  matchReasons: string[];
  distanceKm: number;
  travelTimeText: string;
  distanceFromLabel: string;
  isOpenNowLikely: boolean;
  isWeatherIdeal: boolean;
  isMoodMatch: boolean;
  bestTimeHint: string;
}

export interface CityMeta {
  slug: string;
  name: string;
  country: string;
  region: string;
  tagline: string;
  currency: string;
  currencySymbol: string;
  lat: number;
  lng: number;
  neighborhoods: string[];
  themeKey: ThemeKey;
  autoDiscoveredCount?: number;
}

export interface LiveWeather {
  tempC: number;
  condition: WeatherCondition;
  label: string;
  windKph: number;
  isDay: boolean;
  source: 'open-meteo' | 'simulated';
  updatedAt: string;
}

export type GroupType = 'solo' | 'besties' | 'date' | 'family' | 'workation';

export interface OutingStop {
  order: number;
  slotLabel: string;
  durationMinutes: number;
  travelNote: string;
  reason: string;
  place: ScoredPlace;
}

export interface OutingPlan {
  id?: string;
  title: string;
  subtitle: string;
  city: string;
  citySlug: string;
  groupType: GroupType;
  peopleCount: number;
  mood: MoodTag | 'any';
  weather: WeatherCondition;
  timeOfDay: TimeOfDay;
  budgetTier: BudgetTier | 'any';
  stops: OutingStop[];
  estimatedPerPerson: number;
  estimatedTotal: number;
  currencySymbol: string;
  intelligenceSummary: string;
}

export interface OutingNote {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface SharedOuting extends OutingPlan {
  id: string;
  createdAt: string;
  reactions: {
    heart: number;
    fire: number;
    sparkle: number;
  };
  notes: OutingNote[];
}

export interface DiscoveryLogEntry {
  id: string;
  placeId: string;
  name: string;
  city: string;
  rating: number;
  category: PlaceCategory;
  source: 'auto-osm' | 'auto-feed';
  discoveredAt: string;
}

export interface AutoDiscoveryStatus {
  enabled: boolean;
  intervalSeconds: number;
  lastRunAt: string;
  nextRunAt: string;
  totalPlaces: number;
  totalAutoAdded: number;
  recentDiscoveries: DiscoveryLogEntry[];
}

export interface GeoDistrictCity {
  name: string;
  district: string;
  lat: number;
  lng: number;
  vibeNote: string;
}

export interface GeoStateRegion {
  id: string;
  name: string;
  country: string;
  type: 'state' | 'ut' | 'global';
  lat: number;
  lng: number;
  places: GeoDistrictCity[];
}

export type VoteChoice = 'yes' | 'maybe' | 'no';

export interface GroupVoteOption {
  id: string;
  place: ScoredPlace;
  yes: number;
  maybe: number;
  no: number;
}

export interface GroupVoteRecord {
  id: string;
  voterName: string;
  choices: Record<string, VoteChoice>;
  createdAt: string;
}

export interface GroupVotePoll {
  id: string;
  title: string;
  city: string;
  citySlug: string;
  createdBy: string;
  options: GroupVoteOption[];
  votes: GroupVoteRecord[];
  winnerOptionId: string | null;
  createdAt: string;
}
