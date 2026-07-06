// Shared types for the astrology-horoscope plugin.

/** A planet or point in a chart. */
export type PlanetName =
  | "Sun" | "Moon" | "Mercury" | "Venus" | "Mars"
  | "Jupiter" | "Saturn" | "Uranus" | "Neptune" | "Pluto"
  | "Ascendant" | "Midheaven";

/** The 12 tropical zodiac signs, in order starting from Aries. */
export const ZODIAC_SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
] as const;

export type ZodiacSign = (typeof ZODIAC_SIGNS)[number];

/** Element and modality for each sign. */
export const SIGN_QUALITIES: Record<ZodiacSign, { element: "Fire" | "Earth" | "Air" | "Water"; modality: "Cardinal" | "Fixed" | "Mutable"; ruler: string }> = {
  Aries:       { element: "Fire",  modality: "Cardinal", ruler: "Mars" },
  Taurus:      { element: "Earth", modality: "Fixed",    ruler: "Venus" },
  Gemini:      { element: "Air",   modality: "Mutable",  ruler: "Mercury" },
  Cancer:      { element: "Water", modality: "Cardinal", ruler: "Moon" },
  Leo:         { element: "Fire",  modality: "Fixed",    ruler: "Sun" },
  Virgo:       { element: "Earth", modality: "Mutable",  ruler: "Mercury" },
  Libra:       { element: "Air",   modality: "Cardinal", ruler: "Venus" },
  Scorpio:     { element: "Water", modality: "Fixed",    ruler: "Mars" },
  Sagittarius: { element: "Fire",  modality: "Mutable",  ruler: "Jupiter" },
  Capricorn:   { element: "Earth", modality: "Cardinal", ruler: "Saturn" },
  Aquarius:    { element: "Air",   modality: "Fixed",    ruler: "Uranus" },
  Pisces:      { element: "Water", modality: "Mutable",  ruler: "Jupiter" },
};

/** A single planet's position in a chart. */
export interface PlanetPosition {
  planet: PlanetName;
  longitude: number;       // 0-360 degrees, tropical
  sign: ZodiacSign;
  degreeInSign: number;    // 0-30
  degreeInSignFormatted: string;  // e.g. "15°23' Aries"
  retrograde: boolean;
  house?: number;          // 1-12, for natal charts
}

/** An aspect between two planets or points. */
export interface Aspect {
  planet1: PlanetName;
  planet2: PlanetName;
  type: "conjunction" | "sextile" | "square" | "trine" | "opposition";
  exactAngle: number;      // 0, 60, 90, 120, 180
  actualAngle: number;     // the measured angle
  orb: number;             // |actualAngle - exactAngle|
  applying: boolean;       // true if the aspect is tightening
}

/** A complete natal chart. */
export interface NatalChart {
  birthData: {
    date: string;          // ISO date string
    time: string;          // HH:mm
    latitude: number;
    longitude: number;
    locationName?: string;
  };
  julianDay: number;
  planets: PlanetPosition[];
  ascendant: PlanetPosition;
  midheaven: PlanetPosition;
  houses: { house: number; sign: ZodiacSign; cuspDegree: number }[];
  aspects: Aspect[];
}

/** Transit data: current positions + aspects to natal. */
export interface TransitData {
  date: string;
  transitPlanets: PlanetPosition[];
  natalToTransitAspects: Aspect[];   // transit planet -> natal planet
}

/** Aspect orb configuration. */
export interface AspectOrbs {
  conjunction: number;
  sextile: number;
  square: number;
  trine: number;
  opposition: number;
}
