import { getCollection } from "astro:content";
import { profileMarkdown, projectMarkdown } from "../lib/discovery";
import {
  isCaseStudy,
  isCodeProject,
  isPublicExperience,
  isPublicProject,
  sortProjects,
} from "../lib/projects";

export async function GET() {
  const publicProjects = (await getCollection("projects"))
    .filter(isPublicProject)
    .sort(sortProjects);
  const caseStudies = publicProjects.filter(isCaseStudy);
  const codeProjects = publicProjects.filter(isCodeProject);
  const experience = (await getCollection("experience"))
    .filter(isPublicExperience)
    .sort((a, b) => a.data.order - b.data.order);
  const body = [
    profileMarkdown(caseStudies, experience, codeProjects),
    ...caseStudies.map(projectMarkdown),
  ].join("\n---\n\n");
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
