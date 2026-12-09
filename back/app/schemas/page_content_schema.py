from pydantic import BaseModel, ConfigDict


class PageTextRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    title: str
    body: str
