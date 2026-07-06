import type { ToolContext, ToolExecutionResult } from "@vellumai/plugin-api";
import { computePlanetPositions, computeAscendant, computeMidheaven, toJulianDay } from "../src/ephemeris.js";
import { computeWholeSignHouses, planetHouseNumber } from "../src/houses.js";
import { computeAspects } from "../src/aspects.js";
import { makePlanetPosition } from "../src/zodiac.js";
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

      // Build a date in the given timezone, then convert to UTC.
      // If timezone is provided, we create the date as if local, then adjust.
      let dateUTC: Date;
      if (timezone) {
        // Create the date as UTC first, then compute the timezone offset.
        const asUTC = new Date(Date.UTC(year, month - 1, day, hours, minutes, 0));
        // Use Intl to get the offset for that timezone at that time.
        const formatter = new Intl.DateTimeFormat("en-US", {
          timeZone: timezone,
          year: "numeric", month: "2-digit", day: "2-digit",
          hour: "2-digit", minute: "2-digit", second: "2-digit",
          hour12: false,
        });
        const parts = formatter.formatToParts(asUTC);
        const tzYear = Number(parts.find(p => p.type === "year")?.value);
        const tzMonth = Number(parts.find(p => p.type === "month")?.value);
        const tzDay = Number(parts.find(p => p.type === "day")?.value);
        const tzHour = Number(parts.find(p => p.type === "hour")?.value) % 24;
        const tzMinute = Number(parts.find(p => p.type === "minute")?.value);
        const tzSecond = Number(parts.find(p => p.type === "second")?.value);
        // Reconstruct what the UTC time would have been
        const asTZ = new Date(Date.UTC(tzYear, tzMonth - 1, tzDay, tzHour, tzMinute, tzSecond));
        dateUTC = new Date(asUTC.getTime() - (asTZ.getTime() - asUTC.getTime()));
        // Actually, simpler: asUTC is the UTC interpretation; asTZ is what the TZ wall clock reads.
        // We want the UTC equivalent of the wall clock time in the given timezone.
        // UTC = wall clock - offset; offset = asTZ_as_UTC - asUTC
        // Wait, let me redo this properly:
        // asUTC = the time if the wall clock were UTC (wrong)
        // asTZ = reinterpreted as UTC from the timezone formatter (also not quite right)
        // The correct approach: 
        // We want: what UTC timestamp corresponds to "year-month-day hours:minutes" in `timezone`?
        // Method: create a date that's "UTC(year, month, day, hours, minutes)" = asUTC
        // Then find the timezone offset: format asUTC in the timezone, parse back, diff.
        const tzAsUTC = Date.UTC(tzYear, tzMonth - 1, tzDay, tzHour, tzMinute, tzSecond);
        const offset = tzAsUTC - asUTC.getTime();
        dateUTC = new Date(asUTC.getTime() - offset);
      } else {
        // No timezone provided: treat as UTC.
        dateUTC = new Date(Date.UTC(year, month - 1, day, hours, minutes, 0));
      }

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
      const aspects = computeAspects(allPoints, allPoints, {
        conjunction: 8, sextile: 6, square: 8, trine: 8, opposition: 8,
      }, false);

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
