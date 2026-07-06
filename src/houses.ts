import type { ZodiacSign } from "./types.js";
import { ZODIAC_SIGNS } from "./types.js";
import { longitudeToSign, degreeInSign } from "./zodiac.js";

/**
 * Compute whole-sign houses.
 *
 * In whole-sign, the ascendant's sign IS the 1st house.
 * Each subsequent sign is the next house.
 * The "cusp" of each house is 0° of that sign, but we also
 * note the ascendant's degree within the 1st house for reference.
 */
export function computeWholeSignHouses(ascendantLongitude: number): {
  house: number;
  sign: ZodiacSign;
  cuspDegree: number;
}[] {
  const ascSign = longitudeToSign(ascendantLongitude);
  const ascSignIndex = ZODIAC_SIGNS.indexOf(ascSign);

  const houses = [];
  for (let i = 0; i < 12; i++) {
    const signIndex = (ascSignIndex + i) % 12;
    const sign = ZODIAC_SIGNS[signIndex];
    const house = i + 1;
    // The cusp is always 0° of the sign in whole-sign.
    // For the 1st house, the ascendant degree is the entry point.
    const cuspDegree = house === 1 ? degreeInSign(ascendantLongitude) : 0;
    houses.push({ house, sign, cuspDegree });
  }
  return houses;
}

/**
 * Assign a planet to a whole-sign house based on the sign it's in
 * relative to the ascendant sign.
 */
export function planetHouseNumber(
  planetLongitude: number,
  ascendantLongitude: number,
): number {
  const ascSign = longitudeToSign(ascendantLongitude);
  const planetSign = longitudeToSign(planetLongitude);
  const ascIndex = ZODIAC_SIGNS.indexOf(ascSign);
  const planetIndex = ZODIAC_SIGNS.indexOf(planetSign);
  const houseIndex = ((planetIndex - ascIndex) % 12 + 12) % 12;
  return houseIndex + 1;
}
