from pydantic import BaseModel, AwareDatetime, ConfigDict, Field, field_validator
from datetime import datetime, timezone


class Schedule(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=3000)
    scheduled_at: AwareDatetime
    duration_minutes: int = Field(ge=1, le=1440)

    @field_validator("scheduled_at")
    @classmethod
    def future(cls, value):
        if value <= datetime.now(timezone.utc):
            raise ValueError("Choose a future time")
        return value
