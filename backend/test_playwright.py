import asyncio
from playwright.async_api import async_playwright


async def main():
    playwright = await async_playwright().start()

    print("Playwright started successfully")

    await playwright.stop()


if __name__ == "__main__":
    asyncio.run(main())