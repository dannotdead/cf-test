from __future__ import annotations

import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.dates import parse_day, utcnow_iso
from app.models import Habit, HabitCompletion


def list_habits(db: Session) -> list[dict]:
    habits = list(db.scalars(select(Habit).order_by(Habit.id.asc())).all())
    if not habits:
        return []
    completions = list(db.scalars(select(HabitCompletion)).all())
    by_habit: dict[int, list[str]] = {}
    for item in completions:
        by_habit.setdefault(item.habit_id, []).append(item.day)
    return [
        {
            "id": habit.id,
            "title": habit.title,
            "created_at": habit.created_at,
            "completions": sorted(by_habit.get(habit.id, [])),
        }
        for habit in habits
    ]


def create_habit(db: Session, title: str) -> dict:
    clean = re.sub(r"\s+", " ", (title or "")).strip()
    if not clean:
        raise ValueError("Введите название привычки.")
    if len(clean) > 80:
        raise ValueError("Название привычки длиннее 80 символов.")
    existing = db.scalar(select(Habit).where(Habit.title == clean))
    if existing is not None:
        raise ValueError("Такая привычка уже есть.")
    count = len(list(db.scalars(select(Habit.id)).all()))
    if count >= 20:
        raise ValueError("Для прототипа хватит 20 привычек.")
    habit = Habit(title=clean, created_at=utcnow_iso())
    db.add(habit)
    db.commit()
    db.refresh(habit)
    return {"id": habit.id, "title": habit.title, "created_at": habit.created_at, "completions": []}


def delete_habit(db: Session, habit_id: int) -> None:
    habit = db.get(Habit, habit_id)
    if habit is None:
        raise ValueError("Привычка не найдена.")
    for row in db.scalars(select(HabitCompletion).where(HabitCompletion.habit_id == habit_id)).all():
        db.delete(row)
    db.delete(habit)
    db.commit()


def set_completion(db: Session, habit_id: int, day: str, done: bool) -> dict:
    habit = db.get(Habit, habit_id)
    if habit is None:
        raise ValueError("Привычка не найдена.")
    parsed = parse_day(day, "День отметки")
    day_key = parsed.isoformat()
    current = db.scalar(
        select(HabitCompletion).where(
            HabitCompletion.habit_id == habit_id,
            HabitCompletion.day == day_key,
        )
    )
    if done and current is None:
        db.add(HabitCompletion(habit_id=habit_id, day=day_key))
    if not done and current is not None:
        db.delete(current)
    db.commit()
    habits = list_habits(db)
    return next(item for item in habits if item["id"] == habit_id)
