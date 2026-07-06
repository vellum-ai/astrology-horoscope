import type { ToolContext, ToolExecutionResult } from "@vellumai/plugin-api";
import { computePlanetPositions } from "../src/ephemeris.js";
import { computeAspects } from "../src/aspects.js";
import type { PlanetPosition, TransitData, PlanetName } from "../src/types.js";

export default {
  description:
    "Compute current planetary transits and their aspects to a natal chart. " +
    "Pass in natal planet positions (from the natal_chart tool) to see what " +
    "transiting planets are aspecting in your chart right now. " +
    "Use when the user asks about current transits, what's happening astrologically now, " +
    "or planetary influences on their chart today.",

  defaultRiskLevel: "low" as const,

  input_schema: {
    type: "object",
    properties: {
      natal_planets: {
        type: "array",
        description: "Array of natal planet positions from the natal_chart tool. " +
          "Each item has: planet, longitude, sign, retrograde, house. " +
          "If omitted, only current transit positions are returned (no aspects).",
        items: {
          type: "object",
          properties: {
            planet: { type: "string" },
            longitude: { type: "number" },
            retrograde: { type: "boolean" },
          },
        },
      },
      date: {
        type: "string",
        description: "Date for transit calculation in YYYY-MM-DD format. " +
          "Defaults to today if omitted.",
      },
    },
  },

  async execute(
    input: Record<string, unknown>,
    _ctx: ToolContext,
  ): Promise<ToolExecutionResult> {
    try {
      // Determine the date for transits.
      const dateStr = input.date ? String(input.date) : new Date().toISOString().split("T")[0];
      const [year, month, day] = dateStr.split("-").map(Number);
      const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0)); // noon UTC

      // Compute current transit positions.
      const transitPlanets = computePlanetPositions(date);

      // Parse natal planets if provided.
      let natalToTransitAspects: TransitData["natalToTransitAspects"] = [];

      if (input.natal_planets && Array.isArray(input.natal_planets)) {
        const natalPlanets: PlanetPosition[] = (input.natal_planets as Array<Record<string, unknown>>).map(p => ({
          planet: String(p.planet) as PlanetName,
          longitude: Number(p.longitude),
          sign: p.sign as PlanetPosition["sign"],
          degreeInSign: p.degreeInSign as number,
          degreeInSignFormatted: p.degreeInSignFormatted as string,
          retrograde: Boolean(p.retrograde),
          house: p.house as number | undefined,
        }));

        natalToTransitAspects = computeAspects(transitPlanets, natalPlanets, {
          conjunction: 8, sextile: 6, square: 8, trine: 8, opposition: 8,
        }, false);
      }

      const transitData: TransitData = {
        date: dateStr,
        transitPlanets,
        natalToTransitAspects,
      };

      return {
        content: JSON.stringify(transitData, null, 2),
        isError: false,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        content: `Error computing transits: ${message}`,
        isError: true,
      };
    }
  },
};
