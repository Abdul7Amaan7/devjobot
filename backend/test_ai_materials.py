
import asyncio
import json

from app.services.ai_material_service import (
    generate_application_materials,
)


async def main():
    resume_text = """
    Name: Abdul

    Professional Summary:
    Web Developer with 2 years of experience.

    Technical Skills:
    Python, JavaScript, React, MySQL, FastAPI, HTML, CSS.

    Experience:
    Web Developer.
    Worked on web application development and database integration.
    """

    job_description = """
    Position: Python Backend Developer

    Required Skills:
    - Python
    - FastAPI
    - PostgreSQL
    - REST API development
    - 2 years of backend development experience.
    """

    ai_analysis = {
        "required_skills": [
            "Python",
            "FastAPI",
            "PostgreSQL",
            "REST APIs",
        ],
        "matching_skills": [
            "Python",
            "FastAPI",
        ],
        "missing_skills": [
            "PostgreSQL",
            "REST APIs",
        ],
        "relevant_experience": [
            "2 years of web development experience",
        ],
        "eligibility_concerns": [
            "Specific backend development experience is not established.",
        ],
        "explanation": (
            "The candidate has relevant Python and FastAPI skills, "
            "but some required skills are not established."
        ),
    }

    print("Generating application materials...")

    result = await generate_application_materials(
        resume_text=resume_text,
        job_description=job_description,
        ai_analysis=ai_analysis,
        writing_style="professional",
    )

    print("\nGenerated Materials:\n")

    print(json.dumps(result, indent=4, ensure_ascii=False))


if __name__ == "__main__":
    asyncio.run(main())
