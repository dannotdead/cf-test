from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app import adaptation, entertainment, habits, news_feed, profiles
from app.adaptation_config import DRAW_RULES, ENTERTAINMENT_DISCLAIMER, PRESET_INTERESTS, public_config
from app.dates import validate_birth_date
from app.zodiac import zodiac_for

router = APIRouter()


def get_db(request: Request):
    db = request.app.state.SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def problem(exc: ValueError) -> HTTPException:
    return HTTPException(status_code=400, detail=str(exc))


class ProfileIn(BaseModel):
    name: str = ""
    birth_date: str
    interests: list[str] = Field(default_factory=list)


class HabitIn(BaseModel):
    title: str


class CompletionIn(BaseModel):
    date: str
    done: bool


class FeedbackIn(BaseModel):
    url: str
    verdict: str


class DrawIn(BaseModel):
    date: str
    redraw: bool = False


def require_profile(db: Session) -> dict:
    profile = profiles.read_profile(db)
    if profile is None:
        raise HTTPException(status_code=400, detail="Сначала заполните профиль: дату рождения и интересы.")
    return profile


@router.get("/health")
def health():
    return {"ok": True, "product": "Сутки"}


@router.get("/meta")
def meta():
    return {
        "product": "Сутки",
        "presets": PRESET_INTERESTS,
        "disclaimer": ENTERTAINMENT_DISCLAIMER,
        "draw_rules": DRAW_RULES,
        "adaptation": public_config(),
    }


@router.get("/profile")
def get_profile(db: Session = Depends(get_db)):
    return {"profile": profiles.read_profile(db)}


@router.put("/profile")
def put_profile(payload: ProfileIn, db: Session = Depends(get_db)):
    try:
        profile = profiles.save_profile(db, payload.name, payload.birth_date, payload.interests)
    except ValueError as exc:
        raise problem(exc) from exc
    return {"profile": profile}


@router.get("/habits")
def get_habits(db: Session = Depends(get_db)):
    return {"habits": habits.list_habits(db)}


@router.post("/habits")
def post_habit(payload: HabitIn, db: Session = Depends(get_db)):
    try:
        habit = habits.create_habit(db, payload.title)
    except ValueError as exc:
        raise problem(exc) from exc
    return habit


@router.delete("/habits/{habit_id}")
def remove_habit(habit_id: int, db: Session = Depends(get_db)):
    try:
        habits.delete_habit(db, habit_id)
    except ValueError as exc:
        raise problem(exc) from exc
    return {"ok": True}


@router.put("/habits/{habit_id}/completion")
def put_completion(habit_id: int, payload: CompletionIn, db: Session = Depends(get_db)):
    try:
        habit = habits.set_completion(db, habit_id, payload.date, payload.done)
    except ValueError as exc:
        raise problem(exc) from exc
    return habit


@router.get("/news")
async def get_news(refresh: bool = Query(default=False), db: Session = Depends(get_db)):
    profile = require_profile(db)
    return await news_feed.build_feed(db, profile["interests"], refresh)


@router.post("/news/feedback")
async def post_feedback(payload: FeedbackIn, db: Session = Depends(get_db)):
    profile = require_profile(db)
    try:
        adaptation.set_feedback(db, profile["interests"], payload.url, payload.verdict)
    except ValueError as exc:
        raise problem(exc) from exc
    return await news_feed.build_feed(db, profile["interests"], refresh=False)


@router.get("/adaptation")
def get_adaptation(db: Session = Depends(get_db)):
    profile = require_profile(db)
    return adaptation.adaptation_view(db, profile["interests"])


@router.post("/adaptation/reset")
def post_reset(db: Session = Depends(get_db)):
    profile = require_profile(db)
    adaptation.reset_adaptation(db, profile["interests"])
    return adaptation.adaptation_view(db, profile["interests"])


def _sign(profile: dict):
    born = validate_birth_date(profile["birth_date"])
    sign = zodiac_for(born)
    return born, sign


@router.get("/entertainment")
def get_entertainment(date: str, db: Session = Depends(get_db)):
    profile = require_profile(db)
    born, sign = _sign(profile)
    try:
        return entertainment.read_entertainment(db, date, sign["name"], sign["id"], born)
    except ValueError as exc:
        raise problem(exc) from exc


@router.post("/entertainment/tarot")
def post_tarot(payload: DrawIn, db: Session = Depends(get_db)):
    profile = require_profile(db)
    born, sign = _sign(profile)
    try:
        return entertainment.draw_tarot(db, payload.date, sign["name"], sign["id"], born, payload.redraw)
    except ValueError as exc:
        raise problem(exc) from exc


@router.post("/entertainment/dice")
def post_dice(payload: DrawIn, db: Session = Depends(get_db)):
    profile = require_profile(db)
    born, sign = _sign(profile)
    try:
        return entertainment.roll_dice(db, payload.date, sign["name"], sign["id"], born, payload.redraw)
    except ValueError as exc:
        raise problem(exc) from exc
