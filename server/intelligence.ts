import {
  BudgetTier,
  CityMeta,
  EnvironmentPref,
  GroupType,
  MoodTag,
  OutingPlan,
  OutingStop,
  Place,
  PlaceCategory,
  PlanBResponse,
  ScoreBreakdown,
  ScoredPlace,
  TimeOfDay,
  TravelMode,
  UserPreferences,
  VibeEnginePick,
  VibeEngineResponse,
  WeatherCondition,
} from '../shared/types';

export interface ScoringWeights {
  preference: number; // max 28
  budget: number; // max 16
  distance: number; // max 16
  weather: number; // max 18
  time: number; // max 12
  rating: number; // max 10
}

export const DEFAULT_SCORE_WEIGHTS: ScoringWeights = {
  preference: 28,
  budget: 16,
  distance: 16,
  weather: 18,
  time: 12,
  rating: 10,
};

export interface FilterCriteria {
  citySlug: string;
  mood?: MoodTag | 'any';
  weather?: WeatherCondition;
  timeOfDay?: TimeOfDay;
  budgetTier?: BudgetTier | 'any';
  budgetMaxAmount?: number | null;
  category?: PlaceCategory | 'any';
  neighborhood?: string | 'any';
  environmentPref?: EnvironmentPref;
  maxDistanceKm?: number | null;
  hiddenGemsOnly?: boolean;
  strictContext?: boolean;
  minRating?: number; // clamped >= 3.0
  userLat?: number;
  userLng?: number;
  userLocationLabel?: string;
  search?: string;
  userPreferences?: Partial<UserPreferences>;
  weights?: ScoringWeights;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  // True straight-line great-circle distance (never disguised as road distance)
  return Math.round(R * c * 100) / 100;
}

export function formatDistanceLabel(distanceKm: number): string {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) return 'Distance unavailable';
  if (distanceKm < 1) {
    return `${Math.max(50, Math.round(distanceKm * 1000))} m away`;
  }
  return `${distanceKm.toFixed(1)} km away`;
}

export function formatTravelTime(distanceKm: number, mode: TravelMode = 'cab'): string {
  // Explicitly marked straight-line estimate when live routing data isn't attached
  if (mode === 'walk' || distanceKm <= 1.0) {
    return `~${Math.max(2, Math.round(distanceKm * 14))} min est. walk (straight-line)`;
  }
  if (mode === 'bike') {
    return `~${Math.max(4, Math.round(distanceKm * 2.6))} min est. ride`;
  }
  if (mode === 'transit') {
    return `~${Math.max(6, Math.round(distanceKm * 3.8))} min est. transit`;
  }
  if (distanceKm <= 35) {
    return `~${Math.max(5, Math.round(distanceKm * 3.0))} min est. drive`;
  }
  if (distanceKm <= 220) {
    const hrs = (distanceKm / 45).toFixed(1);
    return `~${hrs} hr est. road trip`;
  }
  const flightHrs = Math.max(1, Math.round(distanceKm / 680) + 1);
  return `~${flightHrs} hr est. flight`;
}

export function inferPlaceEnvironment(place: Place): EnvironmentPref {
  if (place.environment) return place.environment;
  if (place.category === 'rooftop' || place.category === 'viewpoint') return 'outdoor';
  if (place.category === 'bookstore' || place.category === 'gallery') return 'indoor';
  if (place.category === 'hidden-spot') {
    const text = `${place.tagline} ${place.tags.join(' ')}`.toLowerCase();
    if (text.includes('park') || text.includes('lake') || text.includes('hill') || text.includes('ghat') || text.includes('stepwell')) {
      return 'outdoor';
    }
    return 'mixed';
  }
  if (place.category === 'cafe' || place.category === 'eatery' || place.category === 'nightlife') {
    return place.bestWeather.includes('rainy') ? 'indoor' : 'mixed';
  }
  return 'mixed';
}

const WEATHER_SHORT: Record<WeatherCondition, string> = {
  sunny: 'sunny',
  rainy: 'rainy',
  breezy: 'breezy',
  golden: 'golden hour',
  chilly: 'chilly',
  cloudy: 'cloudy',
};

const TIME_SHORT: Record<TimeOfDay, string> = {
  morning: 'morning',
  afternoon: 'afternoon',
  'golden-hour': 'sunset',
  night: 'night',
  'late-night': 'late night',
};

function computeBestTimeHint(place: Place, weather?: WeatherCondition): string {
  const day = new Date().getDay();
  const isWeekend = day === 0 || day === 5 || day === 6;

  if (weather === 'rainy' && inferPlaceEnvironment(place) === 'outdoor') {
    return 'Rain forecasted — consider waiting for clear skies or pick an indoor Plan B below.';
  }

  if (place.bestTimes.includes('golden-hour')) {
    return isWeekend
      ? 'Estimated sweet spot: 4:30 PM — weekend sunset crowds pick up after 6:00 PM.'
      : 'Estimated sweet spot: 5:00 PM — lively after 6:30 PM; Mon–Thu tends to be breezier.';
  }
  if (place.bestTimes.includes('morning')) {
    return isWeekend
      ? 'Arrive before 10:15 AM — weekend brunch queues typically peak around 12:30 PM.'
      : 'Best window: 8:30–11:00 AM for calm light and easy seating.';
  }
  if (place.bestTimes.includes('late-night')) {
    return isWeekend
      ? 'Best around 9:15 PM before peak late-evening waitlists after 10:45 PM.'
      : 'Vibrant from 9:00 PM onward with minimal weekday wait.';
  }
  if (place.bestTimes.includes('afternoon')) {
    return 'Quiet window around 3:30 PM before the 6:00 PM evening crowd.';
  }
  return isWeekend
    ? 'Arrive around 7:15 PM ahead of the 8:30 PM dinner rush.'
    : 'Relaxed 7:30 PM dinner window with lighter tables.';
}

