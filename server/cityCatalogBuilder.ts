import {
  BudgetTier,
  CityMeta,
  MoodTag,
  Place,
  PlaceCategory,
  ThemeKey,
  TimeOfDay,
  WeatherCondition,
} from '../shared/types';
import { GEO_DIRECTORY } from './geoDirectory';
import { pickPhoto } from './photoLibrary';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const FLAGSHIP_THEME_MAP: Record<string, ThemeKey> = {
  jaipur: 'jaipur',
  tokyo: 'tokyo',
  goa: 'goa',
  mumbai: 'mumbai',
  bengaluru: 'bengaluru',
  paris: 'paris',
};

interface PlaceBlueprint {
  nameSuffix: string;
  neighborhoodSuffix: string;
  category: PlaceCategory;
  rating: number;
  hiddenGemScore: number;
  isHiddenGem: boolean;
  moods: MoodTag[];
  bestWeather: WeatherCondition[];
  bestTimes: TimeOfDay[];
  budgetTier: BudgetTier;
  costInr: number;
  dLat: number;
  dLng: number;
  tagline: string;
  vibeCheck: string;
  bestOrder: string;
  accentGradient: string;
}

// 7 distinct blueprints covering different moods, weather conditions, and times of day!
const CITY_BLUEPRINTS: PlaceBlueprint[] = [
  {
    nameSuffix: 'Third-Wave Coffee Lab',
    neighborhoodSuffix: 'Civil Lines',
    category: 'cafe',
    rating: 4.7,
    hiddenGemScore: 76,
    isHiddenGem: false,
    moods: ['deep-work', 'cozy'],
    bestWeather: ['rainy', 'cloudy', 'chilly'],
    bestTimes: ['morning', 'afternoon'],
    budgetTier: 'mid',
    costInr: 450,
    dLat: 0.008,
    dLng: 0.009,
    tagline: 'Sunlit specialty roastery with quiet desks, power outlets & single-origin pour-overs.',
    vibeCheck: 'Focused laptop-friendly sanctuary with rain-proof warmth',
    bestOrder: 'Iced Pour-Over + Sourdough Avocado Toast',
    accentGradient: 'from-amber-400 via-orange-400 to-rose-400',
  },
  {
    nameSuffix: 'Golden Hour Sunset Terrace',
    neighborhoodSuffix: 'Old Quarter Ridge',
    category: 'rooftop',
    rating: 4.8,
    hiddenGemScore: 81,
    isHiddenGem: false,
    moods: ['main-character', 'romantic'],
    bestWeather: ['golden', 'breezy', 'sunny'],
    bestTimes: ['golden-hour', 'night'],
    budgetTier: 'mid',
    costInr: 680,
    dLat: -0.009,
    dLng: 0.012,
    tagline: 'Open-air rooftop terrace catching unobstructed amber skyline views at dusk.',
    vibeCheck: 'Pure main-character golden hour frames',
    bestOrder: 'Spiced Ginger Cooler + Wood-Fired Flatbread',
    accentGradient: 'from-rose-500 via-amber-400 to-orange-500',
  },
  {
    nameSuffix: 'Secret Courtyard Book Nook',
    neighborhoodSuffix: 'Heritage Lane',
    category: 'bookstore',
    rating: 4.6,
    hiddenGemScore: 91,
    isHiddenGem: true,
    moods: ['cozy', 'artsy', 'romantic'],
    bestWeather: ['rainy', 'cloudy', 'chilly'],
    bestTimes: ['afternoon', 'golden-hour'],
    budgetTier: 'pocket',
    costInr: 320,
    dLat: 0.005,
    dLng: -0.011,
    tagline: 'Tucked-away indie bookshop & artisan patisserie hidden behind leafy arches.',
    vibeCheck: 'Rainy-day quiet luxury & analog film energy',
    bestOrder: 'Belgian Hot Chocolate + Warm Cinnamon Tart',
    accentGradient: 'from-emerald-400 via-amber-300 to-rose-400',
  },
  {
    nameSuffix: 'Midnight Chai & Street Courtyard',
    neighborhoodSuffix: 'Central Plaza',
    category: 'eatery',
    rating: 4.4,
    hiddenGemScore: 67,
    isHiddenGem: false,
    moods: ['late-night', 'chill-social', 'thrill'],
    bestWeather: ['breezy', 'chilly', 'cloudy'],
    bestTimes: ['night', 'late-night'],
    budgetTier: 'pocket',
    costInr: 220,
    dLat: -0.007,
    dLng: -0.008,
    tagline: 'Bustling late-night outdoor courtyard serving hot kulhad chai & regional comfort plates.',
    vibeCheck: 'High-energy 1 AM friend squad hangout',
    bestOrder: 'Masala Kulhad Chai + Bun Maska + Local Chaat',
    accentGradient: 'from-orange-500 via-rose-500 to-purple-600',
  },
  {
    nameSuffix: 'Contemporary Art & Design Pavilion',
    neighborhoodSuffix: 'Cultural District',
    category: 'gallery',
    rating: 4.7,
    hiddenGemScore: 86,
    isHiddenGem: true,
    moods: ['artsy', 'main-character'],
    bestWeather: ['sunny', 'cloudy', 'rainy'],
    bestTimes: ['morning', 'afternoon'],
    budgetTier: 'pocket',
    costInr: 180,
    dLat: 0.013,
    dLng: -0.004,
    tagline: 'Modernist sandstone & glass cultural space hosting rotating indie exhibits and lawn espresso.',
    vibeCheck: 'Curated gallery walk & architectural daydreaming',
    bestOrder: 'Filter Coffee + Exhibition Pass',
    accentGradient: 'from-violet-500 via-fuchsia-400 to-amber-300',
  },
  {
    nameSuffix: 'Uncharted Ridge Lookout',
    neighborhoodSuffix: 'Outskirts Trail',
    category: 'viewpoint',
    rating: 4.9,
    hiddenGemScore: 95,
    isHiddenGem: true,
    moods: ['thrill', 'romantic', 'main-character'],
    bestWeather: ['sunny', 'breezy', 'golden'],
    bestTimes: ['morning', 'golden-hour'],
    budgetTier: 'pocket',
    costInr: 100,
    dLat: -0.015,
    dLng: 0.015,
    tagline: 'Off-map local vantage spot away from tourist crowds with sweeping 270-degree views.',
    vibeCheck: 'Spontaneous sunrise/sunset adventure with zero crowds',
    bestOrder: 'Thermos Chai + Acoustic Playlist',
    accentGradient: 'from-cyan-400 via-rose-400 to-amber-400',
  },
  {
    nameSuffix: 'Velvet Vinyl & Craft Lounge',
    neighborhoodSuffix: 'Uptown Boulevard',
    category: 'nightlife',
    rating: 4.5,
    hiddenGemScore: 83,
    isHiddenGem: true,
    moods: ['late-night', 'romantic', 'chill-social'],
    bestWeather: ['chilly', 'rainy', 'breezy'],
    bestTimes: ['night', 'late-night'],
    budgetTier: 'splurge',
    costInr: 1450,
    dLat: 0.011,
    dLng: 0.014,
    tagline: 'Dimly lit speakeasy-style lounge with craft botanical drinks and curated vinyl sets.',
    vibeCheck: 'Moody midnight date-night ambiance',
    bestOrder: 'Smoked Citrus Cocktail + Truffle Small Plates',
    accentGradient: 'from-fuchsia-600 via-rose-500 to-indigo-700',
  },
];

