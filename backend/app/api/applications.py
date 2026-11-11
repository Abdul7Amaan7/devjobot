
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.application import (
    ApplicationCreate,
    ApplicationUpdate,
    ApplicationResponse,
    ApplicationDetailResponse,
)
from app.services.application_service import (
    create_application,
    get_applications,
    get_application_by_id,
    get_application_logs,
    update_application,
)


router = APIRouter(
    prefix="/api/applications",
    tags=["Applications"],
)


@router.get(
    "",
    response_model=list[ApplicationResponse],
)
def list_applications(
    db: Session = Depends(get_db),
):
    return get_applications(db)


@router.post(
    "",
    response_model=ApplicationResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_application(
    application_data: ApplicationCreate,
    db: Session = Depends(get_db),
):
    try:
        return create_application(
            db=db,
            job_id=application_data.job_id,
            resume_id=application_data.resume_id,
            status=application_data.status,
            application_url=application_data.application_url,
            cover_letter_path=application_data.cover_letter_path,
        )

    except ValueError as exc:
        message = str(exc)

        if message == "Job not found." or message == "Resume not found.":
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=message,
            ) from exc

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=message,
        ) from exc


@router.get(
    "/{application_id}",
    response_model=ApplicationDetailResponse,
)
def read_application(
    application_id: int,
    db: Session = Depends(get_db),
):
    application = get_application_by_id(
        db,
        application_id,
    )

    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found.",
        )

    logs = get_application_logs(
        db,
        application_id,
    )

    return {
        **{
            column.name: getattr(application, column.name)
            for column in application.__table__.columns
        },
        "logs": logs,
    }


@router.patch(
    "/{application_id}",
    response_model=ApplicationResponse,
)
def edit_application(
    application_id: int,
    update_data: ApplicationUpdate,
    db: Session = Depends(get_db),
):
    changes = update_data.model_dump(
        exclude_unset=True,
    )

    if not changes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No update fields were provided.",
        )

    if "status" in changes and changes["status"] is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Status cannot be null.",
        )

    if "resume_id" in changes and changes["resume_id"] is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Resume ID cannot be null.",
        )

    try:
        return update_application(
            db=db,
            application_id=application_id,
            update_data=changes,
        )

    except ValueError as exc:
        message = str(exc)

        if message == "Application not found." or message == "Resume not found.":
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=message,
            ) from exc

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=message,
        ) from exc
