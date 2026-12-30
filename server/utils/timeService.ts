import { TimeOfDay } from '../../shared/types';

/**
 * Returns the city's true current local ISO timestamp (YYYY-MM-DDTHH:mm)
 * and decimal hour (e.g. 21.7 for 21:42) using an IANA timezone.
 * Never relies on the server's UTC clock.
 */
export function getLocalTimeForTimezone(
  timeZone: string,
  referenceDate: Date = new Date()
): { localIso: string; decimalHour: number; hhmm: string } {
  let safeTz = timeZone;
  try {
    // Validate timezone
    Intl.DateTimeFormat(undefined, { timeZone: safeTz });
  } catch {
    safeTz = 'Asia/Kolkata';
  }

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(referenceDate);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
  const y = get('year');
  const m = get('month');
  const d = get('day');
  let h = Number(get('hour'));
  if (h === 24) h = 0;
  const min = Number(get('minute'));

  const hhmm = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  return {
    localIso: `${y}-${m}-${d}T${hhmm}`,
    decimalHour: h + min / 60,
    hhmm,
  };
}

export function inferTimezoneForCoords(lat: number, lng: number): string {
  // India bounds
  if (lat >= 6 && lat <= 38 && lng >= 68 && lng <= 98) return 'Asia/Kolkata';
  // Japan
  if (lat >= 24 && lat <= 46 && lng >= 122 && lng <= 146) return 'Asia/Tokyo';
  // France / Western Europe
  if (lat >= 41 && lat <= 51 && lng >= -5 && lng <= 10) return 'Europe/Paris';
  // UK
  if (lat >= 49.5 && lat <= 61 && lng >= -8.5 && lng <= 2) return 'Europe/London';
  // Fallback offset approximation from longitude
  const offsetHours = Math.max(-12, Math.min(14, Math.round(lng / 15)));
  const sign = offsetHours >= 0 ? '-' : '+'; // Etc/GMT uses inverted signs
  return `Etc/GMT${sign}${Math.abs(offsetHours)}`;
}

export function parseIsoHour(isoStr: string | undefined | null): number | null {
  if (!isoStr) return null;
  const match = isoStr.match(/T(\d{2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) + Number(match[2]) / 60;
}

export type DetailedTimePeriod =
  | 'early-morning'
  | 'morning'
  | 'afternoon'
  | 'sunset-approaching'
  | 'sunset'
  | 'evening'
  | 'night'
  | 'late-night';

/**
 * Computes accurate solar-aware time period from actual local hour + sunrise/sunset.
 * Example with sunset 17:35 (17.58):
 *   10:00 -> morning
 *   14:00 -> afternoon
 *   16:30 -> sunset-approaching
 *   17:35 -> sunset
 *   18:30 -> evening
 *   21:42 -> night
 *   23:30 -> late-night
 */
export function classifySolarPeriod(
  localHour: number,
  sunriseHour: number | null,
  sunsetHour: number | null
): {
  period: DetailedTimePeriod;
  timeOfDay: TimeOfDay;
  sunsetApproaching: boolean;
  isDaylight: boolean;
} {
  const sr = sunriseHour ?? 6.5;
  const ss = sunsetHour ?? 18.0;

  if (localHour >= 4.5 && localHour < sr + 0.5) {
    return { period: 'early-morning', timeOfDay: 'morning', sunsetApproaching: false, isDaylight: localHour >= sr };
  }
  if (localHour >= sr + 0.5 && localHour < 12) {
    return { period: 'morning', timeOfDay: 'morning', sunsetApproaching: false, isDaylight: true };
  }
  if (localHour >= 12 && localHour < ss - 1.5) {
    return { period: 'afternoon', timeOfDay: 'afternoon', sunsetApproaching: false, isDaylight: true };
  }
  if (localHour >= ss - 1.5 && localHour < ss - 0.17) {
    return { period: 'sunset-approaching', timeOfDay: 'golden-hour', sunsetApproaching: true, isDaylight: true };
  }
  if (localHour >= ss - 0.17 && localHour <= ss + 0.33) {
    return { period: 'sunset', timeOfDay: 'golden-hour', sunsetApproaching: true, isDaylight: true };
  }
  if (localHour > ss + 0.33 && localHour < 20.0) {
    return { period: 'evening', timeOfDay: 'night', sunsetApproaching: false, isDaylight: false };
  }
  if (localHour >= 20.0 && localHour < 23.0) {
    return { period: 'night', timeOfDay: 'night', sunsetApproaching: false, isDaylight: false };
  }
  return { period: 'late-night', timeOfDay: 'late-night', sunsetApproaching: false, isDaylight: false };
}
