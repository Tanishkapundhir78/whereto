import {
  CrowdIntelligenceSummary,
  CrowdLevel,
  CrowdReport,
  Place,
} from '../shared/types';

function estimateBaseOccupancy(place: Place, hour: number): { level: CrowdLevel; pct: number } {
  let pct = 35;
  const isEvening = hour >= 17 && hour <= 21;
  const isLate = hour >= 22 || hour <= 1;
  const isMorning = hour >= 7 && hour <= 11;

  if (place.category === 'cafe' || place.category === 'bookstore') {
    if (isMorning) pct = 42;
    else if (hour >= 16 && hour <= 19) pct = 68;
    else if (isLate) pct = 20;
  } else if (place.category === 'rooftop' || place.category === 'nightlife') {
    if (isMorning) pct = 15;
    else if (isEvening) pct = 72;
    else if (isLate) pct = 82;
  } else if (place.category === 'viewpoint') {
    if (hour >= 17 && hour <= 19) pct = 76;
    else if (hour >= 6 && hour <= 8) pct = 48;
    else pct = 32;
  } else if (place.category === 'eatery') {
    if ((hour >= 13 && hour <= 15) || (hour >= 20 && hour <= 22)) pct = 74;
    else pct = 40;
  } else {
    pct = isEvening ? 58 : 38;
  }

  if (place.isHiddenGem) pct = Math.max(18, pct - 14);
  if (place.reviewCount > 2500) pct = Math.min(92, pct + 10);

  const level: CrowdLevel =
    pct >= 80
      ? 'extremely-crowded'
      : pct >= 60
        ? 'crowded'
        : pct >= 35
          ? 'moderate'
          : 'very-quiet';

  return { level, pct };
}

export function buildCrowdIntelligence(
  place: Place,
  allReports: CrowdReport[]
): CrowdIntelligenceSummary {
  const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
  const liveReports = allReports
    .filter((r) => new Date(r.reportedAt).getTime() >= twoHoursAgo)
    .sort((a, b) => new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime());

  const currentHour = new Date().getHours();
  const est = estimateBaseOccupancy(place, currentHour);

  const currentLevel: CrowdLevel =
    liveReports.length > 0 ? liveReports[0].level : est.level;

  const dataSourceLabel: CrowdIntelligenceSummary['dataSourceLabel'] =
    liveReports.length > 0
      ? 'LIVE DATA'
      : allReports.length > 0
        ? 'HISTORICAL DATA'
        : 'ESTIMATED DATA';

  const hourlyPattern = [9, 12, 15, 18, 20, 22].map((h) => {
    const slot = estimateBaseOccupancy(place, h);
    const label = h > 12 ? `${h - 12} PM` : h === 12 ? '12 PM' : `${h} AM`;
    return {
      hourLabel: label,
      level: slot.level,
      occupancyPct: slot.pct,
    };
  });

  const preferredHours =
    place.bestTimes.includes('morning')
      ? '8:30 AM – 11:30 AM (calmest pattern)'
      : place.bestTimes.includes('golden-hour')
        ? '4:30 PM – 5:30 PM (before 6:30 PM peak)'
        : place.bestTimes.includes('late-night')
          ? '8:30 PM – 9:30 PM (before late peak)'
          : '3:00 PM – 5:00 PM (off-peak window)';

  const liveWait = liveReports[0]?.waitMinutes;
  const waitEstimateText =
    typeof liveWait === 'number'
      ? `Reported ~${liveWait} min wait (${liveReports[0].reporterName})`
      : currentLevel === 'very-quiet'
        ? 'Minimal wait expected (pattern estimate)'
        : currentLevel === 'moderate'
          ? 'Estimated 5–10 min wait (not live sensor)'
          : 'Estimated 15–25 min wait at peak hours (pattern estimate)';

  return {
    placeId: place.id,
    currentLevel,
    dataSourceLabel,
    preferredHours,
    waitEstimateText,
    recentReports: allReports.slice(0, 6),
    hourlyPattern,
  };
}
