
from datetime import datetime

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    UniqueConstraint
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.connection import Base


class UserPreference(Base):
    __tablename__ = "user_preferences"

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            name="uq_user_preferences_user_id"
        ),
    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    target_job_titles: Mapped[list] = mapped_column(
        JSON,
        default=list,
        nullable=False
    )

    preferred_locations: Mapped[list] = mapped_column(
        JSON,
        default=list,
        nullable=False
    )

    minimum_salary: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )

    salary_currency: Mapped[str] = mapped_column(
        String(10),
        default="INR",
        nullable=False
    )

    salary_period: Mapped[str] = mapped_column(
        String(20),
        default="annual",
        nullable=False
    )

    experience_level: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True
    )

    preferred_technologies: Mapped[list] = mapped_column(
        JSON,
        default=list,
        nullable=False
    )

    employment_types: Mapped[list] = mapped_column(
        JSON,
        default=list,
        nullable=False
    )

    remote_preference: Mapped[str] = mapped_column(
        String(20),
        default="any",
        nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False
    )
