from pathlib import Path

from app.database.connection import PROJECT_ROOT
from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
    status,
)
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.resume import Resume
from app.schemas.resume import (
    ResumeResponse,
    ResumeListResponse,
)
from app.services.resume_service import save_resume


router = APIRouter(
    prefix="/api/resumes",
    tags=["Resumes"],
)


@router.post(
    "/upload",
    response_model=ResumeResponse,
    status_code=status.HTTP_201_CREATED,
)
def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):

    try:

        resume = save_resume(
            db=db,
            file=file,
        )

        return resume

    except ValueError as error:

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error

    except Exception as error:

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to process resume.",
        ) from error

    finally:
        file.file.close()


@router.get(
    "",
    response_model=list[ResumeListResponse],
)
def get_all_resumes(
    db: Session = Depends(get_db),
):

    statement = (
        select(Resume)
        .order_by(Resume.created_at.desc())
    )

    resumes = db.scalars(statement).all()

    return resumes


@router.get(
    "/{resume_id}",
    response_model=ResumeResponse,
)
def get_resume(
    resume_id: int,
    db: Session = Depends(get_db),
):

    resume = db.get(
        Resume,
        resume_id,
    )

    if not resume:

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found.",
        )

    return resume


@router.delete(
    "/{resume_id}",
    status_code=status.HTTP_200_OK,
)
def delete_resume(
    resume_id: int,
    db: Session = Depends(get_db),
):

    resume = db.get(
        Resume,
        resume_id,
    )

    if not resume:

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found.",
        )

    file_path = (
        Path(PROJECT_ROOT) / resume.file_path
    )

    if file_path.exists():
        file_path.unlink()

    db.delete(resume)
    db.commit()

    return {
        "message": "Resume deleted successfully."
    }
