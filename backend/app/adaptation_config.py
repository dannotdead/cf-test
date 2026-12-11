"""Параметры адаптации подборки.

Это единственный источник чисел: их же отдаёт API и показывает интерфейс.
Смысл и ограничения описаны в README.
"""

from __future__ import annotations

INTEREST_WEIGHT_INITIAL = 1.0
INTEREST_WEIGHT_MIN = 0.15
INTEREST_WEIGHT_MAX = 3.0
INTEREST_BUMP_UP = 0.25
INTEREST_BUMP_DOWN = 0.35

SOURCE_WEIGHT_INITIAL = 1.0
SOURCE_WEIGHT_MIN = 0.4
SOURCE_WEIGHT_MAX = 2.0
SOURCE_BUMP_UP = 0.1
SOURCE_BUMP_DOWN = 0.15

ARTICLE_BONUS_UP = 1.2
ARTICLE_BONUS_DOWN = 1.8

NO_MATCH_SCORE = 0.2
MATCH_UNIT = 1.0
EXTRA_KEYWORD = 0.15
MAX_EXTRA_KEYWORDS = 3
SOURCE_SCALE = 0.8

RECENCY_BUCKETS = (
    (6, 0.8),
    (24, 0.5),
    (72, 0.2),
)

CACHE_MINUTES = 30
FEED_SIZE = 8

PRESET_INTERESTS = [
    "технологии",
    "наука",
    "спорт",
    "культура",
    "бизнес",
    "здоровье",
    "путешествия",
    "кино",
    "музыка",
    "игры",
    "образование",
    "еда",
]

ENTERTAINMENT_DISCLAIMER = (
    "Гороскоп, установка дня, карта Таро и кубик — развлекательные элементы. "
    "Они собраны по фиксированным правилам из даты и знака, не предсказывают события "
    "и не являются советом."
)

DRAW_RULES = (
    "Карта и кубик появляются только после нажатия. Результат сохраняется на выбранную дату "
    "и при перезагрузке не перебрасывается. Повторное нажатие в тот же день заменяет результат "
    "и считается новым розыгрышем. У другого дня свой отдельный результат."
)


def public_config() -> dict:
    return {
        "interest_weight_initial": INTEREST_WEIGHT_INITIAL,
        "interest_weight_min": INTEREST_WEIGHT_MIN,
        "interest_weight_max": INTEREST_WEIGHT_MAX,
        "interest_bump_up": INTEREST_BUMP_UP,
        "interest_bump_down": INTEREST_BUMP_DOWN,
        "source_weight_initial": SOURCE_WEIGHT_INITIAL,
        "source_weight_min": SOURCE_WEIGHT_MIN,
        "source_weight_max": SOURCE_WEIGHT_MAX,
        "source_bump_up": SOURCE_BUMP_UP,
        "source_bump_down": SOURCE_BUMP_DOWN,
        "article_bonus_up": ARTICLE_BONUS_UP,
        "article_bonus_down": ARTICLE_BONUS_DOWN,
        "no_match_score": NO_MATCH_SCORE,
        "match_unit": MATCH_UNIT,
        "extra_keyword": EXTRA_KEYWORD,
        "max_extra_keywords": MAX_EXTRA_KEYWORDS,
        "source_scale": SOURCE_SCALE,
        "recency": [
            {"within_hours": hours, "bonus": bonus} for hours, bonus in RECENCY_BUCKETS
        ],
        "cache_minutes": CACHE_MINUTES,
        "feed_size": FEED_SIZE,
    }


def clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def round2(value: float) -> float:
    return round(value + 1e-9, 2)
