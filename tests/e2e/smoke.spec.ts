import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const route of ["/", "/privacy", "/terms"]) {
  test(`${route} has no errors, overflow, or serious a11y issues`, async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("pageerror", (error) => problems.push(error.message));

    const response = await page.goto(route, { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `https://moodify.tanisheesh.in${route === "/" ? "" : route}`,
    );

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      violations.filter(({ impact }) =>
        ["critical", "serious"].includes(impact ?? ""),
      ),
    ).toEqual([]);
    expect(problems).toEqual([]);
  });
}

test("the home page is readable without JavaScript", async ({ request }) => {
  const html = await (await request.get("/")).text();
  expect(html).toContain("Soundtracks built from how you feel.");
  expect(html).toContain("How does right now feel?");
  expect(html).toContain("application/ld+json");
});

test("the footer shows the year, the links, and the live status", async ({
  page,
}) => {
  await page.goto("/");
  const footer = page.locator("footer");
  await expect(footer).toContainText(String(new Date().getFullYear()));
  await expect(footer).toContainText("All Systems Functional");
  for (const name of ["API Docs", "Privacy", "Terms", "Sponsor"]) {
    await expect(footer.getByRole("link", { name })).toBeVisible();
  }
});

test("the footer reports a failing health check", async ({ page }) => {
  await page.route("**/api/health", (route) =>
    route.fulfill({ status: 503, json: { status: "degraded" } }),
  );
  await page.goto("/");
  await expect(page.locator("footer")).toContainText("System Degraded");
});

test("unknown pages return a real 404", async ({ page }) => {
  const response = await page.goto("/definitely-not-a-page");
  expect(response?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText("This page does not exist");
});

test("crawler and machine-readable files work", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Allow: /api/openapi.json");
  expect(robots).not.toMatch(/^Disallow:\s*\/\s*$/m);
  expect(await (await request.get("/sitemap.xml")).text()).toContain(
    "https://moodify.tanisheesh.in/privacy",
  );
  expect(await (await request.get("/llms.txt")).text()).toContain("# Moodify");
  expect(await (await request.get("/api-docs")).text()).toContain("<h1>");
  expect((await request.get("/indexnow-key.txt")).status()).toBe(404);

  const spec = await (await request.get("/api/openapi.json")).json();
  for (const path of Object.keys(spec.paths)) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).not.toBe(404);
  }
});

test("the social card is a 1200x630 image", async ({ page, request }) => {
  await page.goto("/");
  const meta = (property: string) =>
    page.locator(`meta[property="${property}"]`).getAttribute("content");
  expect(await meta("og:image:width")).toBe("1200");
  expect(await meta("og:image:height")).toBe("630");

  const { pathname, search } = new URL((await meta("og:image")) ?? "");
  const image = await request.get(`${pathname}${search}`);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toBe("image/png");
});
