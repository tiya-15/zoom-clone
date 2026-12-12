
from datetime import timedelta

from database import SessionLocal
from models import User, Meeting, utc_now


def seed_database():

    db = SessionLocal()

    try:

        # Create default user if not present
        user = db.query(User).filter_by(
            email="demo@example.com"
        ).first()

        if user is None:

            user = User(
                name="Tiya",
                email="demo@example.com"
            )

            db.add(user)
            db.flush()

        user.name = "Tiya"
        # Insert sample meetings only once
        existing_meeting = db.query(Meeting).first()

        if existing_meeting is None:

            now = utc_now()

            meetings = [

                Meeting(
                    meeting_code="83456789012",
                    host_id=user.id,
                    title="Daily Standup",
                    description="Daily team discussion",
                    meeting_type="scheduled",
                    scheduled_at=now + timedelta(days=1),
                    duration_minutes=30,
                    status="scheduled"
                ),

                Meeting(
                    meeting_code="91234567890",
                    host_id=user.id,
                    title="Project Discussion",
                    description="Project progress review",
                    meeting_type="scheduled",
                    scheduled_at=now + timedelta(days=2),
                    duration_minutes=60,
                    status="scheduled"
                ),

                Meeting(
                    meeting_code="76543218901",
                    host_id=user.id,
                    title="Weekly Team Meeting",
                    description="Weekly team updates",
                    meeting_type="scheduled",
                    scheduled_at=now - timedelta(days=1),
                    duration_minutes=45,
                    status="ended",
                    started_at=now - timedelta(days=1),
                    ended_at=now - timedelta(
                        days=1,
                        minutes=-45
                    )
                )
            ]

            db.add_all(meetings)

        db.commit()

        print("Database seeding completed.")

    except Exception:

        db.rollback()
        raise

    finally:

        db.close()


