import type { Programme } from "@/content/programmes";

const minutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

/** Jour (0 = dimanche) et minute de la journée, à l'heure d'Haïti. */
export function haitiNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Port-au-Prince", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "0";
  return {
    day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday")),
    minute: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export function isOnAir(p: Programme, now: { day: number; minute: number }) {
  const start = minutes(p.start);
  const end = minutes(p.end);
  if (end > start) return p.days.includes(now.day) && now.minute >= start && now.minute < end;
  // L'émission finit après minuit
  return (p.days.includes(now.day) && now.minute >= start) || (p.days.includes((now.day + 6) % 7) && now.minute < end);
}

export const forDay = (list: Programme[], day: number) =>
  list.filter((p) => p.days.includes(day)).sort((a, b) => minutes(a.start) - minutes(b.start));
