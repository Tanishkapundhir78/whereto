export interface RealPlacePhoto {
  url: string;
  title: string;
  source: 'wikimedia-commons' | 'wikipedia';
  attributionUrl: string;
}

interface CacheEntry {
  photos: RealPlacePhoto[];
  expiresAt: number;
}

const PHOTO_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const photoCache = new Map<string, CacheEntry>();

async function fetchJsonWithTimeout(url: string, timeoutMs = 5500): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'WhereToLocalDiscovery/2.0 (https://whereto-1.onrender.com)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches genuine, licensed photographs of a specific destination from
 * Wikipedia / Wikimedia Commons (no API key required). Never fabricates URLs.
 */
export async function fetchRealPlacePhotos(
  placeName: string,
  cityName: string
): Promise<RealPlacePhoto[]> {
  const cleanName = placeName.trim();
  const cleanCity = cityName.trim();
  if (!cleanName) return [];

  const cacheKey = `${cleanName.toLowerCase()}::${cleanCity.toLowerCase()}`;
  const cached = photoCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.photos;
  }

  const results: RealPlacePhoto[] = [];
  const seenUrls = new Set<string>();

  // 1. Try Wikipedia REST summary for iconic landmark hero photo
  const wikiTitle = encodeURIComponent(cleanName.split('(')[0].trim().replace(/\s+/g, '_'));
  const summary = await fetchJsonWithTimeout(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${wikiTitle}`
  );
  if (summary?.originalimage?.source || summary?.thumbnail?.source) {
    const url = String(summary.originalimage?.source || summary.thumbnail.source);
    if (!seenUrls.has(url) && /\.(jpe?g|png|webp)(\?|$)/i.test(url)) {
      seenUrls.add(url);
      results.push({
        url,
        title: summary.title || cleanName,
        source: 'wikipedia',
        attributionUrl: summary.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${wikiTitle}`,
      });
    }
  }

  // 2. Search Wikimedia Commons for additional verified photos of the exact landmark/place
  const query = encodeURIComponent(`${cleanName.split('(')[0].trim()} ${cleanCity}`);
  const commons = await fetchJsonWithTimeout(
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=6&gsrsearch=${query}&prop=imageinfo&iiprop=url|mime&iiurlwidth=1000&format=json`
  );
  const pages = commons?.query?.pages ? Object.values(commons.query.pages) : [];
  for (const page of pages as any[]) {
    const info = page?.imageinfo?.[0];
    const url = info?.thumburl || info?.url;
    const mime = String(info?.mime || '');
    if (!url || !mime.startsWith('image/') || seenUrls.has(url)) continue;
    if (/logo|icon|map|plan|flag|stamp|seal/i.test(String(page?.title || ''))) continue;
    seenUrls.add(url);
    results.push({
      url,
      title: String(page?.title || cleanName).replace(/^File:/i, '').replace(/\.[^.]+$/, ''),
      source: 'wikimedia-commons',
      attributionUrl: info?.descriptionurl || 'https://commons.wikimedia.org',
    });
    if (results.length >= 4) break;
  }

  photoCache.set(cacheKey, {
    photos: results,
    expiresAt: Date.now() + PHOTO_CACHE_TTL_MS,
  });
  return results;
}
