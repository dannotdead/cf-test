from __future__ import annotations

import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.adaptation_config import (
    INTEREST_BUMP_DOWN,
    INTEREST_BUMP_UP,
    INTEREST_WEIGHT_INITIAL,
    INTEREST_WEIGHT_MAX,
    INTEREST_WEIGHT_MIN,
    SOURCE_BUMP_DOWN,
    SOURCE_BUMP_UP,
    SOURCE_WEIGHT_INITIAL,
    SOURCE_WEIGHT_MAX,
    SOURCE_WEIGHT_MIN,
    clamp,
    public_config,
    round2,
)
from app.dates import utcnow_iso
from app.matching import match_interests
from app.models import AdaptationLog, Article, Feedback


def active_feedback(db: Session) -> list[Feedback]:
    return list(
        db.scalars(select(Feedback).where(Feedback.active.is_(True)).order_by(Feedback.created_at.asc(), Feedback.id.asc())).all()
    )


def compute_weights(interests: list[str], feedbacks: list[Feedback]) -> tuple[dict[str, float], dict[str, float]]:
    weights = {interest: INTEREST_WEIGHT_INITIAL for interest in interests}
    sources: dict[str, float] = {}
    for item in feedbacks:
        if not item.active:
            continue
        delta = INTEREST_BUMP_UP if item.verdict == "interesting" else -INTEREST_BUMP_DOWN
        matched = json.loads(item.matched_interests or "[]")
        for interest in matched:
            if interest in weights:
                weights[interest] = round2(
                    clamp(weights[interest] + delta, INTEREST_WEIGHT_MIN, INTEREST_WEIGHT_MAX)
                )
        if not item.source:
            continue
        source_delta = SOURCE_BUMP_UP if item.verdict == "interesting" else -SOURCE_BUMP_DOWN
        current = sources.get(item.source, SOURCE_WEIGHT_INITIAL)
        sources[item.source] = round2(clamp(current + source_delta, SOURCE_WEIGHT_MIN, SOURCE_WEIGHT_MAX))
    return weights, sources


def verdict_by_url(feedbacks: list[Feedback]) -> dict[str, str]:
    found: dict[str, str] = {}
    for item in feedbacks:
        if item.active:
            found[item.article_url] = item.verdict
    return found


def weight_rows(weights: dict[str, float]) -> list[dict]:
    rows = []
    for interest, weight in weights.items():
        rows.append(
            {
                "interest": interest,
                "weight": weight,
                "initial": INTEREST_WEIGHT_INITIAL,
                "delta": round2(weight - INTEREST_WEIGHT_INITIAL),
            }
        )
    return rows


def source_rows(sources: dict[str, float]) -> list[dict]:
    rows = []
    for source, weight in sorted(sources.items()):
        delta = round2(weight - SOURCE_WEIGHT_INITIAL)
        if abs(delta) < 0.01:
            continue
        rows.append(
            {
                "source": source,
                "weight": weight,
                "initial": SOURCE_WEIGHT_INITIAL,
                "delta": delta,
            }
        )
    return rows


def ranking_snapshot(interests: list[str], feedbacks: list[Feedback]) -> dict:
    weights, sources = compute_weights(interests, feedbacks)
    interest_view = weight_rows(weights)
    shifted = [row for row in interest_view if abs(row["delta"]) >= 0.01]
    base = ", ".join(f"{row['interest']} {row['weight']:.2f}" for row in interest_view) or "интересов нет"
    summary = f"Порядок считается по текущим интересам: {base}."
    if shifted:
        shift_text = ", ".join(
            f"{row['interest']} {row['delta']:+.2f} от старта {row['initial']:.2f}" for row in shifted
        )
        summary += f" От стартовых весов отличаются: {shift_text}."
    else:
        summary += " Все веса интересов сейчас равны стартовым 1.00."
    if sources:
        source_text = ", ".join(f"{name} {weight:.2f}" for name, weight in sources.items() if abs(weight - 1) >= 0.01)
        if source_text:
            summary += f" Веса источников: {source_text}."
    summary += f" Активных отметок: {sum(1 for item in feedbacks if item.active)}."
    return {
        "summary": summary,
        "interests": interest_view,
        "sources": source_rows(sources),
        "active_feedback_count": sum(1 for item in feedbacks if item.active),
        "interest_weights": weights,
        "source_weights": sources,
    }


def _weight_changes(before: dict[str, float], after: dict[str, float]) -> list[dict]:
    changes = []
    for key in sorted(set(before) | set(after)):
        old = before.get(key, INTEREST_WEIGHT_INITIAL)
        new = after.get(key, INTEREST_WEIGHT_INITIAL)
        if abs(old - new) >= 0.01:
            changes.append({"interest": key, "before": old, "after": new})
    return changes


def _source_changes(before: dict[str, float], after: dict[str, float]) -> list[dict]:
    changes = []
    for key in sorted(set(before) | set(after)):
        old = before.get(key, SOURCE_WEIGHT_INITIAL)
        new = after.get(key, SOURCE_WEIGHT_INITIAL)
        if abs(old - new) >= 0.01:
            changes.append({"source": key, "before": old, "after": new})
    return changes


