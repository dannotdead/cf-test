import { create } from "zustand";

import * as api from "./api";
import { ApiError } from "./api";
import { todayISO } from "./dates";
import type { Adaptation, Entertainment, Habit, Meta, NewsPayload, Profile, ProfileInput } from "./types";

type ErrorKey = "profile" | "habits" | "news" | "entertainment" | "adaptation";
type LoadingKey = ErrorKey;

type AppState = {
  meta: Meta | null;
  profile: Profile | null;
  habits: Habit[];
  news: NewsPayload | null;
  entertainment: Entertainment | null;
  adaptation: Adaptation | null;
  selectedDate: string;
  bootError: string | null;
  profileLoaded: boolean;
  loading: Record<LoadingKey, boolean>;
  errors: Record<ErrorKey, string | null>;
  toast: string | null;
  adaptationOpen: boolean;
  profileOpen: boolean;
  pendingDraw: "tarot" | "dice" | null;
  feedbackUrl: string | null;
  init: () => Promise<void>;
  retry: () => Promise<void>;
  saveProfile: (input: ProfileInput) => Promise<void>;
  setSelectedDate: (day: string) => Promise<void>;
  addHabit: (title: string) => Promise<void>;
  removeHabit: (id: number) => Promise<void>;
  toggleHabit: (id: number, day: string, done: boolean) => Promise<void>;
  refreshNews: () => Promise<void>;
  setFeedback: (url: string, verdict: "interesting" | "not_interesting") => Promise<void>;
  resetAdaptation: () => Promise<void>;
  drawTarot: (redraw: boolean) => Promise<void>;
  rollDice: (redraw: boolean) => Promise<void>;
  setAdaptationOpen: (open: boolean) => void;
  setProfileOpen: (open: boolean) => void;
  setToast: (toast: string | null) => void;
};

const emptyFlags = { profile: false, habits: false, news: false, entertainment: false, adaptation: false };
const emptyErrors = { profile: null, habits: null, news: null, entertainment: null, adaptation: null };

