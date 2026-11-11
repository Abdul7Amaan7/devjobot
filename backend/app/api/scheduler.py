
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.scheduled_task_run import ScheduledTaskRun
from app.services.scheduler_service import (
    get_scheduler_status,
)
from app.services.scheduled_pipeline import (
    run_daily_job_pipeline,
)


router = APIRouter(
    prefix="/api/scheduler",
    tags=["Job Scheduler"],
)


@router.get("/status")
def scheduler_status():
    return get_scheduler_status()


@router.post("/run-now")
def run_now():
    try:
        result = run_daily_job_pipeline()

        return {
            "success": True,
            "message": "Job discovery and matching completed.",
            "result": result,
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Scheduled pipeline failed: {str(error)}",
        )


@router.get("/runs")
def get_scheduler_runs(
    db: Session = Depends(get_db),
):
    runs = db.scalars(
        select(ScheduledTaskRun)
        .order_by(ScheduledTaskRun.started_at.desc())
        .limit(30)
    ).all()

    return [
        {
            "id": run.id,
            "task_name": run.task_name,
            "status": run.status,
            "started_at": run.started_at,
            "finished_at": run.finished_at,
            "discovery_summary": run.discovery_summary,
            "jobs_analyzed": run.jobs_analyzed,
            "jobs_shortlisted": run.jobs_shortlisted,
            "jobs_skipped": run.jobs_skipped,
            "error_message": run.error_message,
        }
        for run in runs
    ]
