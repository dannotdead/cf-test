from __future__ import annotations

import asyncio
import html
import json
import logging
import re
from datetime import datetime, timedelta, timezone
from urllib.parse import quote_plus

import feedparser
import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.adaptation import active_feedback, ranking_snapshot, verdict_by_url
from app.adaptation_config import CACHE_MINUTES, FEED_SIZE
from app.dates import human_moscow, parse_iso, utcnow_iso
from app.models import Article, FetchState
from app.scoring import score_article

logger = logging.getLogger("sutki.news")

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36"
)

DIRECT_FEEDS = (
    ("Lenta.ru", "https://lenta.ru/rss/news"),
    ("Habr", "https://habr.com/ru/rss/articles/?fl=ru"),
    ("RBC", "https://rssexport.rbc.ru/rbcnews/news/30/full.rss"),
    ("ТАСС", "https://tass.ru/rss/v2.xml"),
)

TAG_RE = re.compile(r"<[^>]+>")
SPACE_RE = re.compile(r"\s+")


def clean_text(value: str) -> str:
    text = html.unescape(TAG_RE.sub(" ", value or ""))
    return SPACE_RE.sub(" ", text).strip()


def published_from_entry(entry) -> str:
    parsed = entry.get("published_parsed") or entry.get("updated_parsed")
    if not parsed:
        return ""
    try:
        return datetime(*parsed[:6], tzinfo=timezone.utc).replace(microsecond=0).isoformat()
    except (TypeError, ValueError):
        return ""


def parse_feed(source_name: str, payload: bytes) -> list[dict]:
    parsed = feedparser.parse(payload)
    if getattr(parsed, "bozo", False) and not parsed.entries:
        raise ValueError("ответ не похож на RSS")
    items = []
    for entry in parsed.entries[:25]:
        title = clean_text(entry.get("title", ""))
        link = (entry.get("link") or "").strip()
        if not title or not link.startswith("http"):
            continue
        source = source_name
        if source_name == "Google News":
            for separator in (" — ", " - "):
                if separator in title:
                    head, publisher = title.rsplit(separator, 1)
                    publisher = publisher.strip()
                    if head.strip() and 2 <= len(publisher) <= 60:
                        title = head.strip()
                        source = publisher
                    break
        summary = clean_text(entry.get("summary", "") or entry.get("description", ""))[:360]
        items.append(
            {
                "url": link,
                "title": title[:300],
                "source": source[:160],
                "summary": summary,
                "published_at": published_from_entry(entry),
            }
        )
    if not items:
        raise ValueError("в ленте нет материалов")
    return items


async def fetch_one(client: httpx.AsyncClient, source_name: str, url: str) -> tuple[str, list[dict], str]:
    try:
        response = await client.get(url)
        response.raise_for_status()
        items = parse_feed(source_name, response.content)
        return source_name, items, ""
    except Exception as exc:  # сеть, HTTP и пустой RSS одинаково означают недоступный источник
        logger.info("source failed %s: %s", source_name, exc)
        return source_name, [], str(exc)


def feed_targets(interests: list[str]) -> list[tuple[str, str]]:
    targets = list(DIRECT_FEEDS)
    if interests:
        query = quote_plus(" OR ".join(interests[:6]))
        google = f"https://news.google.com/rss/search?q={query}&hl=ru&gl=RU&ceid=RU:ru"
        targets.append(("Google News", google))
    return targets


async def fetch_all(interests: list[str]) -> tuple[list[dict], list[str]]:
    timeout = httpx.Timeout(8.0, connect=5.0)
    async with httpx.AsyncClient(
        timeout=timeout,
        follow_redirects=True,
        headers={"User-Agent": USER_AGENT, "Accept": "application/rss+xml, application/xml, text/xml, */*"},
    ) as client:
        results = await asyncio.gather(
            *[fetch_one(client, name, url) for name, url in feed_targets(interests)]
        )
    articles: list[dict] = []
    failed: list[str] = []
    seen: set[str] = set()
    for name, items, error in results:
        if error or not items:
            failed.append(f"{name}: {error or 'пусто'}")
            continue
        for item in items:
            if item["url"] in seen:
                continue
            seen.add(item["url"])
            articles.append(item)
    return articles, failed


