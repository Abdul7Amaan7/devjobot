
import logging

from pathlib import Path

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from filelock import FileLock, Timeout

from app.database.connection import PROJECT_ROOT
from app.services.scheduled_pipeline import run_daily_job_pipeline


logger = logging.getLogger(__name__)

scheduler = None
scheduler_lock = None
lock_file = PROJECT_ROOT / "data" / "scheduler.lock"


def start_scheduler():
    global scheduler, scheduler_lock

    if scheduler is not None and scheduler.running:
        return

    lock_file.parent.mkdir(parents=True, exist_ok=True)

    scheduler_lock = FileLock(str(lock_file))

    try:
        scheduler_lock.acquire(timeout=0)

    except Timeout:
        logger.warning(
            "Another backend process already owns the scheduler."
        )
        scheduler_lock = None
        return

    try:
        scheduler = BackgroundScheduler(
            timezone="Asia/Kolkata"
        )

        scheduler.add_job(
            func=run_daily_job_pipeline,
            trigger=CronTrigger(
                hour=9,
                minute=0,
                timezone="Asia/Kolkata",
            ),
            id="daily_job_discovery",
            name="Daily Job Discovery and Matching",
            replace_existing=True,
            max_instances=1,
            coalesce=True,
            misfire_grace_time=3600,
        )

        scheduler.start()

        logger.info(
            "Daily job scheduler started. Next run: %s",
            scheduler.get_job("daily_job_discovery").next_run_time,
        )

    except Exception:
        logger.exception("Could not start the scheduler.")

        if scheduler_lock is not None:
            scheduler_lock.release()
            scheduler_lock = None

        scheduler = None
        raise


def stop_scheduler():
    global scheduler, scheduler_lock

    if scheduler is not None and scheduler.running:
        scheduler.shutdown(wait=False)

    scheduler = None

    if scheduler_lock is not None:
        scheduler_lock.release()
        scheduler_lock = None

    logger.info("Daily job scheduler stopped.")


def get_scheduler_status():
    if scheduler is None or not scheduler.running:
        return {
            "running": False,
            "next_run": None,
        }

    job = scheduler.get_job("daily_job_discovery")

    return {
        "running": True,
        "next_run": (
            job.next_run_time.isoformat()
            if job and job.next_run_time
            else None
        ),
        "timezone": "Asia/Kolkata",
    }
