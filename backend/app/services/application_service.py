
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.application import (
    Application,
    APPLICATION_STATUSES,
)
from app.models.application_log import ApplicationLog
from app.models.job import Job
from app.models.resume import Resume
from app.models.user import User
from app.services.preference_service import (
    get_or_create_default_user,
)


def utc_now():
    return datetime.now(timezone.utc)


def add_application_log(
    db: Session,
    application_id: int,
    event_type: str,
    message: str,
    old_status: str | None = None,
    new_status: str | None = None,
):
    log = ApplicationLog(
        application_id=application_id,
        event_type=event_type,
        message=message,
        old_status=old_status,
        new_status=new_status,
    )

    db.add(log)


def get_applications(db: Session):
    user = get_or_create_default_user(db)

    statement = (
        select(Application)
        .where(Application.user_id == user.id)
        .order_by(Application.created_at.desc())
    )

    return db.scalars(statement).all()


def get_application_by_id(
    db: Session,
    application_id: int,
):
    user = get_or_create_default_user(db)

    statement = select(Application).where(
        Application.id == application_id,
        Application.user_id == user.id,
    )

    return db.scalar(statement)


def get_application_logs(
    db: Session,
    application_id: int,
):
    statement = (
        select(ApplicationLog)
        .where(
            ApplicationLog.application_id == application_id
        )
        .order_by(ApplicationLog.created_at.asc())
    )

    return db.scalars(statement).all()


def create_application(
    db: Session,
    job_id: int,
    resume_id: int,
    status: str = "DISCOVERED",
    application_url: str | None = None,
    cover_letter_path: str | None = None,
):
    if status not in APPLICATION_STATUSES:
        raise ValueError("Invalid application status.")

    user = get_or_create_default_user(db)

    job = db.get(Job, job_id)

    if not job:
        raise ValueError("Job not found.")

    resume = db.get(Resume, resume_id)

    if not resume:
        raise ValueError("Resume not found.")

    existing = db.scalar(
        select(Application).where(
            Application.user_id == user.id,
            Application.job_id == job_id,
        )
    )

    if existing:
        raise ValueError(
            "An application already exists for this job and profile."
        )

    application = Application(
        user_id=user.id,
        job_id=job_id,
        resume_id=resume_id,
        status=status,
        application_url=(
            str(application_url) if application_url else None
        ),
        cover_letter_path=cover_letter_path,
    )

    try:
        db.add(application)
        db.flush()

        add_application_log(
            db=db,
            application_id=application.id,
            event_type="CREATED",
            message="Application record created.",
            new_status=status,
        )

        if status == "SUBMITTED":
            application.submitted_at = utc_now()

            add_application_log(
                db=db,
                application_id=application.id,
                event_type="SUBMITTED",
                message="Application marked as submitted.",
                new_status="SUBMITTED",
            )

        db.commit()
        db.refresh(application)

        return application

    except IntegrityError as exc:
        db.rollback()

        raise ValueError(
            "An application already exists for this job and profile."
        ) from exc

    except Exception:
        db.rollback()
        raise


def update_application(
    db: Session,
    application_id: int,
    update_data: dict,
):
    application = get_application_by_id(
        db,
        application_id,
    )

    if not application:
        raise ValueError("Application not found.")

    old_status = application.status
    new_status = update_data.get("status", old_status)

    if new_status not in APPLICATION_STATUSES:
        raise ValueError("Invalid application status.")

    if (
        old_status == "SUBMITTED"
        and new_status == "SUBMITTED"
    ):
        raise ValueError(
            "This application has already been submitted."
        )

    if (
        old_status == "SUBMITTED"
        and new_status != "SUBMITTED"
    ):
        raise ValueError(
            "A submitted application cannot be moved back to an earlier status."
        )

    if "resume_id" in update_data:
        resume = db.get(Resume, update_data["resume_id"])

        if not resume:
            raise ValueError("Resume not found.")

    try:
        for field, value in update_data.items():
            if field == "application_url" and value is not None:
                value = str(value)

            setattr(application, field, value)

        application.updated_at = utc_now()

        if new_status != old_status:
            if new_status == "SUBMITTED":
                application.submitted_at = utc_now()

                add_application_log(
                    db=db,
                    application_id=application.id,
                    event_type="SUBMITTED",
                    message="Application marked as submitted.",
                    old_status=old_status,
                    new_status=new_status,
                )
            else:
                event_type = (
                    "ERROR" if new_status == "FAILED"
                    else "STATUS_CHANGED"
                )

                message = (
                    "Application process failed."
                    if new_status == "FAILED"
                    else f"Application status changed from {old_status} to {new_status}."
                )

                add_application_log(
                    db=db,
                    application_id=application.id,
                    event_type=event_type,
                    message=message,
                    old_status=old_status,
                    new_status=new_status,
                )

        if "last_checked_at" in update_data:
            add_application_log(
                db=db,
                application_id=application.id,
                event_type="UPDATED",
                message="Application tracking information updated.",
                old_status=old_status,
                new_status=new_status,
            )

        db.commit()
        db.refresh(application)

        return application

    except Exception:
        db.rollback()
        raise
