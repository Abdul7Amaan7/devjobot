
from datetime import datetime, timezone

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.connection import Base


APPLICATION_STATUSES = (
    "DISCOVERED",
    "ANALYZED",
    "SHORTLISTED",
    "READY_FOR_REVIEW",
    "SUBMISSION_IN_PROGRESS",
    "SUBMITTED",
    "INTERVIEW",
    "REJECTED",
    "FAILED",
)


def utc_now():
    return datetime.now(timezone.utc)


class Application(Base):
    __tablename__ = "applications"

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "job_id",
            name="uq_application_user_job",
        ),
        CheckConstraint(
            "status IN ("
            "'DISCOVERED', "
            "'ANALYZED', "
            "'SHORTLISTED', "
            "'READY_FOR_REVIEW', "
            "'SUBMISSION_IN_PROGRESS', "
            "'SUBMITTED', "
            "'INTERVIEW', "
            "'REJECTED', "
            "'FAILED'"
            ")",
            name="ck_application_status",
        ),
    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    job_id: Mapped[int] = mapped_column(
        ForeignKey("jobs.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    resume_id: Mapped[int] = mapped_column(
        ForeignKey("resumes.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    status: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
        default="DISCOVERED",
    )

    application_url: Mapped[str | None] = mapped_column(
        String(2048),
        nullable=True,
    )

    cover_letter_path: Mapped[str | None] = mapped_column(
        String(2048),
        nullable=True,
    )

    submitted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    last_checked_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
        onupdate=utc_now,
    )
