
from datetime import datetime

from sqlalchemy import (
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.connection import Base


class MatchResult(Base):
    __tablename__ = "match_results"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    resume_id: Mapped[int] = mapped_column(
        ForeignKey("resumes.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    job_id: Mapped[int] = mapped_column(
        ForeignKey("jobs.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    semantic_similarity_score: Mapped[float] = mapped_column(
        Float,
        nullable=False
    )

    ai_analysis: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True
    )

    ai_analysis_status: Mapped[str] = mapped_column(
        String(20),
        default="failed",
        nullable=False
    )

    ai_analysis_error: Mapped[str | None] = mapped_column(
        String(1000),
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )
