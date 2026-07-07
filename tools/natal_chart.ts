import type { ToolContext, ToolExecutionResult } from "@vellumai/plugin-api";
import { computePlanetPositions, computeAscendant, computeMidheaven, toJulianDay } from "../src/ephemeris.js";
import { computeWholeSignHouses, planetHouseNumber } from "../src/houses.js";
import { computeAspects, DEFAULT_ASPECT_ORBS } from "../src/aspects.js";
import { makePlanetPosition } from "../src/zodiac.js";
import { zonedTimeToUtc } from "../src/time.js";
import type { NatalChart, PlanetPosition } from "../src/types.js";

export default {
  description:
    "Compute a Western tropical natal chart from birth data (date, time, location). " +
    "Returns planet positions in zodiac signs, ascendant, midheaven, whole-sign houses, " +
    "and major aspects. Use when the user asks for their birth chart, natal chart, " +
    "or astrological profile.",

  defaultRiskLevel: "low" as const,

  input_schema: {
    type: "object",
    properties: {
      birth_date: {
        type: "string",
        description: "Birth date in YYYY-MM-DD format (e.g. '1993-03-05').",
      },
      birth_time: {
        type: "string",
        description: "Birth time in HH:mm 24-hour format (e.g. '12:51'). " +
          "If unknown, use '12:00' as a default but note the ascendant will be approximate.",
      },
      latitude: {
        type: "number",
        description: "Birth latitude in decimal degrees (e.g. 26.9124 for Jaipur).",
      },
      longitude: {
        type: "number",
        description: "Birth longitude in decimal degrees (e.g. 75.7873 for Jaipur). " +
          "East is positive, West is negative.",
      },
      timezone: {
        type: "string",
        description: "Timezone of the birth time, e.g. 'Asia/Kolkata' or 'America/New_York'. " +
          "If omitted, the birth time is treated as UTC.",
      },
      location_name: {
        type: "string",
        description: "Optional human-readable location name (e.g. 'Jaipur, India').",
      },
    },
    required: ["birth_date", "birth_time", "latitude", "longitude"],
  },

  async execute(
    input: Record<string, unknown>,
    _ctx: ToolContext,
  ): Promise<ToolExecutionResult> {
    try {
      const birthDate = String(input.birth_date);
      const birthTime = String(input.birth_time);
      const lat = Number(input.latitude);
      const lon = Number(input.longitude);
      const timezone = input.timezone ? String(input.timezone) : undefined;
      const locationName = input.location_name ? String(input.location_name) : undefined;

      // Parse the birth date and time, then convert to a UTC Date.
      const [year, month, day] = birthDate.split("-").map(Number);
      const [hours, minutes] = birthTime.split(":").map(Number);

      if (!year || !month || !day || isNaN(hours) || isNaN(minutes)) {
        return {
          content: "Error: Could not parse birth_date or birth_time. Use YYYY-MM-DD and HH:mm formats.",
          isError: true,
        };
      }

      // Convert the birth wall-clock time to a UTC instant. Without a
      // timezone, the wall-clock time is treated as UTC.
      const dateUTC = zonedTimeToUtc(year, month, day, hours, minutes, timezone);

      // Compute planet positions.
      const planets = computePlanetPositions(dateUTC);

      // Compute ascendant and midheaven.
      const ascLon = computeAscendant(dateUTC, lat, lon);
      const mcLon = computeMidheaven(dateUTC, lat, lon);
      const ascendant = makePlanetPosition("Ascendant", ascLon, false, 1);
      const midheaven = makePlanetPosition("Midheaven", mcLon, false, 10);

      // Assign houses to planets.
      const planetsWithHouses: PlanetPosition[] = planets.map(p => ({
        ...p,
        house: planetHouseNumber(p.longitude, ascLon),
      }));

      // Compute whole-sign houses.
      const houses = computeWholeSignHouses(ascLon);

      // Compute natal aspects (planets to planets, plus asc and mc).
      const allPoints: PlanetPosition[] = [...planetsWithHouses, ascendant, midheaven];
      const aspects = computeAspects(allPoints, allPoints, DEFAULT_ASPECT_ORBS, false);

      const chart: NatalChart = {
        birthData: {
          date: birthDate,
          time: birthTime,
          latitude: lat,
          longitude: lon,
          locationName,
        },
        julianDay: toJulianDay(dateUTC),
        planets: planetsWithHouses,
        ascendant,
        midheaven,
        houses,
        aspects,
      };

      return {
        content: JSON.stringify(chart, null, 2),
        isError: false,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        content: `Error computing natal chart: ${message}`,
        isError: true,
      };
    }
  },
};
