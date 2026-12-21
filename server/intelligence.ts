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
  strictContext?: boolean;
  minRating?: number; // clamped >= 3.0
  userLat?: number;
  userLng?: number;
  userLocationLabel?: string;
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
  const straightKm = R * c;
  // Road-adjusted factor: city roads in India average ~1.38x straight-line distance
  const roadMultiplier = straightKm <= 120 ? 1.38 : 1.22;
  return Math.round(straightKm * roadMultiplier * 10) / 10;
}

export function formatTravelTime(distanceKm: number): string {
  if (distanceKm <= 1.2) {
    return `~${Math.max(2, Math.round(distanceKm * 12))} min walk`;
  }
  if (distanceKm <= 35) {
    return `~${Math.max(5, Math.round(distanceKm * 2.5))} min drive`;
  }
  if (distanceKm <= 220) {
    const hrs = (distanceKm / 50).toFixed(1);
    return `~${hrs} hr road trip`;
  }
  const flightHrs = Math.max(1, Math.round(distanceKm / 680) + 1);
  return `~${flightHrs} hr flight`;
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

function computeBestTimeHint(place: Place): string {
  const day = new Date().getDay(); // 0 = Sun, 5 = Fri, 6 = Sat
  const isWeekend = day === 0 || day === 5 || day === 6;

  if (place.bestTimes.includes('golden-hour')) {
    return isWeekend
      ? 'Go at 4:30 PM today — weekend sunset crowds pack in after 6:00 PM.'
      : 'Go at 5:00 PM today — gets lively after 6:30 PM; Mon–Thu is breeziest.';
  }
  if (place.bestTimes.includes('morning')) {
    return isWeekend
      ? 'Arrive before 10:15 AM today — weekend brunch queues peak around 12:30 PM.'
      : 'Go between 8:30–11:00 AM for calm sunlight and easy table picks.';
  }
  if (place.bestTimes.includes('late-night')) {
    return isWeekend
      ? 'Best at 9:15 PM before peak midnight waitlists hit at 11:00 PM.'
      : 'Vibrant from 9:00 PM onward with zero weekday waitlist.';
  }
  if (place.bestTimes.includes('afternoon')) {
    return 'Go at 3:30 PM — quietest before the 6:00 PM evening crowd.';
  }
  return isWeekend
    ? 'Go around 7:15 PM before 8:30 PM dinner rush.'
    : 'Relaxed 7:30 PM dinner window with minimal wait.';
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
      ? `under ${place.currencySymbol}${place.currency === 'INR' ? '400' : Math.round(place.avgCostPerPerson * 1.2)}`
      : place.budgetTier === 'mid'
        ? `under ${place.currencySymbol}${place.currency === 'INR' ? '800' : Math.round(place.avgCostPerPerson * 1.2)}`
        : `${place.currencySymbol}${place.avgCostPerPerson} splurge`;
  parts.push(ceiling);

  return parts.join(' + ');
}

export function scoreAndFilterPlaces(
  allPlaces: Place[],
  cityMeta: CityMeta | undefined,
  criteria: FilterCriteria
): ScoredPlace[] {
  const minRating = Math.max(3.0, criteria.minRating ?? 3.0);
  const hasUserCoords =
    typeof criteria.userLat === 'number' && typeof criteria.userLng === 'number';
  const refLat = hasUserCoords ? criteria.userLat! : cityMeta?.lat ?? 26.9124;
  const refLng = hasUserCoords ? criteria.userLng! : cityMeta?.lng ?? 75.7873;
  const distanceFromLabel = hasUserCoords
    ? criteria.userLocationLabel || 'from your location'
    : `from ${cityMeta?.name || 'city'} center`;
  const query = criteria.search?.trim().toLowerCase() || '';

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
    if (query) {
      const hay = `${place.name} ${place.neighborhood} ${place.tagline} ${place.tags.join(' ')} ${place.category}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (criteria.strictContext !== false && filtered.length > 2) {
    if (criteria.timeOfDay) {
      const timeMatches = filtered.filter((p) => p.bestTimes.includes(criteria.timeOfDay!));
      if (timeMatches.length >= 2) {
        filtered = timeMatches;
      }
    }
    if (criteria.weather && filtered.length > 2) {
      const weatherMatches = filtered.filter((p) => p.bestWeather.includes(criteria.weather!));
      if (weatherMatches.length >= 2) {
        filtered = weatherMatches;
      }
    }
  }

  const scored: ScoredPlace[] = filtered.map((place, idx) => {
    const distanceKm = haversineKm(refLat, refLng, place.lat, place.lng);
    const isMoodMatch =
      !criteria.mood || criteria.mood === 'any' || place.moods.includes(criteria.mood);
    const isWeatherIdeal =
      !criteria.weather || place.bestWeather.includes(criteria.weather);
    const isOpenNowLikely =
      !criteria.timeOfDay || place.bestTimes.includes(criteria.timeOfDay);

    // Calibrated 0-100 multi-factor score so results naturally spread instead of clamping at 99%
    let raw = 24;
    const reasons: string[] = [];

    // 1. Mood alignment (up to 24 pts)
    if (criteria.mood && criteria.mood !== 'any') {
      const moodPos = place.moods.indexOf(criteria.mood);
      if (moodPos === 0) {
        raw += 24;
        reasons.push(`Primary ${criteria.mood.replace('-', ' ')} match`);
      } else if (moodPos > 0) {
        raw += 17;
        reasons.push(`Fits ${criteria.mood.replace('-', ' ')} vibe`);
      }
    } else {
      raw += place.isHiddenGem ? 16 : 12;
    }

    // 2. Weather intelligence (up to 20 pts)
    if (criteria.weather) {
      const wPos = place.bestWeather.indexOf(criteria.weather);
      if (wPos === 0) {
        raw += 20;
        reasons.push(`Ideal for ${WEATHER_SHORT[criteria.weather]} weather`);
      } else if (wPos > 0) {
        raw += 14;
      } else if (
        criteria.weather === 'rainy' &&
        (place.category === 'viewpoint' || place.category === 'rooftop')
      ) {
        raw -= 18;
      } else {
        raw -= 6;
      }
    }

    // 3. Time-of-day suitability (up to 16 pts)
    if (criteria.timeOfDay) {
      const tPos = place.bestTimes.indexOf(criteria.timeOfDay);
      if (tPos === 0) {
        raw += 16;
        reasons.push(`Peak ${TIME_SHORT[criteria.timeOfDay]} timing`);
      } else if (tPos > 0) {
        raw += 11;
      } else {
        raw -= 12;
      }
    }

    // 4. Budget alignment (up to 10 pts)
    if (criteria.budgetTier && criteria.budgetTier !== 'any') {
      raw += place.budgetTier === criteria.budgetTier ? 10 : -8;
    } else {
      raw += place.budgetTier === 'pocket' ? 8 : place.budgetTier === 'mid' ? 6 : 4;
    }

    // 5. Rating quality (up to 11 pts)
    raw += Math.round((place.rating - 3.0) * 5.5);

    // 6. Distance proximity (up to 9 pts)
    raw += Math.max(0, Math.round(9 - Math.min(distanceKm, 18) * 0.5));

    // 7. Subtle organic spread from hiddenGemScore & index so cards don't tie identically
    raw += Math.round((place.hiddenGemScore % 7) - 3 - (idx % 2));

    const intelligenceScore = Math.max(38, Math.min(97, Math.round(raw)));
    const summaryReason = buildSummaryReason(place, criteria, isWeatherIdeal, isOpenNowLikely);

    if (reasons.length === 0) {
      reasons.push(summaryReason);
    }

    return {
      ...place,
      imageUrl: place.imageUrl || place.photoUrl,
      photoUrl: place.imageUrl || place.photoUrl,
      intelligenceScore,
      summaryReason,
      matchReasons: reasons.slice(0, 3),
      distanceKm,
      travelTimeText: formatTravelTime(distanceKm),
      distanceFromLabel,
      isOpenNowLikely,
      isWeatherIdeal,
      isMoodMatch,
      bestTimeHint: computeBestTimeHint(place),
    };
  });

  return scored.sort(
    (a, b) => b.intelligenceScore - a.intelligenceScore || b.rating - a.rating
  );
}

export function pickSurprisePlace(scored: ScoredPlace[], excludeId?: string): ScoredPlace | null {
  const pool = scored.filter((p) => p.rating >= 3.0 && p.id !== excludeId);
  if (pool.length === 0) return scored[0] ?? null;
  const topSlice = pool.slice(0, Math.min(pool.length, 6));
  const weights = topSlice.map(
    (p, idx) => (p.isHiddenGem ? 2.2 : 1.3) * (topSlice.length - idx + 1)
  );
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
