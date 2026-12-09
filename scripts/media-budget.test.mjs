import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import { test } from "node:test";

const budgets = [
  { file: "../src/assets/profile.jpg", maxBytes: 200_000 },
  { file: "../src/assets/seemyrace-production-site-poster.webp", maxBytes: 120_000 },
  { file: "../src/assets/leadpulse/system-map.webp", maxBytes: 120_000 },
  { file: "../src/assets/leadpulse/console-inbox.webp", maxBytes: 180_000 },
  { file: "../public/resume.pdf", maxBytes: 150_000 },
  { file: "../public/resumes/software.pdf", maxBytes: 150_000 },
  { file: "../public/resumes/data.pdf", maxBytes: 150_000 },
  { file: "../public/resumes/ml.pdf", maxBytes: 150_000 },
  { file: "../public/resumes/master.pdf", maxBytes: 200_000 },
  { file: "../public/favicon.svg", maxBytes: 4_000 },
  { file: "../public/favicon.ico", maxBytes: 16_000 },
  { file: "../public/apple-touch-icon.png", maxBytes: 24_000 },
];

test("key media assets, favicons, and resume PDFs stay non-empty and within byte budgets", async () => {
  for (const { file, maxBytes } of budgets) {
    const { size } = await stat(new URL(file, import.meta.url));
    assert.ok(size > 0, `${file} must not be empty`);
    assert.ok(
      size <= maxBytes,
      `${file}: ${size.toLocaleString()} bytes exceeds ${maxBytes.toLocaleString()} bytes`,
    );
  }
});
