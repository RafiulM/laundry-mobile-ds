// Dates in this app are shown and grouped in Asia/Jakarta (UTC+7, no DST).
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

const WEEKDAYS = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];
const WEEKDAY_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const pad = (value: number) => String(value).padStart(2, "0");

function shiftToJakarta(date: Date) {
  return new Date(date.getTime() + JAKARTA_OFFSET_MS);
}

function partsFromJakartaShifted(date: Date) {
  const local = shiftToJakarta(date);
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth() + 1,
    day: local.getUTCDate(),
    hour: local.getUTCHours(),
    minute: local.getUTCMinutes(),
    weekday: local.getUTCDay(),
  };
}

export function jakartaDateString(date: Date = new Date()) {
  const p = partsFromJakartaShifted(date);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

export function parseDateString(dateString: string) {
  const [year, month, day] = dateString.split("-").map(Number);
  return { year, month, day };
}

export function startOfJakartaDay(dateString: string) {
  const { year, month, day } = parseDateString(dateString);
  return new Date(Date.UTC(year, month - 1, day) - JAKARTA_OFFSET_MS);
}

// Exclusive end (start of the next day).
export function endOfJakartaDay(dateString: string) {
  return new Date(startOfJakartaDay(dateString).getTime() + DAY_MS);
}

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS);
}

export function addDaysToDateString(dateString: string, days: number) {
  const { year, month, day } = parseDateString(dateString);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function weekdayIndex(dateString: string) {
  const { year, month, day } = parseDateString(dateString);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

// Monday is the first day of the week.
export function startOfJakartaWeek(dateString: string) {
  const weekday = weekdayIndex(dateString);
  const daysSinceMonday = (weekday + 6) % 7;
  return addDaysToDateString(dateString, -daysSinceMonday);
}

export function monthRange(dateString: string) {
  const { year, month } = parseDateString(dateString);
  const start = `${year}-${pad(month)}-01`;
  const next = new Date(Date.UTC(year, month, 1));
  const endExclusive = `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-01`;
  const daysInMonth = Math.round(
    (Date.parse(`${endExclusive}T00:00:00Z`) -
      Date.parse(`${start}T00:00:00Z`)) /
      DAY_MS,
  );
  return { start, endExclusive, daysInMonth, year, month };
}

export function weekdayShort(dateString: string) {
  return WEEKDAY_SHORT[weekdayIndex(dateString)];
}

export function formatDateId(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  const p = partsFromJakartaShifted(date);
  return `${WEEKDAYS[p.weekday]}, ${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
}

export function formatShortDateId(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  const p = partsFromJakartaShifted(date);
  return `${p.day} ${MONTHS[p.month - 1]}`;
}

export function formatTimeId(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  const p = partsFromJakartaShifted(date);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

export function formatDateTimeId(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  const p = partsFromJakartaShifted(date);
  return `${p.day} ${MONTHS[p.month - 1]} ${p.year} • ${pad(p.hour)}:${pad(p.minute)}`;
}

export function formatDateStringId(dateString: string) {
  const { year, month, day } = parseDateString(dateString);
  const weekday = weekdayIndex(dateString);
  return `${WEEKDAYS[weekday]}, ${day} ${MONTHS[month - 1]} ${year}`;
}
