import { CityMeta, Place, ThemeKey } from '../shared/types';
import { GEO_DIRECTORY } from './geoDirectory';
import { REAL_INDIAN_PLACES } from './realIndianPlaces';
import { JAIPUR_HISTORICAL_PLACES } from './historicalJaipur';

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

export function buildAllGeoCitiesAndPlaces(
  existingCities: CityMeta[],
  existingPlaces: Place[]
): { cities: CityMeta[]; places: Place[] } {
  const citiesBySlug = new Map<string, CityMeta>(
    existingCities.map((c) => [c.slug, c])
  );

  for (const state of GEO_DIRECTORY) {
    for (const hub of state.places) {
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
          neighborhoods: [hub.district],
          themeKey: FLAGSHIP_THEME_MAP[slug] || 'dynamic',
        });
      }
    }
  }

  // Merge historical monuments + real seed places + real Indian city places, deduplicating by city + name
  const combined: Place[] = [];
  const seen = new Set<string>();
  for (const p of [...JAIPUR_HISTORICAL_PLACES, ...existingPlaces, ...REAL_INDIAN_PLACES]) {
    const key = `${p.citySlug}::${p.name.trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(p);

    const city = citiesBySlug.get(p.citySlug);
    if (city && !city.neighborhoods.includes(p.neighborhood)) {
      city.neighborhoods.push(p.neighborhood);
    }
  }

  return {
    cities: Array.from(citiesBySlug.values()),
    places: combined,
  };
}
