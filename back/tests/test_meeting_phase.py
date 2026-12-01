from datetime import datetime
from types import SimpleNamespace
from zoneinfo import ZoneInfo

from app.core.enums import MeetingPhase, MeetingStatus
from app.services.meeting_service import get_meeting_phase

MADRID = ZoneInfo("Europe/Madrid")


def meeting(status, *call_dates):
    return SimpleNamespace(status=status, calls=[SimpleNamespace(starts_at=d) for d in call_dates])


def test_borrador_es_draft():
    m = meeting(MeetingStatus.DRAFT, datetime(2026, 12, 1, 10, tzinfo=MADRID))
    assert get_meeting_phase(m, datetime(2026, 12, 20, tzinfo=MADRID)) == MeetingPhase.DRAFT


def test_publicada_antes_de_su_ultima_convocatoria_es_vigente():
    m = meeting(MeetingStatus.PUBLISHED, datetime(2026, 12, 10, 10, tzinfo=MADRID))
    assert get_meeting_phase(m, datetime(2026, 12, 5, tzinfo=MADRID)) == MeetingPhase.CURRENT


def test_el_mismo_dia_sigue_vigente_hasta_las_23_59():
    m = meeting(MeetingStatus.PUBLISHED, datetime(2026, 12, 10, 10, tzinfo=MADRID))
    assert get_meeting_phase(m, datetime(2026, 12, 10, 23, 59, tzinfo=MADRID)) == MeetingPhase.CURRENT


def test_al_dia_siguiente_pasa_a_historica():
    m = meeting(MeetingStatus.PUBLISHED, datetime(2026, 12, 10, 10, tzinfo=MADRID))
    assert get_meeting_phase(m, datetime(2026, 12, 11, 0, 0, tzinfo=MADRID)) == MeetingPhase.HISTORIC


def test_usa_la_ultima_convocatoria():
    m = meeting(
        MeetingStatus.PUBLISHED,
        datetime(2026, 12, 1, 10, tzinfo=MADRID),
        datetime(2026, 12, 15, 10, tzinfo=MADRID),
    )
    assert get_meeting_phase(m, datetime(2026, 12, 10, tzinfo=MADRID)) == MeetingPhase.CURRENT


def test_usa_hora_de_madrid_no_utc():
    m = meeting(MeetingStatus.PUBLISHED, datetime(2026, 12, 10, 10, tzinfo=MADRID))
    now_utc = datetime(2026, 12, 10, 22, 30, tzinfo=ZoneInfo("UTC"))
    assert get_meeting_phase(m, now_utc) == MeetingPhase.CURRENT