function buildSummaryReason(
  place: Place,
  criteria: FilterCriteria,
  isWeatherIdeal: boolean,
  isOpenNowLikely: boolean
): string {
  const parts: string[] = [];

  if (criteria.mood && criteria.mood !== 'any' && place.moods.includes(criteria.mood)) {
    const mLabel = criteria.mood.replace('-', ' ');
    parts.push(mLabel.charAt(0).toUpperCase() + mLabel.slice(1));
  } else if (place.moods[0]) {
    const mLabel = place.moods[0].replace('-', ' ');
    parts.push(mLabel.charAt(0).toUpperCase() + mLabel.slice(1));
  }

  if (criteria.weather && isWeatherIdeal) {
    parts.push(WEATHER_SHORT[criteria.weather]);
  } else if (criteria.timeOfDay && isOpenNowLikely) {
    parts.push(TIME_SHORT[criteria.timeOfDay]);
  }

  const ceiling =
    place.budgetTier === 'pocket'
      ? `~${place.currencySymbol}${place.avgCostPerPerson} (pocket)`
      : place.budgetTier === 'mid'
        ? `~${place.currencySymbol}${place.avgCostPerPerson} (mid)`
        : `~${place.currencySymbol}${place.avgCostPerPerson} (splurge)`;
  parts.push(ceiling);

  return parts.join(' + ');
}

