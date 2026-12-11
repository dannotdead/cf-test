from __future__ import annotations

from datetime import date

import pytest

from app.dates import full_years, ru_years, validate_birth_date
from app.zodiac import zodiac_for


@pytest.mark.parametrize(
    ("month", "day", "sign_id"),
    [
        (1, 1, "capricorn"),
        (1, 19, "capricorn"),
        (1, 20, "aquarius"),
        (2, 18, "aquarius"),
        (2, 19, "pisces"),
        (3, 20, "pisces"),
        (3, 21, "aries"),
        (4, 19, "aries"),
        (4, 20, "taurus"),
        (5, 20, "taurus"),
        (5, 21, "gemini"),
        (6, 20, "gemini"),
        (6, 21, "cancer"),
        (7, 22, "cancer"),
        (7, 23, "leo"),
        (8, 22, "leo"),
        (8, 23, "virgo"),
        (9, 22, "virgo"),
        (9, 23, "libra"),
        (10, 22, "libra"),
        (10, 23, "scorpio"),
        (11, 21, "scorpio"),
        (11, 22, "sagittarius"),
        (12, 21, "sagittarius"),
        (12, 22, "capricorn"),
        (12, 31, "capricorn"),
    ],
)
def test_zodiac_boundaries(month: int, day: int, sign_id: str):
    assert zodiac_for(date(1996, month, day))["id"] == sign_id


def test_age_before_and_after_birthday():
    assert full_years(date(2000, 12, 11), date(2026, 12, 10)) == 25
    assert full_years(date(2000, 12, 11), date(2026, 12, 11)) == 26
    assert ru_years(21) == "21 год"
    assert ru_years(22) == "22 года"
    assert ru_years(25) == "25 лет"
    assert ru_years(11) == "11 лет"


def test_birth_date_rejects_future_and_too_old():
    with pytest.raises(ValueError, match="будущем"):
        validate_birth_date("2099-01-01")
    with pytest.raises(ValueError, match="120"):
        validate_birth_date("1900-01-01")
    with pytest.raises(ValueError, match="некорректно"):
        validate_birth_date("11.12.1996")
