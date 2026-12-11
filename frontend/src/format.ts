import { shiftDays } from "./dates";

export function signed(value: number): string {
  const text = value.toFixed(2);
  return value > 0 ? `+${text}` : text;
}

export function publishedLabel(value: string): string {
  if (!value) return "время не указано";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "время не указано";
  const hours = (Date.now() - date.getTime()) / 36e5;
  if (hours < 1) return "меньше часа назад";
  if (hours < 24) return `${Math.floor(hours)} ч назад`;
  if (hours < 48) return "вчера";
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" }).format(date);
}

export function usefulSummary(title: string, summary: string): string {
  const clean = summary.replace(/\s+/g, " ").trim();
  const head = title.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (head && clean.toLowerCase().startsWith(head.toLowerCase())) {
    const rest = clean.slice(head.length).replace(/^[\s—\-–:|]+/, "").trim();
    if (!/[.!?]\s/.test(rest) && rest.length < 140) return "";
    return rest;
  }
  return clean;
}

export function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export const ZODIAC_MARK: Record<string, string> = {
  aries: "♈",
  taurus: "♉",
  gemini: "♊",
  cancer: "♋",
  leo: "♌",
  virgo: "♍",
  libra: "♎",
  scorpio: "♏",
  sagittarius: "♐",
  capricorn: "♑",
  aquarius: "♒",
  pisces: "♓",
};

export function streakEnding(completions: string[], end: string): number {
  const have = new Set(completions);
  let count = 0;
  let cursor = end;
  while (have.has(cursor)) {
    count += 1;
    cursor = shiftDays(cursor, -1);
  }
  return count;
}
