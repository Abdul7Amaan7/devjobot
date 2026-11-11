from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database.connection import get_db
from app.schemas.job import JobCreate, JobResponse
from app.services.job_services import (
    create_job,
    get_job_by_id,
    get_jobs,
)


router = APIRouter(
    prefix="/api/jobs",
    tags=["Jobs"],
)


@router.post(
    "",
    response_model=JobResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_job(
    job_data: JobCreate,
    db: Session = Depends(get_db),
):
    try:
        return create_job(db, job_data)
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error),
        ) from error
    except IntegrityError as error:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A job with this source identifier already exists.",
        ) from error


@router.get("", response_model=list[JobResponse])
def list_jobs(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return get_jobs(db, skip=skip, limit=limit)


@router.get("/{job_id}", response_model=JobResponse)
def retrieve_job(
    job_id: int,
    db: Session = Depends(get_db),
):
    job = get_job_by_id(db, job_id)

    if job is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found.",
        )

    return job