def upsert_articles(db: Session, articles: list[dict], fetched_at: str) -> None:
    for item in articles:
        current = db.get(Article, item["url"])
        if current is None:
            db.add(
                Article(
                    url=item["url"],
                    title=item["title"],
                    source=item["source"],
                    summary=item["summary"],
                    published_at=item["published_at"],
                    fetched_at=fetched_at,
                )
            )
        else:
            current.title = item["title"]
            current.source = item["source"]
            current.summary = item["summary"]
            if item["published_at"]:
                current.published_at = item["published_at"]
            current.fetched_at = fetched_at


def load_state(db: Session) -> FetchState:
    state = db.get(FetchState, 1)
    if state is None:
        state = FetchState(id=1, fetched_at="", last_error="", failed_sources="[]")
        db.add(state)
        db.flush()
    return state


def cache_is_fresh(state: FetchState, now: datetime) -> bool:
    if not state.fetched_at:
        return False
    fetched = parse_iso(state.fetched_at)
    return now - fetched < timedelta(minutes=CACHE_MINUTES)


def rank_saved(db: Session, interests: list[str], now: datetime) -> tuple[list[dict], dict]:
    articles = list(db.scalars(select(Article)).all())
    feedbacks = active_feedback(db)
    snapshot = ranking_snapshot(interests, feedbacks)
    verdicts = verdict_by_url(feedbacks)
    ranked = []
    for article in articles:
        scored = score_article(
            title=article.title,
            summary=article.summary,
            source=article.source,
            published_at=article.published_at,
            interests=interests,
            interest_weights=snapshot["interest_weights"],
            source_weights=snapshot["source_weights"],
            verdict=verdicts.get(article.url),
            now=now,
        )
        ranked.append(
            {
                "url": article.url,
                "title": article.title,
                "source": article.source,
                "summary": article.summary,
                "published_at": article.published_at,
                "score": scored["score"],
                "verdict": verdicts.get(article.url),
                "matched_interests": scored["matched_interests"],
                "factors": scored["factors"],
                "reason": scored["reason"],
            }
        )
    ranked.sort(key=lambda item: (item["score"], item["published_at"] or "", item["title"]), reverse=True)
    visible = ranked[:FEED_SIZE]
    return visible, snapshot


async def build_feed(db: Session, interests: list[str], refresh: bool) -> dict:
    now = datetime.now(timezone.utc).replace(microsecond=0)
    state = load_state(db)
    have_articles = db.scalar(select(Article.url).limit(1)) is not None
    failed: list[str] = json.loads(state.failed_sources or "[]")
    status = "cached"
    message = None

    should_fetch = refresh or not have_articles or not cache_is_fresh(state, now)
    if should_fetch:
        articles, failed = await fetch_all(interests)
        if articles:
            fetched_at = utcnow_iso()
            upsert_articles(db, articles, fetched_at)
            state.fetched_at = fetched_at
            state.failed_sources = json.dumps(failed, ensure_ascii=False)
            state.last_error = ""
            status = "partial" if failed else "live"
            if failed:
                message = (
                    "Часть источников не ответила. В подборке только реальные материалы, "
                    "которые удалось получить. " + "; ".join(failed)
                )
        else:
            state.failed_sources = json.dumps(failed, ensure_ascii=False)
            state.last_error = "; ".join(failed)
            if have_articles or db.scalar(select(Article.url).limit(1)) is not None:
                status = "stale_cache"
                when = human_moscow(state.fetched_at)
                message = (
                    "Источник новостей сейчас недоступен. Показаны реальные материалы из последней "
                    f"успешной загрузки ({when}), это не свежая лента. " + "; ".join(failed)
                )
            else:
                status = "unavailable"
                message = (
                    "Источник новостей недоступен, поэтому живую ленту показать нельзя. "
                    "Выдуманные новости не подставляются. "
                    + ("; ".join(failed) if failed else "Нет ответа от RSS.")
                )
        db.commit()
    else:
        status = "partial" if failed else "cached"
        message = (
            f"Лента от {human_moscow(state.fetched_at)}. Источники обновляются не чаще раза в "
            f"{CACHE_MINUTES} минут. Кнопка обновления запрашивает их сразу."
        )
        if failed:
            message += " В той загрузке не ответили: " + "; ".join(failed)

    visible, snapshot = rank_saved(db, interests, now)
    return {
        "status": status,
        "message": message,
        "fetched_at": state.fetched_at,
        "failed_sources": failed,
        "items": visible,
        "ranking": {
            "summary": snapshot["summary"],
            "interests": snapshot["interests"],
            "sources": snapshot["sources"],
            "active_feedback_count": snapshot["active_feedback_count"],
        },
    }
