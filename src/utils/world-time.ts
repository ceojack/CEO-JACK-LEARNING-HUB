export const WORLD_TIME_ZONE = "UTC";

function validDate(value: string | Date | null | undefined) {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatWorldDate(value: string | Date | null | undefined) {
  const date = validDate(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: WORLD_TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatWorldDateTime(value: string | Date | null | undefined) {
  const date = validDate(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: WORLD_TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZoneName: "short",
  }).format(date);
}

export function formatWorldTime(value: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: WORLD_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    timeZoneName: "short",
  }).format(value);
}

export function getWorldYear(value: Date = new Date()) {
  return value.getUTCFullYear();
}