def short_title(title: str) -> str:
    text = " ".join(title.split())
    if len(text) <= 90:
        return text
    return text[:87] + "..."


def set_feedback(db: Session, interests: list[str], url: str, verdict: str) -> None:
    if verdict not in {"interesting", "not_interesting", "clear"}:
        raise ValueError("Отметка может быть «интересно», «не интересно» или снятие.")
    article = db.get(Article, url)
    if article is None:
        raise ValueError("Этой новости уже нет в сохранённой ленте. Обновите подборку.")

    current = active_feedback(db)
    before_weights, before_sources = compute_weights(interests, current)
    existing = [item for item in current if item.article_url == url]
    same = existing[0].verdict if existing else None
    if verdict == "clear" and not existing:
        return

    for item in existing:
        item.active = False

    applied = verdict
    if verdict == "clear" or verdict == same:
        applied = "clear"
    else:
        matched = list(match_interests(article.title, article.summary, interests).keys())
        db.add(
            Feedback(
                article_url=article.url,
                title=article.title,
                source=article.source,
                verdict=verdict,
                matched_interests=json.dumps(matched, ensure_ascii=False),
                active=True,
                created_at=utcnow_iso(),
            )
        )

    db.flush()
    updated = active_feedback(db)
    after_weights, after_sources = compute_weights(interests, updated)
    interest_changes = _weight_changes(before_weights, after_weights)
    source_changes = _source_changes(before_sources, after_sources)
    title = short_title(article.title)

    if applied == "clear":
        message = f"Снята отметка с «{title}». Вклад этой карточки в порядок убран."
        if interest_changes:
            rendered = ", ".join(
                f"«{item['interest']}» {item['before']:.2f} → {item['after']:.2f}" for item in interest_changes
            )
            message += f" Веса интересов теперь: {rendered}."
        kind = "feedback_clear"
    else:
        label = "интересно" if applied == "interesting" else "не интересно"
        message = f"Отметка «{label}» у «{title}»."
        kind = "feedback"
        if interest_changes:
            rendered = ", ".join(
                f"«{item['interest']}» {item['before']:.2f} → {item['after']:.2f}" for item in interest_changes
            )
            message += f" Веса интересов: {rendered}."
        else:
            message += " Веса интересов не сдвинулись: в тексте не нашлось текущих интересов."
        if source_changes:
            rendered_sources = ", ".join(
                f"«{item['source']}» {item['before']:.2f} → {item['after']:.2f}" for item in source_changes
            )
            message += f" Вес источника: {rendered_sources}."
        message += " Подборка пересчитана."

    db.add(
        AdaptationLog(
            created_at=utcnow_iso(),
            kind=kind,
            message=message,
            details=json.dumps(
                {
                    "url": url,
                    "verdict": applied,
                    "interest_changes": interest_changes,
                    "source_changes": source_changes,
                },
                ensure_ascii=False,
            ),
        )
    )
    db.commit()


def reset_adaptation(db: Session, interests: list[str]) -> None:
    current = active_feedback(db)
    before_weights, _before_sources = compute_weights(interests, current)
    count = 0
    for item in current:
        item.active = False
        count += 1
    shifted = [
        {"interest": interest, "before": weight, "after": INTEREST_WEIGHT_INITIAL}
        for interest, weight in before_weights.items()
        if abs(weight - INTEREST_WEIGHT_INITIAL) >= 0.01
    ]
    db.add(
        AdaptationLog(
            created_at=utcnow_iso(),
            kind="reset",
            message=(
                f"Сброс адаптации. Отключено отметок: {count}. "
                "Веса интересов снова 1.00, веса источников снова 1.00. "
                "Профиль, интересы и привычки не изменены."
            ),
            details=json.dumps({"deactivated": count, "restored": shifted}, ensure_ascii=False),
        )
    )
    db.commit()


def adaptation_view(db: Session, interests: list[str]) -> dict:
    feedbacks = active_feedback(db)
    snapshot = ranking_snapshot(interests, feedbacks)
    articles = {
        article.url: article
        for article in db.scalars(select(Article).where(Article.url.in_([item.article_url for item in feedbacks] or [""]))).all()
    }
    active = []
    for item in feedbacks:
        article = articles.get(item.article_url)
        active.append(
            {
                "url": item.article_url,
                "title": article.title if article else item.title,
                "source": item.source,
                "verdict": item.verdict,
                "matched_interests": json.loads(item.matched_interests or "[]"),
                "created_at": item.created_at,
            }
        )
    log_rows = list(db.scalars(select(AdaptationLog).order_by(AdaptationLog.id.desc())).all())
    return {
        "config": public_config(),
        "summary": snapshot["summary"],
        "interests": snapshot["interests"],
        "sources": snapshot["sources"],
        "active_feedback_count": snapshot["active_feedback_count"],
        "active_feedback": active,
        "log": [
            {
                "id": row.id,
                "created_at": row.created_at,
                "kind": row.kind,
                "message": row.message,
                "details": json.loads(row.details or "{}"),
            }
            for row in log_rows[:40]
        ],
        "reset_hint": (
            "Сброс отключает отметки «интересно» и «не интересно» и возвращает веса к стартовым. "
            "Профиль, список интересов и привычки остаются."
        ),
    }