export function scoreAndFilterPlaces(
  allPlaces: Place[],
  cityMeta: CityMeta | undefined,
  criteria: FilterCriteria
): ScoredPlace[] {
  const weights = criteria.weights ?? DEFAULT_SCORE_WEIGHTS;
  const minRating = Math.max(3.0, criteria.minRating ?? 3.0);
  const hasUserCoords =
    typeof criteria.userLat === 'number' && typeof criteria.userLng === 'number';
  const refLat = hasUserCoords ? criteria.userLat! : cityMeta?.lat ?? 26.9124;
  const refLng = hasUserCoords ? criteria.userLng! : cityMeta?.lng ?? 75.7873;
  const distanceFromLabel = hasUserCoords
    ? criteria.userLocationLabel || 'from your location'
    : `from ${cityMeta?.name || 'city'} center`;
  const query = criteria.search?.trim().toLowerCase() || '';

  const effectiveBudgetTier =
    criteria.budgetTier && criteria.budgetTier !== 'any'
      ? criteria.budgetTier
      : criteria.userPreferences?.budgetPreference || 'any';

  const preferredDistanceKm = criteria.maxDistanceKm || criteria.userPreferences?.preferredDistanceKm || 15;

  let filtered = allPlaces.filter((place) => {
    if (place.rating < minRating) return false;
    if (place.citySlug !== criteria.citySlug) return false;
    if (criteria.mood && criteria.mood !== 'any' && !place.moods.includes(criteria.mood)) {
      return false;
    }
    if (criteria.category && criteria.category !== 'any' && place.category !== criteria.category) {
      return false;
    }
    if (
      criteria.neighborhood &&
      criteria.neighborhood !== 'any' &&
      place.neighborhood.toLowerCase() !== criteria.neighborhood.toLowerCase()
    ) {
      return false;
    }
    if (criteria.hiddenGemsOnly && !place.isHiddenGem && place.hiddenGemScore < 80) {
      return false;
    }
    if (criteria.budgetTier && criteria.budgetTier !== 'any' && place.budgetTier !== criteria.budgetTier) {
      return false;
    }
    if (typeof criteria.budgetMaxAmount === 'number' && criteria.budgetMaxAmount > 0) {
      if (place.avgCostPerPerson > criteria.budgetMaxAmount) return false;
    }
    if (criteria.environmentPref && criteria.environmentPref !== 'mixed') {
      const env = inferPlaceEnvironment(place);
      if (env !== 'mixed' && env !== criteria.environmentPref) return false;
    }
    if (query) {
      const hay = `${place.name} ${place.neighborhood} ${place.tagline} ${place.tags.join(' ')} ${place.category}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (typeof criteria.maxDistanceKm === 'number' && criteria.maxDistanceKm > 0) {
    const withinRange = filtered.filter(
      (p) => haversineKm(refLat, refLng, p.lat, p.lng) <= criteria.maxDistanceKm!
    );
    if (withinRange.length > 0) {
      filtered = withinRange;
    }
  }

  if (criteria.strictContext !== false && filtered.length > 3) {
    if (criteria.timeOfDay) {
      const timeMatches = filtered.filter((p) => p.bestTimes.includes(criteria.timeOfDay!));
      if (timeMatches.length >= 2) {
        filtered = timeMatches;
      }
    }
    if (criteria.weather && filtered.length > 3) {
      const weatherMatches = filtered.filter((p) => p.bestWeather.includes(criteria.weather!));
      if (weatherMatches.length >= 2) {
        filtered = weatherMatches;
      }
    }
  }

  const scored: ScoredPlace[] = filtered.map((place) => {
    const distanceKm = haversineKm(refLat, refLng, place.lat, place.lng);
    const inferredEnvironment = inferPlaceEnvironment(place);
    const isMoodMatch =
      !criteria.mood || criteria.mood === 'any' || place.moods.includes(criteria.mood);
    const isWeatherIdeal =
      !criteria.weather || place.bestWeather.includes(criteria.weather);
    const isOpenNowLikely =
      !criteria.timeOfDay || place.bestTimes.includes(criteria.timeOfDay);

    const reasons: string[] = [];

    // 1. Preference compatibility (mood + user activities + environment pref) (0..weights.preference)
    let prefRatio = 0.5;
    if (criteria.mood && criteria.mood !== 'any') {
      const moodPos = place.moods.indexOf(criteria.mood);
      if (moodPos === 0) {
        prefRatio = 0.96;
        reasons.push(`Primary ${criteria.mood.replace('-', ' ')} vibe match`);
      } else if (moodPos > 0) {
        prefRatio = 0.78;
        reasons.push(`Matches ${criteria.mood.replace('-', ' ')} mood`);
      } else {
        prefRatio = 0.25;
      }
    } else if (criteria.userPreferences?.favoriteMood && criteria.userPreferences.favoriteMood !== 'any') {
      prefRatio = place.moods.includes(criteria.userPreferences.favoriteMood) ? 0.9 : 0.52;
    } else {
      prefRatio = place.isHiddenGem ? 0.74 : 0.58;
    }

    if (criteria.userPreferences?.favoriteActivities?.includes(place.category)) {
      prefRatio = Math.min(1, prefRatio + 0.12);
      reasons.push(`Aligned with your ${place.category.replace('-', ' ')} preference`);
    }
    const envTarget = criteria.environmentPref || criteria.userPreferences?.preferredEnvironments || 'mixed';
    if (envTarget !== 'mixed' && inferredEnvironment === envTarget) {
      prefRatio = Math.min(1, prefRatio + 0.08);
    }
    const preferenceScore = Math.round(prefRatio * weights.preference * 10) / 10;

    // 2. Budget compatibility (0..weights.budget)
    let budgetRatio = 0.65;
    if (typeof criteria.budgetMaxAmount === 'number' && criteria.budgetMaxAmount > 0) {
      if (place.avgCostPerPerson <= criteria.budgetMaxAmount * 0.75) {
        budgetRatio = 1.0;
        reasons.push(`Comfortably under your ${place.currencySymbol}${criteria.budgetMaxAmount} budget`);
      } else if (place.avgCostPerPerson <= criteria.budgetMaxAmount) {
        budgetRatio = 0.85;
      } else {
        budgetRatio = 0.2;
      }
    } else if (effectiveBudgetTier !== 'any') {
      if (place.budgetTier === effectiveBudgetTier) {
        budgetRatio = 0.96;
        reasons.push(`Fits ${effectiveBudgetTier} budget tier`);
      } else if (
        (effectiveBudgetTier === 'mid' && place.budgetTier === 'pocket') ||
        (effectiveBudgetTier === 'splurge' && place.budgetTier === 'mid')
      ) {
        budgetRatio = 0.72;
      } else {
        budgetRatio = 0.28;
      }
    } else {
      budgetRatio = place.budgetTier === 'pocket' ? 0.85 : place.budgetTier === 'mid' ? 0.72 : 0.55;
    }
    const budgetScore = Math.round(budgetRatio * weights.budget * 10) / 10;

    // 3. Distance suitability (0..weights.distance)
    const distNorm = Math.max(0, 1 - distanceKm / Math.max(4, preferredDistanceKm * 1.4));
    const distanceScore = Math.round(distNorm * weights.distance * 10) / 10;
    if (distanceKm <= 3.5) {
      reasons.push(`Close by (${distanceKm} km away)`);
    }

    // 4. Weather suitability (0..weights.weather)
    let weatherRatio = 0.62;
    if (criteria.weather) {
      const wPos = place.bestWeather.indexOf(criteria.weather);
      if (wPos === 0) {
        weatherRatio = 1.0;
        reasons.push(`Prime pick for ${WEATHER_SHORT[criteria.weather]} weather`);
      } else if (wPos > 0) {
        weatherRatio = 0.78;
      } else if (criteria.weather === 'rainy' && inferredEnvironment === 'outdoor') {
        weatherRatio = 0.12;
      } else {
        weatherRatio = 0.35;
      }
    }
    const weatherScore = Math.round(weatherRatio * weights.weather * 10) / 10;

    // 5. Time suitability (0..weights.time)
    let timeRatio = 0.6;
    if (criteria.timeOfDay) {
      const tPos = place.bestTimes.indexOf(criteria.timeOfDay);
      if (tPos === 0) {
        timeRatio = 1.0;
        reasons.push(`Peak ${TIME_SHORT[criteria.timeOfDay]} window`);
      } else if (tPos > 0) {
        timeRatio = 0.8;
      } else {
        timeRatio = 0.25;
      }
    }
    const timeScore = Math.round(timeRatio * weights.time * 10) / 10;

    // 6. Verified quality & rating (0..weights.rating)
    const ratingNorm = Math.min(1, Math.max(0, (place.rating - 3.0) / 2.0));
    const ratingScore = Math.round(ratingNorm * weights.rating * 10) / 10;

    const total = preferenceScore + budgetScore + distanceScore + weatherScore + timeScore + ratingScore;
    const intelligenceScore = Math.max(25, Math.min(99, Math.round(total)));
    const summaryReason = buildSummaryReason(place, criteria, isWeatherIdeal, isOpenNowLikely);

    if (reasons.length === 0) {
      reasons.push(summaryReason);
    }

    const scoreBreakdown: ScoreBreakdown = {
      preferenceScore,
      budgetScore,
      distanceScore,
      weatherScore,
      timeScore,
      ratingScore,
      weights: { ...weights },
    };

    // Transparent "WhereTo Worth-It Score" (0-100): evaluates authenticity, quality, value & significance
    const authPoints = place.isHiddenGem ? 24 : place.source === 'local-verified' ? 22 : 16;
    const qualityPoints = Math.round(Math.min(1, Math.max(0, (place.rating - 3.0) / 2.0)) * 28);
    const valuePoints = place.budgetTier === 'pocket' ? 20 : place.budgetTier === 'mid' ? 16 : 12;
    const culturalPoints =
      place.category === 'hidden-spot' || place.category === 'gallery' || place.category === 'viewpoint'
        ? 18
        : place.category === 'bookstore'
          ? 16
          : 13;
    const contextBonus = (isWeatherIdeal ? 6 : 2) + (distanceKm <= 6 ? 4 : 1);
    const worthItScore = Math.max(48, Math.min(98, authPoints + qualityPoints + valuePoints + culturalPoints + contextBonus));

    const worthItLabel: ScoredPlace['worthItLabel'] = place.isHiddenGem
      ? 'Hidden Gem'
      : worthItScore >= 88
        ? 'Absolutely Worth Visiting'
        : place.bestTimes.includes('morning') && !place.bestTimes.includes('night')
          ? 'Worth Visiting Early Morning'
          : place.budgetTier === 'pocket'
            ? 'Best for Short Visits'
            : 'Great Experience';

    const worthItReasons: string[] = [];
    if (place.isHiddenGem) worthItReasons.push('High authenticity & lower tourist saturation');
    if (place.rating >= 4.6) worthItReasons.push(`Strong visitor rating (${place.rating.toFixed(1)}★)`);
    if (place.budgetTier === 'pocket') worthItReasons.push('High experience-to-price value');
    if (place.category === 'hidden-spot' || place.category === 'gallery') {
      worthItReasons.push('Notable cultural / architectural / visual significance');
    }
    if (isWeatherIdeal) worthItReasons.push(`Ideal match for current ${criteria.weather || 'weather'}`);
    if (worthItReasons.length === 0) worthItReasons.push(summaryReason);

    return {
      ...place,
      imageUrl: place.imageUrl || place.photoUrl,
      photoUrl: place.imageUrl || place.photoUrl,
      intelligenceScore,
      worthItScore,
      worthItLabel,
      worthItReasons: worthItReasons.slice(0, 4),
      scoreBreakdown,
      summaryReason,
      matchReasons: reasons.slice(0, 4),
      distanceKm,
      distanceType: 'straight-line',
      distanceDisplayText: formatDistanceLabel(distanceKm),
      travelTimeText: formatTravelTime(distanceKm),
      distanceFromLabel,
      isOpenNowLikely,
      isWeatherIdeal,
      isMoodMatch,
      bestTimeHint: computeBestTimeHint(place, criteria.weather),
      inferredEnvironment,
    };
  });

  return scored.sort(
    (a, b) => b.intelligenceScore - a.intelligenceScore || b.rating - a.rating || a.distanceKm - b.distanceKm
  );
}

export function pickSurprisePlace(
  scored: ScoredPlace[],
  excludeIds: string[] = []
): ScoredPlace | null {
  const excluded = new Set(excludeIds);
  let pool = scored.filter((p) => p.rating >= 3.0 && !excluded.has(p.id));
  if (pool.length === 0) {
    pool = scored.filter((p) => p.rating >= 3.0 && p.id !== excludeIds[0]);
  }
  if (pool.length === 0) return scored[0] ?? null;
  const topSlice = pool.slice(0, Math.min(pool.length, 8));
  const weights = topSlice.map(
    (p, idx) => (p.isHiddenGem ? 2.1 : 1.25) * (topSlice.length - idx + 1)
  );
  const total = weights.reduce((acc, w) => acc + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < topSlice.length; i++) {
    r -= weights[i];
    if (r <= 0) return topSlice[i];
  }
  return topSlice[0];
}

export function buildVibeEngineRecommendations(
  allPlaces: Place[],
  cityMeta: CityMeta,
  opts: {
    weather: WeatherCondition;
    timeOfDay: TimeOfDay;
    budgetTier?: BudgetTier | 'any';
    userLat?: number;
    userLng?: number;
    userPreferences?: Partial<UserPreferences>;
    sunsetWindowActive?: boolean;
  }
): VibeEngineResponse {
  const scored = scoreAndFilterPlaces(allPlaces, cityMeta, {
    citySlug: cityMeta.slug,
    weather: opts.weather,
    timeOfDay: opts.timeOfDay,
    budgetTier: opts.budgetTier || 'any',
    userLat: opts.userLat,
    userLng: opts.userLng,
    userPreferences: opts.userPreferences,
    strictContext: false,
  });

  const dayName = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
  const windowLabel =
    opts.timeOfDay === 'morning'
      ? 'MORNING'
      : opts.timeOfDay === 'afternoon'
        ? 'AFTERNOON'
        : opts.timeOfDay === 'golden-hour'
          ? 'EVENING'
          : 'NIGHT';

  const used = new Set<string>();
  const pickNext = (predicate: (p: ScoredPlace) => boolean): ScoredPlace | undefined => {
    const match = scored.find((p) => !used.has(p.id) && predicate(p)) || scored.find((p) => !used.has(p.id));
    if (match) used.add(match.id);
    return match;
  };

  const picks: VibeEnginePick[] = [];

  const peaceful = pickNext(
    (p) => p.moods.includes('cozy') || p.category === 'bookstore' || p.category === 'hidden-spot'
  );
  if (peaceful) {
    picks.push({
      slot: 'peaceful',
      title: 'Best Peaceful Experience',
      whySelected: `Selected for ${peaceful.moods[0]} calm, ${peaceful.scoreBreakdown.weatherScore > 10 ? `strong ${WEATHER_SHORT[opts.weather]} fit` : 'ambient vibe'} (${peaceful.intelligenceScore}% match, ${peaceful.distanceKm} km away).`,
      place: peaceful,
    });
  }

  const romantic = pickNext(
    (p) => p.moods.includes('romantic') || p.category === 'rooftop'
  );
  if (romantic) {
    picks.push({
      slot: 'romantic',
      title: 'Best Romantic Experience',
      whySelected: `${opts.sunsetWindowActive ? 'Timed for golden sunset atmosphere, ' : ''}${romantic.neighborhood} setting at ~${romantic.currencySymbol}${romantic.avgCostPerPerson}/person (${romantic.intelligenceScore}% match).`,
      place: romantic,
    });
  }

  const food = pickNext((p) => p.category === 'eatery' || p.category === 'cafe');
  if (food) {
    picks.push({
      slot: 'food',
      title: 'Best Food & Café Pick',
      whySelected: `Known for ${food.bestOrder}; rated ${food.rating.toFixed(1)}★ and fits ${TIME_SHORT[opts.timeOfDay]} timing.`,
      place: food,
    });
  }

  const photo = pickNext(
    (p) =>
      p.category === 'viewpoint' ||
      p.category === 'gallery' ||
      p.moods.includes('main-character') ||
      p.moods.includes('artsy')
  );
  if (photo) {
    picks.push({
      slot: 'photography',
      title: 'Best Photography Spot',
      whySelected: `Strong visual setting in ${photo.neighborhood} with ${photo.rating.toFixed(1)}★ community score (${photo.distanceKm} km).`,
      place: photo,
    });
  }

  const unexpected = pickNext((p) => p.isHiddenGem || p.hiddenGemScore >= 82 || p.moods.includes('thrill'));
  if (unexpected) {
    picks.push({
      slot: 'unexpected',
      title: 'Best Unexpected Gem',
      whySelected: `High hidden-gem index (${unexpected.hiddenGemScore}/100) — offbeat ${unexpected.category.replace('-', ' ')} discovery.`,
      place: unexpected,
    });
  }

  return {
    headline: `YOUR ${dayName} ${windowLabel} IN ${cityMeta.name.toUpperCase()}`,
    contextSummary: `Calibrated for ${WEATHER_SHORT[opts.weather]} weather · ${TIME_SHORT[opts.timeOfDay]} · ${opts.budgetTier && opts.budgetTier !== 'any' ? `${opts.budgetTier} budget` : 'all budgets'}`,
    picks,
  };
}

export function findPlanBAlternatives(
  allPlaces: Place[],
  cityMeta: CityMeta,
  targetPlaceId: string,
  opts: {
    weather: WeatherCondition;
    budgetMaxAmount?: number | null;
    maxDistanceKm?: number | null;
    userLat?: number;
    userLng?: number;
  }
): PlanBResponse {
  const target = allPlaces.find((p) => p.id === targetPlaceId);
  if (!target) {
    return {
      triggerReason: 'Selected destination was not found in directory.',
      suitable: false,
      alternatives: [],
    };
  }

  const env = inferPlaceEnvironment(target);
  const reasons: string[] = [];
  if (opts.weather === 'rainy' && env === 'outdoor') {
    reasons.push('Rain is forecasted and this spot is primarily outdoor');
  }
  if (opts.budgetMaxAmount && target.avgCostPerPerson > opts.budgetMaxAmount) {
    reasons.push(`Estimated cost (${target.currencySymbol}${target.avgCostPerPerson}) exceeds your ${target.currencySymbol}${opts.budgetMaxAmount} target`);
  }
  if (
    opts.maxDistanceKm &&
    opts.userLat !== undefined &&
    opts.userLng !== undefined &&
    haversineKm(opts.userLat, opts.userLng, target.lat, target.lng) > opts.maxDistanceKm
  ) {
    reasons.push(`Farther than your ${opts.maxDistanceKm} km radius`);
  }

  const suitable = reasons.length === 0;
  const triggerReason = suitable
    ? `Smart backup options near ${target.neighborhood} in case plans shift.`
    : `${reasons.join('; ')}. Here are 3 nearby verified alternatives.`;

  const scored = scoreAndFilterPlaces(allPlaces, cityMeta, {
    citySlug: cityMeta.slug,
    weather: opts.weather,
    environmentPref: opts.weather === 'rainy' ? 'indoor' : 'mixed',
    budgetMaxAmount: opts.budgetMaxAmount || undefined,
    userLat: target.lat,
    userLng: target.lng,
    userLocationLabel: `from ${target.name}`,
    strictContext: false,
  })
    .filter((p) => p.id !== target.id)
    .filter((p) => (opts.weather === 'rainy' ? p.inferredEnvironment !== 'outdoor' : true))
    .slice(0, 3)
    .map((alt) => ({
      ...alt,
      planBReason:
        opts.weather === 'rainy'
          ? `Indoor/covered ${alt.category.replace('-', ' ')} just ${alt.distanceKm} km from ${target.name}`
          : opts.budgetMaxAmount && alt.avgCostPerPerson <= opts.budgetMaxAmount
            ? `Budget-friendly at ~${alt.currencySymbol}${alt.avgCostPerPerson} (${alt.distanceKm} km away)`
            : `${alt.intelligenceScore}% vibe match · ${alt.distanceKm} km away`,
    }));

  return {
    triggerReason,
    suitable,
    alternatives: scored,
  };
}

const GROUP_SLOT_CONFIG: Record<
  GroupType,
  { titlePrefix: string; slots: string[]; durations: number[] }
> = {
  solo: {
    titlePrefix: 'Main Character Solo Trail',
    slots: ['Warm-Up Anchor', 'Unexpected Discovery', 'Golden Finale'],
    durations: [75, 90, 60],
  },
  besties: {
    titlePrefix: 'No-Gatekeeping Besties Run',
    slots: ['Vibe Check Starter', 'Hidden Gem Detour', 'Squad Hangout'],
    durations: [75, 90, 120],
  },
  date: {
    titlePrefix: 'Aesthetic Date Circuit',
    slots: ['Soft-Launch Sip', 'Wander & Discover', 'Candlelit Closer'],
    durations: [60, 75, 110],
  },
  family: {
    titlePrefix: 'Easy-Flow Family Outing',
    slots: ['Comfort Kickoff', 'Scenic / Culture Stop', 'Crowd-Pleaser Feast'],
    durations: [75, 90, 90],
  },
  workation: {
    titlePrefix: 'Deep Focus & Unwind Loop',
    slots: ['Deep-Work Espresso', 'Brain-Reset Walk', 'Evening Decompress'],
    durations: [150, 60, 90],
  },
};

export function generatePersonalizedOuting(
  allPlaces: Place[],
  cityMeta: CityMeta,
  opts: {
    groupType: GroupType;
    peopleCount: number;
    mood: MoodTag | 'any';
    weather: WeatherCondition;
    timeOfDay: TimeOfDay;
    budgetTier: BudgetTier | 'any';
    includeHiddenGem?: boolean;
  }
): OutingPlan {
  const people = Math.max(1, Math.min(20, opts.peopleCount || 2));
  const scored = scoreAndFilterPlaces(allPlaces, cityMeta, {
    citySlug: cityMeta.slug,
    mood: opts.mood,
    weather: opts.weather,
    timeOfDay: opts.timeOfDay,
    budgetTier: opts.budgetTier,
    strictContext: false,
  });

  const pool =
    scored.length >= 3
      ? scored
      : scoreAndFilterPlaces(allPlaces, cityMeta, {
          citySlug: cityMeta.slug,
          weather: opts.weather,
          timeOfDay: opts.timeOfDay,
          strictContext: false,
        });

  const chosen: ScoredPlace[] = [];
  const usedIds = new Set<string>();

  const opener =
    pool.find(
      (p) =>
        !usedIds.has(p.id) &&
        (p.category === 'cafe' || p.category === 'bookstore' || p.category === 'eatery')
    ) || pool[0];
  if (opener) {
    chosen.push(opener);
    usedIds.add(opener.id);
  }

  const gemPick =
    pool.find(
      (p) =>
        !usedIds.has(p.id) &&
        (opts.includeHiddenGem !== false ? p.isHiddenGem || p.hiddenGemScore >= 80 : true) &&
        (p.category === 'hidden-spot' ||
          p.category === 'gallery' ||
          p.category === 'viewpoint' ||
          p.category === 'bookstore')
    ) ||
    pool.find((p) => !usedIds.has(p.id) && p.isHiddenGem) ||
    pool.find((p) => !usedIds.has(p.id));
  if (gemPick) {
    chosen.push(gemPick);
    usedIds.add(gemPick.id);
  }

  const closer =
    pool.find(
      (p) =>
        !usedIds.has(p.id) &&
        (p.category === 'rooftop' ||
          p.category === 'nightlife' ||
          p.category === 'eatery' ||
          p.category === 'viewpoint')
    ) || pool.find((p) => !usedIds.has(p.id));
  if (closer) {
    chosen.push(closer);
    usedIds.add(closer.id);
  }

  const config = GROUP_SLOT_CONFIG[opts.groupType] || GROUP_SLOT_CONFIG.besties;
  const stops: OutingStop[] = chosen.map((place, index) => {
    const prev = index > 0 ? chosen[index - 1] : null;
    const hopKm = prev ? haversineKm(prev.lat, prev.lng, place.lat, place.lng) : 0;
    const mins = Math.max(5, Math.round(hopKm * 4 + 4));
    const travelNote =
      index === 0
        ? `Start in ${place.neighborhood}`
        : `~${mins} min cab / ${hopKm} km from ${prev!.neighborhood}`;

    return {
      order: index + 1,
      slotLabel: config.slots[index] || `Stop ${index + 1}`,
      durationMinutes: config.durations[index] || 75,
      travelNote,
      reason: place.summaryReason,
      place,
    };
  });

  const estimatedPerPerson = stops.reduce((sum, s) => sum + s.place.avgCostPerPerson, 0);
  const estimatedTotal = estimatedPerPerson * people;

  const weatherNote =
    opts.weather === 'rainy'
      ? 'Weather-shielded indoor & cozy stops prioritized for rain.'
      : opts.weather === 'golden' || opts.weather === 'breezy'
        ? 'Outdoor rooftops & scenic viewpoints boosted for crisp golden-hour air.'
        : `Sequenced for ${WEATHER_SHORT[opts.weather]} & ${TIME_SHORT[opts.timeOfDay]}.`;

  return {
    title: `${cityMeta.name} ${config.titlePrefix}`,
    subtitle: `${stops.length}-stop route · ${people} ${people === 1 ? 'person' : 'people'} · All spots ≥ 3.0★`,
    city: cityMeta.name,
    citySlug: cityMeta.slug,
    groupType: opts.groupType,
    peopleCount: people,
    mood: opts.mood,
    weather: opts.weather,
    timeOfDay: opts.timeOfDay,
    budgetTier: opts.budgetTier,
    stops,
    estimatedPerPerson,
    estimatedTotal,
    currencySymbol: cityMeta.currencySymbol,
    intelligenceSummary: weatherNote,
  };
}

export function generateEveningPlan(
  allPlaces: Place[],
  cityMeta: CityMeta,
  opts: {
    peopleCount: number;
    weather: WeatherCondition;
    budgetTier: BudgetTier | 'any';
  }
): OutingPlan {
  const people = Math.max(1, Math.min(20, opts.peopleCount || 2));
  const pool = scoreAndFilterPlaces(allPlaces, cityMeta, {
    citySlug: cityMeta.slug,
    weather: opts.weather,
    budgetTier: opts.budgetTier,
    strictContext: false,
  });

  const fallbackPool =
    pool.length >= 3
      ? pool
      : scoreAndFilterPlaces(allPlaces, cityMeta, {
          citySlug: cityMeta.slug,
          weather: opts.weather,
          strictContext: false,
        });

  const used = new Set<string>();
  const stop1 =
    fallbackPool.find((p) => p.category === 'cafe' || p.category === 'bookstore') ||
    fallbackPool[0];
  if (stop1) used.add(stop1.id);

  const stop2 =
    fallbackPool.find(
      (p) =>
        !used.has(p.id) &&
        (p.category === 'viewpoint' ||
          p.category === 'rooftop' ||
          p.category === 'gallery' ||
          p.category === 'hidden-spot')
    ) || fallbackPool.find((p) => !used.has(p.id));
  if (stop2) used.add(stop2.id);

  const stop3 =
    fallbackPool.find(
      (p) =>
        !used.has(p.id) &&
        (p.category === 'eatery' || p.category === 'nightlife' || p.category === 'rooftop')
    ) || fallbackPool.find((p) => !used.has(p.id));

  const picks = [stop1, stop2, stop3].filter(Boolean) as ScoredPlace[];
  const slots = [
    { label: '4:30 PM · Chai / Coffee', duration: 60 },
    { label: '5:45 PM · Sunset & Explore', duration: 90 },
    { label: '8:00 PM · Dinner & Unwind', duration: 105 },
  ];

  const stops: OutingStop[] = picks.map((place, idx) => {
    const prev = idx > 0 ? picks[idx - 1] : null;
    const km = prev ? haversineKm(prev.lat, prev.lng, place.lat, place.lng) : 0;
    const mins = Math.max(6, Math.round(km * 2.5 + 4));
    return {
      order: idx + 1,
      slotLabel: slots[idx]?.label || `Evening Stop ${idx + 1}`,
      durationMinutes: slots[idx]?.duration || 75,
      travelNote:
        idx === 0
          ? `Meet in ${place.neighborhood}`
          : `~${mins} min (${km} km) from ${prev!.name}`,
      reason: place.summaryReason,
      place,
    };
  });

  const estimatedPerPerson = stops.reduce((s, st) => s + st.place.avgCostPerPerson, 0);
  return {
    title: `${cityMeta.name} Evening Flow`,
    subtitle: `4:30 PM → 9:45 PM · ${people} ${people === 1 ? 'person' : 'people'}`,
    city: cityMeta.name,
    citySlug: cityMeta.slug,
    groupType: 'besties',
    peopleCount: people,
    mood: 'any',
    weather: opts.weather,
    timeOfDay: 'golden-hour',
    budgetTier: opts.budgetTier,
    stops,
    estimatedPerPerson,
    estimatedTotal: estimatedPerPerson * people,
    currencySymbol: cityMeta.currencySymbol,
    intelligenceSummary: `Timed evening route calibrated for ${WEATHER_SHORT[opts.weather]} weather in ${cityMeta.name}.`,
  };
}

function formatClockMinutes(totalMinutes: number): string {
  const m = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mins = m % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function generateAdventurePlan(
  allPlaces: Place[],
  cityMeta: CityMeta,
  opts: {
    durationPreset: '1h' | '2h' | 'half-day' | 'full-day';
    budgetPerPerson: number;
    peopleCount: number;
    mood: MoodTag | 'any';
    weather: WeatherCondition;
    travelMode: TravelMode;
    startLat?: number;
    startLng?: number;
    startHour?: number;
    excludeStopIds?: string[];
  }
): OutingPlan {
  const people = Math.max(1, Math.min(20, opts.peopleCount || 2));
  const stopCount =
    opts.durationPreset === '1h'
      ? 2
      : opts.durationPreset === '2h'
        ? 3
        : opts.durationPreset === 'half-day'
          ? 4
          : 5;

  const stopDuration =
    opts.durationPreset === '1h'
      ? 28
      : opts.durationPreset === '2h'
        ? 38
        : opts.durationPreset === 'half-day'
          ? 55
          : 75;

  const refLat = opts.startLat ?? cityMeta.lat;
  const refLng = opts.startLng ?? cityMeta.lng;

  const scored = scoreAndFilterPlaces(allPlaces, cityMeta, {
    citySlug: cityMeta.slug,
    mood: opts.mood,
    weather: opts.weather,
    userLat: refLat,
    userLng: refLng,
    strictContext: false,
  }).filter((p) => !(opts.excludeStopIds || []).includes(p.id));

  // Choose budget-conscious diverse sequence and optimize nearest-neighbor route
  const remaining = [...scored];
  const selected: ScoredPlace[] = [];
  let runningBudget = 0;
  let curLat = refLat;
  let curLng = refLng;

  while (selected.length < stopCount && remaining.length > 0) {
    // Prefer candidates that keep total cost near budgetPerPerson and minimize jump distance
    let bestIdx = 0;
    let bestCost = -Infinity;
    for (let i = 0; i < Math.min(remaining.length, 15); i++) {
      const cand = remaining[i];
      const dist = haversineKm(curLat, curLng, cand.lat, cand.lng);
      const budgetPenalty =
        opts.budgetPerPerson > 0 && runningBudget + cand.avgCostPerPerson > opts.budgetPerPerson * 1.15
          ? 35
          : 0;
      const diversityBonus = selected.some((s) => s.category === cand.category) ? -12 : 12;
      const utility = cand.intelligenceScore - dist * 3.5 - budgetPenalty + diversityBonus;
      if (utility > bestCost) {
        bestCost = utility;
        bestIdx = i;
      }
    }
    const picked = remaining.splice(bestIdx, 1)[0];
    selected.push(picked);
    runningBudget += picked.avgCostPerPerson;
    curLat = picked.lat;
    curLng = picked.lng;
  }

  let clockMinutes = (opts.startHour ?? Math.max(9, new Date().getHours())) * 60;
  const stops: OutingStop[] = selected.map((place, idx) => {
    const prev = idx > 0 ? selected[idx - 1] : null;
    const hopKm = prev
      ? haversineKm(prev.lat, prev.lng, place.lat, place.lng)
      : haversineKm(refLat, refLng, place.lat, place.lng);
    const travelMins =
      opts.travelMode === 'walk'
        ? Math.max(4, Math.round(hopKm * 12))
        : opts.travelMode === 'bike'
          ? Math.max(4, Math.round(hopKm * 2.2))
          : opts.travelMode === 'transit'
            ? Math.max(6, Math.round(hopKm * 3.2))
            : Math.max(5, Math.round(hopKm * 2.6));

    if (idx > 0) clockMinutes += travelMins;
    const arrivalTimeText = formatClockMinutes(clockMinutes);
    clockMinutes += stopDuration;

    return {
      order: idx + 1,
      slotLabel: `Stop ${idx + 1} · ${arrivalTimeText}`,
      arrivalTimeText,
      durationMinutes: stopDuration,
      distanceFromPrevKm: hopKm,
      estimatedStopCost: place.avgCostPerPerson,
      travelNote:
        idx === 0
          ? `${hopKm} km (${formatTravelTime(hopKm, opts.travelMode)}) from start`
          : `${hopKm} km (${formatTravelTime(hopKm, opts.travelMode)}) from ${prev!.name}`,
      reason: place.summaryReason,
      suggestedActivity: `Order ${place.bestOrder} · ${place.vibeCheck}`,
      place,
    };
  });

  const estimatedPerPerson = stops.reduce((s, st) => s + st.place.avgCostPerPerson, 0);
  const presetLabel =
    opts.durationPreset === '1h'
      ? '1-Hour Sprint'
      : opts.durationPreset === '2h'
        ? '2-Hour Mini-Adventure'
        : opts.durationPreset === 'half-day'
          ? 'Half-Day Trail'
          : 'Full-Day Expedition';

  return {
    title: `Your Unexpected ${cityMeta.name} ${presetLabel}`,
    subtitle: `${stops.length} distance-optimized stops · ${people} ${people === 1 ? 'person' : 'people'} · ${opts.travelMode} mode`,
    city: cityMeta.name,
    citySlug: cityMeta.slug,
    groupType: 'besties',
    peopleCount: people,
    durationPreset: opts.durationPreset,
    travelMode: opts.travelMode,
    mood: opts.mood,
    weather: opts.weather,
    timeOfDay: 'golden-hour',
    budgetTier: opts.budgetPerPerson <= 500 ? 'pocket' : opts.budgetPerPerson <= 1200 ? 'mid' : 'splurge',
    stops,
    estimatedPerPerson,
    estimatedTotal: estimatedPerPerson * people,
    currencySymbol: cityMeta.currencySymbol,
    intelligenceSummary: `Route ordered geographically from start point for ${WEATHER_SHORT[opts.weather]} weather.`,
  };
}
