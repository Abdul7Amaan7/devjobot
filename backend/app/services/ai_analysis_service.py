
import json
import os

import httpx

from app.schemas.matching import JobAnalysis


# --------------------------------------------------
# Ollama configuration
# --------------------------------------------------

OLLAMA_URL = os.getenv(
    "OLLAMA_URL",
    "http://localhost:11434"
).rstrip("/")

OLLAMA_MODEL = os.getenv(
    "OLLAMA_MODEL",
    "qwen2.5:7b"
)

OLLAMA_TIMEOUT = float(
    os.getenv("OLLAMA_TIMEOUT", "180")
)


# --------------------------------------------------
# Generate strict JSON schema
# --------------------------------------------------

def get_job_analysis_schema() -> dict:
    schema = JobAnalysis.model_json_schema()

    schema["required"] = list(
        schema["properties"].keys()
    )

    schema["additionalProperties"] = False

    return schema


# --------------------------------------------------
# Build evidence-based recruitment prompt
# --------------------------------------------------

def build_analysis_prompt(
    resume_text: str,
    job_description: str,
    job_title: str,
    company: str
) -> str:

    return f"""
You are a strict, evidence-based technical recruiter.

Compare the candidate's resume against the job description.

Return ONLY a valid JSON object matching the supplied schema.
Every field is mandatory.

IMPORTANT EVALUATION PRINCIPLES:

1. The resume is the only source of candidate information.
2. The job description is the only source of job requirements.
3. Never invent candidate skills, experience, achievements,
   interests, qualifications, or personal preferences.
4. Never treat assumptions as confirmed facts.
5. Do not exaggerate the candidate's suitability.
6. Do not confuse missing evidence with confirmed lack of ability.
7. Be specific, objective, and concise.

SKILL CLASSIFICATION:

For every required skill:

- Check whether the resume explicitly demonstrates the skill.
- Recognize clear equivalent technologies only when justified.
- Do not treat similar technologies as identical.
- React is not Flutter.
- Redux is not Bloc.
- MongoDB is not PostgreSQL.
- JavaScript is not automatically TypeScript.
- General backend experience does not prove experience with
  event-driven architecture.
- General development experience does not prove CI/CD experience.

A skill should be considered supported only when the resume
contains relevant evidence.

FIELD INSTRUCTIONS:

1. required_skills

List only skills and competencies explicitly required by
the employer.

Include technical skills, frameworks, tools, languages,
architectural concepts, and mandatory competencies.

Do not include optional or preferred skills.

2. preferred_skills

List skills explicitly described as preferred, optional,
desirable, or advantageous.

Do not classify preferred skills as mandatory.

3. required_experience

Extract the actual professional experience requirement.

Examples:
- 2+ years of professional software development.
- 3-5 years of full-stack development.
- Senior-level engineering experience.

Never interpret the following as professional experience:
- Weekly working hours.
- Working days.
- Office attendance.
- Employment duration.
- Contract duration.

If no professional experience requirement is specified,
return "Not specified".

4. relevant_resume_evidence

Provide concrete evidence from the resume.

For every item:
- Include an exact phrase or short quotation from the resume.
- Identify the relevant technology, project, responsibility,
  or achievement.
- Do not invent achievements or responsibilities.
- Do not write generic statements.

Good example:
"Developed REST APIs using Node.js and Express.js."

Bad example:
"Delivered complex enterprise applications."

Only include evidence that actually appears in the resume.

5. missing_skills

Compare required skills against the resume.

Include each required skill for which sufficient evidence
cannot be found.

Important:
- Missing evidence does not mean confirmed lack of ability.
- Do not include preferred skills.
- Do not omit a required skill simply because another
  technology is similar.
- Do not claim that the candidate cannot use a technology.
- Use the exact skill name from the job description.

6. eligibility_concerns

Identify genuine eligibility requirements that need attention.

Check:
- Mandatory language proficiency.
- Work authorization requirements.
- Mandatory qualifications.
- Required professional experience.
- Mandatory location or relocation requirements.
- Required office attendance.
- Explicit working-hour or availability requirements.

Use these rules:

A. Only report requirements explicitly stated in the job
   description.

B. If the resume confirms that the candidate does not meet
   a requirement, describe the mismatch.

C. If the resume does not provide enough information,
   describe it as "Needs confirmation".

D. Never assume the candidate is unwilling to relocate.

E. Never assume the candidate lacks work authorization.

F. Never assume the candidate is unavailable for a schedule.

G. Never assume the candidate has or lacks language proficiency.

H. Do not flag ordinary working hours as a concern unless
   the employer states a specific availability requirement
   that needs verification.

I. Do not invent a location, qualification, or personal
   circumstance.

If there are no meaningful concerns to report, return [].

7. suitability_reasons

Provide specific reasons why the candidate may be suitable.

Each reason must:
- Be supported by actual resume evidence.
- Connect a candidate skill or project to a job requirement.
- Explain the relevance of that experience.

Do not use generic claims such as:
- Strong technical skills.
- Excellent full-stack background.
- Interest in healthcare technology.
- Willingness to relocate.
- Desire to join a fast-growing company.

These statements must not appear unless supported by
the supplied information.

8. overall_assessment

Provide an honest and balanced assessment.

Evaluate:
- Required skill coverage.
- Missing mandatory skills.
- Relevant professional experience.
- Relevant projects.
- Technical strengths.
- Domain experience.
- Eligibility requirements.

Assessment rules:

- Do not call someone a strong fit when several mandatory
  technical skills lack evidence.
- Do not confuse general full-stack experience with experience
  in every framework required by the employer.
- Explicitly mention the most important technical gaps.
- Explain where the candidate has relevant transferable skills.
- Distinguish between confirmed mismatches and unknown information.
- Do not claim the candidate is eligible or ineligible without
  sufficient evidence.

CONSISTENCY CHECK:

Before returning the JSON:

1. Check that every required skill has been considered.
2. Check that unsupported required skills appear in missing_skills.
3. Check that preferred skills are not listed as missing mandatory skills.
4. Check that relevant_resume_evidence is supported by the resume.
5. Check that suitability_reasons are supported by resume evidence.
6. Check that eligibility_concerns are based on explicit job requirements.
7. Check that the overall assessment agrees with the identified gaps.

JOB INFORMATION:

Job title: {job_title}
Company: {company}

CANDIDATE RESUME:

<resume>
{resume_text[:12000]}
</resume>

JOB DESCRIPTION:

<job_description>
{job_description[:12000]}
</job_description>
"""


