from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.application import Application
from app.models.application_material import ApplicationMaterial
from app.models.application_log import ApplicationLog
from app.models.job import Job
from app.models.resume import Resume
from app.schemas.application_material import (
    ApplicationMaterialContent,
    ApplicationMaterialResponse,
    GenerateMaterialsRequest,
)
from app.services.application_service import get_application_by_id
from app.services.ai_material_service import generate_application_materials


router = APIRouter(prefix="/api/applications", tags=["Application Materials"])


def _owned_application(db: Session, application_id: int) -> Application:
    application = get_application_by_id(db, application_id)
    if application is None:
        raise HTTPException(status_code=404, detail="Application not found.")
    return application


def _latest(db: Session, application_id: int):
    return db.scalar(
        select(ApplicationMaterial)
        .where(ApplicationMaterial.application_id == application_id)
        .order_by(ApplicationMaterial.version.desc())
        .limit(1)
    )


@router.post("/{application_id}/materials/generate", response_model=ApplicationMaterialResponse, status_code=201)
async def generate_materials(
    application_id: int,
    request: GenerateMaterialsRequest,
    db: Session = Depends(get_db),
):
    application = _owned_application(db, application_id)
    resume = db.get(Resume, application.resume_id)
    job = db.get(Job, application.job_id)
    if resume is None or job is None:
        raise HTTPException(status_code=409, detail="Application resume or job is unavailable.")
    try:
        content = await generate_application_materials(
            resume_text=resume.extracted_text,
            job_description=job.description,
            ai_analysis={},
            writing_style=request.writing_style,
            custom_questions=request.custom_questions,
        )
    except ValueError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Unable to generate materials. Check that Ollama is available.") from exc

    latest = _latest(db, application_id)
    old_status = application.status
    row = ApplicationMaterial(
        application_id=application_id,
        version=(latest.version + 1) if latest else 1,
        writing_style=request.writing_style,
        **content,
    )
    db.add(row)
    application.status = "READY_FOR_REVIEW"
    if old_status != application.status:
        db.add(ApplicationLog(
            application_id=application.id,
            event_type="MATERIALS_GENERATED",
            message="Application materials generated and ready for review.",
            old_status=old_status,
            new_status=application.status,
        ))
    db.commit()
    db.refresh(row)
    return row


@router.get("/{application_id}/materials", response_model=list[ApplicationMaterialResponse])
def list_material_versions(application_id: int, db: Session = Depends(get_db)):
    application = _owned_application(db, application_id)
    return db.scalars(
        select(ApplicationMaterial)
        .where(ApplicationMaterial.application_id == application_id)
        .order_by(ApplicationMaterial.version.desc())
    ).all()


@router.put("/{application_id}/materials", response_model=ApplicationMaterialResponse, status_code=201)
def save_material_edits(
    application_id: int,
    content: ApplicationMaterialContent,
    db: Session = Depends(get_db),
):
    application = _owned_application(db, application_id)
    latest = _latest(db, application_id)
    row = ApplicationMaterial(
        application_id=application_id,
        version=(latest.version + 1) if latest else 1,
        **content.model_dump(),
    )
    db.add(row)
    if application.status != "READY_FOR_REVIEW":
        old_status = application.status
        application.status = "READY_FOR_REVIEW"
        db.add(ApplicationLog(
            application_id=application.id,
            event_type="MATERIALS_UPDATED",
            message="Application materials edited and saved for review.",
            old_status=old_status,
            new_status=application.status,
        ))
    db.commit()
    db.refresh(row)
    return row


@router.get("/{application_id}/materials/{version}", response_model=ApplicationMaterialResponse)
def get_material_version(application_id: int, version: int, db: Session = Depends(get_db)):
    _owned_application(db, application_id)
    row = db.scalar(select(ApplicationMaterial).where(
        ApplicationMaterial.application_id == application_id,
        ApplicationMaterial.version == version,
    ))
    if row is None:
        raise HTTPException(status_code=404, detail="Material version not found.")
    return row


@router.get("/{application_id}/materials/{version}/download/{document}")
def download_material(
    application_id: int,
    version: int,
    document: str,
    db: Session = Depends(get_db),
):
    row = get_material_version(application_id, version, db)
    if document == "resume":
        content, filename = row.tailored_resume, "tailored-resume.txt"
    elif document == "cover-letter":
        content, filename = row.cover_letter, "cover-letter.txt"
    else:
        raise HTTPException(status_code=404, detail="Document type not found.")
    return Response(
        content=content,
        media_type="text/plain; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
