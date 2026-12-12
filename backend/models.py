
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    Boolean,
    ForeignKey,
    CheckConstraint
)
from sqlalchemy.orm import relationship

from database import Base


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


# ---------------- USER TABLE ----------------

class User(Base):

    __tablename__ = "users"

    id = Column(Integer, primary_key=True)

    name = Column(String(100), nullable=False)

    email = Column(
        String(150),
        unique=True,
        nullable=False
    )

    created_at = Column(
        DateTime,
        default=utc_now,
        nullable=False
    )

    meetings = relationship(
        "Meeting",
        back_populates="host"
    )

    participations = relationship(
        "Participant",
        back_populates="user"
    )


# ---------------- MEETING TABLE ----------------

class Meeting(Base):

    __tablename__ = "meetings"

    id = Column(Integer, primary_key=True)

    meeting_code = Column(
        String(11),
        unique=True,
        nullable=False
    )

    host_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    title = Column(String(200), nullable=False)

    description = Column(Text, default="")

    meeting_type = Column(
        String(20),
        nullable=False
    )

    scheduled_at = Column(DateTime, nullable=False)

    duration_minutes = Column(
        Integer,
        default=60,
        nullable=False
    )

    status = Column(
        String(20),
        default="scheduled",
        nullable=False
    )

    created_at = Column(
        DateTime,
        default=utc_now,
        nullable=False
    )

    started_at = Column(DateTime, nullable=True)

    ended_at = Column(DateTime, nullable=True)

    host = relationship(
        "User",
        back_populates="meetings"
    )

    participants = relationship(
        "Participant",
        back_populates="meeting",
        cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint(
            "duration_minutes > 0",
            name="valid_duration"
        ),
        CheckConstraint(
            "meeting_type IN ('instant', 'scheduled')",
            name="valid_meeting_type"
        ),
        CheckConstraint(
            "status IN ('scheduled', 'active', 'ended', 'cancelled')",
            name="valid_meeting_status"
        ),
    )


# ---------------- PARTICIPANT TABLE ----------------

class Participant(Base):

    __tablename__ = "participants"

    id = Column(Integer, primary_key=True)

    meeting_id = Column(
        Integer,
        ForeignKey("meetings.id"),
        nullable=False
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    display_name = Column(
        String(100),
        nullable=False
    )

    role = Column(
        String(20),
        default="participant",
        nullable=False
    )

    is_muted = Column(
        Boolean,
        default=False,
        nullable=False
    )

    joined_at = Column(
        DateTime,
        default=utc_now,
        nullable=False
    )

    left_at = Column(DateTime, nullable=True)

    meeting = relationship(
        "Meeting",
        back_populates="participants"
    )

    user = relationship(
        "User",
        back_populates="participations"
    )

    __table_args__ = (
        CheckConstraint(
            "role IN ('host', 'participant')",
            name="valid_participant_role"
        ),
    )


# Separate tables keep existing demo users and meetings intact.
class Password(Base):
    __tablename__ = "passwords"

    user_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    salt = Column(String(32), nullable=False)
    digest = Column(String(128), nullable=False)


class LoginSession(Base):
    __tablename__ = "login_sessions"

    key = Column(String(64), primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    expires_at = Column(DateTime, nullable=False)
