
import hashlib

import httpx


class ArbeitnowJobSource:

    API_URL = "https://www.arbeitnow.com/api/job-board-api"

    def fetch_jobs(self) -> list[dict]:

        response = httpx.get(
            self.API_URL,
            timeout=30.0,
            follow_redirects=True
        )

        response.raise_for_status()

        payload = response.json()

        raw_jobs = payload.get("data", [])

        normalized_jobs = []

        for item in raw_jobs:

            title = item.get("title")
            company = item.get("company_name")
            job_url = item.get("url")

            if not title or not company or not job_url:
                continue

            external_id = str(item.get("slug") or "").strip()

            if not external_id:
                external_id = hashlib.sha256(
                    job_url.encode("utf-8")
                ).hexdigest()

            description = item.get("description") or ""

            location = item.get("location") or "Not specified"

            normalized_jobs.append({
                "external_id": external_id,
                "source": "arbeitnow",
                "title": title.strip(),
                "company": company.strip(),
                "location": location.strip(),
                "description": description.strip(),
                "job_url": job_url.strip()
            })

        return normalized_jobs
