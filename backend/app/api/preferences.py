
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.preferences import (
    PreferenceUpdate,
    PreferenceResponse
)
from app.services.preference_service import (
    get_preferences,
    save_preferences
)


router = APIRouter(
    prefix="/api/preferences",
    tags=["Preferences"]
)


@router.get("", response_model=PreferenceResponse)
def read_preferences(
    db: Session = Depends(get_db)
):
    preferences = get_preferences(db)

    if not preferences:
        raise HTTPException(
            status_code=404,
            detail="Preferences not found. Save your profile first."
        )

    return preferences


@router.put("", response_model=PreferenceResponse)
def update_preferences(
    preference_data: PreferenceUpdate,
    db: Session = Depends(get_db)
):
    try:
        return save_preferences(db, preference_data)

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to save preferences."
        )
