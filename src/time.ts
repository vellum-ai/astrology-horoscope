/**
 * Convert a wall-clock date/time in a given IANA timezone to a UTC Date.
 *
 * The components are interpreted as the local wall clock in `timeZone`; the
 * corresponding UTC instant is found by sampling that zone's offset at the
 * time. When `timeZone` is omitted, the components are treated as UTC.
 */
export function zonedTimeToUtc(
  year: number,
  month: number, // 1-12
  day: number,
  hours: number,
  minutes: number,
  timeZone?: string,
): Date {
  const asUtc = Date.UTC(year, month - 1, day, hours, minutes, 0);
  if (!timeZone) {
    return new Date(asUtc);
  }

  // Read the wall clock `timeZone` shows at the `asUtc` instant; the gap
  // between that and `asUtc` is the zone's offset, which shifts us back to
  // the true UTC instant for the requested wall-clock time.
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(new Date(asUtc));

  const get = (type: string): number => Number(parts.find((p) => p.type === type)?.value);
  const zonedAsUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour") % 24,
    get("minute"),
    get("second"),
  );

  const offset = zonedAsUtc - asUtc;
  return new Date(asUtc - offset);
}
