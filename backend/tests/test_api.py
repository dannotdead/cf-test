from __future__ import annotations

import pytest
from datetime import date

from fastapi.testclient import TestClient

from app.dates import full_years, today_moscow


PROFILE = {"name": "Даниил", "birth_date": "1996-08-10", "interests": ["технологии"]}


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "sqlite:///" + (tmp_path / "test.db").as_posix())
    from app.main import create_app

    return TestClient(create_app())


def test_profile_validation_and_zodiac(client: TestClient):
    assert client.get("/api/profile").json()["profile"] is None
    future = client.put("/api/profile", json={**PROFILE, "birth_date": "2099-05-05"})
    assert future.status_code == 400
    assert "будущем" in future.json()["detail"]
    empty = client.put("/api/profile", json={**PROFILE, "interests": []})
    assert empty.status_code == 400
    saved = client.put("/api/profile", json=PROFILE)
    assert saved.status_code == 200
    body = saved.json()["profile"]
    assert body["zodiac_id"] == "leo"
    assert body["zodiac"] == "Лев"
    assert body["age"] == full_years(date(1996, 8, 10), today_moscow())
    assert body["interests"] == ["технологии"]


def test_habit_marks_belong_to_the_selected_day(client: TestClient):
    created = client.post("/api/habits", json={"title": "Стакан воды"})
    assert created.status_code == 200
    habit_id = created.json()["id"]
    client.put(f"/api/habits/{habit_id}/completion", json={"date": "2026-12-01", "done": True})
    client.put(f"/api/habits/{habit_id}/completion", json={"date": "2026-12-02", "done": False})
    habits = client.get("/api/habits").json()["habits"]
    assert habits[0]["completions"] == ["2026-12-01"]
    client.put(f"/api/habits/{habit_id}/completion", json={"date": "2026-12-01", "done": False})
    habits = client.get("/api/habits").json()["habits"]
    assert habits[0]["completions"] == []


def test_tarot_and_dice_wait_for_action_and_stay_on_date(client: TestClient):
    client.put("/api/profile", json=PROFILE)
    first = client.get("/api/entertainment", params={"date": "2026-12-11"}).json()
    assert first["tarot"] is None
    assert first["dice"] is None
    assert "развлекательные" in first["disclaimer"]
    assert "Лев" in first["horoscope"]["text"]
    other_day = client.get("/api/entertainment", params={"date": "2026-12-12"}).json()
    assert first["affirmation"]["text"] != other_day["affirmation"]["text"]

    drawn = client.post("/api/entertainment/tarot", json={"date": "2026-12-11", "redraw": False}).json()
    assert drawn["tarot"]["name"]
    assert drawn["tarot"]["draws"] == 1
    again = client.post("/api/entertainment/tarot", json={"date": "2026-12-11", "redraw": False}).json()
    assert again["tarot"]["id"] == drawn["tarot"]["id"]
    assert again["tarot"]["draws"] == 1
    redrew = client.post("/api/entertainment/tarot", json={"date": "2026-12-11", "redraw": True}).json()
    assert redrew["tarot"]["draws"] == 2
    other = client.get("/api/entertainment", params={"date": "2026-12-12"}).json()
    assert other["tarot"] is None

    rolled = client.post("/api/entertainment/dice", json={"date": "2026-12-11", "redraw": False}).json()
    assert 1 <= rolled["dice"]["value"] <= 6
    same = client.get("/api/entertainment", params={"date": "2026-12-11"}).json()
    assert same["dice"]["value"] == rolled["dice"]["value"]
    assert same["dice"]["rolls"] == 1


ARTICLES = [
    {
        "url": "https://example.com/tech",
        "title": "Новый процессор и нейросеть для смартфона",
        "source": "Habr",
        "summary": "Компания показала чип.",
        "published_at": "2020-01-01T00:00:00+00:00",
    },
    {
        "url": "https://example.com/fair",
        "title": "Городская ярмарка открылась в парке",
        "source": "Lenta.ru",
        "summary": "На площади поставили шатры.",
        "published_at": "2020-01-01T00:00:00+00:00",
    },
    {
        "url": "https://example.com/sport",
        "title": "Футбольный матч завершился победой клуба",
        "source": "Чемпионат",
        "summary": "Турнир продолжается.",
        "published_at": "2020-01-01T00:00:00+00:00",
    },
]


def test_news_ranking_follows_interests_feedback_and_reset(client: TestClient, monkeypatch: pytest.MonkeyPatch):
    calls = {"n": 0}

    async def fake_fetch(interests):
        calls["n"] += 1
        return ARTICLES, ["ТАСС: timeout"]

    monkeypatch.setattr("app.news_feed.fetch_all", fake_fetch)
    client.put("/api/profile", json=PROFILE)
    first = client.get("/api/news").json()
    assert first["status"] == "partial"
    assert first["items"][0]["url"] == "https://example.com/tech"
    assert "технологии" in first["items"][0]["matched_interests"]
    assert "Пример" not in first["message"]
    assert calls["n"] == 1

    cached = client.get("/api/news").json()
    assert calls["n"] == 1
    assert cached["items"][0]["url"] == "https://example.com/tech"

    marked = client.post(
        "/api/news/feedback",
        json={"url": "https://example.com/fair", "verdict": "interesting"},
    ).json()
    assert marked["items"][0]["url"] == "https://example.com/fair"
    assert marked["ranking"]["sources"][0]["source"] == "Lenta.ru"
    assert marked["ranking"]["sources"][0]["weight"] == 1.1
    tech_weight = next(row for row in marked["ranking"]["interests"] if row["interest"] == "технологии")
    assert tech_weight["weight"] == 1.0

    client.post("/api/news/feedback", json={"url": "https://example.com/fair", "verdict": "interesting"})
    boosted = client.post(
        "/api/news/feedback",
        json={"url": "https://example.com/tech", "verdict": "interesting"},
    ).json()
    boosted_weight = next(row for row in boosted["ranking"]["interests"] if row["interest"] == "технологии")
    assert boosted_weight["weight"] == 1.25
    assert boosted["items"][0]["url"] == "https://example.com/tech"

    reset = client.post("/api/adaptation/reset").json()
    assert reset["active_feedback_count"] == 0
    assert all(row["weight"] == 1.0 for row in reset["interests"])
    restored = client.get("/api/news").json()
    assert restored["items"][0]["url"] == "https://example.com/tech"

    client.put("/api/profile", json={**PROFILE, "interests": ["спорт"]})
    shifted = client.get("/api/news").json()
    assert calls["n"] == 1
    assert shifted["items"][0]["url"] == "https://example.com/sport"
    assert "спорт" in shifted["ranking"]["summary"]
    adaptation = client.get("/api/adaptation").json()
    assert any(event["kind"] == "interests" for event in adaptation["log"])
    assert any(event["kind"] == "reset" for event in adaptation["log"])
    assert adaptation["config"]["interest_weight_initial"] == 1.0


def test_news_source_unavailable_has_no_fake_items(client: TestClient, monkeypatch: pytest.MonkeyPatch):
    async def fake_fetch(interests):
        return [], ["Lenta.ru: timeout", "Habr: timeout"]

    monkeypatch.setattr("app.news_feed.fetch_all", fake_fetch)
    client.put("/api/profile", json=PROFILE)
    body = client.get("/api/news").json()
    assert body["status"] == "unavailable"
    assert body["items"] == []
    assert "недоступен" in body["message"]


def test_news_requires_profile(client: TestClient):
    response = client.get("/api/news")
    assert response.status_code == 400
