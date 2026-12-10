import assert from "node:assert/strict";
import { access, readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const dist = path.resolve("dist");
const readPage = (...segments) =>
  readFile(path.join(dist, ...segments, "index.html"), "utf8");

test("homepage and recruiter brief surface flagship engineering impact, skills, and logistics", async () => {
  const [homepage, brief] = await Promise.all([readPage(), readPage("brief")]);

  assert.equal((homepage.match(/<h1\b/g) ?? []).length, 1);
  assert.match(homepage, /82\.63% acc/);
  assert.match(homepage, /66% gzip cut/);
  assert.match(homepage, /40\.1% → 30\.1% WER/);
  assert.match(homepage, /Space Force/);
  assert.match(homepage, /Expected May 2028/);
  assert.match(homepage, /3\.84/);
  assert.match(homepage, /U\.S\. Citizen/);
  assert.match(homepage, /Studio Lab · University of Colorado Boulder/);
  assert.match(homepage, /The Data Mine of the Rockies · Purdue University and L3Harris/);
  assert.match(homepage, /github\.com\/basechildren/);
  assert.match(homepage, /github\.com\/PatVraj/);
  assert.doesNotMatch(homepage, /github\.com\/IBS-Vraj/);
  assert.doesNotMatch(homepage, /data-ph-account="PatVraj"/, "account telemetry must stay lowercase");
  assert.equal(
    (homepage.match(/data-ph-placement="project_list_action"/g) ?? []).length,
    3,
    "the homepage should expose all three flagship case studies",
  );

  const ids = [...homepage.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, "DOM ids must be unique on homepage");

  assert.match(brief, /Technical stack/);
  assert.match(brief, /Role-specific resumes/);
  assert.match(brief, /U\.S\. Space Force/);
  assert.match(brief, /Expected May 2028/);
  assert.match(brief, /3\.84 technical GPA/);
  assert.match(brief, /data-print-brief/);
});

test("projects page separates flagship case studies from inspectable open-source code with filters", async () => {
  const projects = await readPage("projects");

  assert.match(projects, /data-domain-filters/);
  assert.match(projects, /Flagship case studies/);
  assert.match(projects, /Selected open-source/);
  assert.match(projects, /github\.com\/PatVraj\/home-cloud-infra/);
  assert.match(projects, /github\.com\/PatVraj\/mental-health-nlp-pipeline/);
  assert.match(projects, /github\.com\/PatVraj\/hate-blocker/);
  assert.match(projects, /github\.com\/PatVraj\/Classifying-Diabetes/);
  assert.match(projects, /github\.com\/PatVraj\/automated-interview-scoring/);
  assert.match(projects, /https:\/\/seemyrace\.ecolocate\.org\//);
});

test("about opens with public GitHub activity, then the professional background", async () => {
  const about = await readPage("about");
  const main = about.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert.ok(main, "About page content was not generated");
  const backgroundIndex = main.indexOf('id="background-heading"');
  const githubIndex = main.indexOf('id="github-activity-heading"');

  assert.ok(backgroundIndex > -1, "Background heading was not generated");
  assert.ok(githubIndex > -1, "GitHub activity heading was not generated");
  assert.ok(
    githubIndex < backgroundIndex,
    "Public GitHub activity should sit at the top of About, before the professional background",
  );
  assert.match(about, /public contributions across two accounts/);
  assert.match(about, /data-account-total="personal">[1-9][0-9]*/);
  assert.match(about, /data-account-total="academic">[1-9][0-9]*/);
  assert.doesNotMatch(about, /github\.com\/IBS-Vraj/);
});

test("flagship case studies render bespoke interactive previews and branching topologies", async () => {
  const [ticket, parliament, race] = await Promise.all([
    readPage("projects", "operational-ticket-intelligence"),
    readPage("projects", "building-indian-parliamentary-datasets"),
    readPage("projects", "full-stack-biometric-marathon"),
  ]);

  assert.match(ticket, /data-ticket-ops-preview/);
  assert.match(ticket, /82\.63%/);
  assert.match(ticket, /0\.7563/);
  assert.match(ticket, /10,803/);
  assert.match(ticket, /24\.2 ms p50/);
  assert.match(ticket, /04 OPERATOR CONSOLE/);
  assert.match(ticket, /05 POLICY GATE/);
  assert.match(ticket, /06 MODEL RELEASE/);
  for (const page of [ticket, parliament, race]) {
    assert.match(page, /data-figure[ >]/, "architecture figure must mount the animation engine");
    assert.equal(page.match(/data-figure-stage/g)?.length, 2, "each figure needs a wide and a portrait stage");
    assert.match(page, /data-figure-control/);
    assert.match(page, /data-at="end"/);
  }
  assert.doesNotMatch(ticket, /ph-no-capture/, "case study previews must remain observable by analytics");

  assert.match(parliament, /data-pipeline-preview/);
  assert.match(parliament, /40\.1% → 30\.1%/);
  assert.match(parliament, /200\+ hours/);
  assert.match(parliament, /2,526 Lok Sabha/);
  assert.match(parliament, /03 PRINCETON SCRAPER/);

  assert.match(race, /data-seemyrace-preview/);
  assert.match(race, /https:\/\/seemyrace\.ecolocate\.org\//);
  assert.match(race, /32 commits/);
  assert.match(race, /PostgreSQL \+ pgvector/);
  assert.match(race, /04 FACE BRANCH/);
  assert.match(race, /non-commercial research restrictions/);
});

test("resumes, discovery documents, OG PNGs, favicons, and JSON-LD are valid across dist", async () => {
  const [resumePage, llmsTxt, llmsFull, profileMd] = await Promise.all([
    readPage("resume"),
    readFile(path.join(dist, "llms.txt"), "utf8"),
    readFile(path.join(dist, "llms-full.txt"), "utf8"),
    readFile(path.join(dist, "profile.md"), "utf8"),
  ]);

  for (const variant of ["software", "data", "ml", "master"]) {
    await access(path.join(dist, "resumes", `${variant}.pdf`));
    await access(path.join(dist, "resumes", `${variant}.md`));
    assert.match(resumePage, new RegExp(variant));
  }
  await access(path.join(dist, "resume.pdf"));
  await access(path.join(dist, "favicon.svg"));
  await access(path.join(dist, "favicon.ico"));
  await access(path.join(dist, "apple-touch-icon.png"));

  assert.match(llmsTxt, /Vraj Patel/);
  assert.match(llmsTxt, /\/resume\//);
  assert.match(llmsFull, /Operational Ticket Intelligence/);
  assert.match(profileMd, /Technical skills/);

  const expectedOgImages = [
    "home.png",
    "projects.png",
    "experience.png",
    "about.png",
    "brief.png",
    "resume.png",
    "privacy.png",
    "operational-ticket-intelligence.png",
    "building-indian-parliamentary-datasets.png",
    "full-stack-biometric-marathon.png",
  ];
  for (const file of expectedOgImages) {
    const info = await stat(path.join(dist, "og", file));
    assert.ok(info.size > 5_000, `OG image ${file} should be non-empty (${info.size} B)`);
  }

  // Validate JSON-LD on indexable pages and confirm /404 omits canonical & JSON-LD
  for (const segs of [[], ["projects"], ["experience"], ["about"], ["brief"], ["resume"], ["projects", "operational-ticket-intelligence"]]) {
    const html = await readPage(...segs);
    const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(ldMatch, `Missing JSON-LD on /${segs.join("/")}`);
    const parsed = JSON.parse(ldMatch[1]);
    assert.equal(parsed["@context"], "https://schema.org");
    assert.match(html, /<link rel="canonical" href="https:\/\/www\.vrajmpatel\.com\//);
  }

  const notFound = await readFile(path.join(dist, "404.html"), "utf8");
  assert.match(notFound, /noindex, follow/);
  assert.doesNotMatch(notFound, /<link rel="canonical"/);
  assert.doesNotMatch(notFound, /application\/ld\+json/);
});

test("archived projects and retired PDFs stay unpublished and sitemap excludes /404", async () => {
  const archivedSlugs = ["ralphie-bites-marketplace"];
  for (const slug of archivedSlugs) {
    await assert.rejects(access(path.join(dist, "projects", slug, "index.html")));
    await assert.rejects(access(path.join(dist, "og", `${slug}.png`)));
  }
  await assert.rejects(access(path.join(dist, "mental-health-classification-chatbot.pdf")));

  const sitemapFile = (await readdir(dist)).find((name) => /^sitemap-\d+\.xml$/.test(name));
  assert.ok(sitemapFile, "generated sitemap was not found");
  const sitemap = await readFile(path.join(dist, sitemapFile), "utf8");
  assert.match(sitemap, /https:\/\/www\.vrajmpatel\.com\/resume\//);
  assert.match(sitemap, /https:\/\/www\.vrajmpatel\.com\/privacy\//);
  assert.doesNotMatch(sitemap, /\/404/);
  for (const slug of archivedSlugs) {
    assert.doesNotMatch(sitemap, new RegExp(slug));
  }
});

test("privacy policy discloses Cloudflare Workers proxy, edge metadata, and opt-out controls", async () => {
  const [homepage, privacy] = await Promise.all([readPage(), readPage("privacy")]);

  assert.match(homepage, /href="\/privacy\/"/);
  assert.match(homepage, /name="posthog-config"/);
  assert.match(homepage, /data-ui-host="https:\/\/us\.posthog\.com"/);
  assert.doesNotMatch(homepage, /consent-banner/);
  assert.doesNotMatch(homepage, /Privacy choices/);

  assert.match(privacy, /Cloudflare/);
  assert.match(privacy, /e\.vrajmpatel\.com/);
  assert.match(privacy, /ASN\/organization/);
  assert.match(privacy, /dead clicks/);
  assert.match(privacy, /on by default/i);
  assert.match(privacy, /opt out/i);
  assert.match(privacy, /this browser only/i);
  assert.match(privacy, /data-consent-form/);
  assert.match(privacy, /data-consent-analytics[^>]*checked/);
  assert.match(privacy, /data-consent-replay[^>]*checked/);
  assert.doesNotMatch(privacy, /Do Not Track/);
  assert.doesNotMatch(privacy, /Global Privacy Control/);
  assert.doesNotMatch(privacy, /mailto:/i);
  assert.doesNotMatch(privacy, /type="email"/i);
});
