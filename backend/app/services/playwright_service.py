
from pathlib import Path

from playwright.async_api import (
    async_playwright,
    Browser,
    BrowserContext,
    Page,
)


TEST_FORM_URL = "http://127.0.0.1:8000/test-application"


class PlaywrightService:

    def __init__(self):
        self.playwright = None
        self.browser: Browser | None = None
        self.sessions: dict[int, dict] = {}

    async def start_browser(self):
        if self.browser is not None:
            return

        self.playwright = await async_playwright().start()

        self.browser = await self.playwright.chromium.launch(
            headless=True
        )

    async def prepare_application(
        self,
        application_id: int,
        profile: dict,
        resume_path: Path,
    ) -> dict:
        await self.start_browser()

        if application_id in self.sessions:
            await self.sessions[application_id]["context"].close()
            del self.sessions[application_id]

        context: BrowserContext = await self.browser.new_context()
        application_url = (
            f"{TEST_FORM_URL}?application_id={application_id}"
        )

        try:
            page: Page = await context.new_page()
            page.set_default_timeout(10000)
            await page.goto(
                application_url,
                wait_until="domcontentloaded",
                timeout=20000,
            )

            required_fields = [
                "input[name='full_name']",
                "input[name='email']",
                "input[name='phone']",
                "input[name='location']",
                "input[name='resume']",
            ]

            for selector in required_fields:
                if await page.locator(selector).count() != 1:
                    raise ValueError(
                        f"Unsupported or missing form field: {selector}"
                    )

            await page.locator("input[name='full_name']").fill(profile["full_name"])
            await page.locator("input[name='email']").fill(profile["email"])
            await page.locator("input[name='phone']").fill(profile["phone"])
            await page.locator("input[name='location']").fill(profile["location"])
            await page.locator("input[name='linkedin_url']").fill(
                profile.get("linkedin_url", "")
            )
            await page.locator("input[name='application_id']").evaluate(
                "(element, value) => element.value = value",
                str(application_id),
            )
            await page.locator("input[name='resume']").set_input_files(
                str(resume_path)
            )

            form_is_valid = await page.locator("form").evaluate(
                "(form) => form.checkValidity()"
            )
            resume_is_uploaded = await page.locator(
                "input[name='resume']"
            ).evaluate("(element) => element.files.length > 0")

            if not form_is_valid:
                raise ValueError("Application form validation failed.")

            if not resume_is_uploaded:
                raise ValueError("Resume upload validation failed.")

            self.sessions[application_id] = {
                "context": context,
                "page": page,
                "application_url": application_url,
                "profile": profile,
                "resume_filename": resume_path.name,
            }

            return {
                "application_id": application_id,
                "application_url": application_url,
                "form_valid": form_is_valid,
                "resume_uploaded": resume_is_uploaded,
                "resume_filename": resume_path.name,
                "profile": profile,
                "approval_required": True,
                "message": "Application prepared. Waiting for user approval.",
            }
        except Exception:
            await context.close()
            raise

    async def cancel_application(self, application_id: int) -> bool:
        session = self.sessions.pop(application_id, None)
        if session is None:
            return False
        await session["context"].close()
        return True

    async def submit_application(
        self,
        application_id: int,
    ) -> dict:

        session = self.sessions.get(application_id)

        if session is None:
            raise ValueError(
                "No prepared browser session exists. Prepare the application again."
            )

        page: Page = session["page"]

        await page.get_by_role(
            "button",
            name="Submit Application",
        ).click()

        await page.locator(
            "[data-submission-status='success']"
        ).wait_for(timeout=15000)

        confirmation = await page.locator(
            "[data-submission-status='success']"
        ).inner_text()

        await session["context"].close()

        del self.sessions[application_id]

        return {
            "application_id": application_id,
            "submitted": True,
            "confirmation": confirmation,
        }

    async def shutdown(self):
        for session in list(self.sessions.values()):
            await session["context"].close()

        self.sessions.clear()

        if self.browser is not None:
            await self.browser.close()
            self.browser = None

        if self.playwright is not None:
            await self.playwright.stop()
            self.playwright = None


playwright_service = PlaywrightService()
