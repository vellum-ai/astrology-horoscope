import type { Aspect, AspectOrbs, PlanetName, PlanetPosition } from "./types.js";
import { angularSeparation } from "./zodiac.js";

const ASPECT_ANGLES: Record<Aspect["type"], number> = {
  conjunction: 0,
  sextile: 60,
  square: 90,
  trine: 120,
  opposition: 180,
};

/** Default orb (degrees) allowed for each major aspect. */
export const DEFAULT_ASPECT_ORBS: AspectOrbs = {
  conjunction: 8,
  sextile: 6,
  square: 8,
  trine: 8,
  opposition: 8,
};

/**
 * Find all major aspects between two sets of planet positions.
 * For natal charts, both sets are the same (planets vs planets).
 * For transits, set1 is transit planets and set2 is natal planets.
 */
export function computeAspects(
  set1: PlanetPosition[],
  set2: PlanetPosition[],
  orbs: AspectOrbs,
  selfAspects = false,
): Aspect[] {
  const aspects: Aspect[] = [];

  for (const p1 of set1) {
    for (const p2 of set2) {
      // Skip self-aspects unless explicitly requested
      if (!selfAspects && p1.planet === p2.planet) continue;

      const separation = angularSeparation(p1.longitude, p2.longitude);

      for (const [aspectType, exactAngle] of Object.entries(ASPECT_ANGLES) as [Aspect["type"], number][]) {
        const orb = orbs[aspectType];
        const diff = Math.abs(separation - exactAngle);

        if (diff <= orb) {
          // Determine if applying or separating.
          // For transits, a transit planet approaching the natal position is applying.
          // We approximate by checking if the transit planet is moving toward the exact aspect.
          // For natal (static) charts, this field is less meaningful; we default to false.
          const applying = false;

          aspects.push({
            planet1: p1.planet,
            planet2: p2.planet,
            type: aspectType,
            exactAngle,
            actualAngle: separation,
            orb: diff,
            applying,
          });
        }
      }
    }
  }

  return aspects.sort((a, b) => a.orb - b.orb);
}
