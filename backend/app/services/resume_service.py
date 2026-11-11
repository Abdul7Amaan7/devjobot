
import uuid
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.database.connection import PROJECT_ROOT
from app.models.resume import Resume
from app.services.resume_parser import extract_resume_text


UPLOAD_DIRECTORY = PROJECT_ROOT / "uploads" / "resumes"

MAX_FILE_SIZE = 5 * 1024 * 1024

ALLOWED_EXTENSIONS = {
    ".pdf",
    ".docx",
}


def validate_resume_file(file: UploadFile):

    if not file.filename:
        raise ValueError("Filename is required.")

    extension = Path(file.filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise ValueError(
            "Only PDF and DOCX files are supported."
        )

    return extension


def save_resume(
    db: Session,
    file: UploadFile,
) -> Resume:

    extension = validate_resume_file(file)

    file_content = file.file.read(MAX_FILE_SIZE + 1)

    if not file_content:
        raise ValueError("Uploaded file is empty.")

    if len(file_content) > MAX_FILE_SIZE:
        raise ValueError(
            "Resume file cannot exceed 5 MB."
        )

    if extension == ".pdf":
        if not file_content.startswith(b"%PDF-"):
            raise ValueError("Invalid PDF file.")

    elif extension == ".docx":
        if not file_content.startswith(b"PK"):
            raise ValueError("Invalid DOCX file.")

    UPLOAD_DIRECTORY.mkdir(
        parents=True,
        exist_ok=True,
    )

    unique_filename = (
        f"{uuid.uuid4().hex}{extension}"
    )

    file_path = UPLOAD_DIRECTORY / unique_filename

    try:

        with open(file_path, "wb") as uploaded_file:
            uploaded_file.write(file_content)

        extracted_text = extract_resume_text(file_path)

        if not extracted_text.strip():
            raise ValueError(
                "No readable text found in the resume."
            )

        resume = Resume(
            filename=Path(file.filename).name,
            file_path=str(file_path.relative_to(PROJECT_ROOT)),
            file_type=extension.replace(".", "").upper(),
            file_size=len(file_content),
            extracted_text=extracted_text,
        )

        db.add(resume)
        db.commit()
        db.refresh(resume)

        return resume

    except Exception:
        db.rollback()

        if file_path.exists():
            file_path.unlink()

        raise
