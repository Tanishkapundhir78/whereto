import {
  DailyForecastPoint,
  HourlyForecastPoint,
  LiveWeather,
  WeatherCondition,
  WeatherIntelligenceAdvice,
} from '../shared/types';
import {
  classifySolarPeriod,
  getLocalTimeForTimezone,
  inferTimezoneForCoords,
  parseIsoHour,
} from './utils/timeService';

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

function buildWeatherIntelligence(
  tempC: number,
  feelsLikeC: number,
  condition: WeatherCondition,
  rainProbability: number,
  localTimeIso: string | null,
  sunriseIso: string | null,
  sunsetIso: string | null
): WeatherIntelligenceAdvice {
  const localHour = parseIsoHour(localTimeIso) ?? getLocalTimeForTimezone('Asia/Kolkata').decimalHour;
  const sunriseHour = parseIsoHour(sunriseIso);
  const sunsetHour = parseIsoHour(sunsetIso);
  const solar = classifySolarPeriod(localHour, sunriseHour, sunsetHour);
  const sunsetWindowActive = solar.sunsetApproaching;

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
  if (heatAlert && solar.isDaylight) {
    return {
      banner: `High heat alert (${Math.round(feelsLikeC)}°C feels like) — shaded courtyards & air-conditioned indoor spots moved up.`,
      recommendedEnvironment: 'indoor',
      sunsetWindowActive,
      rainAlert: false,
      heatAlert: true,
      pleasantOutdoor: false,
    };
  }
  if (solar.period === 'sunset-approaching' || solar.period === 'sunset') {
    return {
      banner: `Sunset ${solar.period === 'sunset' ? 'now' : 'approaching'} (${sunsetIso?.slice(11, 16) || 'golden hour'}) — scenic rooftops & viewpoints boosted right now.`,
      recommendedEnvironment: 'outdoor',
      sunsetWindowActive: true,
      rainAlert: false,
      heatAlert: false,
      pleasantOutdoor: true,
    };
  }
  if (solar.period === 'late-night') {
    return {
      banner: `Late night (${localTimeIso?.slice(11, 16) || ''}) · ${Math.round(tempC)}°C — late-night eateries, lounges & night spots prioritized.`,
      recommendedEnvironment: 'indoor',
      sunsetWindowActive: false,
      rainAlert: false,
      heatAlert: false,
      pleasantOutdoor: false,
    };
  }
  if (solar.period === 'night') {
    return {
      banner: `Night (${localTimeIso?.slice(11, 16) || ''}) · ${Math.round(tempC)}°C — dinner spots, warm cafés & lively evening lounges prioritized.`,
      recommendedEnvironment: 'mixed',
      sunsetWindowActive: false,
      rainAlert: false,
      heatAlert: false,
      pleasantOutdoor: false,
    };
  }
  if (solar.period === 'evening') {
    return {
      banner: `Evening (${localTimeIso?.slice(11, 16) || ''}) · ${Math.round(tempC)}°C — post-sunset terraces, cafés & hangout spots prioritized.`,
      recommendedEnvironment: 'mixed',
      sunsetWindowActive: false,
      rainAlert: false,
      heatAlert: false,
      pleasantOutdoor: pleasantOutdoor,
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
  if (solar.period === 'early-morning' || solar.period === 'morning') {
    return {
      banner: `Crisp morning (${Math.round(tempC)}°C) — sunrise viewpoints, coffee roasteries & breakfast spots prioritized.`,
      recommendedEnvironment: 'mixed',
      sunsetWindowActive: false,
      rainAlert: false,
      heatAlert: false,
      pleasantOutdoor: false,
    };
  }
  return {
    banner: `Cool ${Math.round(tempC)}°C weather — warm cafés, roasteries & cozy indoor-outdoor kitchens ranked top.`,
    recommendedEnvironment: 'mixed',
    sunsetWindowActive: false,
    rainAlert: false,
    heatAlert: false,
    pleasantOutdoor: false,
  };
}

async function fetchWithTimeout(url: string, timeoutMs = 7000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'WhereToWeatherService/2.0 (+https://whereto-1.onrender.com)',
        Accept: 'application/json',
      },
    });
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

function mapWttrDescToCondition(desc: string, windKph: number): WeatherCondition {
  const d = desc.toLowerCase();
  if (/rain|drizzle|shower|storm|thunder/.test(d)) return 'rainy';
  if (/snow|sleet|ice|frost|freezing/.test(d)) return 'chilly';
  if (/cloud|overcast|mist|fog|haze/.test(d)) return windKph > 16 ? 'breezy' : 'cloudy';
  if (windKph > 16) return 'breezy';
  return 'sunny';
}

