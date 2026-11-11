
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.user_preference import UserPreference
from app.schemas.preferences import PreferenceUpdate

from sqlalchemy import select

from app.models.user import User


DEFAULT_USER_EMAIL = "abdulamaansheikh@gmail.com"


def get_or_create_default_user(db: Session) -> User:
    user = db.scalar(
        select(User).where(
            User.email == DEFAULT_USER_EMAIL
        )
    )

    if user:
        return user

    user = User(
        email=DEFAULT_USER_EMAIL
    )

    db.add(user)
    db.flush()

    return user


def get_default_user(db: Session) -> User:
    user = (
        db.query(User)
        .filter(User.email == DEFAULT_USER_EMAIL)
        .first()
    )

    if user:
        return user

    user = User(email=DEFAULT_USER_EMAIL)

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


def get_preferences(db: Session) -> UserPreference | None:
    user = get_default_user(db)

    return (
        db.query(UserPreference)
        .filter(UserPreference.user_id == user.id)
        .first()
    )


def save_preferences(
    db: Session,
    preference_data: PreferenceUpdate
) -> UserPreference:
    user = get_default_user(db)


    preferences = (
        db.query(UserPreference)
        .filter(UserPreference.user_id == user.id)
        .first()
    )

    update_data = preference_data.model_dump()

    if preferences:
        for field, value in update_data.items():
            setattr(preferences, field, value)
    else:
        preferences = UserPreference(
            user_id=user.id,
            **update_data
        )
        db.add(preferences)

    db.commit()
    db.refresh(preferences)

    return preferences
