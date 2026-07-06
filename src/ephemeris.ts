import { Body, EclipticLongitude, SiderealTime, MakeTime, type Body as BodyType } from "astronomy-engine";
import type { PlanetName, PlanetPosition } from "./types.js";
import { makePlanetPosition, isRetrograde, normalizeAngle } from "./zodiac.js";

/** Map our planet names to astronomy-engine Body enum values. */
const BODY_MAP: Record<Exclude<PlanetName, "Ascendant" | "Midheaven">, BodyType> = {
  Sun: Body.Sun,
  Moon: Body.Moon,
  Mercury: Body.Mercury,
  Venus: Body.Venus,
  Mars: Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn: Body.Saturn,
  Uranus: Body.Uranus,
  Neptune: Body.Neptune,
  Pluto: Body.Pluto,
};

const PLANET_ORDER: Exclude<PlanetName, "Ascendant" | "Midheaven">[] = [
  "Sun", "Moon", "Mercury", "Venus", "Mars",
  "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto",
];

/**
 * Get the ecliptic longitude (tropical, 0-360) of a planet at a given time.
 * astronomy-engine's EclipticLongitude returns true ecliptic of date longitude,
 * which is already tropical (precession-corrected to the date).
 *
 * Special case: EclipticLongitude throws for the Sun (it's heliocentric).
 * The Sun's geocentric ecliptic longitude = Earth's heliocentric longitude + 180.
 */
export function getPlanetLongitude(planet: Exclude<PlanetName, "Ascendant" | "Midheaven">, date: Date): number {
  if (planet === "Sun") {
    return normalizeAngle(EclipticLongitude(Body.Earth, date) + 180);
  }
  const body = BODY_MAP[planet];
  return EclipticLongitude(body, date);
}

/**
 * Compute positions for all 10 planets at a given date/time.
 */
export function computePlanetPositions(date: Date): PlanetPosition[] {
  return PLANET_ORDER.map((planet) => {
    const longitude = getPlanetLongitude(planet, date);
    const retrograde = isRetrograde(
      (d: Date) => getPlanetLongitude(planet, d),
      date,
    );
    return makePlanetPosition(planet, longitude, retrograde);
  });
}

/**
 * Compute the Ascendant (rising sign) for a given date, time, and location.
 *
 * Uses the formula from Meeus' "Astronomical Algorithms":
 *   λ_asc = atan2( cos(RAMC), -sin(ε)*tan(φ) - sin(RAMC)*cos(ε) )
 *
 * where RAMC is the right ascension of the midheaven (= local sidereal time
 * in degrees), ε is the obliquity of the ecliptic, and φ is the observer's
 * latitude.
 */
export function computeAscendant(date: Date, latitude: number, longitude: number): number {
  const gmstHours = SiderealTime(date);
  const lstHours = gmstHours + longitude / 15;
  const ramc = normalizeAngle(lstHours * 15);

  const obl = 23.4393;
  const latRad = (latitude * Math.PI) / 180;
  const ramcRad = (ramc * Math.PI) / 180;
  const oblRad = (obl * Math.PI) / 180;

  const x = Math.cos(ramcRad);
  const y = -Math.sin(oblRad) * Math.tan(latRad) - Math.sin(ramcRad) * Math.cos(oblRad);

  let ascRad = Math.atan2(x, y);
  if (ascRad < 0) ascRad += 2 * Math.PI;

  return normalizeAngle((ascRad * 180) / Math.PI);
}

/**
 * Compute the Midheaven (MC) for a given date, time, and location.
 * MC ecliptic longitude = atan2(sin(RAMC), cos(RAMC) * cos(ε))
 */
export function computeMidheaven(date: Date, latitude: number, longitude: number): number {
  const gmstHours = SiderealTime(date);
  const lstHours = gmstHours + longitude / 15;
  const ramc = normalizeAngle(lstHours * 15);

  const obl = 23.4393;
  const ramcRad = (ramc * Math.PI) / 180;
  const oblRad = (obl * Math.PI) / 180;

  const mcRad = Math.atan2(Math.sin(ramcRad), Math.cos(ramcRad) * Math.cos(oblRad));
  return normalizeAngle((mcRad * 180) / Math.PI);
}

/**
 * Compute the Julian Day number for a given date.
 */
export function toJulianDay(date: Date): number {
  const astroTime = MakeTime(date);
  return astroTime.ut + 2451545.0;
}
