
from pydantic import BaseModel, Field


class ApplicationProfileInput(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: str = Field(min_length=5, max_length=255)
    phone: str = Field(min_length=5, max_length=30)
    location: str = Field(min_length=2, max_length=150)
    linkedin_url: str = Field(default="", max_length=500)


class PrepareApplicationRequest(BaseModel):
    profile: ApplicationProfileInput


class SubmitApprovalRequest(BaseModel):
    approved: bool
