
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, HttpUrl


ApplicationStatus = Literal[
    "DISCOVERED",
    "ANALYZED",
    "SHORTLISTED",
    "READY_FOR_REVIEW",
    "SUBMISSION_IN_PROGRESS",
    "SUBMITTED",
    "INTERVIEW",
    "REJECTED",
    "FAILED",
]


class ApplicationCreate(BaseModel):
    job_id: int = Field(gt=0)
    resume_id: int = Field(gt=0)

    status: ApplicationStatus = "DISCOVERED"

    application_url: HttpUrl | None = None
    cover_letter_path: str | None = Field(
        default=None,
        max_length=2048,
    )


class ApplicationUpdate(BaseModel):
    status: ApplicationStatus | None = None

    resume_id: int | None = Field(
        default=None,
        gt=0,
    )

    application_url: HttpUrl | None = None

    cover_letter_path: str | None = Field(
        default=None,
        max_length=2048,
    )

    last_checked_at: datetime | None = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    job_id: int
    resume_id: int
    status: ApplicationStatus
    application_url: str | None
    cover_letter_path: str | None
    submitted_at: datetime | None
    last_checked_at: datetime | None
    created_at: datetime
    updated_at: datetime


class ApplicationLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    application_id: int
    event_type: str
    message: str
    old_status: str | None
    new_status: str | None
    created_at: datetime


class ApplicationDetailResponse(ApplicationResponse):
    logs: list[ApplicationLogResponse] = []
