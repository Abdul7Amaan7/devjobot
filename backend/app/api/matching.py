
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.matching import MatchingResponse
from app.services.matching_workflow import run_job_matching


router = APIRouter(
    prefix="/api/matching",
    tags=["AI Job Matching"]
)


class MatchingRequest(BaseModel):
    resume_id: int = Field(gt=0)
    job_id: int = Field(gt=0)


@router.post(
    "/run",
    response_model=MatchingResponse
)
def match_resume_with_job(
    request: MatchingRequest,
    db: Session = Depends(get_db)
):
    try:
        return run_job_matching(
            db=db,
            resume_id=request.resume_id,
            job_id=request.job_id
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to process job matching."
        )
