from contextlib import asynccontextmanager
from app.database.connection import Base, engine
from fastapi.middleware.cors import CORSMiddleware

from fastapi import FastAPI
import os

# Import models so SQLAlchemy registers their tables.
from app.models.job import Job
from app.models.resume import Resume
from app.models.user import User
from app.models.user_preference import UserPreference
from app.models.match_result import MatchResult
from app.models.application import Application
from app.models.application_material import ApplicationMaterial
from app.models.application_log import ApplicationLog
from app.models.scheduled_task_run import ScheduledTaskRun


# Import API routers.
from app.api.jobs import router as jobs_router
from app.api.resumes import router as resumes_router
from app.api.preferences import router as preferences_router
from app.api.discovery import router as discovery_router
from app.api.matching import router as matching_router
from app.api.applications import router as applications_router
from app.api.application_materials import router as application_materials_router
from app.api.application_automation import router as automation_router
from app.api.test_application_form import router as test_form_router
from app.api.scheduler import router as scheduler_router



from app.services.scheduler_service import (
    start_scheduler,
    stop_scheduler,
)
from app.services.playwright_service import playwright_service

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    start_scheduler()

    yield

    await playwright_service.shutdown()
    stop_scheduler()


app = FastAPI(
    title="DevJobBot API",
    description="AI-powered automatic job application system",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(jobs_router)
app.include_router(resumes_router)
app.include_router(preferences_router)
app.include_router(discovery_router)
app.include_router(matching_router)
app.include_router(applications_router)
app.include_router(application_materials_router)
app.include_router(automation_router)
app.include_router(scheduler_router)

if os.getenv("APP_ENV", "development") == "development":
    app.include_router(test_form_router)

@app.get("/")
def root():
    return {
        "message": "DevJobBot API is running",
        "status": "success",
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "database": "initialized",
    }
