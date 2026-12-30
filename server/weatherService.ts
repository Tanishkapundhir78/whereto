import {
  DailyForecastPoint,
  HourlyForecastPoint,
  LiveWeather,
  WeatherCondition,
  WeatherIntelligenceAdvice,
} from '../shared/types';

interface CacheRecord {
  data: LiveWeather;
  expiresAt: number;
}

const WEATHER_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const weatherCache = new Map<string, CacheRecord>();

function mapWmoToCondition(
  code: number,
  windKph: number,
  isDay: boolean,
  localHour: number,
  sunsetHour: number | null
): { condition: WeatherCondition; label: string } {
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) {
    return { condition: 'rainy', label: code >= 95 ? 'Thunderstorm / Rain' : 'Rain / Drizzle' };
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return { condition: 'chilly', label: 'Crisp & Chilly' };
  }
  if ([45, 48].includes(code)) {
    return { condition: 'cloudy', label: 'Misty / Foggy' };
  }
  if ([1, 2, 3].includes(code)) {
    return windKph > 16
      ? { condition: 'breezy', label: 'Breezy & Partly Cloudy' }
      : { condition: 'cloudy', label: code === 3 ? 'Overcast Skies' : 'Partly Cloudy' };
  }
  if (!isDay) {
    return windKph > 14
      ? { condition: 'breezy', label: 'Breezy Night' }
      : { condition: 'chilly', label: 'Clear Evening' };
  }
  const sHour = sunsetHour ?? 18;
  if (localHour >= sHour - 2 && localHour <= sHour + 0.5) {
    return { condition: 'golden', label: 'Golden Hour' };
  }
  if (windKph > 16) {
    return { condition: 'breezy', label: 'Breezy & Clear' };
  }
  return { condition: 'sunny', label: 'Sunlit & Clear' };
}

