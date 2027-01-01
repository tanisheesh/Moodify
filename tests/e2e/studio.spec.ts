import { expect, test } from "@playwright/test";

test("the splash screen covers the page and then leaves", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("splash-screen")).toBeVisible();
  await expect(page.getByTestId("splash-screen")).toBeHidden({
    timeout: 8000,
  });
});

test.describe("studio", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a scenario fills the form and genres can be changed", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Rainy afternoon" }).click();
    await expect(page.getByLabel("Describe your mood")).toHaveValue(
      /Watching rain/,
    );
    await expect(page.getByText("4 selected")).toBeVisible();

    await page.getByLabel("Filter genres").fill("techno");
    await page.getByRole("button", { name: "techno", exact: true }).click();
    await expect(page.getByText("5 selected")).toBeVisible();

    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.getByText("0 selected")).toBeVisible();
  });

  test("a mood without genres is explained inline", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Describe your mood").fill("calm evening");
    await page.getByRole("button", { name: "Curate Soundtrack" }).click();
    await expect(page.getByText("Select at least one genre.")).toBeVisible();
    await expect(page.getByLabel("Describe your mood")).toHaveValue(
      "calm evening",
    );
  });

  test("the converter rejects lookalike hosts", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Playlist Exporter" }).click();
    await expect(page.locator("h1")).toHaveText(
      "Move playlists across any streaming platform.",
    );
    await page
      .getByLabel("Public playlist link")
      .fill("https://open.spotify.com.evil.example/playlist/abc");
    await page.getByRole("button", { name: "Convert Playlist" }).click();
    await expect(page.getByText(/^Unsupported URL/)).toBeVisible();
  });

  test("the sign-in page drops injected query text", async ({ page }) => {
    let scriptRan = false;
    await page.exposeFunction("reportInjection", () => {
      scriptRan = true;
    });
    const payload = "</script><script>reportInjection()</script>";
    const response = await page.goto(
      `/api/spotify/callback?error=${encodeURIComponent(payload)}`,
    );
    expect(response?.status()).toBe(400);
    expect(await page.content()).not.toContain("reportInjection()");
    expect(scriptRan).toBe(false);
  });
});
