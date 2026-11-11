
import asyncio
import json

from app.services.ai_service import analyze_resume_and_job


async def main():
    resume_text = """
    Abdul is a Python developer.
    Skills: Python, FastAPI, MySQL, SQLAlchemy, REST APIs.
    Experience: 2 years of web development experience.
    """

    job_description = """
    We are hiring a Python Backend Developer.

    Required skills:
    - Python
    - FastAPI
    - PostgreSQL
    - REST APIs
    - 2 years of backend development experience.
    """

    print("Analyzing resume against job description...")

    result = await analyze_resume_and_job(
        resume_text=resume_text,
        job_description=job_description,
    )

    print("\nAI Analysis Result:")
    print(json.dumps(result, indent=4))


if __name__ == "__main__":
    asyncio.run(main())
