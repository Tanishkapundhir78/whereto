import {
  BudgetTier,
  CityMeta,
  GroupType,
  MoodTag,
  OutingPlan,
  OutingStop,
  Place,
  PlaceCategory,
  ScoredPlace,
  TimeOfDay,
  WeatherCondition,
} from '../shared/types';

export interface FilterCriteria {
  citySlug: string;
  mood?: MoodTag | 'any';
  weather?: WeatherCondition;
  timeOfDay?: TimeOfDay;
  budgetTier?: BudgetTier | 'any';
  category?: PlaceCategory | 'any';
  neighborhood?: string | 'any';
  hiddenGemsOnly?: boolean;
  minRating?: number; // clamped >= 3.0
  userLat?: number;
  userLng?: number;
  search?: string;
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
  return Math.round(R * c * 10) / 10;
}

const WEATHER_LABELS: Record<WeatherCondition, string> = {
  sunny: 'sunlit skies',
  rainy: 'rainy drizzle',
  breezy: 'breezy evening air',
  golden: 'golden-hour glow',
  chilly: 'crisp chilly air',
  cloudy: 'soft overcast skies',
};

const TIME_LABELS: Record<TimeOfDay, string> = {
  morning: 'morning start',
  afternoon: 'afternoon vibe',
  'golden-hour': 'golden hour',
  night: 'night out',
  'late-night': 'late-night hours',
};

export function scoreAndFilterPlaces(
  allPlaces: Place[],
  cityMeta: CityMeta | undefined,
  criteria: FilterCriteria
): ScoredPlace[] {
  const minRating = Math.max(3.0, criteria.minRating ?? 3.0);
  const refLat = criteria.userLat ?? cityMeta?.lat ?? 26.9124;
  const refLng = criteria.userLng ?? cityMeta?.lng ?? 75.7873;
  const query = criteria.search?.trim().toLowerCase() || '';

  const filtered = allPlaces.filter((place) => {
    if (place.rating < minRating) return false;
    if (place.citySlug !== criteria.citySlug) return false;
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
    if (query) {
      const hay = `${place.name} ${place.neighborhood} ${place.tagline} ${place.tags.join(' ')} ${place.category}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const scored: ScoredPlace[] = filtered.map((place) => {
    let score = 50;
    const reasons: string[] = [];

    // Rating impact (strictly >= 3.0)
    score += (place.rating - 3.0) * 14; // up to +28

    // Mood match
    if (criteria.mood && criteria.mood !== 'any') {
      if (place.moods.includes(criteria.mood)) {
        score += 22;
        reasons.push(`Tuned for ${criteria.mood.replace('-', ' ')} mood`);
      } else {
        score -= 8;
      }
    }

    // Weather intelligence
    if (criteria.weather) {
      if (place.bestWeather.includes(criteria.weather)) {
        score += 16;
        reasons.push(`Smart fit for ${WEATHER_LABELS[criteria.weather]}`);
      } else if (criteria.weather === 'rainy' && (place.category === 'viewpoint' || place.category === 'rooftop')) {
        score -= 18;
      }
    }

    // Time-of-day intelligence
    const time = criteria.timeOfDay;
    const isOpenNowLikely = !time || place.bestTimes.includes(time);
    if (time) {
      if (place.bestTimes.includes(time)) {
        score += 14;
        reasons.push(`Prime energy for ${TIME_LABELS[time]}`);
      } else {
        score -= 10;
      }
    }

    // Hidden gem boost
    if (place.isHiddenGem) {
      score += criteria.hiddenGemsOnly ? 18 : 6;
      reasons.push(`Hidden Gem Index ${place.hiddenGemScore}/100`);
    }

    // New automated discovery highlight
    if (place.isNewDiscovery) {
      score += 4;
      reasons.push('Freshly auto-discovered spot');
    }

    // Proximity
    const distanceKm = haversineKm(refLat, refLng, place.lat, place.lng);
    if (distanceKm <= 3.5) {
      score += 6;
    }

    if (reasons.length === 0) {
      reasons.push(`${place.rating.toFixed(1)}★ local favorite in ${place.neighborhood}`);
    }

    return {
      ...place,
      intelligenceScore: Math.max(10, Math.min(99, Math.round(score))),
      matchReasons: reasons.slice(0, 3),
      distanceKm,
      isOpenNowLikely,
    };
  });

  return scored.sort((a, b) => b.intelligenceScore - a.intelligenceScore || b.rating - a.rating);
}

export function pickSurprisePlace(scored: ScoredPlace[], excludeId?: string): ScoredPlace | null {
  const pool = scored.filter((p) => p.rating >= 3.0 && p.id !== excludeId);
  if (pool.length === 0) return scored[0] ?? null;
  const topSlice = pool.slice(0, Math.min(pool.length, 6));
  // Weighted towards hidden gems & top intelligence scores, while keeping unpredictability
  const weights = topSlice.map((p, idx) => (p.isHiddenGem ? 2.2 : 1.3) * (topSlice.length - idx + 1));
  const total = weights.reduce((acc, w) => acc + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < topSlice.length; i++) {
    r -= weights[i];
    if (r <= 0) return topSlice[i];
  }
  return topSlice[0];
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
  });

  // Fallback to all places in city >= 3.0 if budget filter was too narrow
  const pool =
    scored.length >= 3
      ? scored
      : scoreAndFilterPlaces(allPlaces, cityMeta, {
          citySlug: cityMeta.slug,
          mood: opts.mood,
          weather: opts.weather,
          timeOfDay: opts.timeOfDay,
        });

  const chosen: ScoredPlace[] = [];
  const usedIds = new Set<string>();

  // Stop 1: Cafe / Bookstore / Brunch opener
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

  // Stop 2: Hidden gem / Gallery / Viewpoint / Hidden-spot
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

  // Stop 3: Closer (Rooftop / Nightlife / Eatery / Viewpoint)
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
      reason: place.matchReasons[0] || `Rated ${place.rating.toFixed(1)}★ in ${place.neighborhood}`,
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
        : `Sequenced for ${WEATHER_LABELS[opts.weather]} & ${TIME_LABELS[opts.timeOfDay]}.`;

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
