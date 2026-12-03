import type { CollectionEntry } from "astro:content";
import { profile } from "../data/profile";
import content from "../data/resumeContent.json" with { type: "json" };
import { resumeVariants, type ResumeVariant } from "../data/resumes";

const url = (path: string) => new URL(path, profile.site).href;
const link = (name: string, path: string, note: string) =>
  `- [${name}](${url(path)}): ${note}`;
const selectedBullets = (
  bullets: Record<string, string | undefined>,
  keys: string[],
) =>
  keys.map((key) => {
    const text = bullets[key];
    if (!text) throw new Error(`Missing resume bullet: ${key}`);
    return `- ${text}`;
  });
const plainMarkdown = (body: string) =>
  body
    .replace(/<h2\b[^>]*>(.*?)<\/h2>/g, "## $1")
    .replace(/<summary>(.*?)<\/summary>/g, "### $1")
    .replace(/<\/?details>/g, "")
    .trim();

export function projectMarkdown(entry: CollectionEntry<"projects">) {
  const { data, id } = entry;
  return [
    `# ${data.title}`,
    "",
    `> ${data.summary ?? ""}`,
    "",
    `Canonical page: ${url(`/projects/${id}/`)}`,
    ...(data.link ? [`Live product: ${data.link}`] : []),
    ...(data.github && !data.privateRepo ? [`Source repository: ${data.github}`] : []),
    "",
    `Domain: ${data.domain}`,
    ...(data.setting ? [`Setting: ${data.setting}`] : []),
    ...(data.status ? [`Status: ${data.status}`] : []),
    "",
    "## Personal contribution",
    "",
    data.contribution ?? "",
    "",
    "## Evidence and scope",
    "",
    ...(data.proof ?? []).map((proof) => `- **${proof.value}**: ${proof.label}`),
    "",
    "## Engineering overview",
    "",
    data.overview?.problem ?? "",
    "",
    data.overview?.built ?? "",
    "",
    ...(data.systemPath ?? []).flatMap((step) => [
      `### ${step.title}`,
      "",
      step.purpose,
      "",
      step.technical,
      "",
    ]),
    plainMarkdown(entry.body ?? ""),
    "",
    "## Technologies",
    "",
    (data.tech ?? []).join(", "),
    "",
  ].join("\n");
}

export function profileMarkdown(
  projects: CollectionEntry<"projects">[],
  experience: CollectionEntry<"experience">[],
  codeProjects: CollectionEntry<"projects">[] = [],
) {
  return [
    `# ${profile.name}`,
    "",
    `> ${profile.description}`,
    "",
    `Professional focus: ${profile.role}`,
    `Location: ${profile.location} (${profile.citizenship})`,
    "",
    "## Education",
    "",
    ...content.education.map(
      (item) => `- **${item.degree}** (${item.date}). ${item.detail}.`,
    ),
    "",
    "## Technical skills",
    "",
    ...Object.entries(content.skills).map(
      ([group, list]) => `- **${group}**: ${list}`,
    ),
    "",
    "## Experience",
    "",
    ...experience.flatMap((entry) => [
      `### ${entry.id === "cu-boulder-ibs-2025" ? profile.role : entry.data.title}`,
      "",
      `${entry.data.organization} | ${entry.data.period}`,
      "",
      plainMarkdown(entry.body ?? ""),
      "",
    ]),
    "## Flagship case studies",
    "",
    ...projects.flatMap((entry) => [
      `### ${entry.data.title}`,
      "",
      entry.data.contribution ?? "",
      "",
      link("Case study", `/projects/${entry.id}/`, entry.data.summary ?? ""),
      link(
        "Detailed Markdown",
        `/projects/${entry.id}.md`,
        "Contribution, results, scope, and architecture.",
      ),
      "",
    ]),
    ...(codeProjects.length > 0
      ? [
          "## Selected open-source and systems code",
          "",
          ...codeProjects.map(
            (entry) =>
              `- **${entry.data.title}** (${entry.data.domain}): ${entry.data.summary ?? ""}${entry.data.github ? ` Source: ${entry.data.github}` : ""}`,
          ),
          "",
        ]
      : []),
    "## Resumes",
    "",
    ...resumeVariants.map((variant) =>
      link(
        variant.label,
        variant.markdown,
        `${variant.pages} page${variant.pages === 1 ? "" : "s"}; ${variant.headline}. PDF: ${url(variant.pdf)}`,
      ),
    ),
    "",
    "## Professional links",
    "",
    `- [LinkedIn](${profile.linkedin})`,
    ...profile.githubProfiles.map((item) => `- [${item.label}](${item.href})`),
    "",
  ].join("\n");
}

