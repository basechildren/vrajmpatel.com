import assert from "node:assert/strict";
import test from "node:test";

import { formatPeriod } from "../src/lib/dateRanges.ts";
import {
  domainFilterGroup,
  isCaseStudy,
  isCodeProject,
  isPublicExperience,
  isPublicProject,
  sortProjects,
} from "../src/lib/projects.ts";

test("formatPeriod abbreviates long month ranges cleanly", () => {
  assert.equal(formatPeriod("January 15, 2025 – May 2026"), "Jan 2025 – May 2026");
  assert.equal(formatPeriod("August 2024 – May 2025"), "Aug 2024 – May 2025");
  assert.equal(formatPeriod("May 2025 – Present"), "May 2025 – Present");
});

test("project filters and sort order distinguish featured case studies, public code, and archived items", () => {
  const entries = [
    { id: "code-1", data: { visibility: "public", presentation: "code", featured: false, order: 4, domain: "Machine Learning" } },
    { id: "flag-2", data: { visibility: "public", presentation: "case-study", featured: true, order: 2, domain: "Data Engineering" } },
    { id: "arch-1", data: { visibility: "archived", presentation: "case-study", featured: false, order: 8, domain: "Software Engineering" } },
    { id: "flag-1", data: { visibility: "public", presentation: "case-study", featured: true, order: 1, domain: "Software Engineering" } },
  ] as unknown as Parameters<typeof isPublicProject>[0][];

  const pub = entries.filter(isPublicProject).sort(sortProjects);
  assert.deepEqual(
    pub.map((e) => e.id),
    ["flag-1", "flag-2", "code-1"],
  );
  assert.deepEqual(
    pub.filter(isCaseStudy).map((e) => e.id),
    ["flag-1", "flag-2"],
  );
  assert.deepEqual(
    pub.filter(isCodeProject).map((e) => e.id),
    ["code-1"],
  );
  assert.equal(domainFilterGroup("Software Engineering"), "backend-data");
  assert.equal(domainFilterGroup("Data Engineering"), "backend-data");
  assert.equal(domainFilterGroup("Machine Learning"), "applied-ml");
  assert.equal(domainFilterGroup("Systems Infrastructure"), "infrastructure");

  const exp = [
    { data: { visibility: "public" } },
    { data: { visibility: "archived" } },
  ] as unknown as Parameters<typeof isPublicExperience>[0][];
  assert.equal(exp.filter(isPublicExperience).length, 1);
});
