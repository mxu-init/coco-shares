from sqlalchemy.orm import Session

from app.models.meeting_model import Meeting


def add(session: Session, meeting: Meeting) -> Meeting:
    session.add(meeting)
    session.commit()
    session.refresh(meeting)
    return meeting
