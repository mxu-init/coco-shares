from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.core.enums import MeetingPhase, UserRole, PageKey
from app.core.exceptions import NotFoundError
from app.models.meeting_model import Meeting
from app.repositories import meeting_repository, page_content_repository
from app.schemas.meeting import MeetingDetailOut, MeetingListItem

MANAGEMENT_ROLES = {UserRole.MANAGER, UserRole.ADMIN}


def _last_call(meeting):
    return max((c.starts_at for c in meeting.calls), default=None)


class MeetingService:
    def get_current_meeting(db: Session) -> Meeting:
    meeting = meeting_repository.find_current(db, datetime.now(UTC))
    if meeting is not None:
        return meeting
    no_active_meeting_content = page_content_repository.find_by_page_key(db, PageKey.NO_ACTIVE_MEETING)
    message = no_active_meeting_content.body if no_active_meeting_content else NO_ACTIVE_MEETING_MESSAGE
    raise NotFoundError(message)

    def list_meetings(self, user, phase: MeetingPhase | None) -> list[MeetingListItem]:
        can_manage = user.role in MANAGEMENT_ROLES
        items = []
        for m in self.repo.list_all():
            p = compute_phase(m)
            if p == MeetingPhase.DRAFT and not can_manage:
                continue  # borradores solo para manager y admin
            if phase and p != phase:
                continue
            items.append(MeetingListItem(id=m.id, title=m.title, phase=p,
                                         last_call_at=_last_call(m)))
        far_past = datetime.min.replace(tzinfo=MADRID)
        items.sort(key=lambda i: i.last_call_at or far_past, reverse=True)
        return items

    def get_meeting(self, user, meeting_id: int) -> MeetingDetailOut:
        m = self.repo.get_with_relations(meeting_id)
        if m is None:
            raise NotFoundError("Junta no encontrada")
        p = compute_phase(m)
        if p == MeetingPhase.DRAFT and user.role not in MANAGEMENT_ROLES:
            raise NotFoundError("Junta no encontrada")
        return MeetingDetailOut(
            id=m.id, title=m.title, phase=p, last_call_at=_last_call(m),
            legal_terms=m.legal_terms, calls=m.calls,
            documents=sorted(m.documents, key=lambda d: d.created_at),
        )



