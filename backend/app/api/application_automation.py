
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db, PROJECT_ROOT
from app.models.application import Application
from app.models.application_log import ApplicationLog
from app.models.job import Job
from app.models.resume import Resume
from app.schemas.automation import (
    PrepareApplicationRequest,
    SubmitApprovalRequest,
)
from app.services.playwright_service import playwright_service
import logging

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/applications",
    tags=["Application Automation"],
)


UPLOAD_DIRECTORY = (
    PROJECT_ROOT / "uploads" / "resumes"
).resolve()


def add_log(
    db: Session,
    application_id: int,
    event_type: str,
    message: str,
    old_status: str | None = None,
    new_status: str | None = None,
):
    db.add(
        ApplicationLog(
            application_id=application_id,
            event_type=event_type,
            message=message,
            old_status=old_status,
            new_status=new_status,
        )
    )


def set_application_status(
    db: Session,
    application: Application,
    new_status: str,
    event_type: str,
    message: str,
):
    old_status = application.status

    application.status = new_status

    add_log(
        db=db,
        application_id=application.id,
        event_type=event_type,
        message=message,
        old_status=old_status,
        new_status=new_status,
    )

    db.commit()
    db.refresh(application)


def get_application_and_resume(
    db: Session,
    application_id: int,
):
    application = db.get(Application, application_id)

    if application is None:
        raise HTTPException(
            status_code=404,
            detail="Application not found.",
        )

    if application.status in ["SUBMITTED", "REJECTED"]:
        raise HTTPException(
            status_code=400,
            detail="This application cannot be automated again.",
        )

    job = db.get(Job, application.job_id)

    if job is None:
        raise HTTPException(
            status_code=404,
            detail="Associated job not found.",
        )

    resume = db.get(Resume, application.resume_id)

    if resume is None:
        raise HTTPException(
            status_code=404,
            detail="Associated resume not found.",
        )

    if not resume.file_path:
        raise HTTPException(
            status_code=400,
            detail="Resume file path is missing.",
        )

    stored_path = Path(resume.file_path)

    if stored_path.is_absolute():
        resume_path = stored_path.resolve()
    else:
        resume_path = (PROJECT_ROOT / stored_path).resolve()

    try:
        resume_path.relative_to(UPLOAD_DIRECTORY)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Resume path is outside the approved resume directory.",
        )

    if not resume_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Resume file does not exist.",
        )

    return application, job, resume, resume_path


@router.post("/{application_id}/prepare")
async def prepare_application(
    application_id: int,
    request: PrepareApplicationRequest,
    db: Session = Depends(get_db),
):
    application, job, resume, resume_path = (
        get_application_and_resume(db, application_id)
    )

    if application.status == "SUBMISSION_IN_PROGRESS":
        raise HTTPException(
            status_code=409,
            detail="Application submission is already in progress.",
        )

    profile = request.profile.model_dump()

    try:
        preview = await playwright_service.prepare_application(
            application_id=application.id,
            profile=profile,
            resume_path=resume_path,
        )

        application.application_url = preview["application_url"]

        set_application_status(
            db=db,
            application=application,
            new_status="READY_FOR_REVIEW",
            event_type="APPLICATION_PREPARED",
            message="Application form filled and validated. Waiting for approval.",
        )

        return {
            "success": True,
            "test_mode": True,
            "job": {
                "id": job.id,
                "title": job.title,
                "company": job.company,
            },
            "resume": {
                "id": resume.id,
                "filename": resume.filename,
            },
            "preview": preview,
        }

    except HTTPException:
        raise

    except Exception as error:
        logger.exception(
            "Application preparation failed for application ID %s",
            application_id,
        )

        db.rollback()

        current_application = db.get(Application, application_id)

        if current_application is not None:
            set_application_status(
                db=db,
                application=current_application,
                new_status="FAILED",
                event_type="ERROR",
                message="Application preparation failed. Check the resume and local test form.",
            )

        raise HTTPException(
            status_code=500,
            detail="Application preparation failed. Check the selected resume and local test form, then try again.",
        )
@router.post("/{application_id}/approve-submit")
async def approve_and_submit_application(
    application_id: int,
    request: SubmitApprovalRequest,
    db: Session = Depends(get_db),
):
    application = db.get(Application, application_id)

    if application is None:
        raise HTTPException(
            status_code=404,
            detail="Application not found.",
        )

    if request.approved is not True:
        raise HTTPException(
            status_code=400,
            detail="User approval is required before submission.",
        )

    if application.status != "READY_FOR_REVIEW":
        raise HTTPException(
            status_code=409,
            detail="Application is not ready for approval and submission.",
        )

    set_application_status(
        db=db,
        application=application,
        new_status="SUBMISSION_IN_PROGRESS",
        event_type="SUBMISSION_APPROVED",
        message="User explicitly approved the test application submission.",
    )

    try:
        result = await playwright_service.submit_application(
            application_id=application.id,
        )

        application = db.get(Application, application_id)

        application.submitted_at = datetime.now(timezone.utc)

        set_application_status(
            db=db,
            application=application,
            new_status="SUBMITTED",
            event_type="APPLICATION_SUBMITTED",
            message=result["confirmation"],
        )

        return {
            "success": True,
            "test_mode": True,
            "result": result,
            "application_status": application.status,
        }

    except Exception:
        db.rollback()
        await playwright_service.cancel_application(application_id)

        application = db.get(Application, application_id)

        if application is not None:
            add_log(
                db=db,
                application_id=application.id,
                event_type="SUBMISSION_UNCONFIRMED",
                message="The submit attempt did not produce a verified confirmation. Verify the destination manually before any retry.",
                old_status=application.status,
                new_status=application.status,
            )
            db.commit()

        raise HTTPException(
            status_code=502,
            detail="Submission status is unconfirmed. Verify the test destination manually before retrying.",
        )


@router.post("/{application_id}/cancel-prepared")
async def cancel_prepared_application(
    application_id: int,
    db: Session = Depends(get_db),
):
    application = db.get(Application, application_id)
    if application is None:
        raise HTTPException(status_code=404, detail="Application not found.")
    if application.status != "READY_FOR_REVIEW":
        raise HTTPException(status_code=409, detail="Application has no prepared review session.")
    await playwright_service.cancel_application(application_id)
    set_application_status(
        db=db,
        application=application,
        new_status="SHORTLISTED",
        event_type="AUTOMATION_CANCELLED",
        message="Prepared test session was cancelled before approval.",
    )
    return {"success": True, "application_status": application.status}
