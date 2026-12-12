import os
import secrets
from contextlib import asynccontextmanager
from datetime import timezone
from pathlib import Path
from fastapi.staticfiles import StaticFiles

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine, get_db, SessionLocal
from models import Meeting, Participant, utc_now
from schemas import Schedule
from seed import seed_database
from rooms import router
from auth import router as accounts, current_user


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
app.include_router(accounts)
app.add_middleware(CORSMiddleware, allow_origins=[
    os.getenv("FRONTEND_URL", "http://localhost:3000"), "http://127.0.0.1:3000"
], allow_methods=["GET", "POST"], allow_headers=["*"])


@app.get("/health")
def home():
    return {"message": "Zoom Clone Backend is running", "status": "success"}


def summary(m):
    return dict(code=m.meeting_code, title=m.title, description=m.description,
                time=m.scheduled_at.replace(tzinfo=timezone.utc),
                duration=m.duration_minutes, status=m.status)


@app.get("/meetings")
def meetings(user=Depends(current_user), db=Depends(get_db)):
    return [summary(m) for m in db.query(Meeting).filter_by(host_id=user.id).order_by(Meeting.scheduled_at)]


@app.get("/meetings/{code}")
def lookup(code: str, db=Depends(get_db)):
    meeting = db.query(Meeting).filter_by(meeting_code=code).first()
    if not meeting:
        raise HTTPException(404, "Meeting ID not found")
    if meeting.status not in ("active", "scheduled"):
        raise HTTPException(410, "This meeting is closed")
    return summary(meeting)


def create(db, host, data=None):
    code = str(10000000000 + secrets.randbelow(90000000000))
    while db.query(Meeting).filter_by(meeting_code=code).first():
        code = str(10000000000 + secrets.randbelow(90000000000))
    now = utc_now()
    meeting = Meeting(
        meeting_code=code, host_id=host.id,
        title=data.title if data else f"{host.name}’s Instant Meeting",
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
def schedule(data: Schedule, user=Depends(current_user), db=Depends(get_db)):
    return create(db, user, data)


@app.post("/instant", status_code=201)
def instant(user=Depends(current_user), db=Depends(get_db)):
    return create(db, user)


# Register the UI last so API and WebSocket routes take precedence.
if os.getenv("SERVE_UI") != "1":
    app.get("/")(home)
else:
    ui = Path(__file__).resolve().parents[1] / "frontend" / "out"
    app.mount("/", StaticFiles(directory=ui, html=True), name="dashboard")