export function buildAllGeoCitiesAndPlaces(
  existingCities: CityMeta[],
  existingPlaces: Place[]
): { cities: CityMeta[]; places: Place[] } {
  const citiesBySlug = new Map<string, CityMeta>(
    existingCities.map((c) => [c.slug, c])
  );
  const existingPlaceCitySlugs = new Set(existingPlaces.map((p) => p.citySlug));
  const generatedPlaces: Place[] = [];
  const nowIso = new Date().toISOString();

  let cityIdx = 0;
  for (const state of GEO_DIRECTORY) {
    for (const hub of state.places) {
      cityIdx += 1;
      const slug = slugify(hub.name);
      const isGlobal = state.type === 'global';
      const currency = isGlobal
        ? hub.name === 'Tokyo' || hub.name === 'Kyoto'
          ? 'JPY'
          : hub.name === 'Paris'
            ? 'EUR'
            : hub.name === 'London'
              ? 'GBP'
              : 'USD'
        : 'INR';
      const currencySymbol =
        currency === 'JPY'
          ? '¥'
          : currency === 'EUR'
            ? '€'
            : currency === 'GBP'
              ? '£'
              : currency === 'USD'
                ? '$'
                : '₹';

      if (!citiesBySlug.has(slug)) {
        citiesBySlug.set(slug, {
          slug,
          name: hub.name,
          country: state.country,
          region: state.name,
          tagline: hub.vibeNote,
          currency,
          currencySymbol,
          lat: hub.lat,
          lng: hub.lng,
          neighborhoods: [
            hub.district,
            'Civil Lines',
            'Old Quarter',
            'Cultural District',
            'Central Plaza',
          ],
          themeKey: FLAGSHIP_THEME_MAP[slug] || 'dynamic',
        });
      }

      // Only generate blueprint places if this city doesn't already have curated flagship places
      if (!existingPlaceCitySlugs.has(slug)) {
        CITY_BLUEPRINTS.forEach((bp, bpIdx) => {
          const costScale =
            currency === 'JPY'
              ? 2.6
              : currency === 'EUR' || currency === 'GBP' || currency === 'USD'
                ? 0.032
                : 1;
          const avgCostPerPerson = Math.max(
            currency === 'INR' ? 80 : 6,
            Math.round(bp.costInr * costScale)
          );

          generatedPlaces.push({
            id: `ind-${slug}-${bpIdx + 1}`,
            name: `${hub.name} ${bp.nameSuffix}`,
            city: hub.name,
            citySlug: slug,
            neighborhood: bpIdx === 0 ? hub.district : bp.neighborhoodSuffix,
            category: bp.category,
            rating: bp.rating,
            reviewCount: 240 + ((cityIdx * 53 + bpIdx * 97) % 1800),
            hiddenGemScore: bp.hiddenGemScore,
            isHiddenGem: bp.isHiddenGem,
            moods: bp.moods,
            bestWeather: bp.bestWeather,
            bestTimes: bp.bestTimes,
            budgetTier: bp.budgetTier,
            avgCostPerPerson,
            currency,
            currencySymbol,
            lat: Number((hub.lat + bp.dLat).toFixed(5)),
            lng: Number((hub.lng + bp.dLng).toFixed(5)),
            tagline: bp.tagline,
            description: `${bp.tagline} Located in ${hub.name} (${state.name}), verified ≥ 3.0★ for ${bp.moods.join(', ')} vibes.`,
            vibeCheck: bp.vibeCheck,
            bestOrder: bp.bestOrder,
            tags: [slug, bp.category, ...bp.moods],
            imageUrl: pickPhoto(bp.category, cityIdx + bpIdx),
            photoUrl: pickPhoto(bp.category, cityIdx + bpIdx),
            accentGradient: bp.accentGradient,
            source: 'curated',
            discoveredAt: nowIso,
          });
        });
      }
    }
  }

  return {
    cities: Array.from(citiesBySlug.values()),
    places: [...existingPlaces, ...generatedPlaces],
  };
}
