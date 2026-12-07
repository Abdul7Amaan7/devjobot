from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database.connection import Base


def utc_now():
    return datetime.now(timezone.utc)


class ApplicationMaterial(Base):
    """Immutable snapshots of generated or user-edited application documents."""

    __tablename__ = "application_materials"
    __table_args__ = (
        UniqueConstraint("application_id", "version", name="uq_application_material_version"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    application_id: Mapped[int] = mapped_column(
        ForeignKey("applications.id", ondelete="CASCADE"), nullable=False, index=True
    )
    version: Mapped[int] = mapped_column(Integer, nullable=False)
    tailored_resume: Mapped[str] = mapped_column(Text, nullable=False)
    cover_letter: Mapped[str] = mapped_column(Text, nullable=False)
    application_answers: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    resume_improvements: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    writing_style: Mapped[str] = mapped_column(String(30), nullable=False, default="professional")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)
