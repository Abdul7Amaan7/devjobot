
import logging
import os

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import SessionLocal
from app.models.application import Application
from app.models.application_log import ApplicationLog
from app.models.job import Job
from app.models.match_result import MatchResult
from app.models.resume import Resume
from app.models.scheduled_task_run import ScheduledTaskRun

from app.services.job_discovery.discovery_service import run_discovery
from app.services.matching_workflow import run_job_matching
from app.services.preference_service import (
    get_default_user,
    get_preferences,
)


logger = logging.getLogger(__name__)

MIN_MATCH_SCORE = float(
    os.getenv("MIN_MATCH_SCORE", "65")
)


def normalize_analysis(analysis):
    if hasattr(analysis, "model_dump"):
        return analysis.model_dump()

    if isinstance(analysis, dict):
        return analysis

    return {}


def matches_preferences(job: Job, preferences) -> tuple[bool, str]:
    if preferences is None:
        return True, "No preferences configured."

    target_titles = getattr(
        preferences,
        "target_job_titles",
        None,
    ) or []

    preferred_locations = getattr(
        preferences,
        "preferred_locations",
        None,
    ) or []

    if target_titles:
        job_title = (job.title or "").lower()

        title_matches = any(
            title.lower() in job_title
            or job_title in title.lower()
            for title in target_titles
        )

        if not title_matches:
            return False, "Job title does not match target titles."

    if preferred_locations:
        job_location = (job.location or "").lower()

        location_matches = any(
            location.lower() in job_location
            or job_location in location.lower()
            or (
                location.lower() == "remote"
                and "remote" in job_location
            )
            for location in preferred_locations
        )

        if not location_matches:
            return False, "Job location does not match preferences."

    return True, "Job preferences matched."


def get_existing_match(
    db: Session,
    resume_id: int,
    job_id: int,
):
    return db.scalar(
        select(MatchResult)
        .where(
            MatchResult.resume_id == resume_id,
            MatchResult.job_id == job_id,
        )
        .order_by(MatchResult.created_at.desc())
    )


def get_existing_application(
    db: Session,
    user_id: int,
    job_id: int,
):
    return db.scalar(
        select(Application).where(
            Application.user_id == user_id,
            Application.job_id == job_id,
        )
    )


def add_application_log(
    db: Session,
    application_id: int,
    message: str,
):
    db.add(
        ApplicationLog(
            application_id=application_id,
            event_type="CREATED",
            message=message,
            old_status=None,
            new_status="SHORTLISTED",
        )
    )


def process_job(
    db: Session,
    user_id: int,
    resume: Resume,
    job: Job,
    preferences,
) -> str:

    existing_application = get_existing_application(
        db,
        user_id,
        job.id,
    )

    if existing_application:
        return "skipped"

    preference_ok, preference_message = matches_preferences(
        job,
        preferences,
    )

    if not preference_ok:
        logger.info(
            "Job %s skipped: %s",
            job.id,
            preference_message,
        )
        return "skipped"

    match_result = get_existing_match(
        db,
        resume.id,
        job.id,
    )

    if match_result is None:
        match_result = run_job_matching(
            db=db,
            resume_id=resume.id,
            job_id=job.id,
        )

    if match_result is None:
        return "skipped"

    if match_result.semantic_similarity_score < MIN_MATCH_SCORE:
        return "analyzed_skipped"

    if match_result.ai_analysis_status != "completed":
        return "analyzed_skipped"

    analysis = normalize_analysis(
        match_result.ai_analysis
    )

    eligibility_concerns = analysis.get(
        "eligibility_concerns",
        [],
    )

    if not isinstance(eligibility_concerns, list):
        return "analyzed_skipped"

    if eligibility_concerns:
        return "analyzed_skipped"

    application = Application(
        user_id=user_id,
        job_id=job.id,
        resume_id=resume.id,
        status="SHORTLISTED",
        application_url=job.job_url,
    )

    db.add(application)
    db.flush()

    add_application_log(
        db=db,
        application_id=application.id,
        message=(
            "Automatically shortlisted by scheduled job discovery. "
            f"Semantic match score: "
            f"{match_result.semantic_similarity_score}%."
        ),
    )

    db.commit()

    return "shortlisted"


def run_daily_job_pipeline() -> dict:
    db = SessionLocal()

    run_record = ScheduledTaskRun(
        task_name="daily_job_discovery",
        status="RUNNING",
        started_at=datetime.now(timezone.utc),
    )

    db.add(run_record)
    db.commit()
    db.refresh(run_record)

    summary = {
        "discovery": {},
        "jobs_analyzed": 0,
        "jobs_shortlisted": 0,
        "jobs_skipped": 0,
        "errors": [],
    }

    try:
        logger.info("Starting daily job discovery.")

        discovery_summary = run_discovery(db)

        summary["discovery"] = discovery_summary

        user = get_default_user(db)

        preferences = get_preferences(db)

        resume = db.scalar(
            select(Resume).order_by(
                Resume.created_at.desc()
            )
        )

        if resume is None:
            raise RuntimeError(
                "No resume found. Upload a resume before running discovery."
            )

        jobs = db.scalars(
            select(Job).order_by(Job.created_at.desc())
        ).all()

        for job in jobs:
            try:
                result = process_job(
                    db=db,
                    user_id=user.id,
                    resume=resume,
                    job=job,
                    preferences=preferences,
                )

                if result == "shortlisted":
                    summary["jobs_analyzed"] += 1
                    summary["jobs_shortlisted"] += 1

                elif result == "analyzed_skipped":
                    summary["jobs_analyzed"] += 1
                    summary["jobs_skipped"] += 1

                else:
                    summary["jobs_skipped"] += 1

            except Exception as error:
                db.rollback()

                error_message = (
                    f"Job ID {job.id}: "
                    f"{type(error).__name__}: {str(error)}"
                )

                logger.exception(
                    "Scheduled matching failed for job %s",
                    job.id,
                )

                summary["errors"].append(error_message)
                summary["jobs_skipped"] += 1

        run_record = db.get(
            ScheduledTaskRun,
            run_record.id,
        )

        run_record.status = "COMPLETED"
        run_record.finished_at = datetime.now(timezone.utc)
        run_record.discovery_summary = summary["discovery"]
        run_record.jobs_analyzed = summary["jobs_analyzed"]
        run_record.jobs_shortlisted = summary["jobs_shortlisted"]
        run_record.jobs_skipped = summary["jobs_skipped"]

        if summary["errors"]:
            run_record.error_message = "\n".join(
                summary["errors"]
            )

        db.commit()

        logger.info(
            "Daily job discovery completed: %s",
            summary,
        )

        return summary

    except Exception as error:
        db.rollback()

        logger.exception("Daily job discovery failed.")

        failed_run = db.get(
            ScheduledTaskRun,
            run_record.id,
        )

        if failed_run is not None:
            failed_run.status = "FAILED"
            failed_run.finished_at = datetime.now(timezone.utc)
            failed_run.discovery_summary = summary["discovery"]
            failed_run.jobs_analyzed = summary["jobs_analyzed"]
            failed_run.jobs_shortlisted = summary["jobs_shortlisted"]
            failed_run.jobs_skipped = summary["jobs_skipped"]
            failed_run.error_message = (
                f"{type(error).__name__}: {str(error)}"
            )

            db.commit()

        raise

    finally:
        db.close()
