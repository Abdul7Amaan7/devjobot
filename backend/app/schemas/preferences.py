
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class PreferenceUpdate(BaseModel):
    target_job_titles: list[str] = Field(default_factory=list)

    preferred_locations: list[str] = Field(default_factory=list)

    minimum_salary: int | None = Field(
        default=None,
        ge=0
    )

    salary_currency: str = Field(
        default="INR",
        min_length=3,
        max_length=10
    )

    salary_period: Literal["annual", "monthly"] = "annual"

    experience_level: str | None = Field(
        default=None,
        max_length=50
    )

    preferred_technologies: list[str] = Field(
        default_factory=list
    )

    employment_types: list[str] = Field(
        default_factory=list
    )

    remote_preference: Literal[
        "remote",
        "hybrid",
        "onsite",
        "any"
    ] = "any"


class PreferenceResponse(PreferenceUpdate):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    updated_at: datetime
 