
from app.services.matching_service import calculate_similarity


resume_text = """
Python developer with experience in Python, FastAPI,
REST APIs, React, MySQL and machine learning.
Developed backend applications and REST APIs.
"""

job_description = """
We are hiring a Python developer with experience in
Python, FastAPI, REST API development and SQL databases.
React knowledge is an advantage.
"""

score = calculate_similarity(
    resume_text,
    job_description
)

print("Resume similarity score:", score, "%")