# --------------------------------------------------
# Main AI analysis function
# --------------------------------------------------

def analyze_job_match(
    resume_text: str,
    job_description: str,
    job_title: str,
    company: str
) -> JobAnalysis:

    # Validate input.
    if not resume_text or not resume_text.strip():
        raise ValueError(
            "Resume text must not be empty."
        )

    if not job_description or not job_description.strip():
        raise ValueError(
            "Job description must not be empty."
        )

    # Prepare schema and prompt.
    response_schema = get_job_analysis_schema()

    prompt = build_analysis_prompt(
        resume_text=resume_text,
        job_description=job_description,
        job_title=job_title,
        company=company
    )

    # Send request to Ollama.
    try:
        response = httpx.post(
            f"{OLLAMA_URL}/api/chat",
            json={
                "model": OLLAMA_MODEL,

                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "You are a strict evidence-based "
                            "technical recruiter. Follow the "
                            "provided JSON schema exactly. "
                            "Never invent candidate information. "
                            "Evaluate every required skill "
                            "individually and objectively."
                        )
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],

                "format": response_schema,

                "stream": False,

                "options": {
                    "temperature": 0
                }
            },
            timeout=OLLAMA_TIMEOUT
        )

        response.raise_for_status()

    except httpx.TimeoutException as error:
        raise RuntimeError(
            f"Ollama analysis timed out after "
            f"{OLLAMA_TIMEOUT} seconds."
        ) from error

    except httpx.ConnectError as error:
        raise RuntimeError(
            f"Cannot connect to Ollama at {OLLAMA_URL}. "
            "Check whether Ollama is running."
        ) from error

    except httpx.HTTPStatusError as error:
        raise RuntimeError(
            f"Ollama returned HTTP "
            f"{error.response.status_code}: "
            f"{error.response.text[:500]}"
        ) from error

    except httpx.HTTPError as error:
        raise RuntimeError(
            f"Ollama request failed: {str(error)}"
        ) from error

    # Extract generated response.
    try:
        response_data = response.json()

        content = (
            response_data
            .get("message", {})
            .get("content", "")
        )

    except (ValueError, AttributeError) as error:
        raise RuntimeError(
            "Unable to read Ollama response."
        ) from error

    if not content or not content.strip():
        raise ValueError(
            "Ollama returned an empty AI analysis."
        )

    # Parse JSON.
    try:
        parsed_data = json.loads(content)

    except json.JSONDecodeError as error:
        raise ValueError(
            f"Ollama returned invalid JSON: {error}"
        ) from error

    # Validate against Pydantic schema.
    try:
        analysis = JobAnalysis.model_validate(
            parsed_data,
            strict=True
        )

    except Exception as error:
        raise ValueError(
            f"Ollama returned an invalid JobAnalysis "
            f"structure: {str(error)[:500]}"
        ) from error

    # Validate overall assessment.
    if not analysis.overall_assessment.strip():
        raise ValueError(
            "AI analysis returned an empty overall assessment."
        )

    return analysis
