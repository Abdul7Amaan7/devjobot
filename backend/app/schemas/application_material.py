from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ApplicationAnswer(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    answer: str = Field(max_length=10000)


class ApplicationMaterialContent(BaseModel):
    tailored_resume: str = Field(min_length=1, max_length=30000)
    cover_letter: str = Field(min_length=1, max_length=15000)
    application_answers: list[ApplicationAnswer] = Field(max_length=50)
    resume_improvements: list[str] = Field(default_factory=list, max_length=50)
    writing_style: Literal["professional", "concise", "confident", "friendly"] = "professional"


class GenerateMaterialsRequest(BaseModel):
    writing_style: Literal["professional", "concise", "confident", "friendly"] = "professional"
    custom_questions: list[str] = Field(default_factory=list, max_length=20)

    @field_validator("custom_questions")
    @classmethod
    def validate_questions(cls, value: list[str]) -> list[str]:
        if any(not question.strip() or len(question) > 1000 for question in value):
            raise ValueError("Custom questions must contain 1 to 1000 characters.")
        return [question.strip() for question in value]


class ApplicationMaterialResponse(ApplicationMaterialContent):
    model_config = ConfigDict(from_attributes=True)

    id: int
    application_id: int
    version: int
    created_at: datetime
