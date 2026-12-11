from __future__ import annotations

from datetime import date, datetime, timezone
from zoneinfo import ZoneInfo

MOSCOW = ZoneInfo("Europe/Moscow")


def today_moscow() -> date:
    return datetime.now(MOSCOW).date()


def utcnow_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def human_moscow(value: str) -> str:
    if not value:
        return "неизвестного времени"
    return parse_iso(value).astimezone(MOSCOW).strftime("%d.%m.%Y %H:%M")


def parse_iso(value: str) -> datetime:
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed


def parse_day(value: str, field: str = "Дата") -> date:
    if not isinstance(value, str):
        raise ValueError(f"{field}: ожидается строка в формате ГГГГ-ММ-ДД.")
    try:
        parsed = datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError as exc:
        raise ValueError(f"{field} указана некорректно. Нужен формат ГГГГ-ММ-ДД.") from exc
    if parsed.year < 1900 or parsed.year > 2100:
        raise ValueError(f"{field} вне допустимого диапазона 1900–2100.")
    return parsed


def full_years(born: date, today: date) -> int:
    years = today.year - born.year
    if (today.month, today.day) < (born.month, born.day):
        years -= 1
    return years


def ru_years(years: int) -> str:
    remainder = abs(years) % 100
    last = remainder % 10
    if 11 <= remainder <= 19:
        word = "лет"
    elif last == 1:
        word = "год"
    elif 2 <= last <= 4:
        word = "года"
    else:
        word = "лет"
    return f"{years} {word}"


def validate_birth_date(value: str) -> date:
    born = parse_day(value, "Дата рождения")
    today = today_moscow()
    if born > today:
        raise ValueError("Дата рождения не может быть в будущем.")
    if full_years(born, today) > 120:
        raise ValueError("Проверьте дату рождения: возраст больше 120 лет.")
    return born