function textOf(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

let boot: Promise<void> | null = null;
let newsTicket = 0;
let entertainmentTicket = 0;

export const useAppStore = create<AppState>((set, get) => {
  const loadHabits = async () => {
    set((state) => ({ loading: { ...state.loading, habits: true }, errors: { ...state.errors, habits: null } }));
    try {
      const habits = await api.getHabits();
      set((state) => ({ habits, loading: { ...state.loading, habits: false } }));
    } catch (error) {
      set((state) => ({
        loading: { ...state.loading, habits: false },
        errors: { ...state.errors, habits: textOf(error, "Не удалось загрузить привычки") },
      }));
    }
  };

  const applyNews = async (loader: () => Promise<NewsPayload>) => {
    const ticket = ++newsTicket;
    set((state) => ({ loading: { ...state.loading, news: true }, errors: { ...state.errors, news: null } }));
    try {
      const news = await loader();
      if (ticket !== newsTicket) return;
      set((state) => ({ news, loading: { ...state.loading, news: false } }));
    } catch (error) {
      if (ticket !== newsTicket) return;
      set((state) => ({
        loading: { ...state.loading, news: false },
        errors: { ...state.errors, news: textOf(error, "Не удалось собрать ленту") },
      }));
    }
  };

  const loadEntertainment = async () => {
    const day = get().selectedDate;
    const ticket = ++entertainmentTicket;
    set((state) => ({
      loading: { ...state.loading, entertainment: true },
      errors: { ...state.errors, entertainment: null },
    }));
    try {
      const entertainment = await api.getEntertainment(day);
      if (ticket !== entertainmentTicket) return;
      set((state) => ({ entertainment, loading: { ...state.loading, entertainment: false } }));
    } catch (error) {
      if (ticket !== entertainmentTicket) return;
      set((state) => ({
        loading: { ...state.loading, entertainment: false },
        errors: { ...state.errors, entertainment: textOf(error, "Не удалось открыть день") },
      }));
    }
  };

  const loadAdaptation = async () => {
    set((state) => ({
      loading: { ...state.loading, adaptation: true },
      errors: { ...state.errors, adaptation: null },
    }));
    try {
      const adaptation = await api.getAdaptation();
      set((state) => ({ adaptation, loading: { ...state.loading, adaptation: false } }));
    } catch (error) {
      set((state) => ({
        loading: { ...state.loading, adaptation: false },
        errors: { ...state.errors, adaptation: textOf(error, "Не удалось прочитать адаптацию") },
      }));
    }
  };

  return {
    meta: null,
    profile: null,
    habits: [],
    news: null,
    entertainment: null,
    adaptation: null,
    selectedDate: todayISO(),
    bootError: null,
    profileLoaded: false,
    loading: emptyFlags,
    errors: emptyErrors,
    toast: null,
    adaptationOpen: false,
    profileOpen: false,
    pendingDraw: null,
    feedbackUrl: null,
    init: () => {
      if (!boot) {
        boot = (async () => {
          set({ bootError: null });
          try {
            const meta = await api.getMeta();
            const profile = await api.getProfile();
            set({ meta, profile, profileLoaded: true });
            if (profile) {
              await Promise.all([loadHabits(), applyNews(() => api.getNews(false)), loadEntertainment(), loadAdaptation()]);
            }
          } catch (error) {
            boot = null;
            set({
              bootError: textOf(error, "Не удалось подключиться к серверу."),
              profileLoaded: true,
            });
          }
        })();
      }
      return boot;
    },
    retry: () => {
      boot = null;
      return get().init();
    },
    saveProfile: async (input) => {
      set((state) => ({ loading: { ...state.loading, profile: true }, errors: { ...state.errors, profile: null } }));
      const hadProfile = get().profile !== null;
      try {
        const profile = await api.saveProfile(input);
        set((state) => ({
          profile,
          profileOpen: false,
          loading: { ...state.loading, profile: false },
          toast: hadProfile ? "Профиль сохранён. Подборка пересчитана по новым интересам." : null,
        }));
        await Promise.all([
          hadProfile ? Promise.resolve() : loadHabits(),
          applyNews(() => api.getNews(false)),
          loadEntertainment(),
          loadAdaptation(),
        ]);
      } catch (error) {
        set((state) => ({
          loading: { ...state.loading, profile: false },
          errors: { ...state.errors, profile: textOf(error, "Не удалось сохранить профиль") },
        }));
        throw error;
      }
    },
    setSelectedDate: async (day) => {
      set({ selectedDate: day });
      await loadEntertainment();
    },
    addHabit: async (title) => {
      try {
        const habit = await api.createHabit(title);
        set((state) => ({ habits: [...state.habits, habit], errors: { ...state.errors, habits: null } }));
      } catch (error) {
        set((state) => ({ errors: { ...state.errors, habits: textOf(error, "Не удалось добавить привычку") } }));
        throw error;
      }
    },
    removeHabit: async (id) => {
      const previous = get().habits;
      set({ habits: previous.filter((habit) => habit.id !== id) });
      try {
        await api.deleteHabit(id);
      } catch (error) {
        set((state) => ({
          habits: previous,
          errors: { ...state.errors, habits: textOf(error, "Не удалось удалить привычку") },
        }));
      }
    },
    toggleHabit: async (id, day, done) => {
      const previous = get().habits;
      set({
        habits: previous.map((habit) => {
          if (habit.id !== id) return habit;
          const has = habit.completions.includes(day);
          const completions = done
            ? has
              ? habit.completions
              : [...habit.completions, day].sort()
            : habit.completions.filter((item) => item !== day);
          return { ...habit, completions };
        }),
      });
      try {
        const habit = await api.setCompletion(id, day, done);
        set((state) => ({ habits: state.habits.map((item) => (item.id === id ? habit : item)) }));
      } catch (error) {
        set({
          habits: previous,
          toast: textOf(error, "Не удалось сохранить отметку"),
        });
      }
    },
    refreshNews: () => applyNews(() => api.getNews(true)),
    setFeedback: async (url, verdict) => {
      set({ feedbackUrl: url });
      try {
        await applyNews(() => api.sendFeedback(url, verdict));
        await loadAdaptation();
      } finally {
        set({ feedbackUrl: null });
      }
    },
    resetAdaptation: async () => {
      set((state) => ({ loading: { ...state.loading, adaptation: true } }));
      try {
        const adaptation = await api.resetAdaptation();
        set((state) => ({
          adaptation,
          loading: { ...state.loading, adaptation: false },
          toast: "Адаптация сброшена к стартовым весам.",
        }));
        await applyNews(() => api.getNews(false));
      } catch (error) {
        set((state) => ({
          loading: { ...state.loading, adaptation: false },
          errors: { ...state.errors, adaptation: textOf(error, "Не удалось сбросить адаптацию") },
        }));
      }
    },
    drawTarot: async (redraw) => {
      set({ pendingDraw: "tarot" });
      try {
        const entertainment = await api.drawTarot(get().selectedDate, redraw);
        set({ entertainment, pendingDraw: null });
      } catch (error) {
        set({ pendingDraw: null, toast: textOf(error, "Не удалось вытянуть карту") });
      }
    },
    rollDice: async (redraw) => {
      set({ pendingDraw: "dice" });
      try {
        const entertainment = await api.rollDice(get().selectedDate, redraw);
        set({ entertainment, pendingDraw: null });
      } catch (error) {
        set({ pendingDraw: null, toast: textOf(error, "Не удалось бросить кубик") });
      }
    },
    setAdaptationOpen: (adaptationOpen) => set({ adaptationOpen }),
    setProfileOpen: (profileOpen) => set({ profileOpen }),
    setToast: (toast) => set({ toast }),
  };
});
