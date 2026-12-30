import { LiveWeather, WeatherCondition } from '../../shared/types';

function mapWmo(code: number, windKph: number, isDay: boolean): { condition: WeatherCondition; label: string } {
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
  if (windKph > 16) return { condition: 'breezy', label: 'Breezy & Clear' };
  return { condition: 'sunny', label: 'Sunlit & Clear' };
}

/**
 * Direct browser-side Open-Meteo fallback (no API key, CORS enabled)
 * used ONLY when the backend weather proxy returns unavailable (e.g. shared cloud IP rate-limit).
 */
export async function fetchOpenMeteoDirect(lat: number, lng: number): Promise<LiveWeather | null> {
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day` +
      `&hourly=temperature_2m,precipitation_probability,weather_code` +
      `&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,weather_code` +
      `&timezone=auto&forecast_days=3`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;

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

    if (!data.current) return null;
    const cur = data.current;
    const mapped = mapWmo(cur.weather_code, cur.wind_speed_10m, cur.is_day === 1);
    const tempC = Math.round(cur.temperature_2m);
    const feelsLikeC = Math.round(cur.apparent_temperature ?? cur.temperature_2m);
    const rainProb = Math.round(data.hourly?.precipitation_probability?.[0] ?? data.daily?.precipitation_probability_max?.[0] ?? 0);
    const rainAlert = mapped.condition === 'rainy' || rainProb >= 45;
    const heatAlert = tempC >= 34 || feelsLikeC >= 36;
    const pleasantOutdoor = !rainAlert && !heatAlert && tempC >= 16 && tempC <= 30;

    return {
      available: true,
      tempC,
      feelsLikeC,
      humidity: Math.round(cur.relative_humidity_2m ?? 0),
      windKph: Math.round(cur.wind_speed_10m),
      rainProbability: rainProb,
      condition: mapped.condition,
      label: mapped.label,
      isDay: cur.is_day === 1,
      sunrise: data.daily?.sunrise?.[0] || null,
      sunset: data.daily?.sunset?.[0] || null,
      timezone: data.timezone || null,
      localTimeIso: cur.time || null,
      hourly: (data.hourly?.time || []).slice(0, 8).map((t, i) => ({
        time: t,
        tempC: Math.round(data.hourly?.temperature_2m?.[i] ?? tempC),
        rainProbability: Math.round(data.hourly?.precipitation_probability?.[i] ?? 0),
        weatherCode: data.hourly?.weather_code?.[i] ?? 0,
        condition: mapWmo(data.hourly?.weather_code?.[i] ?? 0, cur.wind_speed_10m, true).condition,
      })),
      daily: (data.daily?.time || []).map((d, i) => {
        const dc = mapWmo(data.daily?.weather_code?.[i] ?? 0, cur.wind_speed_10m, true);
        return {
          date: d,
          tempMinC: Math.round(data.daily?.temperature_2m_min?.[i] ?? tempC - 4),
          tempMaxC: Math.round(data.daily?.temperature_2m_max?.[i] ?? tempC + 4),
          sunrise: data.daily?.sunrise?.[i] || '',
          sunset: data.daily?.sunset?.[i] || '',
          rainProbabilityMax: Math.round(data.daily?.precipitation_probability_max?.[i] ?? 0),
          weatherCode: data.daily?.weather_code?.[i] ?? 0,
          condition: dc.condition,
          label: dc.label,
        };
      }),
      intelligence: {
        banner: rainAlert
          ? `Rain expected (${rainProb}% chance) — indoor cafés, bookstores & galleries prioritized.`
          : heatAlert
            ? `Warm conditions (${feelsLikeC}°C feels like) — shaded & AC indoor spots prioritized.`
            : pleasantOutdoor
              ? `Pleasant ${tempC}°C outdoor weather — open terraces & viewpoints prioritized.`
              : `Cool ${tempC}°C air — warm cafés, roasteries & cozy lounges prioritized.`,
        recommendedEnvironment: rainAlert || heatAlert ? 'indoor' : pleasantOutdoor ? 'outdoor' : 'mixed',
        sunsetWindowActive: false,
        rainAlert,
        heatAlert,
        pleasantOutdoor,
      },
      source: 'open-meteo',
      updatedAt: new Date().toISOString(),
      cacheHit: false,
    };
  } catch {
    return null;
  }
}
