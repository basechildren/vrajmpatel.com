import { chromium } from "playwright-core";
import { mkdir, writeFile } from "node:fs/promises";

const baseURL = process.env.SITE_URL || "http://127.0.0.1:4323";
const output = process.env.QA_OUTPUT || "/tmp/vrajmpatel-qa";
const consentKey = "vrajmpatel-analytics-consent";
const report = { layouts: [], checks: [], errors: [] };
await mkdir(`${output}/privacy`, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });

const check = (name, passed, details = {}) => {
  report.checks.push({ name, passed, ...details });
  if (!passed) console.log(`FAIL ${name} ${JSON.stringify(details)}`);
};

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

try {
  for (const theme of ["light", "dark"]) {
    const context = await browser.newContext({ colorScheme: theme, reducedMotion: "reduce" });
    await context.addInitScript((t) => {
      try {
        localStorage.setItem("theme", t);
      } catch {}
    }, theme);
    const page = await context.newPage();
    page.on("pageerror", (error) => report.errors.push(`${page.url()}: ${error.message}`));

    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1100 });
      await visit(page, "/privacy/");
      await page.evaluate(() => document.fonts.ready);
      const metrics = await page.evaluate(() => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        const parse = (color) => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data];
        };
        const luminance = (rgb) =>
          rgb
            .slice(0, 3)
            .map((value) => {
              const ch = value / 255;
              return ch <= 0.04045 ? ch / 12.92 : ((ch + 0.055) / 1.055) ** 2.4;
            })
            .reduce((total, value, idx) => total + value * [0.2126, 0.7152, 0.0722][idx], 0);
        const contrast = (selector) => {
          const el = document.querySelector(selector);
          const color = getComputedStyle(el).color;
          let ancestor = el;
          let background = "rgb(255,255,255)";
          while (ancestor) {
            const candidate = getComputedStyle(ancestor).backgroundColor;
            if (parse(candidate)[3] > 240) {
              background = candidate;
              break;
            }
            ancestor = ancestor.parentElement;
          }
          const a = luminance(parse(color));
          const b = luminance(parse(background));
          return {
            selector,
            ratio: Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100,
          };
        };
        return {
          width: innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          contrast: [
            ".privacy-header > p:last-child",
            ".privacy-settings h2",
            ".privacy-settings-intro",
            ".privacy-current dt",
            ".privacy-current dd",
            ".privacy-option strong",
            ".privacy-option-description",
            "[data-consent-save]",
          ].map(contrast),
        };
      });
      report.layouts.push({ page: "privacy", width, theme, ...metrics });
      check(`Privacy ${width}px ${theme}: no horizontal overflow`, metrics.documentWidth <= width + 1);
      check(
        `Privacy ${width}px ${theme}: text contrast >= 4.5`,
        metrics.contrast.every((item) => item.ratio >= 4.5),
        { contrast: metrics.contrast },
      );
    }
    await context.close();
  }

  const context = await browser.newContext({
    viewport: { width: 390, height: 1000 },
    colorScheme: "dark",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => report.errors.push(error.message));
  await visit(page, "/privacy/");
  await page.evaluate(() => {
    localStorage.setItem("theme", "dark");
  });
  const state = () =>
    page.evaluate(
      (key) => ({
        stored: JSON.parse(localStorage.getItem(key)),
        analytics: document.querySelector("[data-consent-analytics]").checked,
        replay: document.querySelector("[data-consent-replay]").checked,
        analyticsStatus: document.querySelector("[data-consent-status-analytics]").textContent,
        replayStatus: document.querySelector("[data-consent-status-replay]").textContent,
        theme: localStorage.getItem("theme"),
      }),
      consentKey,
    );

  await page.locator("[data-consent-analytics]").uncheck();
  await page.locator("[data-consent-save]").click();
  let value = await state();
  check(
    "Analytics off while replay stays on",
    value.stored.analytics === false &&
      value.stored.replay === true &&
      value.analyticsStatus === "Off" &&
      value.replayStatus === "On",
    value,
  );
  check("Saving consent preserves theme", value.theme === "dark");
  await page.reload({ waitUntil: "networkidle" });
  value = await state();
  check(
    "Independent consent persists across reload",
    !value.analytics && value.replay && value.analyticsStatus === "Off" && value.replayStatus === "On",
    value,
  );

  // Blocked storage fallback test
  const blocked = await browser.newContext({
    viewport: { width: 320, height: 1000 },
    colorScheme: "dark",
    reducedMotion: "reduce",
  });
  await blocked.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage is blocked", "SecurityError");
      },
    });
  });
  const blockedPage = await blocked.newPage();
  blockedPage.on("pageerror", (error) => report.errors.push(error.stack || error.message));
  await visit(blockedPage, "/privacy/");
  check(
    "Blocked storage renders usable default controls without page errors",
    (await blockedPage.locator("[data-consent-analytics]").isChecked()) &&
      (await blockedPage.locator("[data-consent-replay]").isChecked()) &&
      (await blockedPage.locator("[data-consent-save]").isEnabled()),
  );
  await blocked.close();
  await context.close();
} catch (error) {
  report.errors.push(error.stack || String(error));
  console.error(error);
} finally {
  await browser.close();
  report.summary = {
    layouts: report.layouts.length,
    checks: report.checks.length,
    failed: report.checks.filter((c) => !c.passed),
    errors: report.errors,
  };
  await writeFile(`${output}/privacy/report.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.summary, null, 2));
  if (report.summary.failed.length || report.errors.length) process.exitCode = 1;
}
