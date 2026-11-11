from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.job import Job
from app.schemas.job import JobCreate


def get_job_by_external_id(
    db: Session,
    source: str,
    external_id: str
):
    return (
        db.query(Job)
        .filter(
            Job.source == source,
            Job.external_id == external_id
        )
        .first()
    )


def create_job(db: Session, job_data: JobCreate) -> Job:
    existing_job = db.scalar(
        select(Job).where(
            Job.source == job_data.source,
            Job.external_id == job_data.external_id,
        )
    )

    if existing_job:
        raise ValueError("This job already exists.")

    job = Job(**job_data.model_dump())

    db.add(job)
    db.commit()
    db.refresh(job)

    return job


def get_jobs(
    db: Session,
    skip: int = 0,
    limit: int = 20,
) -> list[Job]:
    statement = (
        select(Job)
        .order_by(Job.created_at.desc())
        .offset(skip)
        .limit(limit)
    )

    return list(db.scalars(statement).all())


def get_job_by_id(db: Session, job_id: int) -> Job | None:
    return db.get(Job, job_id)