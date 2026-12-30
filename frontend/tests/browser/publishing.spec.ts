import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function signIn(page: Page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("initialized")) {
      localStorage.setItem("devdraft_access_token", "fixture");
      sessionStorage.setItem("initialized", "yes");
    }
  });
}

async function checkPage(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
}

test("guests can reach the blog with a keyboard on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Navigation menu" });
  await expect(page.getByRole("link", { name: "Sign up" })).toBeVisible();
  await checkPage(page);
  await menu.press("Enter");
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.press("Enter");
  await page.getByRole("navigation", { name: "Quick links" }).getByText("Blog").click();
  await expect(page.getByRole("heading", { name: "Blog", exact: true })).toBeVisible();
  await checkPage(page);
});

test("search and filters apply to the loaded page", async ({ page }) => {
  await page.goto("/blog");
  await expect(page.getByRole("link", { name: "Sign up" })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search loaded articles" }).fill("compilers");
  await expect(page.locator("article")).toHaveCount(1);
  await page.getByLabel("Filter by author").selectOption("Sam");
  await expect(page.getByText("No matching articles")).toBeVisible();
  await page.getByRole("button", { name: "Reset filters" }).click();
  await page.getByLabel("Sort articles").selectOption("oldest");
  await page.getByRole("button", { name: "List view" }).click();
  await expect(page.locator("article").first()).toContainText("Article 10");
  await page.getByRole("link", { name: "Next page" }).click();
  await expect(page.locator("article")).toHaveCount(2);
});

test("published metadata, legacy text and ownership", async ({ page, request }) => {
  await signIn(page);
  await page.goto("/blog/1");
  await expect(page.getByRole("link", { name: "Edit post" })).toBeVisible();
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "A short guide to compilers.",
  );
  const schema = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(schema!).author.name).toEqual("Alex");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect((await request.get(image!)).headers()["content-type"]).toContain("image/png");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/blog/12");
  await page.goto("/blog/2");
  await expect(page.getByLabel("Account menu")).toBeVisible();
  await expect(page.locator("#article-body")).toContainText("Original plain text.");
  await expect(page.getByRole("link", { name: "Edit post" })).toHaveCount(0);
});

test("a new local draft can be resumed, published, edited and deleted", async ({ page }) => {
  await signIn(page);
  await page.goto("/");
  await page.getByLabel("Account menu").click();
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(page.getByRole("heading", { name: "My workspace" })).toBeVisible();
  await checkPage(page);
  await page.getByRole("button", { name: "New article" }).click();
  const title = page.getByLabel("Post title");
  await title.fill("Local example");
  const body = page.getByRole("textbox", { name: "Markdown body" });
  await body.fill("## Hello\n\n**Example**");
  await expect(page.getByText("Saved locally", { exact: false })).toBeVisible();
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/dashboard?view=drafts");
  await page.getByRole("link", { name: "Resume" }).click();
  await expect(title).toHaveValue("Local example");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page.locator(".markdown strong")).toHaveText("Example");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.locator("article h1")).toHaveText("Local example");
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((k) => k.startsWith("devdraft:draft:")),
    ),
  ).toEqual([]);
  await page.getByRole("link", { name: "Edit post" }).click();
  await title.fill("Updated example");
  await page.getByRole("button", { name: "Update" }).click();
  await expect(page.locator("article h1")).toHaveText("Updated example");
  await page.locator("summary").click();
  await page.getByRole("button", { name: "Delete post" }).click();
  await page.getByRole("dialog").getByText("Delete", { exact: true }).click();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(page.getByText("Updated example")).toHaveCount(0);
});

