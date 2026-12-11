from datetime import datetime

from pydantic import BaseModel, ConfigDict


class AuditReportRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    fiscal_year: int
    auditor_name: str
    uploaded_at: datetime
