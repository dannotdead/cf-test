from __future__ import annotations

import json
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.adaptation_config import PRESET_INTERESTS
from app.dates import full_years, ru_years, today_moscow, utcnow_iso, validate_birth_date
from app.models import AdaptationLog, Profile
from app.zodiac import zodiac_for


def load_profile(db: Session) -> Profile | None:
    return db.get(Profile, 1)


def profile_payload(profile: Profile) -> dict:
    born = validate_birth_date(profile.birth_date)
    today = today_moscow()
    sign = zodiac_for(born)
    age = full_years(born, today)
    interests = json.loads(profile.interests)
    return {
        "name": profile.name,
        "birth_date": profile.birth_date,
        "interests": interests,
        "age": age,
        "age_label": ru_years(age),
        "zodiac": sign["name"],
        "zodiac_id": sign["id"],
        "updated_at": profile.updated_at,
        "is_birthday_today": born.month == today.month and born.day == today.day,
    }


def normalize_interests(raw: list[str]) -> list[str]:
    if not isinstance(raw, list) or not raw:
        raise ValueError("Выберите хотя бы один интерес: по нему строится подборка новостей.")
    cleaned: list[str] = []
    seen: set[str] = set()
    for item in raw:
        if not isinstance(item, str):
            raise ValueError("Интерес должен быть строкой.")
        interest = re.sub(r"\s+", " ", item).strip()
        if not re.fullmatch(r"[0-9A-Za-zА-Яа-яЁё][0-9A-Za-zА-Яа-яЁё \-]{1,29}", interest):
            raise ValueError(
                f"Интерес «{interest[:40]}» не подходит: от 2 до 30 букв, цифр, пробелов или дефиса."
            )
        key = interest.casefold().replace("ё", "е")
        if key in seen:
            continue
        preset = next((preset for preset in PRESET_INTERESTS if preset.casefold() == key), None)
        cleaned.append(preset or interest.lower())
        seen.add(key)
        if len(cleaned) > 8:
            raise ValueError("Можно сохранить не больше 8 интересов.")
    if not cleaned:
        raise ValueError("Выберите хотя бы один интерес: по нему строится подборка новостей.")
    return cleaned


def normalize_name(raw: str) -> str:
    name = re.sub(r"\s+", " ", (raw or "")).strip()
    if len(name) > 40:
        raise ValueError("Имя длиннее 40 символов.")
    if name and not re.fullmatch(r"[0-9A-Za-zА-Яа-яЁё][0-9A-Za-zА-Яа-яЁё \-]{0,39}", name):
        raise ValueError("В имени оставьте буквы, цифры, пробел или дефис.")
    return name


def save_profile(db: Session, name: str, birth_date: str, interests: list[str]) -> dict:
    clean_name = normalize_name(name)
    born = validate_birth_date(birth_date)
    clean_interests = normalize_interests(interests)
    current = load_profile(db)
    previous = json.loads(current.interests) if current else []
    now = utcnow_iso()
    if current is None:
        current = Profile(
            id=1,
            name=clean_name,
            birth_date=born.isoformat(),
            interests=json.dumps(clean_interests, ensure_ascii=False),
            updated_at=now,
        )
        db.add(current)
        db.add(
            AdaptationLog(
                created_at=now,
                kind="interests",
                message="Профиль создан. Интересы начинают со стартового веса 1.00. Подборка считается по ним.",
                details=json.dumps({"interests": clean_interests}, ensure_ascii=False),
            )
        )
    else:
        current.name = clean_name
        current.birth_date = born.isoformat()
        current.interests = json.dumps(clean_interests, ensure_ascii=False)
        current.updated_at = now
        if previous != clean_interests:
            added = [item for item in clean_interests if item not in previous]
            removed = [item for item in previous if item not in clean_interests]
            bits = [f"было: {', '.join(previous) or 'пусто'}", f"стало: {', '.join(clean_interests)}"]
            if added:
                bits.append("добавлено: " + ", ".join(added) + " со стартовым весом 1.00")
            if removed:
                bits.append("убрано: " + ", ".join(removed) + ", их вес больше не участвует в счёте")
            db.add(
                AdaptationLog(
                    created_at=now,
                    kind="interests",
                    message="Интересы изменены, подборка пересчитана. " + ". ".join(bits) + ".",
                    details=json.dumps(
                        {"before": previous, "after": clean_interests, "added": added, "removed": removed},
                        ensure_ascii=False,
                    ),
                )
            )
    db.commit()
    db.refresh(current)
    return profile_payload(current)


def read_profile(db: Session) -> dict | None:
    profile = load_profile(db)
    if profile is None:
        return None
    return profile_payload(profile)


def list_log(db: Session) -> list[AdaptationLog]:
    return list(db.scalars(select(AdaptationLog).order_by(AdaptationLog.id.desc())).all())
