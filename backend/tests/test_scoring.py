from datetime import datetime, timezone

from app.matching import match_interests
from app.scoring import score_article


NOW = datetime(2026, 12, 11, 12, 0, tzinfo=timezone.utc)
OLD = "2020-01-01T00:00:00+00:00"


def test_food_stem_does_not_match_inside_another_word():
    assert match_interests("Победа клуба", "", ["еда"]) == {}


def test_technology_stem_matches_word_form():
    found = match_interests("Новая технология и нейросеть", "", ["технологии"])
    assert "технологии" in found


def test_interest_match_outranks_unrelated_item():
    tech = score_article(
        title="Новый процессор и нейросеть для смартфона",
        summary="",
        source="Habr",
        published_at=OLD,
        interests=["технологии"],
        interest_weights={"технологии": 1.0},
        source_weights={},
        verdict=None,
        now=NOW,
    )
    other = score_article(
        title="Городская ярмарка открылась в парке",
        summary="",
        source="Lenta.ru",
        published_at=OLD,
        interests=["технологии"],
        interest_weights={"технологии": 1.0},
        source_weights={},
        verdict=None,
        now=NOW,
    )
    assert tech["score"] > other["score"]
    assert "технологии" in tech["matched_interests"]
    assert other["matched_interests"] == []


def test_feedback_bonus_can_lift_unrelated_item():
    tech = score_article(
        title="Новый процессор и нейросеть для смартфона",
        summary="",
        source="Habr",
        published_at=OLD,
        interests=["технологии"],
        interest_weights={"технологии": 1.0},
        source_weights={},
        verdict=None,
        now=NOW,
    )
    marked = score_article(
        title="Городская ярмарка открылась в парке",
        summary="",
        source="Lenta.ru",
        published_at=OLD,
        interests=["технологии"],
        interest_weights={"технологии": 1.0},
        source_weights={},
        verdict="interesting",
        now=NOW,
    )
    assert marked["score"] > tech["score"]