function parseIsoHour(isoStr: string | undefined | null): number | null {
  if (!isoStr) return null;
  const match = isoStr.match(/T(\d{2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) + Number(match[2]) / 60;
}

function buildWeatherIntelligence(
  tempC: number,
  feelsLikeC: number,
  condition: WeatherCondition,
  rainProbability: number,
  localTimeIso: string | null,
  sunriseIso: string | null,
  sunsetIso: string | null
): WeatherIntelligenceAdvice {
  const localHour = parseIsoHour(localTimeIso) ?? 15;
  const sunsetHour = parseIsoHour(sunsetIso);
  const sunsetWindowActive =
    sunsetHour !== null && localHour >= sunsetHour - 1.5 && localHour <= sunsetHour + 0.35;

  const rainAlert = condition === 'rainy' || rainProbability >= 45;
  const heatAlert = tempC >= 34 || feelsLikeC >= 36;
  const pleasantOutdoor = !rainAlert && !heatAlert && tempC >= 16 && tempC <= 30;

  if (rainAlert) {
    return {
      banner: `Rain expected (${rainProbability}% chance) — cozy indoor cafés, bookstores & galleries are prioritized.`,
      recommendedEnvironment: 'indoor',
      sunsetWindowActive,
      rainAlert: true,
      heatAlert,
      pleasantOutdoor: false,
    };
  }
  if (heatAlert) {
    return {
      banner: `High heat alert (${Math.round(feelsLikeC)}°C feels like) — shaded courtyards & air-conditioned indoor spots moved up.`,
      recommendedEnvironment: 'indoor',
      sunsetWindowActive,
      rainAlert: false,
      heatAlert: true,
      pleasantOutdoor: false,
    };
  }
  if (sunsetWindowActive) {
    return {
      banner: `Sunset approaching (${sunsetIso?.slice(11, 16) || 'golden hour'}) — scenic rooftops & viewpoints boosted right now.`,
      recommendedEnvironment: 'outdoor',
      sunsetWindowActive: true,
      rainAlert: false,
      heatAlert: false,
      pleasantOutdoor: true,
    };
  }
  if (pleasantOutdoor) {
    return {
      banner: `Pleasant ${Math.round(tempC)}°C outdoor weather — open-air terraces, parks & lakeside walks prioritized.`,
      recommendedEnvironment: 'outdoor',
      sunsetWindowActive: false,
      rainAlert: false,
      heatAlert: false,
      pleasantOutdoor: true,
    };
  }
  if (sunriseIso && localHour < 8) {
    return {
      banner: `Early crisp morning (${Math.round(tempC)}°C) — sunrise viewpoints & warm breakfast spots prioritized.`,
      recommendedEnvironment: 'mixed',
      sunsetWindowActive: false,
      rainAlert: false,
      heatAlert: false,
      pleasantOutdoor: false,
    };
  }
  return {
    banner: `Cool ${Math.round(tempC)}°C evening air — warm lounges, roasteries & cozy indoor-outdoor kitchens ranked top.`,
    recommendedEnvironment: 'mixed',
    sunsetWindowActive: false,
    rainAlert: false,
    heatAlert: false,
    pleasantOutdoor: false,
  };
}

async function fetchWithTimeout(url: string, timeoutMs = 5500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFromOpenMeteo(lat: number, lng: number): Promise<LiveWeather> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day,precipitation` +
    `&hourly=temperature_2m,precipitation_probability,weather_code` +
    `&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,weather_code` +
    `&timezone=auto&forecast_days=3`;

  const res = await fetchWithTimeout(url, 6000);
  if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);

  const data = (await res.json()) as {
    timezone?: string;
    current?: {
      time: string;
      temperature_2m: number;
      apparent_temperature?: number;
      relative_humidity_2m?: number;
      weather_code: number;
      wind_speed_10m: number;
      is_day: number;
      precipitation?: number;
    };
    hourly?: {
      time: string[];
      temperature_2m: number[];
      precipitation_probability: number[];
      weather_code: number[];
    };
    daily?: {
      time: string[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      sunrise: string[];
      sunset: string[];
      precipitation_probability_max: number[];
      weather_code: number[];
    };
  };

  if (!data.current) throw new Error('Open-Meteo response missing current weather block');

  const cur = data.current;
  const sunriseToday = data.daily?.sunrise?.[0] || null;
  const sunsetToday = data.daily?.sunset?.[0] || null;
  const localHour = parseIsoHour(cur.time) ?? 15;
  const sunsetHour = parseIsoHour(sunsetToday);
  const isDay = cur.is_day === 1;

  const mapped = mapWmoToCondition(
    cur.weather_code,
    cur.wind_speed_10m,
    isDay,
    localHour,
    sunsetHour
  );

  // Build next 8 hourly points starting from current local time
  const hourly: HourlyForecastPoint[] = [];
  if (data.hourly?.time?.length) {
    const startIdx = Math.max(
      0,
      data.hourly.time.findIndex((t) => t >= cur.time.slice(0, 13))
    );
    for (let i = startIdx; i < Math.min(startIdx + 10, data.hourly.time.length); i++) {
      const t = data.hourly.time[i];
      const hHour = parseIsoHour(t) ?? 12;
      const wCode = data.hourly.weather_code[i] ?? 0;
      const cond = mapWmoToCondition(wCode, cur.wind_speed_10m, hHour >= 6 && hHour <= 18, hHour, sunsetHour);
      hourly.push({
        time: t,
        tempC: Math.round(data.hourly.temperature_2m[i] ?? cur.temperature_2m),
        rainProbability: Math.round(data.hourly.precipitation_probability[i] ?? 0),
        weatherCode: wCode,
        condition: cond.condition,
      });
    }
  }

  const daily: DailyForecastPoint[] = [];
  if (data.daily?.time?.length) {
    for (let i = 0; i < data.daily.time.length; i++) {
      const wCode = data.daily.weather_code[i] ?? 0;
      const cond = mapWmoToCondition(wCode, cur.wind_speed_10m, true, 14, sunsetHour);
      daily.push({
        date: data.daily.time[i],
        tempMinC: Math.round(data.daily.temperature_2m_min[i] ?? cur.temperature_2m - 4),
        tempMaxC: Math.round(data.daily.temperature_2m_max[i] ?? cur.temperature_2m + 4),
        sunrise: data.daily.sunrise[i] || '',
        sunset: data.daily.sunset[i] || '',
        rainProbabilityMax: Math.round(data.daily.precipitation_probability_max[i] ?? 0),
        weatherCode: wCode,
        condition: cond.condition,
        label: cond.label,
      });
    }
  }

  const currentRainProb =
    hourly[0]?.rainProbability ??
    daily[0]?.rainProbabilityMax ??
    ((cur.precipitation ?? 0) > 0 ? 75 : 0);

  const tempC = Math.round(cur.temperature_2m);
  const feelsLikeC = Math.round(cur.apparent_temperature ?? cur.temperature_2m);

  return {
    available: true,
    tempC,
    feelsLikeC,
    humidity: Math.round(cur.relative_humidity_2m ?? 0),
    windKph: Math.round(cur.wind_speed_10m),
    rainProbability: currentRainProb,
    condition: mapped.condition,
    label: mapped.label,
    isDay,
    sunrise: sunriseToday,
    sunset: sunsetToday,
    timezone: data.timezone || null,
    localTimeIso: cur.time || null,
    hourly,
    daily,
    intelligence: buildWeatherIntelligence(
      tempC,
      feelsLikeC,
      mapped.condition,
      currentRainProb,
      cur.time,
      sunriseToday,
      sunsetToday
    ),
    source: 'open-meteo',
    updatedAt: new Date().toISOString(),
    cacheHit: false,
  };
}

async function fetchFromOpenWeatherMap(lat: number, lng: number, apiKey: string): Promise<LiveWeather> {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&units=metric&appid=${encodeURIComponent(apiKey)}`;
  const res = await fetchWithTimeout(url, 5500);
  if (!res.ok) throw new Error(`OpenWeatherMap HTTP ${res.status}`);

  const data = (await res.json()) as {
    main?: { temp: number; feels_like: number; humidity: number };
    wind?: { speed: number };
    weather?: Array<{ id: number; main: string; description: string }>;
    sys?: { sunrise: number; sunset: number };
    timezone?: number;
  };

  if (!data.main) throw new Error('OpenWeatherMap missing main block');

  const id = data.weather?.[0]?.id ?? 800;
  const windKph = Math.round((data.wind?.speed ?? 0) * 3.6);
  const nowSec = Math.floor(Date.now() / 1000);
  const sunriseSec = data.sys?.sunrise ?? nowSec - 3600;
  const sunsetSec = data.sys?.sunset ?? nowSec + 3600;
  const isDay = nowSec >= sunriseSec && nowSec <= sunsetSec;

  let condition: WeatherCondition = 'sunny';
  if (id >= 200 && id < 600) condition = 'rainy';
  else if (id >= 600 && id < 700) condition = 'chilly';
  else if (id > 800) condition = windKph > 16 ? 'breezy' : 'cloudy';
  else if (!isDay) condition = windKph > 14 ? 'breezy' : 'chilly';
  else if (Math.abs(sunsetSec - nowSec) <= 5400) condition = 'golden';
  else if (windKph > 16) condition = 'breezy';

  const offsetMs = (data.timezone ?? 0) * 1000;
  const localTimeIso = new Date(Date.now() + offsetMs).toISOString().slice(0, 16);
  const sunriseIso = new Date(sunriseSec * 1000 + offsetMs).toISOString().slice(0, 16);
  const sunsetIso = new Date(sunsetSec * 1000 + offsetMs).toISOString().slice(0, 16);

  const tempC = Math.round(data.main.temp);
  const feelsLikeC = Math.round(data.main.feels_like);
  const rainProbability = condition === 'rainy' ? 75 : 5;

  return {
    available: true,
    tempC,
    feelsLikeC,
    humidity: Math.round(data.main.humidity),
    windKph,
    rainProbability,
    condition,
    label: data.weather?.[0]?.description
      ? data.weather[0].description.replace(/\b\w/g, (c) => c.toUpperCase())
      : 'Clear Sky',
    isDay,
    sunrise: sunriseIso,
    sunset: sunsetIso,
    timezone: `UTC${(data.timezone ?? 0) >= 0 ? '+' : ''}${((data.timezone ?? 0) / 3600).toFixed(1)}`,
    localTimeIso,
    hourly: [],
    daily: [],
    intelligence: buildWeatherIntelligence(
      tempC,
      feelsLikeC,
      condition,
      rainProbability,
      localTimeIso,
      sunriseIso,
      sunsetIso
    ),
    source: 'openweathermap',
    updatedAt: new Date().toISOString(),
    cacheHit: false,
  };
}

export async function getReliableWeather(
  lat: number,
  lng: number,
  forceRefresh = false
): Promise<LiveWeather> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return {
      available: false,
      tempC: null,
      feelsLikeC: null,
      humidity: null,
      windKph: null,
      rainProbability: null,
      condition: 'cloudy',
      label: 'Invalid coordinates',
      isDay: true,
      sunrise: null,
      sunset: null,
      timezone: null,
      localTimeIso: null,
      hourly: [],
      daily: [],
      intelligence: {
        banner: 'Live weather unavailable for invalid coordinates. You can choose a weather scenario manually.',
        recommendedEnvironment: 'mixed',
        sunsetWindowActive: false,
        rainAlert: false,
        heatAlert: false,
        pleasantOutdoor: false,
      },
      source: 'unavailable',
      updatedAt: null,
      error: 'Invalid latitude or longitude provided.',
    };
  }

  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = weatherCache.get(cacheKey);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return { ...cached.data, cacheHit: true };
  }

  // Primary provider: Open-Meteo (free, key-free) with 1 automatic retry
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const live = await fetchFromOpenMeteo(lat, lng);
      weatherCache.set(cacheKey, {
        data: live,
        expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
      });
      return live;
    } catch (err) {
      if (attempt === 1) {
        console.warn('[WeatherService] Open-Meteo failed:', err instanceof Error ? err.message : err);
      }
    }
  }

  // Secondary provider: OpenWeatherMap if configured via env var
  const owmKey = process.env.OPENWEATHER_API_KEY?.trim();
  if (owmKey) {
    try {
      const live = await fetchFromOpenWeatherMap(lat, lng, owmKey);
      weatherCache.set(cacheKey, {
        data: live,
        expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
      });
      return live;
    } catch (err) {
      console.warn('[WeatherService] OpenWeatherMap failed:', err instanceof Error ? err.message : err);
    }
  }

  // Never fabricate fake weather values
  return {
    available: false,
    tempC: null,
    feelsLikeC: null,
    humidity: null,
    windKph: null,
    rainProbability: null,
    condition: 'cloudy',
    label: 'Weather currently unavailable',
    isDay: true,
    sunrise: null,
    sunset: null,
    timezone: null,
    localTimeIso: null,
    hourly: [],
    daily: [],
    intelligence: {
      banner: 'Live weather cannot currently be retrieved. Select a manual condition below to keep exploring.',
      recommendedEnvironment: 'mixed',
      sunsetWindowActive: false,
      rainAlert: false,
      heatAlert: false,
      pleasantOutdoor: false,
    },
    source: 'unavailable',
    updatedAt: null,
    error: 'Live weather service could not be reached right now. Please retry shortly.',
  };
}
