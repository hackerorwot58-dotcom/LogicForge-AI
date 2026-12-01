import { expect, test } from "@playwright/test";

const testPlan = {
  profile: {
    nickname: "Test Learner",
    experience: "Beginner",
    goal: "core",
    weeklyHours: 2,
    learningStyle: "explanations",
  },
  path: {
    title: "Core Python starter path",
    summary: "A focused path through the Python basics.",
    steps: [
      { topicId: "python-and-interpreter", reason: "Start with what Python does." },
      { topicId: "print-and-input", reason: "Learn to show and collect text." },
      { topicId: "variables-and-assignment", reason: "Give useful names to values." },
      { topicId: "strings", reason: "Work with text." },
      { topicId: "if-elif-else", reason: "Make simple choices." },
      { topicId: "for-and-range", reason: "Repeat a small task." },
      { topicId: "lists", reason: "Keep related values together." },
      { topicId: "define-and-call-functions", reason: "Reuse a named task." },
    ],
  },
  completedTopicIds: [],
};

test.beforeEach(async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.evaluate((plan) => {
    localStorage.setItem("logicforge-personalized-path-v1", JSON.stringify(plan));
    localStorage.removeItem("logicforge-topic-review-v1");
  }, testPlan);
  await page.reload({ waitUntil: "domcontentloaded" });
});

test("Learn shows the path and advances only when the learner clicks Next lesson", async ({
  page,
}) => {
  await page.locator("nav button").nth(1).click();

  await expect(page.getByRole("heading", { name: "Your 8 lesson path" })).toBeVisible();
  await expect(page.locator(".course-topic-buttons .course-topic-button")).toHaveCount(8);
  await expect(page.locator(".course-topic-detail h2")).toHaveText(
    "Python and the interpreter",
  );

  await page
    .locator(".course-path-navigation-actions")
    .getByRole("button", { name: "Next lesson →" })
    .click();

  await expect(page.locator(".course-topic-detail h2")).toHaveText(
    "Printing and user input",
  );
  await expect(page.locator(".course-path-navigation strong")).toHaveText(
    "Lesson 2 of 8",
  );
});

test("foundational lessons teach, check practice, and reschedule memory reviews", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.locator("nav button").nth(1).click();

  await page.getByRole("button", { name: "I understand — ask me a question" }).click();
  await page.getByRole("button", { name: "Hello, Python!", exact: true }).click();
  await page.getByRole("button", { name: "Check my prediction" }).click();
  await expect(
    page.getByText("The interpreter runs print() and displays Hello, Python!"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next: try it yourself" }).click();

  await page.getByLabel("Your Python line").fill('print("Welcome")');
  await page.getByRole("button", { name: "Check my code" }).click();
  await expect(
    page.getByText("The print() instruction displays the text between its quotes."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Finish lesson and plan a review" }).click();
  await expect(page.getByRole("heading", { name: "You finished this lesson." })).toBeVisible();
  await expect(page.getByText("Come back after")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /01 · Python and the interpreter.*Done/ }),
  ).toBeVisible();

  await page.evaluate(() => {
    const key = "logicforge-topic-review-v1";
    const progress = JSON.parse(localStorage.getItem(key) ?? "{}");
    progress["python-and-interpreter"].nextReviewAt = Date.now() - 1;
    localStorage.setItem(key, JSON.stringify(progress));
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("nav button").nth(1).click();

  await expect(page.getByRole("heading", { name: "Let's bring this idea back to mind." })).toBeVisible();
  await page
    .getByRole("button", { name: "Reads Python instructions and runs them" })
    .click();
  await page.getByRole("button", { name: "Check my answer" }).click();
  await expect(page.getByText(/Correct! Your next review is planned for/)).toBeVisible();
});

test("Settings explains that backend progress is shared demo data", async ({ page }) => {
  await page.locator("nav button").nth(6).click();

  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await expect(page.getByText(/one shared demo learner, not separate accounts/i)).toBeVisible();
});

test("Python Course search finds topics across the catalog", async ({ page }) => {
  await page.locator("nav button").nth(2).click();

  await expect(page.getByRole("heading", { name: "Explore the Python course." })).toBeVisible();
  await page.getByLabel("Search topics").fill("return values");
  await expect(page.getByRole("button", { name: /Return values/ })).toBeVisible();
});

test("Learn fits a narrow mobile viewport without horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("nav button").nth(1).click();

  const widths = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport);
});
