from pydantic import BaseModel, ConfigDict, Field


class JobCreate(BaseModel):
    external_id: str = Field(min_length=1, max_length=255)
    source: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=1, max_length=255)
    company: str = Field(min_length=1, max_length=255)
    location: str | None = Field(default=None, max_length=255)
    description: str = Field(min_length=1)
    job_url: str = Field(min_length=1, max_length=2048)


class JobResponse(JobCreate):
    id: int

    model_config = ConfigDict(from_attributes=True)