test("the dashboard keeps independent drafts and supports retrying a failed post list", async ({
  page,
}) => {
  await signIn(page);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.addInitScript(() => {
    localStorage.setItem(
      "devdraft:draft:1:new",
      JSON.stringify({ title: "Legacy draft", content: "Body" }),
    );
    localStorage.setItem(
      "devdraft:draft:2:new",
      JSON.stringify({ title: "Other account", content: "Private" }),
    );
  });
  await page.route("**/api/users/1/posts", (route) => route.abort(), { times: 1 });
  await page.goto("/dashboard");
  await expect(page.getByText("Legacy draft")).toBeVisible();
  await expect(page.getByText("Other account")).toHaveCount(0);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Article 3", { exact: true })).toBeVisible();
  await checkPage(page);

  await page.getByRole("button", { name: "New article" }).click();
  await page.getByLabel("Post title").fill("Second draft");
  await expect(page.getByText("Saved locally", { exact: false })).toBeVisible();
  page.on("dialog", (dialog) => dialog.accept());
  await page.goBack();
  await page.getByRole("button", { name: "Local drafts", exact: true }).click();
  await expect(page.getByRole("link", { name: "Resume" })).toHaveCount(2);
  await page.getByRole("button", { name: "Delete Second draft" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("link", { name: "Resume" })).toHaveCount(1);
  await expect(page.getByText("Legacy draft")).toBeVisible();
});

test("the editor keeps local work after a publish error and renders untrusted content safely", async ({
  page,
}) => {
  await signIn(page);
  await page.route("**/api/posts", (route) =>
    route.fulfill({ status: 503, json: { detail: "Try later" } }),
  );
  await page.goto("/post-create/create");
  await page.getByLabel("Post title").fill("Retry this");
  const content =
    "## Title\n\n[bad](javascript:alert(1)) <script>alert(1)</script>\n\n```js\nconst n = 2;\n```";
  await page.getByRole("textbox", { name: "Markdown body" }).fill(content);
  await page.getByRole("button", { name: "Split", exact: true }).click();
  await expect(page.locator(".markdown .hljs-keyword")).toHaveText("const");
  await expect(page.locator(".markdown script,.markdown a[href^='javascript:']")).toHaveCount(0);
  await expect(page.getByText("Saved locally", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Try later")).toBeVisible();
  const raw = await page.evaluate(() => localStorage.getItem("devdraft:draft:1:new"));
  expect(JSON.parse(raw!).content).toEqual(content);
  await page.setViewportSize({ width: 375, height: 768 });
  await expect(page.getByRole("button", { name: "Split", exact: true })).toBeHidden();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page.locator(".markdown .hljs-keyword")).toHaveText("const");
});

test("guest navigation and account controls follow the signed-in state", async ({ page }) => {
  await signIn(page);
  await page.goto("/");
  await page.getByLabel("Account menu").click();
  const menu = page.getByRole("navigation", { name: "Quick links" });
  await expect(menu.getByRole("link", { name: "Write an article" })).toHaveCount(0);
  await expect(menu.getByRole("link", { name: "Draft", exact: true })).toHaveAttribute(
    "href",
    "/dashboard?view=drafts",
  );
  await expect(
    page.getByRole("banner").getByRole("link", { name: "Write an article" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("link", { name: "Join community" })).toBeVisible();
  await page.getByRole("link", { name: "Log in", exact: true }).click();
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});

test("author timeline and browser preferences work across pages", async ({ page }) => {
  await signIn(page);
  await page.goto("/users/1/posts");
  await expect(page.getByRole("heading", { name: "April 2026" })).toBeVisible();
  await page.getByRole("searchbox").fill("compilers");
  await expect(page.locator("article")).toHaveCount(1);
  await page.getByRole("link", { name: "Edit profile" }).click();
  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByLabel("Theme").selectOption("Light");
  await page.getByRole("button", { name: "Editor", exact: true }).click();
  await page.getByLabel("Line numbers").selectOption("On");
  await page.getByLabel("Open editor in").selectOption("Split");
  await checkPage(page);
  await page.goto("/post-create/create");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "Light");
  await expect(page.locator(".cm-lineNumbers")).toBeVisible();
  await expect(page.getByLabel("Article preview")).toBeVisible();
});

test("a stale tab can keep its work as a separate draft", async ({ page, context }) => {
  await signIn(page);
  await page.goto("/post-create/create");
  await page.getByLabel("Post title").fill("First");
  await expect(page.getByText(/Saved locally/)).toBeVisible();
  const other = await context.newPage();
  await other.goto("/post-create/create");
  await expect(other.getByLabel("Post title")).toHaveValue("First");
  await page.getByLabel("Post title").fill("Latest");
  await expect(other.getByText(/changed in another tab/)).toBeVisible();
  await expect(other.getByRole("button", { name: "Publish" })).toBeDisabled();
  await other.getByRole("button", { name: "Keep mine as a new draft" }).click();
  await expect(other).toHaveURL(/create\?draft=/);
  await expect(other.getByLabel("Post title")).toHaveValue("First");
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem("devdraft:draft:1:new")!).title),
  ).toEqual("Latest");
});

test("a backup restores new copies and leaves published articles alone", async ({ page }) => {
  await signIn(page);
  await page.goto("/dashboard?view=drafts");
  page.on("dialog", (d) => d.accept());
  const file = {
    name: "drafts.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        version: 1,
        userId: 1,
        drafts: [{ title: "From backup", content: "## Notes" }],
      }),
    ),
  };
  const input = page.getByLabel("Draft backup file");
  await input.setInputFiles(file);
  await input.setInputFiles(file);
  await expect(page.getByText("From backup", { exact: true })).toHaveCount(2);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Back up drafts" }).click();
  expect((await download).suggestedFilename()).toBe("devdraft-drafts.json");
});

