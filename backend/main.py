import os
import secrets
from contextlib import asynccontextmanager
from datetime import timezone

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine, get_db, SessionLocal
from models import User, Meeting, Participant, utc_now
from schemas import Schedule
from seed import seed_database
from rooms import router


@asynccontextmanager
async def lifespan(app):
    Base.metadata.create_all(engine)
    seed_database()
    with SessionLocal() as db:
        db.query(Participant).filter_by(left_at=None).update({"left_at": utc_now()})
        db.commit()
    yield


app = FastAPI(title="Zoom Clone API", lifespan=lifespan)
app.include_router(router)
app.add_middleware(CORSMiddleware, allow_origins=[
    os.getenv("FRONTEND_URL", "http://localhost:3000"), "http://127.0.0.1:3000"
], allow_methods=["GET", "POST"], allow_headers=["*"])


@app.get("/")
def home():
    return {"message": "Zoom Clone Backend is running", "status": "success"}


def summary(m):
    return dict(code=m.meeting_code, title=m.title, description=m.description,
                time=m.scheduled_at.replace(tzinfo=timezone.utc),
                duration=m.duration_minutes, status=m.status)


@app.get("/meetings")
def meetings(db=Depends(get_db)):
    return [summary(m) for m in db.query(Meeting).order_by(Meeting.scheduled_at)]


@app.get("/meetings/{code}")
def lookup(code: str, db=Depends(get_db)):
    meeting = db.query(Meeting).filter_by(meeting_code=code).first()
    if not meeting:
        raise HTTPException(404, "Meeting ID not found")
    if meeting.status not in ("active", "scheduled"):
        raise HTTPException(410, "This meeting is closed")
    return summary(meeting)


def create(db, data=None):
    code = str(10000000000 + secrets.randbelow(90000000000))
    while db.query(Meeting).filter_by(meeting_code=code).first():
        code = str(10000000000 + secrets.randbelow(90000000000))
    host = db.query(User).filter_by(email="demo@example.com").one()
    now = utc_now()
    meeting = Meeting(
        meeting_code=code, host_id=host.id,
        title=data.title if data else "Tiya’s Instant Meeting",
        description=data.description if data else "",
        meeting_type="scheduled" if data else "instant",
        scheduled_at=data.scheduled_at.astimezone(timezone.utc).replace(tzinfo=None) if data else now,
        duration_minutes=data.duration_minutes if data else 60,
        status="scheduled" if data else "active",
        started_at=None if data else now
    )
    db.add(meeting)
    db.commit()
    return summary(meeting)


@app.post("/meetings", status_code=201)
def schedule(data: Schedule, db=Depends(get_db)):
    return create(db, data)


@app.post("/instant", status_code=201)
def instant(db=Depends(get_db)):
    return create(db)