export function llmsIndex(
  projects: CollectionEntry<"projects">[],
  codeProjects: CollectionEntry<"projects">[] = [],
) {
  return [
    `# ${profile.name}`,
    "",
    `> ${profile.description}`,
    "",
    `${profile.name} is based in ${profile.location} (${profile.citizenship}). Current role: ${profile.role} at ${profile.employer.short}.`,
    `${profile.education} at CU Boulder (${profile.graduation}). ${profile.undergraduate.degree}, ${profile.undergraduate.date} (${profile.undergraduate.honors}).`,
    "",
    "Work spans backend services, source reconciliation, operational analytics, restartable research pipelines, satellite cyberattack anomaly detection, and human-in-the-loop ML workflows.",
    "",
    "## Profile and experience",
    "",
    link(
      "Professional profile",
      "/profile.md",
      "Education, technical skills, separate appointments, and public evidence.",
    ),
    link(
      "Recruiter brief",
      "/brief/",
      "60-second role fit, technical skills, education, and selected engineering impact.",
    ),
    link(
      "Projects",
      "/projects/",
      "Flagship case studies with interactive previews plus selected open-source repositories.",
    ),
    link(
      "Experience",
      "/experience/",
      "Engineering and research history across CU Boulder, Princeton, Purdue, and L3Harris.",
    ),
    link("About", "/about/", "Background, current research, affiliations, and public GitHub activity."),
    "",
    "## Flagship case studies",
    "",
    ...projects.map((entry) =>
      link(
        entry.data.title,
        `/projects/${entry.id}.md`,
        `${entry.data.summary ?? ""} ${entry.data.contribution ?? ""}`.trim(),
      ),
    ),
    ...(codeProjects.length > 0
      ? [
          "",
          "## Selected open-source code",
          "",
          ...codeProjects.map((entry) =>
            entry.data.github
              ? `- [${entry.data.title}](${entry.data.github}): ${entry.data.summary ?? ""}`
              : `- ${entry.data.title}: ${entry.data.summary ?? ""}`,
          ),
        ]
      : []),
    "",
    "## Resumes",
    "",
    ...resumeVariants.map((variant) =>
      link(
        variant.label,
        variant.markdown,
        `${variant.headline}. PDF: ${url(variant.pdf)}`,
      ),
    ),
    "",
    "## Optional",
    "",
    link(
      "Full portfolio text",
      "/llms-full.txt",
      "Public profile and detailed case studies in one document.",
    ),
    link(
      "Resume downloads",
      "/resume/",
      "Choose a software, data, ML, or comprehensive master resume.",
    ),
    link("Privacy", "/privacy/", "Analytics, Cloudflare edge proxy, and browser opt-out controls."),
    ...profile.githubProfiles.map(
      (item) => `- [${item.label}](${item.href}): Public repositories and contribution history.`,
    ),
    `- [LinkedIn](${profile.linkedin}): Professional contact.`,
    "",
  ].join("\n");
}

export function resumeMarkdown(variant: ResumeVariant) {
  const experience = new Map(
    content.experience.map((entry) => [entry.id, entry]),
  );
  const projects = new Map(content.projects.map((entry) => [entry.id, entry]));
  return [
    `# ${profile.name} — ${variant.label}`,
    "",
    `> ${variant.headline}`,
    "",
    variant.summary,
    "",
    `Location: ${profile.location} (${profile.citizenship})`,
    `Updated: ${content.updated}`,
    "",
    link(
      "Download PDF",
      variant.pdf,
      `${variant.pages} page${variant.pages === 1 ? "" : "s"}.`,
    ),
    "",
    "## Experience",
    "",
    ...variant.experience.flatMap((selection) => {
      const entry = experience.get(selection.id)!;
      return [
        `### ${entry.title}`,
        "",
        `${entry.organization} | ${entry.period}`,
        "",
        ...selectedBullets(entry.bullets, selection.bullets),
        "",
      ];
    }),
    "## Selected projects",
    "",
    ...variant.projects.flatMap((selection) => {
      const entry = projects.get(selection.id)!;
      return [
        `### ${entry.title}`,
        "",
        entry.tech,
        "",
        ...selectedBullets(entry.bullets, selection.bullets),
        "",
      ];
    }),
    "## Education",
    "",
    ...content.education.map(
      (item) => `- **${item.degree}** (${item.date}). ${item.detail}.`,
    ),
    "",
    "## Skills",
    "",
    ...variant.skillGroups.map(
      (group) =>
        `- **${group}**: ${content.skills[group as keyof typeof content.skills]}`,
    ),
    "",
    "## Links",
    "",
    `- [Portfolio](${profile.site})`,
    `- [LinkedIn](${profile.linkedin})`,
    ...profile.githubProfiles.map((item) => `- [${item.label}](${item.href})`),
    "",
  ].join("\n");
}
