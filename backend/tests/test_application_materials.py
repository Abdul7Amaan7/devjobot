import unittest

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.database.connection import Base
from app.models.application import Application
from app.models.application_material import ApplicationMaterial
from app.models.job import Job
from app.models.resume import Resume
from app.models.user import User
from app.schemas.application_material import GenerateMaterialsRequest
from app.services.ai_material_service import validate_generated_materials


class ApplicationMaterialTests(unittest.TestCase):
    def test_generated_payload_requires_valid_document_fields(self):
        payload = {
            "tailored_resume": "Resume draft",
            "cover_letter": "Letter draft",
            "application_answers": [{"question": "Salary?", "answer": "[Please provide this information]"}],
            "resume_improvements": [],
        }
        self.assertEqual(validate_generated_materials(payload), payload)
        with self.assertRaises(ValueError):
            validate_generated_materials({"tailored_resume": "incomplete"})

    def test_custom_questions_are_bounded_and_trimmed(self):
        request = GenerateMaterialsRequest(custom_questions=["  Why this role?  "])
        self.assertEqual(request.custom_questions, ["Why this role?"])
        with self.assertRaises(ValueError):
            GenerateMaterialsRequest(custom_questions=[" "])

    def test_material_versions_persist_as_separate_snapshots(self):
        engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(engine)
        with Session(engine) as session:
            user = User(email="candidate@example.test")
            job = Job(external_id="job-1", source="test", title="Engineer", company="Example", description="Build APIs", job_url="https://example.test/jobs/1")
            resume = Resume(filename="resume.pdf", file_path="uploads/resume.pdf", file_type="PDF", file_size=10, extracted_text="Python engineer")
            session.add_all([user, job, resume])
            session.flush()
            application = Application(user_id=user.id, job_id=job.id, resume_id=resume.id)
            session.add(application)
            session.flush()
            session.add_all([
                ApplicationMaterial(application_id=application.id, version=1, tailored_resume="Draft 1", cover_letter="Letter 1", application_answers=[], resume_improvements=[]),
                ApplicationMaterial(application_id=application.id, version=2, tailored_resume="Edited draft", cover_letter="Letter 1", application_answers=[], resume_improvements=[]),
            ])
            session.commit()
            versions = session.scalars(select(ApplicationMaterial).where(ApplicationMaterial.application_id == application.id).order_by(ApplicationMaterial.version)).all()
            self.assertEqual([item.version for item in versions], [1, 2])
            self.assertEqual(versions[0].tailored_resume, "Draft 1")
            self.assertEqual(versions[1].tailored_resume, "Edited draft")
        engine.dispose()


if __name__ == "__main__":
    unittest.main()
