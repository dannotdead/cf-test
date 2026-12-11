import type { Adaptation, Entertainment, Habit, Meta, NewsPayload, Profile, ProfileInput } from "./types";

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    throw new ApiError("Нет связи с сервером. Запустите backend на порту 8000.");
  }
  if (!response.ok) {
    let detail = `Ошибка ${response.status}`;
    try {
      const body = (await response.json()) as { detail?: unknown };
      if (typeof body.detail === "string") {
        detail = body.detail;
      } else if (Array.isArray(body.detail)) {
        const messages = body.detail
          .map((item) => (item && typeof item === "object" && "msg" in item ? String(item.msg) : ""))
          .filter(Boolean);
        if (messages.length) detail = messages.join("; ");
      }
    } catch {
      // ответ без JSON
    }
    throw new ApiError(detail);
  }
  return (await response.json()) as T;
}

function jsonInit(method: string, body?: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  };
}

export function getMeta() {
  return request<Meta>("/api/meta");
}

export async function getProfile() {
  const body = await request<{ profile: Profile | null }>("/api/profile");
  return body.profile;
}

export async function saveProfile(input: ProfileInput) {
  const body = await request<{ profile: Profile }>("/api/profile", jsonInit("PUT", input));
  return body.profile;
}

export async function getHabits() {
  const body = await request<{ habits: Habit[] }>("/api/habits");
  return body.habits;
}

export function createHabit(title: string) {
  return request<Habit>("/api/habits", jsonInit("POST", { title }));
}

export function deleteHabit(id: number) {
  return request<{ ok: boolean }>(`/api/habits/${id}`, { method: "DELETE" });
}

export function setCompletion(id: number, date: string, done: boolean) {
  return request<Habit>(`/api/habits/${id}/completion`, jsonInit("PUT", { date, done }));
}

export function getNews(refresh = false) {
  const query = refresh ? "?refresh=true" : "";
  return request<NewsPayload>(`/api/news${query}`);
}

export function sendFeedback(url: string, verdict: "interesting" | "not_interesting") {
  return request<NewsPayload>("/api/news/feedback", jsonInit("POST", { url, verdict }));
}

export function getAdaptation() {
  return request<Adaptation>("/api/adaptation");
}

export function resetAdaptation() {
  return request<Adaptation>("/api/adaptation/reset", { method: "POST" });
}

export function getEntertainment(date: string) {
  return request<Entertainment>(`/api/entertainment?date=${encodeURIComponent(date)}`);
}

export function drawTarot(date: string, redraw: boolean) {
  return request<Entertainment>("/api/entertainment/tarot", jsonInit("POST", { date, redraw }));
}

export function rollDice(date: string, redraw: boolean) {
  return request<Entertainment>("/api/entertainment/dice", jsonInit("POST", { date, redraw }));
}
