"""Optional accounts. An absent token selects the seeded demo account."""
import hashlib
import secrets
from datetime import timedelta

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.exc import IntegrityError

from database import get_db
from models import User, Password, LoginSession, utc_now

router = APIRouter(prefix="/auth", tags=["Accounts"])


class Login(BaseModel):
    email: str = Field(max_length=150, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def lowercase(cls, value):
        return value.lower()


class Signup(Login):
    name: str = Field(min_length=1, max_length=100, pattern=r"\S")


def hash_password(password, salt):
    return hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt),
                          n=2**15, r=8, p=3, maxmem=64*1024*1024).hex()


def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


def profile(user):
    return {"name": user.name, "email": user.email, "demo": user.email == "demo@example.com"}


def start_session(db, user):
    token = secrets.token_urlsafe(32)
    db.add(LoginSession(key=token_hash(token), user_id=user.id,
                        expires_at=utc_now() + timedelta(hours=12)))
    db.commit()
    return {"user": profile(user), "token": token}


def current_user(authorization: str = Header(default=""), db=Depends(get_db)):
    if not authorization:
        return db.query(User).filter_by(email="demo@example.com").one()
    key = token_hash(authorization.removeprefix("Bearer "))
    session = db.get(LoginSession, key)
    if not session or session.expires_at <= utc_now():
        raise HTTPException(401, "Session expired. Please log in again.")
    return db.get(User, session.user_id)


@router.get("/me")
def me(user=Depends(current_user)):
    return profile(user)


@router.post("/signup", status_code=201)
def signup(data: Signup, db=Depends(get_db)):
    user = User(name=data.name.strip(), email=data.email)
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Email already registered")
    salt = secrets.token_hex(16)
    db.add(Password(user_id=user.id, salt=salt, digest=hash_password(data.password, salt)))
    return start_session(db, user)


@router.post("/login")
def login(data: Login, db=Depends(get_db)):
    user = db.query(User).filter_by(email=data.email).first()
    record = db.get(Password, user.id) if user else None
    if not record or not secrets.compare_digest(record.digest, hash_password(data.password, record.salt)):
        raise HTTPException(401, "Incorrect email or password")
    return start_session(db, user)


@router.post("/logout")
def logout(authorization: str = Header(default=""), db=Depends(get_db)):
    key = token_hash(authorization.removeprefix("Bearer "))
    db.query(LoginSession).filter_by(key=key).delete()
    db.commit()
    return {"success": True}
