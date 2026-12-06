
# from sqlalchemy.orm import Session

# from app.models.job import Job
# from app.models.resume import Resume
# from app.models.match_result import MatchResult

# from app.services.matching_service import calculate_similarity
# from app.services.ai_analysis_service import analyze_job_match


# def run_job_matching(
#     db: Session,
#     resume_id: int,
#     job_id: int
# ) -> MatchResult:

#     resume = (
#         db.query(Resume)
#         .filter(Resume.id == resume_id)
#         .first()
#     )

#     if not resume:
#         raise ValueError("Resume not found.")

#     job = (
#         db.query(Job)
#         .filter(Job.id == job_id)
#         .first()
#     )

#     if not job:
#         raise ValueError("Job not found.")

#     resume_text = resume.extracted_text or ""
#     job_description = job.description or ""

#     # Step 1: Calculate semantic similarity.
#     score = calculate_similarity(
#         resume_text,
#         job_description
#     )

#     # Step 2: Perform AI analysis.
#     analysis_data = None
#     analysis_status = "failed"
#     analysis_error = None

#     try:
#         analysis = analyze_job_match(
#             resume_text=resume_text,
#             job_description=job_description,
#             job_title=job.title,
#             company=job.company
#         )

#         analysis_data = analysis.model_dump()
#         analysis_status = "completed"

#     except Exception as error:
#         analysis_error = str(error)[:1000]

#     # Step 3: Save both results separately.
#     result = MatchResult(
#         resume_id=resume_id,
#         job_id=job_id,
#         semantic_similarity_score=score,
#         ai_analysis=analysis_data,
#         ai_analysis_status=analysis_status,
#         ai_analysis_error=analysis_error
#     )

#     db.add(result)
#     db.commit()
#     db.refresh(result)

#     return result




import time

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

    start_time = time.perf_counter()

    def log(message: str):
        elapsed = time.perf_counter() - start_time
        print(
            f"[MATCHING DEBUG] {elapsed:.2f}s - {message}",
            flush=True
        )

    log("Matching workflow started.")

    # Step 1: Fetch resume.
    log("Fetching resume.")

    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id)
        .first()
    )

    if not resume:
        raise ValueError("Resume not found.")

    log("Resume fetched successfully.")

    # Step 2: Fetch job.
    log("Fetching job.")

    job = (
        db.query(Job)
        .filter(Job.id == job_id)
        .first()
    )

    if not job:
        raise ValueError("Job not found.")

    log("Job fetched successfully.")

    resume_text = resume.extracted_text or ""
    job_description = job.description or ""

    log(
        f"Resume length: {len(resume_text)} characters."
    )
    log(
        f"Job description length: {len(job_description)} characters."
    )

    # Step 3: Calculate semantic similarity.
    log("Starting semantic similarity calculation.")

    score = calculate_similarity(
        resume_text,
        job_description
    )

    log(f"Semantic similarity completed. Score: {score}")

    # Step 4: Perform Qwen AI analysis.
    analysis_data = None
    analysis_status = "failed"
    analysis_error = None

    try:
        log("Starting Qwen AI analysis.")

        analysis = analyze_job_match(
            resume_text=resume_text,
            job_description=job_description,
            job_title=job.title,
            company=job.company
        )

        log("Qwen AI analysis completed.")

        analysis_data = analysis.model_dump()
        analysis_status = "completed"

    except Exception as error:
        analysis_error = str(error)[:1000]

        log(f"Qwen AI analysis failed: {analysis_error}")

    # Step 5: Save matching result.
    log("Creating matching result.")

    result = MatchResult(
        resume_id=resume_id,
        job_id=job_id,
        semantic_similarity_score=score,
        ai_analysis=analysis_data,
        ai_analysis_status=analysis_status,
        ai_analysis_error=analysis_error
    )

    db.add(result)

    log("Committing matching result to database.")

    db.commit()
    db.refresh(result)

    log(f"Matching workflow completed. Result ID: {result.id}")

    return result

