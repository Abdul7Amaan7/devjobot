
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.schemas.job import JobCreate
from app.services.job_services import (
    create_job,
    get_job_by_external_id
)
from app.services.job_discovery.first_source import (
    ArbeitnowJobSource
)


def run_discovery(db: Session) -> dict:

    summary = {
        "source": "arbeitnow",
        "total_fetched": 0,
        "new_jobs": 0,
        "duplicates": 0,
        "invalid_jobs": 0,
        "failed_jobs": 0,
        "errors": []
    }

    source = ArbeitnowJobSource()

    # Step 1: Fetch jobs from the external source.
    try:
        discovered_jobs = source.fetch_jobs()
        summary["total_fetched"] = len(discovered_jobs)

    except Exception as error:
        summary["errors"].append({
            "stage": "fetch",
            "message": str(error)
        })

        return summary

    # Step 2: Process each discovered job separately.
    for raw_job in discovered_jobs:

        # Step 3: Validate and normalize the record.
        try:
            job_data = JobCreate.model_validate(raw_job)

        except ValidationError as error:
            summary["invalid_jobs"] += 1

            summary["errors"].append({
                "stage": "validation",
                "external_id": raw_job.get("external_id"),
                "message": error.errors(
                    include_context=False,
                    include_url=False
                )
            })

            continue

        # Step 4: Check whether the job already exists.
        try:
            existing_job = get_job_by_external_id(
                db,
                job_data.source,
                job_data.external_id
            )

            if existing_job:
                summary["duplicates"] += 1
                continue

            # Step 5: Save the new job.
            create_job(db, job_data)

            summary["new_jobs"] += 1

        except IntegrityError:
            db.rollback()

            # Another request may have inserted this job
            # between our duplicate check and insert.
            existing_job = get_job_by_external_id(
                db,
                job_data.source,
                job_data.external_id
            )

            if existing_job:
                summary["duplicates"] += 1
            else:
                summary["failed_jobs"] += 1
                summary["errors"].append({
                    "stage": "database",
                    "external_id": job_data.external_id,
                    "message": "Database integrity error."
                })

        except SQLAlchemyError as error:
            db.rollback()

            summary["failed_jobs"] += 1

            summary["errors"].append({
                "stage": "database",
                "external_id": job_data.external_id,
                "message": str(error)
            })

        except Exception as error:
            db.rollback()

            summary["failed_jobs"] += 1

            summary["errors"].append({
                "stage": "processing",
                "external_id": job_data.external_id,
                "message": str(error)
            })

    return summary
