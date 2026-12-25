/**
 * GPS Distance & Filtering Utilities
 *
 * Uses the Haversine formula to compute great-circle distance between two
 * WGS84 coordinates, and applies strict filtering to prevent GPS noise and
 * stationary drift from inflating ride distance.
 */

const EARTH_RADIUS_KM = 6371.0;

// Filtering thresholds
const MAX_ACCURACY_METERS = 35; // Reject points with poor GPS accuracy (> 35m)
const MIN_MOVEMENT_KM = 0.008; // 8 meters minimum movement threshold
const MAX_PLAUSIBLE_SPEED_KMH = 180; // Reject impossible GPS jumps (> 180 km/h)
const DUPLICATE_COORD_EPSILON = 0.000005; // ~0.55m duplicate coordinate threshold

const toRadians = (deg) => (deg * Math.PI) / 180;

/**
 * Calculate distance in kilometres between two GPS coordinates using Haversine.
 */
const haversineDistanceKm = (lat1, lon1, lat2, lon2) => {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
};

/**
 * Validate and filter a new GPS point against the previous valid point.
 * Returns { isValid, segmentDistanceKm, speedKmh, filterReason }
 */
const evaluateGpsPoint = (prevPoint, currentPoint) => {
  const { latitude, longitude, accuracy_m, timestampMs } = currentPoint;

  // 1. GPS accuracy validation
  if (accuracy_m !== null && accuracy_m !== undefined && Number(accuracy_m) > MAX_ACCURACY_METERS) {
    return {
      isValid: false,
      segmentDistanceKm: 0,
      speedKmh: 0,
      filterReason: `Poor GPS accuracy (${Number(accuracy_m).toFixed(1)}m > ${MAX_ACCURACY_METERS}m)`,
    };
  }

  // First point in a ride session
  if (!prevPoint) {
    return {
      isValid: true,
      segmentDistanceKm: 0,
      speedKmh: 0,
      filterReason: null,
    };
  }

  // 2. Duplicate location filtering
  const latDiff = Math.abs(latitude - prevPoint.latitude);
  const lonDiff = Math.abs(longitude - prevPoint.longitude);
  if (latDiff < DUPLICATE_COORD_EPSILON && lonDiff < DUPLICATE_COORD_EPSILON) {
    return {
      isValid: false,
      segmentDistanceKm: 0,
      speedKmh: 0,
      filterReason: 'Duplicate coordinate',
    };
  }

  // 3. Haversine distance
  const distanceKm = haversineDistanceKm(
    prevPoint.latitude,
    prevPoint.longitude,
    latitude,
    longitude
  );

  // 4. Minimum movement & stationary drift filtering
  if (distanceKm < MIN_MOVEMENT_KM) {
    return {
      isValid: false,
      segmentDistanceKm: 0,
      speedKmh: 0,
      filterReason: `Stationary drift (< ${(MIN_MOVEMENT_KM * 1000).toFixed(0)}m)`,
    };
  }

  // 5. Maximum plausible speed validation
  const prevTimeMs = prevPoint.timestampMs || Date.now() - 3000;
  const currTimeMs = timestampMs || Date.now();
  const elapsedHours = Math.max((currTimeMs - prevTimeMs) / 3600000, 1 / 3600); // min 1s
  const speedKmh = distanceKm / elapsedHours;

  if (speedKmh > MAX_PLAUSIBLE_SPEED_KMH) {
    return {
      isValid: false,
      segmentDistanceKm: 0,
      speedKmh: Number(speedKmh.toFixed(2)),
      filterReason: `Implausible speed jump (${speedKmh.toFixed(1)} km/h > ${MAX_PLAUSIBLE_SPEED_KMH} km/h)`,
    };
  }

  return {
    isValid: true,
    segmentDistanceKm: Number(distanceKm.toFixed(5)),
    speedKmh: Number(speedKmh.toFixed(2)),
    filterReason: null,
  };
};

module.exports = {
  haversineDistanceKm,
  evaluateGpsPoint,
  MAX_ACCURACY_METERS,
  MIN_MOVEMENT_KM,
  MAX_PLAUSIBLE_SPEED_KMH,
};