function parse12hTo24h(timeStr: string | undefined): string {
  if (!timeStr) return '';
  const m = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return '';
  let h = Number(m[1]);
  const min = m[2];
  const period = m[3].toUpperCase();
  if (period === 'PM' && h < 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${min}`;
}

async function fetchFromWttr(lat: number, lng: number): Promise<LiveWeather> {
  const url = `https://wttr.in/${lat.toFixed(4)},${lng.toFixed(4)}?format=j1`;
  const res = await fetchWithTimeout(url, 7500);
  if (!res.ok) throw new Error(`wttr.in HTTP ${res.status}`);

  const data = (await res.json()) as {
    current_condition?: Array<{
      temp_C: string;
      FeelsLikeC: string;
      humidity: string;
      windspeedKmph: string;
      weatherCode: string;
      weatherDesc?: Array<{ value: string }>;
      localObsDateTime?: string;
    }>;
    weather?: Array<{
      date: string;
      mintempC: string;
      maxtempC: string;
      astronomy?: Array<{ sunrise: string; sunset: string }>;
      hourly?: Array<{
        time: string;
        tempC: string;
        chanceofrain: string;
        weatherCode: string;
        weatherDesc?: Array<{ value: string }>;
      }>;
    }>;
  };

  const cur = data.current_condition?.[0];
  if (!cur) throw new Error('wttr.in missing current_condition');

  const tempC = Math.round(Number(cur.temp_C));
  const feelsLikeC = Math.round(Number(cur.FeelsLikeC));
  const humidity = Math.round(Number(cur.humidity));
  const windKph = Math.round(Number(cur.windspeedKmph));
  const label = (cur.weatherDesc?.[0]?.value || 'Clear').trim();
  const today = data.weather?.[0];
  const sunrise24 = parse12hTo24h(today?.astronomy?.[0]?.sunrise);
  const sunset24 = parse12hTo24h(today?.astronomy?.[0]?.sunset);
  const todayDate = today?.date || new Date().toISOString().slice(0, 10);
  const sunriseIso = sunrise24 ? `${todayDate}T${sunrise24}` : null;
  const sunsetIso = sunset24 ? `${todayDate}T${sunset24}` : null;

  const condition = mapWttrDescToCondition(label, windKph);
  const hourly: HourlyForecastPoint[] = (today?.hourly || []).slice(0, 8).map((h) => {
    const hourNum = Math.floor(Number(h.time || 0) / 100);
    const hDesc = (h.weatherDesc?.[0]?.value || label).trim();
    return {
      time: `${todayDate}T${String(hourNum).padStart(2, '0')}:00`,
      tempC: Math.round(Number(h.tempC)),
      rainProbability: Math.round(Number(h.chanceofrain || 0)),
      weatherCode: Number(h.weatherCode || 0),
      condition: mapWttrDescToCondition(hDesc, windKph),
    };
  });

  const daily: DailyForecastPoint[] = (data.weather || []).slice(0, 3).map((d) => {
    const mid = d.hourly?.[4] || d.hourly?.[0];
    const dDesc = (mid?.weatherDesc?.[0]?.value || label).trim();
    const maxRain = Math.max(
      0,
      ...(d.hourly || []).map((h) => Math.round(Number(h.chanceofrain || 0)))
    );
    return {
      date: d.date,
      tempMinC: Math.round(Number(d.mintempC)),
      tempMaxC: Math.round(Number(d.maxtempC)),
      sunrise: parse12hTo24h(d.astronomy?.[0]?.sunrise) ? `${d.date}T${parse12hTo24h(d.astronomy?.[0]?.sunrise)}` : '',
      sunset: parse12hTo24h(d.astronomy?.[0]?.sunset) ? `${d.date}T${parse12hTo24h(d.astronomy?.[0]?.sunset)}` : '',
      rainProbabilityMax: maxRain,
      weatherCode: Number(mid?.weatherCode || 0),
      condition: mapWttrDescToCondition(dDesc, windKph),
      label: dDesc,
    };
  });

  const currentRainProb = hourly[0]?.rainProbability ?? daily[0]?.rainProbabilityMax ?? 0;
  const tz = inferTimezoneForCoords(lat, lng);
  const localClock = getLocalTimeForTimezone(tz);
  const isDay = classifySolarPeriod(
    localClock.decimalHour,
    parseIsoHour(sunriseIso),
    parseIsoHour(sunsetIso)
  ).isDaylight;

  return {
    available: true,
    tempC,
    feelsLikeC,
    humidity,
    windKph,
    rainProbability: currentRainProb,
    condition,
    label,
    isDay,
    sunrise: sunriseIso,
    sunset: sunsetIso,
    timezone: tz,
    localTimeIso: localClock.localIso,
    hourly,
    daily,
    intelligence: buildWeatherIntelligence(
      tempC,
      feelsLikeC,
      condition,
      currentRainProb,
      localClock.localIso,
      sunriseIso,
      sunsetIso
    ),
    source: 'wttr',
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

  // Tertiary provider: wttr.in (free, key-less fallback when Open-Meteo blocks shared cloud IPs)
  try {
    const live = await fetchFromWttr(lat, lng);
    weatherCache.set(cacheKey, {
      data: live,
      expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
    });
    return live;
  } catch (err) {
    console.warn('[WeatherService] wttr.in failed:', err instanceof Error ? err.message : err);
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
