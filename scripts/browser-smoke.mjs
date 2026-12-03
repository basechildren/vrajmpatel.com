import { chromium } from "playwright-core";
import { mkdir, writeFile } from "node:fs/promises";

const baseURL = process.env.SITE_URL || "http://127.0.0.1:4321";
const output = process.env.QA_OUTPUT || "/tmp/vrajmpatel-qa";
const widths = process.env.QA_WIDTHS
  ? process.env.QA_WIDTHS.split(",").map(Number).filter((w) => Number.isFinite(w) && w > 0)
  : [1440, 768, 390, 320];

const routes = [
  ["home", "/"],
  ["projects", "/projects/"],
  ["case-ticket", "/projects/operational-ticket-intelligence/"],
  ["case-parliament", "/projects/building-indian-parliamentary-datasets/"],
  ["case-race", "/projects/full-stack-biometric-marathon/"],
  ["experience", "/experience/"],
  ["about", "/about/"],
  ["brief", "/brief/"],
  ["resume", "/resume/"],
  ["privacy", "/privacy/"],
  ["404", "/404/"],
].filter(([name]) => !process.env.QA_ROUTES || process.env.QA_ROUTES.split(",").includes(name));

const report = { baseURL, captures: [], checks: [], errors: [], consoleErrors: [] };
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });

const visit = async (page, route) => {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await page.goto(`${baseURL}${route}`, { waitUntil: "networkidle" });
    } catch (error) {
      if (attempt === 4) throw error;
      await page.waitForTimeout(1000);
    }
  }
};

const check = (name, passed, details = {}) => {
  report.checks.push({ name, passed, ...details });
  if (!passed) console.log(`FAIL ${name} ${JSON.stringify(details)}`);
};

try {
  for (const theme of process.env.QA_MATRIX === "0" ? [] : ["light", "dark"]) {
    const context = await browser.newContext({
      colorScheme: theme,
      reducedMotion: "no-preference",
      deviceScaleFactor: 1,
    });
    await context.addInitScript((t) => {
      try {
        localStorage.setItem("theme", t);
      } catch {}
    }, theme);
    const page = await context.newPage();
    page.on("pageerror", (error) =>
      report.errors.push(`${page.url()}: ${error.stack || error.message}`),
    );
    page.on("console", (message) => {
      if (message.type() === "error") report.consoleErrors.push(message.text());
    });

    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 });
      for (const [name, route] of routes) {
        await visit(page, route);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(200);
        await page.evaluate(async () => {
          await Promise.all(
            [...document.images].map(async (img) => {
              img.loading = "eager";
              try {
                await img.decode();
              } catch {}
            }),
          );
        });
        const layout = await page.evaluate(() => ({
          width: innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          h1Count: document.querySelectorAll("h1").length,
          theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
          brokenImages: [...document.images]
            .filter((img) => Boolean(img.currentSrc) && img.complete && !img.naturalWidth)
            .map((img) => img.currentSrc),
        }));
        const filename = `${name}-${width}-${theme}.png`;
        if (width === 1440 || width === 390) {
          await page.screenshot({
            path: `${output}/${filename}`,
            fullPage: true,
            animations: "disabled",
            style: "astro-dev-toolbar { visibility: hidden !important; }",
          });
        }
        const capture = { name, route, width, theme, filename, ...layout };
        report.captures.push(capture);
        if (layout.documentWidth > width + 1 || layout.h1Count !== 1 || layout.brokenImages.length) {
          console.log(`DEFECT ${JSON.stringify(capture)}`);
        }
      }
      console.log(`Verified ${theme} ${width}px`);
    }
    await context.close();
  }

  // Interactive flows: shortcuts, instant nav, domain filter, all 3 interactive previews, print
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    colorScheme: "light",
  });
  const page = await context.newPage();
  page.on("pageerror", (error) =>
    report.errors.push(`${page.url()}: ${error.stack || error.message}`),
  );

  await visit(page, "/");
  await page.keyboard.press("?");
  check(
    "Question mark opens shortcuts dialog",
    await page.locator("[data-shortcuts-dialog]").evaluate((el) => el.open),
  );
  await page.keyboard.press("Escape");
  await page.keyboard.press("t");
  check(
    "Theme shortcut toggles dark mode",
    await page.locator("html").evaluate((el) => el.classList.contains("dark")),
  );
  await page.keyboard.press("t");

  await page.keyboard.press("1");
  await page.waitForURL("**/projects/");
  check("Shortcut 1 navigates immediately to /projects/", new URL(page.url()).pathname === "/projects/");

  await page.locator('[data-domain="applied-ml"]').click();
  check(
    "Projects domain filter narrows visible cards",
    (await page.locator('[data-filter-group="backend-data"]:visible').count()) === 0 &&
      (await page.locator('[data-filter-group="applied-ml"]:visible').count()) > 0,
  );

  // TicketOps interactive preview
  await visit(page, "/projects/operational-ticket-intelligence/");
  await page.locator('[data-ticket-action="approve"]').click();
  check(
    "TicketOps approve logs decision while keeping read-only gate blocked",
    (await page.locator("[data-detail-gate]").textContent())?.includes("Blocked") ?? false,
  );
  await page.locator('[data-preview-tab="benchmarks"]').click();
  check(
    "TicketOps benchmark tab displays BERT vs XGBoost chart",
    await page.locator('[data-preview-panel="benchmarks"]').isVisible(),
  );

  // Parliamentary pipeline preview
  await visit(page, "/projects/building-indian-parliamentary-datasets/");
  await page.locator('[data-pipe-action="drop"]').click();
  await page.locator('[data-pipe-action="resume"]').click();
  check(
    "Parliamentary checkpoint simulator resumes interrupted shards",
    (await page.locator('[data-shard-badge="LS-14"]').textContent())?.includes("Resumed") ?? false,
  );

  // SeeMyRace preview
  await visit(page, "/projects/full-stack-biometric-marathon/");
  await page.locator('[data-candidate-action="confirmed"][data-target="IMG-017"]').click();
  check(
    "SeeMyRace review explorer persists candidate confirmation",
    (await page.locator('[data-candidate-status="IMG-017"]').textContent())?.includes("confirmed") ?? false,
  );
  await page.locator('[data-gpx-test="invalid"]').click();
  check(
    "SeeMyRace GPX validator rejects non-GPX traversal paths",
    (await page.locator("[data-gpx-result]").textContent())?.includes("Rejected") ?? false,
  );

  // Print brief check
  await visit(page, "/brief/");
  await page.emulateMedia({ media: "print" });
  check(
    "Brief print hides header and footer",
    !(await page.locator(".site-header").isVisible()) &&
      !(await page.locator(".site-footer").isVisible()),
  );

  await context.close();
} catch (error) {
  report.errors.push(error.stack || String(error));
  console.error(error);
} finally {
  await browser.close();
  report.summary = {
    captures: report.captures.length,
    overflow: report.captures
      .filter((c) => c.documentWidth > c.width + 1)
      .map((c) => `${c.name}-${c.width}-${c.theme}`),
    brokenImageCaptures: report.captures.filter((c) => c.brokenImages.length).length,
    invalidHeadingCaptures: report.captures.filter((c) => c.h1Count !== 1).length,
    failedChecks: report.checks.filter((c) => !c.passed),
    pageErrors: [...new Set(report.errors)],
  };
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.summary, null, 2));
  if (
    report.summary.overflow.length ||
    report.summary.brokenImageCaptures ||
    report.summary.invalidHeadingCaptures ||
    report.summary.failedChecks.length ||
    report.errors.length
  ) {
    process.exitCode = 1;
  }
}
