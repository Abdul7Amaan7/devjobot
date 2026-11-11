
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class JobAnalysis(BaseModel):
    required_skills: list[str] = Field(default_factory=list)

    preferred_skills: list[str] = Field(default_factory=list)

    required_experience: str = "Not specified"

    relevant_resume_evidence: list[str] = Field(
        default_factory=list
    )

    missing_skills: list[str] = Field(default_factory=list)

    eligibility_concerns: list[str] = Field(
        default_factory=list
    )

    suitability_reasons: list[str] = Field(
        default_factory=list
    )

    overall_assessment: str


class MatchingResponse(BaseModel):
    id: int
    resume_id: int
    job_id: int

    semantic_similarity_score: float

    ai_analysis: JobAnalysis | None = None

    ai_analysis_status: Literal[
        "completed",
        "failed"
    ]

    ai_analysis_error: str | None = None

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
