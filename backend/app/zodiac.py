from __future__ import annotations

from datetime import date

# Границы включительные. Козерог разделён на декабрь и январь.
_RANGES = (
    (1, 1, 1, 19, "Козерог", "capricorn"),
    (1, 20, 2, 18, "Водолей", "aquarius"),
    (2, 19, 3, 20, "Рыбы", "pisces"),
    (3, 21, 4, 19, "Овен", "aries"),
    (4, 20, 5, 20, "Телец", "taurus"),
    (5, 21, 6, 20, "Близнецы", "gemini"),
    (6, 21, 7, 22, "Рак", "cancer"),
    (7, 23, 8, 22, "Лев", "leo"),
    (8, 23, 9, 22, "Дева", "virgo"),
    (9, 23, 10, 22, "Весы", "libra"),
    (10, 23, 11, 21, "Скорпион", "scorpio"),
    (11, 22, 12, 21, "Стрелец", "sagittarius"),
    (12, 22, 12, 31, "Козерог", "capricorn"),
)


def zodiac_for(born: date) -> dict:
    for start_m, start_d, end_m, end_d, name, sign_id in _RANGES:
        if (start_m, start_d) <= (born.month, born.day) <= (end_m, end_d):
            return {"name": name, "id": sign_id}
    raise ValueError("Не удалось определить знак зодиака для этой даты.")
