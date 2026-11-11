
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.services.job_discovery.discovery_service import (
    run_discovery
)


router = APIRouter(
    prefix="/api/discovery",
    tags=["Job Discovery"]
)


@router.post("/run")
def start_discovery(
    db: Session = Depends(get_db)
):
    return run_discovery(db)
