
from fastapi import APIRouter, File, Form, UploadFile
from fastapi.responses import HTMLResponse

router = APIRouter(tags=["Playwright Test Form"])


@router.get("/test-application", response_class=HTMLResponse)
async def get_test_application_form():
    return """
    <!DOCTYPE html>
    <html>
    <head>
        <title>DevJobBot Test Application</title>
    </head>
    <body>
        <h1>Python Developer Application</h1>

        <form
            action="/test-application/submit"
            method="POST"
            enctype="multipart/form-data"
        >
            <input type="hidden" name="application_id" value="">

            <label>Full Name</label>
            <input name="full_name" type="text" required>

            <label>Email</label>
            <input name="email" type="email" required>

            <label>Phone</label>
            <input name="phone" type="tel" required>

            <label>Location</label>
            <input name="location" type="text" required>

            <label>LinkedIn URL</label>
            <input name="linkedin_url" type="url">

            <label>Resume</label>
            <input
                name="resume"
                type="file"
                accept=".pdf,.docx"
                required
            >

            <button type="submit">Submit Application</button>
        </form>
    </body>
    </html>
    """


@router.post("/test-application/submit", response_class=HTMLResponse)
async def submit_test_application(
    application_id: str = Form(...),
    full_name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(...),
    location: str = Form(...),
    linkedin_url: str = Form(""),
    resume: UploadFile = File(...),
):
    if not resume.filename:
        return HTMLResponse(
            "<h1>Resume is required</h1>",
            status_code=400,
        )

    if not resume.filename.lower().endswith((".pdf", ".docx")):
        return HTMLResponse(
            "<h1>Unsupported resume format</h1>",
            status_code=400,
        )

    resume_content = await resume.read()

    if not resume_content:
        return HTMLResponse(
            "<h1>Resume file is empty</h1>",
            status_code=400,
        )

    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <title>Application Submitted</title>
    </head>
    <body>
        <h1 data-submission-status="success">
            Application received successfully
        </h1>

        <p>Test application ID: {application_id}</p>
        <p>Applicant: {full_name}</p>
        <p>Confirmation: TEST-SUBMITTED</p>
    </body>
    </html>
    """
