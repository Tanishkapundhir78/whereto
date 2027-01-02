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

export type EnvironmentPref = 'indoor' | 'outdoor' | 'mixed';
export type CrowdLevel = 'very-quiet' | 'moderate' | 'crowded' | 'extremely-crowded';
export type TravelMode = 'walk' | 'cab' | 'bike' | 'transit';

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
  address?: string;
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
  environment?: EnvironmentPref;
  openingHoursText?: string; // Only when explicitly verified/known
  accessibilityNote?: string;
  imageUrl?: string;
  photoUrl?: string;
  accentGradient: string;
  source: 'curated' | 'auto-osm' | 'auto-feed' | 'local-verified';
  discoveredAt: string;
  isNewDiscovery?: boolean;
  localVerified?: LocalVerification;
}

export interface ScoreBreakdown {
  preferenceScore: number;
  budgetScore: number;
  distanceScore: number;
  weatherScore: number;
  timeScore: number;
  ratingScore: number;
  weights: {
    preference: number;
    budget: number;
    distance: number;
    weather: number;
    time: number;
    rating: number;
  };
}

export interface ScoredPlace extends Place {
  intelligenceScore: number;
  worthItScore?: number;
  worthItLabel?:
    | 'Absolutely Worth Visiting'
    | 'Hidden Gem'
    | 'Great Experience'
    | 'Best for Short Visits'
    | 'Worth Visiting Early Morning';
  worthItReasons?: string[];
  scoreBreakdown: ScoreBreakdown;
  summaryReason: string;
  matchReasons: string[];
  distanceKm: number;
  distanceType?: 'straight-line' | 'road';
  distanceDisplayText?: string;
  travelTimeText: string;
  distanceFromLabel: string;
  isOpenNowLikely: boolean;
  isWeatherIdeal: boolean;
  isMoodMatch: boolean;
  bestTimeHint: string;
  inferredEnvironment: EnvironmentPref;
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

export interface HourlyForecastPoint {
  time: string;
  tempC: number;
  rainProbability: number;
  weatherCode: number;
  condition: WeatherCondition;
}

export interface DailyForecastPoint {
  date: string;
  tempMinC: number;
  tempMaxC: number;
  sunrise: string;
  sunset: string;
  rainProbabilityMax: number;
  weatherCode: number;
  condition: WeatherCondition;
  label: string;
}

export interface WeatherIntelligenceAdvice {
  banner: string;
  recommendedEnvironment: EnvironmentPref;
  sunsetWindowActive: boolean;
  rainAlert: boolean;
  heatAlert: boolean;
  pleasantOutdoor: boolean;
}

export interface LiveWeather {
  available: boolean;
  tempC: number | null;
  feelsLikeC: number | null;
  humidity: number | null;
  windKph: number | null;
  rainProbability: number | null;
  condition: WeatherCondition;
  label: string;
  isDay: boolean;
  sunrise: string | null;
  sunset: string | null;
  timezone: string | null;
  localTimeIso: string | null;
  hourly: HourlyForecastPoint[];
  daily: DailyForecastPoint[];
  intelligence: WeatherIntelligenceAdvice;
  source: 'open-meteo' | 'openweathermap' | 'wttr' | 'unavailable';
  updatedAt: string | null;
  cacheHit?: boolean;
  error?: string;
}

export type GroupType = 'solo' | 'besties' | 'date' | 'family' | 'workation';

export interface OutingStop {
  order: number;
  slotLabel: string;
  arrivalTimeText?: string;
  durationMinutes: number;
  distanceFromPrevKm?: number;
  estimatedStopCost?: number;
  travelNote: string;
  reason: string;
  suggestedActivity?: string;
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
  durationPreset?: '1h' | '2h' | 'half-day' | 'full-day';
  travelMode?: TravelMode;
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

export interface SavedItinerary extends OutingPlan {
  id: string;
  userId: string;
  createdAt: string;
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
  budgetMax?: number;
  preferredDate?: string;
  preferredMoods?: MoodTag[];
  choices: Record<string, VoteChoice>;
  createdAt: string;
}

export interface GroupParticipantPref {
  name: string;
  budgetMax: number;
  preferredDate: string;
  moods: MoodTag[];
  joinedAt: string;
}

export interface GroupVotePoll {
  id: string;
  title: string;
  city: string;
  citySlug: string;
  createdBy: string;
  expiresAt?: string;
  preferredDates?: string[];
  participants?: GroupParticipantPref[];
  options: GroupVoteOption[];
  votes: GroupVoteRecord[];
  winnerOptionId: string | null;
  groupCompatibilitySummary?: string;
  createdAt: string;
}

export interface UserPreferences {
  homeCity: string;
  preferredDistanceKm: number;
  budgetPreference: BudgetTier | 'any';
  favoriteActivities: PlaceCategory[];
  preferredEnvironments: EnvironmentPref;
  favoriteMood: MoodTag | 'any';
  travelStyle: GroupType;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  emailVerified: boolean;
  verificationCode?: string;
  resetTokenHash?: string;
  resetExpiresAt?: string;
  googleSub?: string;
  avatarUrl?: string;
  homeCity: string;
  favoriteMood: MoodTag | 'any';
  preferences: UserPreferences;
  savedPlaceIds: string[];
  recentlyViewedIds: string[];
  searchHistory: Array<{ query: string; citySlug: string; at: string }>;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  avatarUrl?: string;
  homeCity: string;
  favoriteMood: MoodTag | 'any';
  preferences: UserPreferences;
  savedPlaceIds: string[];
  recentlyViewedIds: string[];
  searchHistory: Array<{ query: string; citySlug: string; at: string }>;
  createdAt: string;
}

export interface AuthSession {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  topic: 'general' | 'city-request' | 'bug' | 'partnership';
  message: string;
  createdAt: string;
}

export interface FeedbackEntry {
  id: string;
  name: string;
  rating: number;
  category: 'experience' | 'vibe-galaxy' | 'places' | 'feature-idea';
  message: string;
  createdAt: string;
}

export interface VibeEnginePick {
  slot: 'peaceful' | 'romantic' | 'food' | 'photography' | 'unexpected';
  title: string;
  whySelected: string;
  place: ScoredPlace;
}

export interface VibeEngineResponse {
  headline: string;
  contextSummary: string;
  picks: VibeEnginePick[];
}

export interface CrowdReport {
  id: string;
  placeId: string;
  level: CrowdLevel;
  waitMinutes?: number;
  note?: string;
  reporterName: string;
  reportedAt: string;
}

export interface CrowdIntelligenceSummary {
  placeId: string;
  currentLevel: CrowdLevel;
  dataSourceLabel: 'LIVE DATA' | 'ESTIMATED DATA' | 'HISTORICAL DATA';
  preferredHours: string;
  waitEstimateText: string;
  recentReports: CrowdReport[];
  hourlyPattern: Array<{ hourLabel: string; level: CrowdLevel; occupancyPct: number }>;
}

export interface MemoryEntry {
  id: string;
  userId: string;
  placeId: string;
  placeName: string;
  city: string;
  citySlug: string;
  category: PlaceCategory;
  lat: number;
  lng: number;
  visitedAt: string;
  rating: number;
  note: string;
  photoUrl?: string;
  createdAt: string;
}

export interface LocalSubmission {
  id: string;
  citySlug: string;
  cityName: string;
  name: string;
  neighborhood: string;
  category: PlaceCategory;
  avgCostPerPerson: number;
  bestOrder: string;
  description: string;
  photoUrl?: string;
  submittedBy: string;
  status: 'pending' | 'approved' | 'rejected';
  reports: Array<{ id: string; reason: string; reportedAt: string }>;
  createdAt: string;
}

export interface PlaceReview {
  id: string;
  placeId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface PlanBResponse {
  triggerReason: string;
  suitable: boolean;
  alternatives: Array<ScoredPlace & { planBReason: string }>;
}

export interface AssistantMessageResponse {
  reply: string;
  parsedIntent: {
    citySlug: string;
    budgetMax: number | null;
    availableMinutes: number | null;
    mood: MoodTag | 'any';
    environment: EnvironmentPref;
    avoidCrowded: boolean;
    groupHint: GroupType | null;
    focusPhotography: boolean;
  };
  usedModel: 'gemini' | 'openai' | 'rule-engine';
  recommendations: ScoredPlace[];
}
