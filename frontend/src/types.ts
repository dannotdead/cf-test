export type Profile = {
  name: string;
  birth_date: string;
  interests: string[];
  age: number;
  age_label: string;
  zodiac: string;
  zodiac_id: string;
  updated_at: string;
  is_birthday_today: boolean;
};

export type ProfileInput = {
  name: string;
  birth_date: string;
  interests: string[];
};

export type Habit = {
  id: number;
  title: string;
  created_at: string;
  completions: string[];
};

export type Factor = {
  code: string;
  label: string;
  value: number;
  detail: string;
};

export type NewsItem = {
  url: string;
  title: string;
  source: string;
  summary: string;
  published_at: string;
  score: number;
  verdict: "interesting" | "not_interesting" | null;
  matched_interests: string[];
  factors: Factor[];
  reason: string;
};

export type WeightRow = {
  interest: string;
  weight: number;
  initial: number;
  delta: number;
};

export type SourceRow = {
  source: string;
  weight: number;
  initial: number;
  delta: number;
};

export type Ranking = {
  summary: string;
  interests: WeightRow[];
  sources: SourceRow[];
  active_feedback_count: number;
};

export type NewsPayload = {
  status: "live" | "partial" | "cached" | "stale_cache" | "unavailable";
  message: string | null;
  fetched_at: string;
  failed_sources: string[];
  items: NewsItem[];
  ranking: Ranking;
};

export type Entertainment = {
  date: string;
  disclaimer: string;
  draw_rules: string;
  birthday: boolean;
  affirmation: { label: string; text: string };
  horoscope: { label: string; sign: string; text: string };
  tarot: { id: string; name: string; meaning: string; draws: number } | null;
  dice: { value: number; note: string; rolls: number } | null;
};

export type AdaptationConfig = {
  interest_weight_initial: number;
  interest_weight_min: number;
  interest_weight_max: number;
  interest_bump_up: number;
  interest_bump_down: number;
  source_weight_initial: number;
  source_weight_min: number;
  source_weight_max: number;
  source_bump_up: number;
  source_bump_down: number;
  article_bonus_up: number;
  article_bonus_down: number;
  no_match_score: number;
  match_unit: number;
  extra_keyword: number;
  max_extra_keywords: number;
  source_scale: number;
  recency: { within_hours: number; bonus: number }[];
  cache_minutes: number;
  feed_size: number;
};

export type AdaptationEvent = {
  id: number;
  created_at: string;
  kind: string;
  message: string;
  details: Record<string, unknown>;
};

export type Adaptation = {
  config: AdaptationConfig;
  summary: string;
  interests: WeightRow[];
  sources: SourceRow[];
  active_feedback_count: number;
  active_feedback: {
    url: string;
    title: string;
    source: string;
    verdict: string;
    matched_interests: string[];
    created_at: string;
  }[];
  log: AdaptationEvent[];
  reset_hint: string;
};

export type Meta = {
  product: string;
  presets: string[];
  disclaimer: string;
  draw_rules: string;
  adaptation: AdaptationConfig;
};