test("slash commands, Markdown checks, templates and file handling", async ({ page }) => {
  await signIn(page);
  await page.goto("/post-create/create");
  const body = page.getByRole("textbox", { name: "Markdown body" });
  await body.click();
  await page.keyboard.type("/task");
  await expect(page.getByRole("option", { name: "/task" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(body).toContainText("- [ ] Task");
  await page.getByLabel("Insert code by language").selectOption("python");
  await expect(body).toContainText("```python");
  await page.getByRole("button", { name: "Writing tools" }).click();
  await page.getByText("Tutorial", { exact: true }).click();
  await expect(body).toContainText("## Prerequisites");
  page.on("dialog", (dialog) => dialog.accept());
  const markdown = "## Intro\r\n\r\n[bad](#missing)\r\n";
  await page.locator('input[type="file"]').setInputFiles({
    name: "example.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("---\ntitle: My import\n---\n" + markdown),
  });
  await expect(page.getByLabel("Post title")).toHaveValue("My import");
  await page.getByRole("button", { name: "Writing tools" }).click();
  await page.getByText("Check Markdown", { exact: true }).click();
  await expect(page.getByText(/Missing heading for/)).toBeVisible();
  await page.keyboard.press("Escape");
  const download = page.waitForEvent("download");
  await page.getByLabel("Export Markdown").click();
  const { readFile } = await import("node:fs/promises");
  expect(await readFile(await (await download).path(), "utf8")).toEqual(markdown);
});

test("reading focus and the keyboard palette work on article pages", async ({ page }) => {
  await page.goto("/blog/1");
  await expect(page.getByRole("link", { name: "Sign up" })).toBeVisible();
  await page.getByLabel("Reading focus").click();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  const search = dialog.getByRole("searchbox");
  await expect(search).toBeFocused();
  await search.fill("TypeScript");
  await expect(dialog.getByRole("link")).toHaveCount(1);
  await search.fill("Light theme");
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "Light");
  await checkPage(page);
});

test("account forms preview a crop before upload and protect unfinished changes", async ({
  page,
}) => {
  await signIn(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/account");
  const username = page.getByLabel("Username");
  await expect(username).toHaveValue("Alex");
  await username.fill("New name");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page
    .getByRole("banner")
    .getByRole("link", { name: /DevDraft/ })
    .click();
  await expect(username).toHaveValue("New name");
  let uploaded = false;
  await page.route("**/api/users/1/picture", async (route) => {
    uploaded =
      route.request().method() === "PATCH" &&
      !!route.request().postDataBuffer()?.includes("image/jpeg");
    await route.fulfill({
      json: {
        id: 1,
        username: "Alex",
        email: "alex@example.test",
        image_path: "/avatar",
        image_file: "profile.jpg",
      },
    });
  });
  const buffer = await page.screenshot({ clip: { x: 0, y: 0, width: 120, height: 80 } });
  await page
    .getByLabel("Upload profile picture")
    .setInputFiles({ name: "picture.png", mimeType: "image/png", buffer });
  await expect(page.getByLabel("Cropped picture preview")).toBeVisible();
  await page.getByLabel("Zoom").press("ArrowRight");
  expect(uploaded).toBe(false);
  await page.getByRole("button", { name: "Save picture" }).click();
  await expect(page.getByText("Profile picture updated.")).toBeVisible();
  expect(uploaded).toBe(true);
  await page.getByRole("button", { name: "Security" }).click();
  await page.getByLabel("New password", { exact: true }).fill("new passphrase");
  await page.getByLabel("Show passwords").check();
  await expect(page.getByLabel("New password", { exact: true })).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await expect(username).toHaveValue("New name");
  await checkPage(page);
});

test("article layout clears the navigation, keeps code in bounds and copies source", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text: string) => sessionStorage.setItem("copied", text) },
    }),
  );
  await page.goto("/blog/1");
  await expect(page.getByRole("link", { name: "Sign up" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    const banner = await page.getByRole("banner").boundingBox();
    const title = await page.locator("article h1").boundingBox();
    const code = await page.locator(".code-block").boundingBox();
    expect(title!.y).toBeGreaterThanOrEqual(banner!.y + banner!.height);
    expect(code!.x + code!.width).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
  await page.getByRole("button", { name: "Copy", exact: true }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("copied"))).toBe("const x = 1;\n");
});

for (const path of ["/login", "/register"]) {
  test("password visibility on " + path, async ({ page }) => {
    await page.goto(path);
    const password = page.getByLabel("Password", { exact: true });
    await expect(password).toHaveAttribute("type", "password");
    await password.fill("sample passphrase");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await expect(password).toHaveValue("sample passphrase");
    await page.getByRole("button", { name: "Hide password" }).press("Space");
    await expect(password).toHaveAttribute("type", "password");
    await expect(password).toHaveValue("sample passphrase");
    await expect(page.locator("form [aria-invalid=true]")).toHaveCount(0);
  });
}
