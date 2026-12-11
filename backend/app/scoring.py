"""Счёт подборки.

score =
  сумма по совпавшим интересам: вес * (1 + 0.15 * дополнительные попадания, не больше 3)
  + бонус свежести
  + (вес источника - 1) * 0.8
  + бонус или штраф конкретной отметки
Если ни один текущий интерес не совпал, вместо суммы интересов ставится 0.2.
"""

from __future__ import annotations

from datetime import datetime, timezone

from app.adaptation_config import (
    ARTICLE_BONUS_DOWN,
    ARTICLE_BONUS_UP,
    EXTRA_KEYWORD,
    MATCH_UNIT,
    MAX_EXTRA_KEYWORDS,
    NO_MATCH_SCORE,
    RECENCY_BUCKETS,
    SOURCE_SCALE,
    SOURCE_WEIGHT_INITIAL,
)
from app.dates import parse_iso
from app.matching import match_interests


def recency_bonus(published_at: str, now: datetime) -> tuple[float, str]:
    if not published_at:
        return 0.0, "Время публикации неизвестно, бонус свежести не начислен."
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)
    published = parse_iso(published_at)
    hours = (now - published).total_seconds() / 3600
    if hours < 0:
        hours = 0
    for limit, bonus in RECENCY_BUCKETS:
        if hours <= limit:
            return bonus, f"Материал опубликован около {int(hours)} ч назад, порог до {limit} ч."
    return 0.0, "Материал старше 72 часов, бонус свежести не начислен."


def score_article(
    title: str,
    summary: str,
    source: str,
    published_at: str,
    interests: list[str],
    interest_weights: dict[str, float],
    source_weights: dict[str, float],
    verdict: str | None,
    now: datetime,
) -> dict:
    matched = match_interests(title, summary, interests)
    factors: list[dict] = []
    score = 0.0

    if matched:
        for interest, hits in matched.items():
            weight = interest_weights.get(interest, 1.0)
            extra_hits = min(max(hits - 1, 0), MAX_EXTRA_KEYWORDS)
            value = weight * (MATCH_UNIT + EXTRA_KEYWORD * extra_hits)
            score += value
            factors.append(
                {
                    "code": "interest",
                    "label": f"Интерес «{interest}»",
                    "value": round(value, 2),
                    "detail": f"Вес {weight:.2f}, совпадений в тексте: {hits}.",
                }
            )
    else:
        score += NO_MATCH_SCORE
        factors.append(
            {
                "code": "no_match",
                "label": "Нет совпадения с интересами",
                "value": NO_MATCH_SCORE,
                "detail": "Материал остаётся в ленте ниже тематических.",
            }
        )

    freshness, freshness_detail = recency_bonus(published_at, now)
    score += freshness
    factors.append(
        {
            "code": "recency",
            "label": "Свежесть",
            "value": round(freshness, 2),
            "detail": freshness_detail,
        }
    )

    source_weight = source_weights.get(source, SOURCE_WEIGHT_INITIAL)
    source_value = (source_weight - SOURCE_WEIGHT_INITIAL) * SOURCE_SCALE
    if abs(source_value) >= 0.01:
        score += source_value
        direction = "вырос" if source_value > 0 else "снизился"
        factors.append(
            {
                "code": "source",
                "label": f"Источник «{source}»",
                "value": round(source_value, 2),
                "detail": f"Вес источника {source_weight:.2f} {direction} из-за отметок.",
            }
        )

    if verdict == "interesting":
        score += ARTICLE_BONUS_UP
        factors.append(
            {
                "code": "feedback",
                "label": "Ваша отметка «интересно»",
                "value": ARTICLE_BONUS_UP,
                "detail": "Эта карточка дополнительно поднята.",
            }
        )
    elif verdict == "not_interesting":
        score -= ARTICLE_BONUS_DOWN
        factors.append(
            {
                "code": "feedback",
                "label": "Ваша отметка «не интересно»",
                "value": -ARTICLE_BONUS_DOWN,
                "detail": "Эта карточка опущена вниз.",
            }
        )

    return {
        "score": round(score, 2),
        "matched_interests": list(matched.keys()),
        "factors": factors,
        "reason": build_reason(factors, list(matched.keys())),
    }


def build_reason(factors: list[dict], matched: list[str]) -> str:
    ranked = sorted(factors, key=lambda item: abs(item["value"]), reverse=True)
    parts = [f"{item['label']} ({item['value']:+.2f})" for item in ranked if abs(item["value"]) >= 0.01]
    if not parts:
        return "На позицию почти ничего не повлияло: нет ни совпадений, ни свежести, ни отметок."
    lead = "Совпали интересы: " + ", ".join(f"«{name}»" for name in matched) + ". " if matched else ""
    return lead + "На позицию влияют: " + "; ".join(parts[:4]) + "."
