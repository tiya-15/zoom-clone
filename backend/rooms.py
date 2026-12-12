import asyncio
from contextlib import suppress

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from database import SessionLocal
from models import Meeting, Participant, utc_now

router = APIRouter()
rooms = {}
locks = {}


async def broadcast(room, message):
    for socket in list(room.values()):
        with suppress(RuntimeError, OSError, WebSocketDisconnect):
            await socket.send_json(message)


@router.websocket("/room/{code}")
async def room_socket(ws: WebSocket, code: str, name: str):
    await ws.accept()
    name = name.strip()
    lock = locks.setdefault(code, asyncio.Lock())
    async with lock:
        with SessionLocal() as db:
            meeting = db.query(Meeting).filter_by(meeting_code=code).first()
            if (not meeting or meeting.status not in ("scheduled", "active")
                    or not 1 <= len(name) <= 100):
                await ws.close(1008)
                return
            room = rooms.setdefault(code, {})
            if not room:
                meeting.status = "active"
                meeting.started_at = meeting.started_at or utc_now()
            person = Participant(meeting_id=meeting.id, display_name=name,
                                 role="participant" if room else "host", is_muted=True)
            db.add(person)
            db.commit()
            uid = person.id
            room[uid] = ws
    try:
        async with lock:
            with SessionLocal() as db:
                peers = [dict(id=p.id, name=p.display_name, muted=p.is_muted)
                         for p in db.query(Participant).filter(Participant.id.in_(list(room)))]
            await ws.send_json(dict(type="welcome", id=uid, peers=peers, host=next(iter(room))))
            await broadcast(room, dict(type="join", id=uid, name=name, muted=True))
        closing = []
        while True:
            msg = await ws.receive_json()
            async with lock:
                if uid not in room or not isinstance(msg, dict):
                    break
                kind = msg.get("type")
                target = msg.get("to")
                if kind == "signal" and isinstance(target, int) and target in room:
                    await room[target].send_json(dict(type=kind, id=uid, data=msg.get("data")))
                elif kind == "audio":
                    muted = bool(msg.get("muted"))
                    with SessionLocal() as db:
                        db.get(Participant, uid).is_muted = muted
                        db.commit()
                    await broadcast(room, dict(type=kind, id=uid, muted=muted))
                elif uid == next(iter(room)):
                    if kind == "mute":
                        await broadcast(room, dict(type="mute"))
                    elif kind == "remove" and isinstance(target, int) and target in room and target != uid:
                        await room[target].close(4001)
                    elif kind == "end":
                        with SessionLocal() as db:
                            m = db.get(Meeting, meeting.id)
                            m.status, m.ended_at = "ended", utc_now()
                            db.commit()
                        # Notify everyone before waiting for any close handshake.
                        closing = list(room.values())
                        await broadcast(room, {"type": "ended"})
                        room.clear()
                        break
        if closing:
            await asyncio.gather(*(client.close(4002) for client in closing),
                                 return_exceptions=True)
    except (WebSocketDisconnect, RuntimeError, OSError, ValueError):
        pass
    finally:
        async with lock:
            room.pop(uid, None)
            host = next(iter(room), None)
            with SessionLocal() as db:
                db.get(Participant, uid).left_at = utc_now()
                if host:
                    db.get(Participant, host).role = "host"
                db.commit()
            await broadcast(room, dict(type="leave", id=uid, host=host))
