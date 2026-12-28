const TIME_ZONE = "Africa/Tunis";

const day = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: TIME_ZONE });
const fullDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: TIME_ZONE });
const time = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE });
const number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

export const formatDay = (date: Date): string => day.format(date);
export const formatFullDay = (date: Date): string => fullDay.format(date);
export const formatTime = (date: Date): string => time.format(date);
export const formatDayTime = (date: Date): string => `${day.format(date)} à ${time.format(date)}`;
export const formatNumber = (value: number): string => number.format(value);

/** 850 kg, 12,5 t */
export const formatWeight = (kg: number): string => (kg >= 1000 ? `${number.format(kg / 1000)} t` : `${number.format(kg)} kg`);

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, "0")}`;
}

export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
