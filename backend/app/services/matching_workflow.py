
from sqlalchemy.orm import Session

from app.models.job import Job
from app.models.resume import Resume
from app.models.match_result import MatchResult

from app.services.matching_service import calculate_similarity
from app.services.ai_analysis_service import analyze_job_match


def run_job_matching(
    db: Session,
    resume_id: int,
    job_id: int
) -> MatchResult:

    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id)
        .first()
    )

    if not resume:
        raise ValueError("Resume not found.")

    job = (
        db.query(Job)
        .filter(Job.id == job_id)
        .first()
    )

    if not job:
        raise ValueError("Job not found.")

    resume_text = resume.extracted_text or ""
    job_description = job.description or ""

    # Step 1: Calculate semantic similarity.
    score = calculate_similarity(
        resume_text,
        job_description
    )

    # Step 2: Perform AI analysis.
    analysis_data = None
    analysis_status = "failed"
    analysis_error = None

    try:
        analysis = analyze_job_match(
            resume_text=resume_text,
            job_description=job_description,
            job_title=job.title,
            company=job.company
        )

        analysis_data = analysis.model_dump()
        analysis_status = "completed"

    except Exception as error:
        analysis_error = str(error)[:1000]

    # Step 3: Save both results separately.
    result = MatchResult(
        resume_id=resume_id,
        job_id=job_id,
        semantic_similarity_score=score,
        ai_analysis=analysis_data,
        ai_analysis_status=analysis_status,
        ai_analysis_error=analysis_error
    )

    db.add(result)
    db.commit()
    db.refresh(result)

    return result
