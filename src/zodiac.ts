import { ZODIAC_SIGNS, type ZodiacSign, type PlanetName, type PlanetPosition } from "./types.js";

/** Convert a longitude (0-360) to a zodiac sign. */
export function longitudeToSign(longitude: number): ZodiacSign {
  const normalized = ((longitude % 360) + 360) % 360;
  const signIndex = Math.floor(normalized / 30);
  return ZODIAC_SIGNS[signIndex];
}

/** Get the degree within the sign (0-30) from a full longitude. */
export function degreeInSign(longitude: number): number {
  const normalized = ((longitude % 360) + 360) % 360;
  return normalized % 30;
}

/** Format a longitude as "15°23' Aries". */
export function formatLongitude(longitude: number): string {
  const normalized = ((longitude % 360) + 360) % 360;
  const sign = longitudeToSign(normalized);
  const deg = degreeInSign(normalized);
  const wholeDeg = Math.floor(deg);
  const minutes = Math.round((deg - wholeDeg) * 60);
  return `${wholeDeg}°${String(minutes).padStart(2, "0")}' ${sign}`;
}

/** Normalize any angle to 0-360. */
export function normalizeAngle(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

/** Compute the shortest angular separation between two longitudes (0-180). */
export function angularSeparation(lon1: number, lon2: number): number {
  const diff = Math.abs(normalizeAngle(lon1) - normalizeAngle(lon2));
  return diff > 180 ? 360 - diff : diff;
}

/** Determine if a planet is retrograde by comparing positions at two close times. */
export function isRetrograde(
  getLongitude: (date: Date) => number,
  date: Date,
): boolean {
  const later = new Date(date.getTime() + 60 * 60 * 1000); // +1 hour
  const lonNow = normalizeAngle(getLongitude(date));
  const lonLater = normalizeAngle(getLongitude(later));
  // If longitude decreases (moving backwards in the zodiac), it's retrograde.
  // We check the raw difference, accounting for wraparound.
  let diff = lonLater - lonNow;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff < 0;
}

/** Build a PlanetPosition object from a longitude and planet name. */
export function makePlanetPosition(
  planet: PlanetName,
  longitude: number,
  retrograde: boolean,
  house?: number,
): PlanetPosition {
  return {
    planet,
    longitude: normalizeAngle(longitude),
    sign: longitudeToSign(longitude),
    degreeInSign: degreeInSign(longitude),
    degreeInSignFormatted: formatLongitude(longitude),
    retrograde,
    house,
  };
}
